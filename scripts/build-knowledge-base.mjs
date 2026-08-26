import { copyFile, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";

const appRoot = process.cwd();
const knowledgeRoot = path.resolve(appRoot, "..", "Knowledge Base");
const outputPath = path.resolve(appRoot, "src", "generated", "knowledge-base.json");
const functionsGeneratedPath = path.resolve(appRoot, "functions", "_generated", "knowledge-base.json");
const maxChunkLength = 2_600;

function cleanMarkdown(value) {
  return value
    .replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2")
    .replace(/\[\[([^\]]+)\]\]/g, "$1")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1 ($2)")
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function splitLongSection(section) {
  if (section.length <= maxChunkLength) return [section];

  const paragraphs = section.split(/\n\n+/);
  const chunks = [];
  let current = "";

  for (const paragraph of paragraphs) {
    if (!current) {
      current = paragraph;
      continue;
    }

    if (`${current}\n\n${paragraph}`.length <= maxChunkLength) {
      current = `${current}\n\n${paragraph}`;
      continue;
    }

    chunks.push(current);
    current = paragraph;
  }

  if (current) chunks.push(current);
  return chunks.flatMap((chunk) => {
    if (chunk.length <= maxChunkLength) return [chunk];
    return Array.from({ length: Math.ceil(chunk.length / maxChunkLength) }, (_, index) =>
      chunk.slice(index * maxChunkLength, (index + 1) * maxChunkLength),
    );
  });
}

function sectionChunks(markdown) {
  const sections = markdown
    .split(/(?=^#{1,3}\s+)/gm)
    .map((section) => section.trim())
    .filter(Boolean);

  return sections.flatMap(splitLongSection);
}

const entries = (await readdir(knowledgeRoot, { withFileTypes: true }))
  .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".md"))
  .sort((left, right) => left.name.localeCompare(right.name));

const documents = [];
const chunks = [];

for (const entry of entries) {
  const raw = await readFile(path.join(knowledgeRoot, entry.name), "utf8");
  const markdown = cleanMarkdown(raw);
  const title = markdown.match(/^#\s+(.+)$/m)?.[1]?.trim() ?? path.parse(entry.name).name;
  const source = `Knowledge Base/${entry.name}`;
  const sourceChunks = sectionChunks(markdown);

  documents.push({ title, source, chunks: sourceChunks.length });
  sourceChunks.forEach((content, index) => {
    chunks.push({
      id: `${path.parse(entry.name).name}-${index + 1}`,
      title,
      source,
      content,
    });
  });
}

await mkdir(path.dirname(outputPath), { recursive: true });
await writeFile(
  outputPath,
  `${JSON.stringify({ documents, chunks }, null, 2)}\n`,
  "utf8",
);

await mkdir(path.dirname(functionsGeneratedPath), { recursive: true });
await copyFile(outputPath, functionsGeneratedPath);
for (const file of ["privacy-scan.ts", "reasoning-routes.ts", "evidence-feed.ts", "source-processing.ts"]) {
  await copyFile(path.resolve(appRoot, "src", "lib", file), path.resolve(appRoot, "functions", "_shared", file));
}

console.log(`Indexed ${documents.length} approved Markdown files into ${chunks.length} chunks.`);
