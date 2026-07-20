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

type PdfTextItem = {
  str: string;
  x: number;
  y: number;
  width: number;
  dir?: string;
};

function cleanPdfText(value: string): string {
  return value.replace(/[\u200f\u200e\u202a-\u202e]/g, "").trim();
}

function stripExamFooter(value: string): string {
  const footerStart = value.search(/(?:^|\s)(?:מספר\s+עמוד|מספר\s+גרסה|תאריך\s+בחינה|שם\s+הקורס)/);
  const withoutFooter = footerStart >= 0 ? value.slice(0, footerStart) : value;
  return withoutFooter.trim();
}

function isExamFooterLine(line: string): boolean {
  return /^(?:מספר\s+גרסה|מספר\s+עמוד|Page\s+\d+|תאריך\s+בחינה|שם\s+הקורס|שם\s+המרצה|מסלול\s+לימודים|מספר\s+נבחן|\d{1,2})\b/.test(
    line,
  );
}

function buildVisualLine(items: PdfTextItem[]): string {
  const glyphs = items.filter((item) => item.str);
  if (!glyphs.length) return "";

  const rtlCount = glyphs.filter((item) => item.dir === "rtl" || /[א-ת]/.test(item.str)).length;
  const isRtl = rtlCount >= glyphs.length / 2;

  glyphs.sort((a, b) => (isRtl ? b.x - a.x : a.x - b.x));

  let line = "";
  let prev: PdfTextItem | null = null;

  for (const item of glyphs) {
    if (prev) {
      const gap = isRtl ? prev.x - (item.x + item.width) : item.x - (prev.x + prev.width);
      const shouldSpace = gap > 2.2 && !/^[.,;:!?\])}'׳]/.test(item.str);
      if (shouldSpace) line += " ";
    }
    line += item.str;
    prev = item;
  }

  return line
    .replace(/\s+/g, " ")
    .replace(/\s+([.,;:!?])/g, "$1")
    .replace(/([\[(])\s+/g, "$1")
    .trim();
}


async function extractTextPerPage(file: File): Promise<string[]> {
  const pdfjs: any = await loadPdfjs();
  const buf = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data: buf }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const items: PdfTextItem[] = (content.items as any[])
      .map((it) => ({
        str: cleanPdfText(String(it.str || "")),
        x: it.transform[4] as number,
        y: it.transform[5] as number,
        width: Math.abs((it.width as number) || 0),
        dir: it.dir as string | undefined,
      }))
      .filter((it) => it.str);

    // Group items by y position to build visual lines. Some Hebrew PDFs emit one
    // glyph per item; joining items with spaces turns "שאלה" into "ש א ל ה".
    // Reconstruct each line by coordinates instead.
    items.sort((a, b) => b.y - a.y);
    const lines: string[] = [];
    let curY: number | null = null;
    let curItems: PdfTextItem[] = [];
    const flush = () => {
      const line = buildVisualLine(curItems);
      if (line) lines.push(line);
      curItems = [];
    };
    for (const it of items) {
      if (curY === null || Math.abs(it.y - curY) > 3) {
        flush();
        curY = it.y;
      }
      curItems.push(it);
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
  // Answer prefix: א./א)/א: or a bare letter followed by whitespace. Do not
  // treat regular question text starting with א/ב/ג/ד as an answer.
  const ansPrefix = /^\s*[\(\[]?\s*([אבגד])(?:\s*[.\):\-\]]\s*|\s+)(.*)$/;

  const lines = raw
    .split("\n")
    .map((l) => cleanPdfText(l))
    .filter(Boolean);

  type Block = { num: number; textLines: string[]; answers: string[] };
  const blocks: Block[] = [];
  let cur: Block | null = null;
  let curAnsIdx = -1;

  const startQ = /^\s*(\d{1,3})\s*[.\)\-:]\s*(.*)$/;
  const headerQ = /^\s*(?:\*+\s*)?שאלה\s+מס\s*[׳']?\s*(?:[.:-]?\s*)?(\d{1,3})(?:\D.*)?$/;
  const ORDER = ["א", "ב", "ג", "ד"];

  for (const line of lines) {
    const hm = line.match(headerQ);
    const qm = hm ? null : line.match(startQ);
    if (hm || (qm && (!cur || cur.answers.length >= 2))) {
      if (cur) blocks.push(cur);
      cur = { num: parseInt(hm?.[1] ?? qm?.[1] ?? "0", 10), textLines: [], answers: [] };
      curAnsIdx = -1;
      if (qm?.[2]) cur.textLines.push(qm[2]);
      continue;
    }
    if (!cur) continue;
    if (isExamFooterLine(line)) continue;

    let am = line.match(ansPrefix);
    const expected = ORDER[cur.answers.length];
    const answerText = (am?.[2] || "").trim();
    const looksLikeInitialsQuestion =
      cur.answers.length === 0 && cur.textLines.length === 0 && /^[א-ת][.,)]/.test(answerText);

    if (am && am[1] === expected && !looksLikeInitialsQuestion) {
      curAnsIdx = cur.answers.length;
      cur.answers.push(answerText);
    } else if (curAnsIdx >= 0 && cur.answers.length > 0) {
      cur.answers[curAnsIdx] += " " + stripExamFooter(line);
    } else {
      cur.textLines.push(stripExamFooter(line));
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
        text: stripExamFooter(b.textLines.join(" ").replace(/\s+/g, " ")),
        answers: answers.map((a) => stripExamFooter(a.replace(/\s+/g, " "))),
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
