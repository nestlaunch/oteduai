const MAX_FILE_BYTES = 15 * 1024 * 1024;
const MAX_EXTRACTED_CHARACTERS = 60_000;

function cleanText(value: string) {
  return value.replace(/\0/g, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, MAX_EXTRACTED_CHARACTERS);
}

async function extractPdf(file: File) {
  const pdfjs = await import("pdfjs-dist/webpack.mjs");
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  const document = await loadingTask.promise;
  const pages: string[] = [];
  try {
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();
      pages.push(content.items.map((item) => "str" in item ? item.str : "").join(" "));
      if (pages.join("\n").length >= MAX_EXTRACTED_CHARACTERS) break;
    }
  } finally {
    await loadingTask.destroy();
  }
  return pages.join("\n\n");
}

async function extractDocx(file: File) {
  const mammoth = (await import("mammoth")).default;
  const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
  return result.value;
}

export async function extractDocumentText(file: File) {
  if (file.size > MAX_FILE_BYTES) throw new Error("Choose a file smaller than 15 MB.");
  const extension = file.name.split(".").pop()?.toLowerCase();
  let text = "";
  if (extension === "pdf") text = await extractPdf(file);
  else if (extension === "docx") text = await extractDocx(file);
  else if (extension === "txt" || extension === "md") text = await file.text();
  else throw new Error("Use a PDF, Word (.docx), text or Markdown file.");
  return cleanText(text);
}

export function documentTitle(fileName: string) {
  return fileName.replace(/\.(?:pdf|docx|txt|md)$/i, "").replace(/[_-]+/g, " ").trim() || fileName;
}
