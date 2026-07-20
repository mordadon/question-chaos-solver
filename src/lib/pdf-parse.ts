// Parse an exam PDF in the browser. Try text extraction; fall back to OCR (Hebrew) for scans.
export type ParsedQuestion = {
  num: number;
  text: string;
  answers: string[]; // exactly 4 (א ב ג ד), in the order printed
};

async function loadPdfjs() {
  const pdfjs: any = await import("pdfjs-dist/build/pdf.mjs");
  const version = pdfjs.version || "4.8.69";
  pdfjs.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${version}/build/pdf.worker.min.mjs`;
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
  opts?: { scale?: number; psm?: number; label?: string },
): Promise<string[]> {
  const scale = opts?.scale ?? 2;
  const psm = opts?.psm ?? 6;
  const label = opts?.label ?? "OCR";
  const pdfjs: any = await loadPdfjs();
  const Tesseract: any = await import("tesseract.js");
  const buf = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data: buf }).promise;
  const pages: string[] = [];
  const worker = await Tesseract.createWorker("heb", 1, {
    logger: () => {},
  });
  try {
    await worker.setParameters({
      tessedit_pageseg_mode: String(psm),
      preserve_interword_spaces: "1",
    });
  } catch {}
  for (let i = 1; i <= doc.numPages; i++) {
    onProgress?.(`${label}: עמוד ${i}/${doc.numPages}`);
    const page = await doc.getPage(i);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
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
  // Very tolerant answer prefix: optional paren/dot around Hebrew letter,
  // optional trailing dot/paren/colon/dash, then space or end.
  const ansPrefix = /^\s*[\(\[]?\s*([אבגד])\s*[.\):\-\]]?\s+(.*)$/;
  const ansPrefixLoose = /^\s*[.\)\-:]?\s*([אבגד])\s*[.\)\-:]?\s*(.*)$/;

  const lines = raw
    .split("\n")
    .map((l) => l.replace(/[\u200f\u200e\u202a-\u202e]/g, "").trim())
    .filter(Boolean);

  type Block = { num: number; textLines: string[]; answers: string[] };
  const blocks: Block[] = [];
  let cur: Block | null = null;
  let curAnsIdx = -1;

  const startQ = /^\s*(\d{1,3})\s*[.\)\-:]\s*(.*)$/;
  const ORDER = ["א", "ב", "ג", "ד"];

  for (const line of lines) {
    const qm = line.match(startQ);
    if (qm && (!cur || cur.answers.length >= 2)) {
      if (cur) blocks.push(cur);
      cur = { num: parseInt(qm[1], 10), textLines: [], answers: [] };
      curAnsIdx = -1;
      if (qm[2]) cur.textLines.push(qm[2]);
      continue;
    }
    if (!cur) continue;

    let am = line.match(ansPrefix);
    if (!am) {
      const expected = ORDER[cur.answers.length];
      const rm = line.match(ansPrefixLoose);
      if (rm && rm[1] === expected) am = rm;
    }
    if (am) {
      curAnsIdx = cur.answers.length;
      cur.answers.push((am[2] || "").trim());
    } else if (curAnsIdx >= 0 && cur.answers.length > 0) {
      cur.answers[curAnsIdx] += " " + line;
    } else {
      cur.textLines.push(line);
    }
  }
  if (cur) blocks.push(cur);

  return blocks
    .filter((b) => b.answers.length >= 2 && b.textLines.length > 0)
    .map((b) => {
      const answers = b.answers.slice(0, 4);
      while (answers.length < 4) answers.push("");
      return {
        num: b.num,
        text: b.textLines.join(" ").replace(/\s+/g, " ").trim(),
        answers: answers.map((a) => a.replace(/\s+/g, " ").trim()),
      };
    });
}

export async function parseExamPdf(
  file: File,
  onProgress?: (msg: string) => void,
  opts?: { forceStrongOcr?: boolean },
): Promise<{ questions: ParsedQuestion[]; usedOcr: boolean; strongOcr?: boolean; rawSample?: string }> {
  onProgress?.("קורא את הקובץ...");
  let raw = "";
  let usedOcr = false;
  let strongOcr = false;
  let questions: ParsedQuestion[] = [];

  if (!opts?.forceStrongOcr) {
    const pages = await extractTextPerPage(file);
    const totalChars = pages.reduce((s, p) => s + p.length, 0);
    raw = pages.join("\n");
    questions = splitQuestions(raw);
    if (totalChars < 200 || questions.length < 3) {
      onProgress?.("PDF סרוק — מריץ OCR (עלול לקחת דקה או שתיים)...");
      const ocrPagesText = await ocrPages(file, onProgress);
      raw = ocrPagesText.join("\n");
      usedOcr = true;
      questions = splitQuestions(raw);
    }
  }

  if (opts?.forceStrongOcr || questions.length < 3) {
    onProgress?.("מריץ OCR חזק (רזולוציה גבוהה, דיוק מוגבר)...");
    const strong = await ocrPages(file, onProgress, {
      scale: 3.5,
      psm: 4,
      label: "OCR חזק",
    });
    raw = strong.join("\n");
    usedOcr = true;
    strongOcr = true;
    questions = splitQuestions(raw);
  }

  return { questions, usedOcr, strongOcr, rawSample: raw.slice(0, 800) };
}
