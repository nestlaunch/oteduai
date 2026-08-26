export type PrivacyRisk = "low" | "medium" | "high";

export type IdentifierFinding = {
  id: string;
  start: number;
  end: number;
  type: string;
  label: string;
  risk: PrivacyRisk;
  replacement: string;
};

export type PrivacyScanResult = {
  findings: IdentifierFinding[];
  highestRisk: PrivacyRisk | null;
  counts: Record<PrivacyRisk, number>;
};

export const PRIVACY_DETECTOR_VERSION = "sg-clinical-identifiers-v1";

type DetectionRule = {
  type: string;
  label: string;
  risk: PrivacyRisk;
  replacement: string;
  pattern: RegExp;
};

const rules: DetectionRule[] = [
  {
    type: "national-id",
    label: "NRIC or FIN",
    risk: "high",
    replacement: "[NRIC/FIN REMOVED]",
    pattern: /\b[STFGM]\d{7}[A-Z]\b/gi,
  },
  {
    type: "email",
    label: "Email address",
    risk: "high",
    replacement: "[EMAIL REMOVED]",
    pattern: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
  },
  {
    type: "phone",
    label: "Phone number",
    risk: "high",
    replacement: "[PHONE REMOVED]",
    pattern: /(?<!\d)(?:\+?65[\s-]?)?[3689]\d{3}[\s-]?\d{4}(?!\d)/g,
  },
  {
    type: "clinical-id",
    label: "Clinical identifier",
    risk: "high",
    replacement: "[CLINICAL ID REMOVED]",
    pattern: /\b(?:mrn|(?:case|encounter|registration|patient)\s*(?:number|no\.?|id))\s*[:#-]?\s*[A-Z0-9-]{4,}\b/gi,
  },
  {
    type: "date-of-birth",
    label: "Date of birth",
    risk: "high",
    replacement: "[DATE OF BIRTH REMOVED]",
    pattern: /\b(?:dob|date of birth)\s*[:=-]?\s*(?:\d{1,2}[\/.\-]\d{1,2}[\/.\-](?:\d{2}|\d{4})|\d{1,2}\s+[A-Za-z]{3,9}\s+\d{2,4})\b/gi,
  },
  {
    type: "patient-name",
    label: "Patient or client name",
    risk: "high",
    replacement: "[NAME REMOVED]",
    pattern: /\b(?:patient|client|resident|service user)\s+name\s*[:=-]\s*[A-Za-z][A-Za-z' -]{1,60}/gi,
  },
  {
    type: "unit-number",
    label: "Unit number",
    risk: "high",
    replacement: "[UNIT NUMBER REMOVED]",
    pattern: /(?<!\w)#\d{1,3}-\d{1,4}\b/g,
  },
  {
    type: "person-name",
    label: "Possible person name",
    risk: "medium",
    replacement: "[POSSIBLE NAME REMOVED]",
    pattern: /\b(?:Mr|Mrs|Ms|Mdm|Dr)\.?\s+[A-Z][A-Za-z'-]+(?:\s+[A-Z][A-Za-z'-]+){0,3}\b/g,
  },
  {
    type: "exact-date",
    label: "Exact date",
    risk: "medium",
    replacement: "[DATE REMOVED]",
    pattern: /\b(?:\d{1,2}[\/.\-]\d{1,2}[\/.\-](?:\d{2}|\d{4})|\d{1,2}\s+(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{2,4})\b/gi,
  },
  {
    type: "ward-bed",
    label: "Ward or bed location",
    risk: "medium",
    replacement: "[WARD/BED REMOVED]",
    pattern: /\b(?:ward|bed)\s*(?:number|no\.?|id)?\s*[:#-]?\s*(?=[A-Z0-9-]{1,8}\b)(?=[A-Z0-9-]*\d)[A-Z0-9-]+\b/gi,
  },
  {
    type: "postal-code",
    label: "Postal code",
    risk: "medium",
    replacement: "[POSTAL CODE REMOVED]",
    pattern: /\b(?:singapore|postal(?:\s+code)?)\s*[:#-]?\s*\d{6}\b/gi,
  },
  {
    type: "age",
    label: "Specific age",
    risk: "low",
    replacement: "[AGE REMOVED]",
    pattern: /\b(?:aged?\s*)?\d{1,3}\s*(?:years? old|y\/?o)\b/gi,
  },
  {
    type: "occupation",
    label: "Occupation detail",
    risk: "low",
    replacement: "[OCCUPATION REMOVED]",
    pattern: /\b(?:(?:works? as|employed as)\s*[:=-]?|occupation\s*[:=]\s*)[A-Za-z][A-Za-z /&-]{2,40}/gi,
  },
  {
    type: "location",
    label: "Location detail",
    risk: "low",
    replacement: "[LOCATION REMOVED]",
    pattern: /\b(?:lives?|stays?|resides?)\s+(?:at|in|near)\s+[A-Za-z0-9][A-Za-z0-9 '#,./-]{2,50}/gi,
  },
];

const riskWeight: Record<PrivacyRisk, number> = { low: 1, medium: 2, high: 3 };

export function scanIdentifiers(text: string): PrivacyScanResult {
  const candidates: IdentifierFinding[] = [];

  for (const rule of rules) {
    rule.pattern.lastIndex = 0;
    for (const match of text.matchAll(rule.pattern)) {
      if (match.index === undefined || !match[0]) continue;
      const start = match.index;
      const end = start + match[0].length;
      candidates.push({
        id: `${rule.type}-${start}-${end}`,
        start,
        end,
        type: rule.type,
        label: rule.label,
        risk: rule.risk,
        replacement: rule.replacement,
      });
    }
  }

  const findings = candidates
    .sort((left, right) => riskWeight[right.risk] - riskWeight[left.risk] || (right.end - right.start) - (left.end - left.start))
    .reduce<IdentifierFinding[]>((kept, candidate) => {
      const overlaps = kept.some((finding) => finding.start < candidate.end && candidate.start < finding.end);
      return overlaps ? kept : [...kept, candidate];
    }, [])
    .sort((left, right) => left.start - right.start);

  const counts = findings.reduce<Record<PrivacyRisk, number>>(
    (total, finding) => ({ ...total, [finding.risk]: total[finding.risk] + 1 }),
    { low: 0, medium: 0, high: 0 },
  );
  const highestRisk = counts.high ? "high" : counts.medium ? "medium" : counts.low ? "low" : null;

  return { findings, highestRisk, counts };
}

export function redactIdentifiers(text: string, findings = scanIdentifiers(text).findings) {
  return [...findings]
    .sort((left, right) => right.start - left.start)
    .reduce((redacted, finding) =>
      `${redacted.slice(0, finding.start)}${finding.replacement}${redacted.slice(finding.end)}`,
    text);
}
