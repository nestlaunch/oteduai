import { evidenceTopics, type EvidenceFeedCard, type EvidenceStrength, type EvidenceTopicId } from "../_shared/evidence-feed";
import { PRIVACY_DETECTOR_VERSION, scanIdentifiers } from "../_shared/privacy-scan";

type PagesContext = { request: Request; env: CloudflareEnv };
type PubMedSearchResponse = { esearchresult?: { idlist?: unknown } };
type PubMedArticle = {
  id: string;
  title: string;
  abstract: string;
  authors: string;
  journal: string;
  year: number;
  studyType: string;
};

const NCBI_BASE_URL = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils";

function json(data: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Cache-Control": "private, max-age=1800", "Content-Type": "application/json; charset=utf-8" },
  });
}

function text(value: unknown, fallback = "") {
  return typeof value === "string" ? value.trim() : fallback;
}

function envValue(env: CloudflareEnv, name: string) {
  const entry = Object.entries(env).find(([key]) => key === name);
  return text(entry?.[1]);
}

function decodeXml(value: string) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number.parseInt(code, 10)))
    .replace(/&#x([\da-f]+);/gi, (_, code: string) => String.fromCodePoint(Number.parseInt(code, 16)))
    .replace(/&quot;/g, "\"")
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function firstMatch(block: string, pattern: RegExp, fallback = "") {
  const match = block.match(pattern)?.[1];
  return match ? decodeXml(match) : fallback;
}

function allMatches(block: string, pattern: RegExp) {
  return [...block.matchAll(pattern)].map((match) => decodeXml(match[1])).filter(Boolean);
}

function parseAuthors(block: string) {
  const names = [...block.matchAll(/<Author\b[^>]*>([\s\S]*?)<\/Author>/gi)].map((match) => {
    const author = match[1];
    const collective = firstMatch(author, /<CollectiveName>([\s\S]*?)<\/CollectiveName>/i);
    if (collective) return collective;
    const lastName = firstMatch(author, /<LastName>([\s\S]*?)<\/LastName>/i);
    const initials = firstMatch(author, /<Initials>([\s\S]*?)<\/Initials>/i);
    return [lastName, initials].filter(Boolean).join(" ");
  }).filter(Boolean);
  if (!names.length) return "Authors unavailable";
  return names.length > 3 ? `${names.slice(0, 3).join(", ")} et al.` : names.join(", ");
}

function parseStudyType(block: string) {
  const types = allMatches(block, /<PublicationType\b[^>]*>([\s\S]*?)<\/PublicationType>/gi);
  return types.find((value) => /systematic review|meta-analysis|randomized controlled trial|clinical trial|review/i.test(value))
    ?? types[0]
    ?? "Peer-reviewed research";
}

function parseYear(block: string) {
  const value = firstMatch(block, /<PubDate>[\s\S]*?<Year>(\d{4})<\/Year>[\s\S]*?<\/PubDate>/i)
    || firstMatch(block, /<PubDate>[\s\S]*?<MedlineDate>([\s\S]*?)<\/MedlineDate>[\s\S]*?<\/PubDate>/i);
  const match = value.match(/\b(?:19|20)\d{2}\b/)?.[0];
  return match ? Number.parseInt(match, 10) : new Date().getUTCFullYear();
}

function parsePubMedArticles(xml: string): PubMedArticle[] {
  return [...xml.matchAll(/<PubmedArticle>([\s\S]*?)<\/PubmedArticle>/gi)].map((match) => {
    const block = match[1];
    const abstractParts = allMatches(block, /<AbstractText\b[^>]*>([\s\S]*?)<\/AbstractText>/gi);
    return {
      id: firstMatch(block, /<PMID\b[^>]*>(\d+)<\/PMID>/i),
      title: firstMatch(block, /<ArticleTitle>([\s\S]*?)<\/ArticleTitle>/i),
      abstract: abstractParts.join(" "),
      authors: parseAuthors(block),
      journal: firstMatch(block, /<Journal>[\s\S]*?<Title>([\s\S]*?)<\/Title>[\s\S]*?<\/Journal>/i, "Journal unavailable"),
      year: parseYear(block),
      studyType: parseStudyType(block),
    };
  }).filter((article) => article.id && article.title);
}

function firstSentence(value: string) {
  if (!value) return "Open the PubMed record to inspect the authors’ abstract, findings and methods.";
  const sentence = value.match(/^.{1,420}?[.!?](?:\s|$)/)?.[0] ?? value.slice(0, 420);
  return sentence.trim();
}

function evidenceStrength(studyType: string): EvidenceStrength {
  if (/review|meta-analysis/i.test(studyType)) return "Review";
  if (/randomized|clinical trial/i.test(studyType)) return "Individual study";
  return "Emerging";
}

const allowedTopicIds = new Set<EvidenceTopicId>(evidenceTopics.map((topic) => topic.id));
const pubMedTopicTerms: Record<EvidenceTopicId, string> = {
  "vocational-rehabilitation": '"supported employment" OR "vocational rehabilitation"',
  "routine-building": '"daily routine" OR "time use" OR "occupational balance"',
  "community-participation": '"community participation" OR "social inclusion" OR recovery',
  "self-management": '"self-management" OR "health management" OR coping',
  "activity-engagement": '"meaningful activity" OR "activity engagement" OR participation',
  "activity-grading": '"activity grading" OR adaptation OR prompting',
  "therapeutic-environment": '"therapeutic environment" OR "sensory modulation" OR ward',
  "cognitive-support": '"cognitive remediation" OR "functional cognition" OR executive',
};

function isTopicId(value: unknown): value is EvidenceTopicId {
  return typeof value === "string" && allowedTopicIds.has(value as EvidenceTopicId);
}

function ncbiParams(env: CloudflareEnv) {
  const params = new URLSearchParams({ tool: envValue(env, "NCBI_TOOL") || "ot_learning_companion" });
  const email = envValue(env, "NCBI_EMAIL");
  const apiKey = envValue(env, "NCBI_API_KEY");
  if (email) params.set("email", email);
  if (apiKey) params.set("api_key", apiKey);
  return params;
}

function mapArticle(article: PubMedArticle, setting: string, focus: EvidenceTopicId): EvidenceFeedCard {
  return {
    id: `pubmed-${article.id}`,
    title: article.title,
    insight: firstSentence(article.abstract),
    limitation: article.abstract
      ? "This card is derived from PubMed metadata and the abstract, not a full critical appraisal. Check the population, methods, full text and local applicability before using it in practice."
      : "An abstract was unavailable through PubMed. Open the record and inspect the full paper before interpreting it for practice.",
    prompt: "What would you need to observe before connecting this finding to practice?",
    topic: evidenceTopics.find((topic) => topic.id === focus)?.label ?? "Clinical reasoning",
    topicIds: [focus],
    setting,
    strength: evidenceStrength(article.studyType),
    studyType: article.studyType,
    authors: article.authors,
    journal: article.journal,
    year: article.year,
    url: `https://pubmed.ncbi.nlm.nih.gov/${article.id}/`,
    why: "PubMed matched this paper to an approved OT learning topic for your workspace context.",
    source: "PubMed",
  };
}

export async function onRequest(context: PagesContext) {
  if (context.request.method !== "POST") return json({ error: "Method not allowed." }, 405);

  let body: Record<string, unknown> = {};
  try { body = await context.request.json() as Record<string, unknown>; } catch { return json({ error: "Invalid request." }, 400); }

  const teamId = body.team === "octave" ? "octave" : "inpatient";
  const setting = teamId === "octave" ? "Community rehabilitation" : "Acute inpatient";
  const fallbackTopics: EvidenceTopicId[] = teamId === "octave"
    ? ["vocational-rehabilitation", "routine-building", "community-participation", "self-management"]
    : ["activity-engagement", "activity-grading", "therapeutic-environment", "cognitive-support"];
  const requestedTopics = Array.isArray(body.topics) ? body.topics.filter(isTopicId).slice(0, 4) : [];
  const focusTopics = requestedTopics.length ? requestedTopics : fallbackTopics;
  const interest = text(body.interest).slice(0, 240);
  if (interest && scanIdentifiers(interest).findings.length) {
    console.warn("Evidence interest rejected by privacy scan", JSON.stringify({ detector: PRIVACY_DETECTOR_VERSION }));
    return json({ error: "Remove identifying information from the current interest." }, 422);
  }

  const query = [
    `"occupational therapy"[Title/Abstract]`,
    interest
      ? `(${interest})`
      : `(${focusTopics.map((id) => pubMedTopicTerms[id]).join(" OR ")})`,
    `2018:3000[dp]`,
    `("systematic review"[pt] OR "meta-analysis"[pt] OR "randomized controlled trial"[pt] OR "clinical trial"[pt] OR "review"[pt])`,
  ].filter(Boolean).join(" AND ");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20_000);
  try {
    const searchParams = ncbiParams(context.env);
    searchParams.set("db", "pubmed");
    searchParams.set("term", query);
    searchParams.set("retmode", "json");
    searchParams.set("retmax", "5");
    searchParams.set("sort", "relevance");
    const searchResponse = await fetch(`${NCBI_BASE_URL}/esearch.fcgi?${searchParams}`, { headers: { Accept: "application/json" }, signal: controller.signal });
    if (!searchResponse.ok) {
      console.error("PubMed search failed", JSON.stringify({ status: searchResponse.status }));
      return json({ error: "The evidence source is temporarily unavailable." }, 502);
    }
    const searchResult = await searchResponse.json() as PubMedSearchResponse;
    const ids = Array.isArray(searchResult.esearchresult?.idlist)
      ? searchResult.esearchresult.idlist.filter((id): id is string => typeof id === "string" && /^\d+$/.test(id)).slice(0, 5)
      : [];
    if (!ids.length) return json({ error: "No PubMed articles matched this interest. Try a broader clinical concept." }, 404);

    const fetchParams = ncbiParams(context.env);
    fetchParams.set("db", "pubmed");
    fetchParams.set("id", ids.join(","));
    fetchParams.set("rettype", "abstract");
    fetchParams.set("retmode", "xml");
    const fetchResponse = await fetch(`${NCBI_BASE_URL}/efetch.fcgi?${fetchParams}`, { headers: { Accept: "application/xml" }, signal: controller.signal });
    if (!fetchResponse.ok) {
      console.error("PubMed fetch failed", JSON.stringify({ status: fetchResponse.status }));
      return json({ error: "PubMed records are temporarily unavailable." }, 502);
    }
    const articles = parsePubMedArticles(await fetchResponse.text());
    const cards = articles.map((article, index) => mapArticle(article, setting, focusTopics[index % focusTopics.length])).slice(0, 5);
    if (!cards.length) return json({ error: "No suitable PubMed records could be read." }, 502);
    const labels = focusTopics.slice(0, 3).map((id) => evidenceTopics.find((topic) => topic.id === id)?.label).filter(Boolean).join(", ");
    return json({ cards, live: true, generatedAt: new Date().toISOString(), message: `Updated from PubMed for ${setting}, shaped by ${labels}.` });
  } catch (error) {
    console.error("PubMed request error", JSON.stringify({ message: error instanceof Error ? error.message : "Unknown error" }));
    return json({ error: error instanceof Error && error.name === "AbortError" ? "The PubMed search timed out." : "PubMed is unavailable." }, 502);
  } finally {
    clearTimeout(timeout);
  }
}
