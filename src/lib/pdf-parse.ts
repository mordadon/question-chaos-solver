// Parse an exam PDF in the browser. Try text extraction; fall back to OCR (Hebrew) for scans.
export type ParsedQuestion = {
  num: number;
  text: string;
  answers: string[]; // exactly 4 (א ב ג ד), in the order printed
};

async function loadPdfjs() {
  const pdfjs: any = await import("pdfjs-dist/build/pdf.mjs");
  // Use CDN worker matching the installed version — avoids Vite worker bundling issues
  const version = pdfjs.version || "6.1.200";
  pdfjs.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${version}/build/pdf.worker.mjs`;
  return pdfjs;
}

async function extractTextPerPage(file: File): Promise<string[]> {
  const pdfjs: any = await loadPdfjs();
  const buf = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data: buf }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    // Group items by y position to build lines
    const items = (content.items as any[]).map((it) => ({
      str: it.str as string,
      x: it.transform[4] as number,
      y: it.transform[5] as number,
    }));
    // Sort top-to-bottom, then right-to-left (Hebrew RTL: larger x first)
    items.sort((a, b) => (b.y === a.y ? b.x - a.x : b.y - a.y));
    const lines: string[] = [];
    let curY: number | null = null;
    let curParts: string[] = [];
    const flush = () => {
      if (curParts.length) lines.push(curParts.join(" ").replace(/\s+/g, " ").trim());
      curParts = [];
    };
    for (const it of items) {
      if (curY === null || Math.abs(it.y - curY) > 2) {
        flush();
        curY = it.y;
      }
      if (it.str.trim()) curParts.push(it.str);
    }
    flush();
    pages.push(lines.join("\n"));
  }
  return pages;
}

async function ocrPages(
  file: File,
  onProgress?: (msg: string) => void,
): Promise<string[]> {
  const pdfjs: any = await loadPdfjs();
  const Tesseract: any = await import("tesseract.js");
  const buf = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data: buf }).promise;
  const pages: string[] = [];
  const worker = await Tesseract.createWorker("heb", 1, {
    logger: () => {},
  });
  for (let i = 1; i <= doc.numPages; i++) {
    onProgress?.(`OCR: עמוד ${i}/${doc.numPages}`);
    const page = await doc.getPage(i);
    const viewport = page.getViewport({ scale: 2 });
    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext("2d")!;
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    const {
      data: { text },
    } = await worker.recognize(canvas);
    pages.push(text);
  }
  await worker.terminate();
  return pages;
}

// Split raw text into ParsedQuestion[] using number + answer prefixes
export function splitQuestions(raw: string): ParsedQuestion[] {
  // Normalize letters used to prefix answers
  const ansPrefix = /^\s*([אבגד])[.\)]\s+/;
  const lines = raw
    .split("\n")
    .map((l) => l.replace(/\u200f|\u200e/g, "").trim())
    .filter(Boolean);

  type Block = { num: number; textLines: string[]; answers: string[] };
  const blocks: Block[] = [];
  let cur: Block | null = null;
  let curAnsIdx = -1;

  const startQ = /^(\d{1,3})[.\)]\s*(.*)$/;

  for (const line of lines) {
    const m = line.match(startQ);
    if (m && (!cur || cur.answers.length === 4 || cur.answers.length > 0)) {
      // start a new question
      if (cur) blocks.push(cur);
      cur = { num: parseInt(m[1], 10), textLines: [], answers: [] };
      curAnsIdx = -1;
      if (m[2]) cur.textLines.push(m[2]);
      continue;
    }
    if (!cur) continue;
    const am = line.match(ansPrefix);
    if (am) {
      curAnsIdx = cur.answers.length;
      cur.answers.push(line.replace(ansPrefix, "").trim());
    } else if (curAnsIdx >= 0 && cur.answers.length > 0) {
      // continuation of current answer
      cur.answers[curAnsIdx] += " " + line;
    } else {
      cur.textLines.push(line);
    }
  }
  if (cur) blocks.push(cur);

  return blocks
    .filter((b) => b.answers.length === 4 && b.textLines.length > 0)
    .map((b) => ({
      num: b.num,
      text: b.textLines.join(" ").replace(/\s+/g, " ").trim(),
      answers: b.answers.map((a) => a.replace(/\s+/g, " ").trim()),
    }));
}

export async function parseExamPdf(
  file: File,
  onProgress?: (msg: string) => void,
): Promise<{ questions: ParsedQuestion[]; usedOcr: boolean }> {
  onProgress?.("קורא את הקובץ...");
  const pages = await extractTextPerPage(file);
  const totalChars = pages.reduce((s, p) => s + p.length, 0);
  let raw = pages.join("\n");
  let usedOcr = false;
  let questions = splitQuestions(raw);
  if (totalChars < 200 || questions.length < 5) {
    onProgress?.("PDF סרוק — מריץ OCR (עלול לקחת דקה או שתיים)...");
    const ocrPagesText = await ocrPages(file, onProgress);
    raw = ocrPagesText.join("\n");
    usedOcr = true;
    questions = splitQuestions(raw);
  }
  return { questions, usedOcr };
}
