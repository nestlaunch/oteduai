import type { EpaDefinition } from "@/lib/case-workspace";

type PdfReview = {
  studentLevel: string;
  ceLevel: string;
  studentFeedback: string;
  ceFeedback: string;
  assessmentMethods: string[];
  methodRatings: Record<string, string>;
};

export type EpaPdfRecord = {
  code: string;
  cpeBlock: string;
  occurredOn: string;
  caseCategory: string;
  note: string;
  epaIds: string[];
  epaReviews: Record<string, PdfReview>;
  ceSignatureData?: string;
  ceSignedAt?: string;
  educatorName?: string;
  studentName?: string;
};

export async function exportEpaPdf(record: EpaPdfRecord, definitions: EpaDefinition[]) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const left = 18;
  const width = 174;
  const bottom = 276;
  let y = 20;

  const ensure = (height: number) => {
    if (y + height <= bottom) return;
    pdf.addPage();
    y = 20;
  };
  const text = (value: string, size = 10, gap = 5) => {
    pdf.setFontSize(size);
    pdf.setTextColor(45, 57, 52);
    const lines = pdf.splitTextToSize(value || "-", width) as string[];
    ensure(lines.length * gap + 2);
    pdf.text(lines, left, y);
    y += lines.length * gap + 2;
  };
  const label = (value: string) => {
    ensure(8);
    pdf.setFontSize(8);
    pdf.setTextColor(22, 116, 92);
    pdf.text(value.toUpperCase(), left, y);
    y += 5;
  };

  pdf.setFillColor(22, 116, 92);
  pdf.rect(0, 0, 210, 9, "F");
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(19);
  pdf.setTextColor(29, 41, 36);
  pdf.text("EPA formative encounter record", left, y);
  y += 10;
  pdf.setFont("helvetica", "normal");
  text(`${record.cpeBlock} | ${record.code} | ${record.occurredOn}`, 10, 5);
  text(`Student: ${record.studentName || "Not recorded"}    Clinical educator: ${record.educatorName || "Not recorded"}`, 9, 4.5);
  text(`Case type: ${record.caseCategory === "not-set" ? "Not recorded" : record.caseCategory}`, 9, 4.5);
  if (record.note) { label("De-identified encounter note"); text(record.note); }

  for (const definition of definitions.filter((item) => record.epaIds.includes(item.id))) {
    const review = record.epaReviews[definition.id];
    ensure(30);
    y += 3;
    pdf.setDrawColor(211, 222, 217);
    pdf.line(left, y, left + width, y);
    y += 7;
    pdf.setFont("helvetica", "bold");
    text(`${definition.code}: ${definition.title}`, 12, 5);
    pdf.setFont("helvetica", "normal");
    label("Assessment methods and reviewed ratings");
    for (const method of review?.assessmentMethods ?? []) text(`${method}: ${review?.methodRatings?.[method] || review?.studentLevel || "Not recorded"}`, 9, 4.5);
    if (!review?.assessmentMethods.length) text("Not recorded", 9, 4.5);
    if (review?.studentFeedback) { label("Student reflection"); text(review.studentFeedback, 9, 4.5); }
    if (review?.ceFeedback) { label("Clinical educator feedback"); text(review.ceFeedback, 9, 4.5); }
  }

  if (record.ceSignatureData && record.ceSignedAt) {
    ensure(43);
    y += 5;
    label("Clinical educator approval");
    pdf.addImage(record.ceSignatureData, "PNG", left, y, 58, 24, undefined, "FAST");
    y += 28;
    text(`Signed by ${record.educatorName || "linked clinical educator"} on ${new Date(record.ceSignedAt).toLocaleString("en-SG")}.`, 9, 4.5);
  }

  ensure(18);
  y += 5;
  pdf.setDrawColor(211, 222, 217);
  pdf.line(left, y, left + width, y);
  y += 6;
  pdf.setFontSize(8);
  pdf.setTextColor(104, 115, 109);
  const boundary = pdf.splitTextToSize("This is an encounter-specific formative record. Halfway and final summative entrustment decisions remain with the clinical educator and use multiple sources.", width) as string[];
  pdf.text(boundary, left, y);

  const pages = pdf.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    pdf.setPage(page);
    pdf.setFontSize(8);
    pdf.setTextColor(130, 140, 135);
    pdf.text(`Therapy Learning Companion (TLC) | Page ${page} of ${pages}`, 192, 290, { align: "right" });
  }
  pdf.save(`${record.code}-EPA-record.pdf`);
}
