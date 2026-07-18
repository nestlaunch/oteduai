export type IdentifierFinding = {
  id: string;
  label: string;
  matches: string[];
};

const checks: Array<{ id: string; label: string; pattern: RegExp }> = [
  { id: "national-id", label: "Possible NRIC or FIN", pattern: /\b[STFGM]\d{7}[A-Z]\b/gi },
  { id: "email", label: "Possible email address", pattern: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi },
  { id: "phone", label: "Possible phone number", pattern: /\b(?:\+65[\s-]?)?[689]\d{3}[\s-]?\d{4}\b/g },
  { id: "date", label: "Possible exact date", pattern: /\b(?:0?[1-9]|[12]\d|3[01])[\/.\-](?:0?[1-9]|1[0-2])[\/.\-](?:19|20)?\d{2}\b/g },
  { id: "location", label: "Possible ward, room or bed number", pattern: /\b(?:ward|room|bed)\s*(?:no\.?\s*)?[A-Z]?\d{1,4}[A-Z]?\b/gi },
  { id: "address", label: "Possible address", pattern: /\b(?:block|blk|street|road|avenue|lorong|lane|drive|crescent|jalan)\s+[A-Z0-9][A-Z0-9\s-]{2,30}\b/gi },
  { id: "name", label: "Possible personal name", pattern: /\b(?:Mr|Mrs|Ms|Mdm|Madam|Miss)\.?\s+[A-Z][a-z]{1,20}(?:\s+[A-Z][a-z]{1,20})?\b/g },
  { id: "age", label: "Possible exact age", pattern: /\b(?:age|aged)\s*[:\-]?\s*(?:1[01]\d|[1-9]?\d)\b/gi },
  { id: "record-id", label: "Possible record identifier", pattern: /\b(?:patient|hospital|registration|record|mrn)\s*(?:no\.?|number|id)?\s*[:#-]?\s*[A-Z0-9-]{5,}\b/gi },
];

export function findPossibleIdentifiers(text: string): IdentifierFinding[] {
  return checks.flatMap((check) => {
    const matches = Array.from(text.matchAll(check.pattern), (match) => match[0].trim());
    const uniqueMatches = Array.from(new Set(matches)).slice(0, 3);

    return uniqueMatches.length > 0
      ? [{ id: check.id, label: check.label, matches: uniqueMatches }]
      : [];
  });
}
