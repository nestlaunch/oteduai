"""Convert the supplied DOCX manuals into readable, static PDF assets.

This is a publishing fallback for environments without LibreOffice. It preserves
document order, headings, paragraphs, tables, and inline images, but intentionally
does not alter the source DOCX files.
"""

from __future__ import annotations

import io
from pathlib import Path

from docx import Document
from docx.document import Document as DocumentType
from docx.oxml.table import CT_Tbl
from docx.oxml.text.paragraph import CT_P
from docx.table import Table as DocxTable
from docx.text.paragraph import Paragraph as DocxParagraph
from PIL import Image as PillowImage
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.platypus import (
    Image,
    PageBreak,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)
from xml.sax.saxutils import escape


ROOT = Path(__file__).resolve().parents[1]
INPUT = ROOT / "tmp" / "manual-conversion"
OUTPUT = ROOT / "public" / "manuals"

MANUALS = {
    "Culinary Manual.docx": "culinary-programme-manual.pdf",
    "FB Assessment Instructions_Therapist version.docx": "food-beverage-assessment-manual.pdf",
    "NEW VdTMoCA Retail VT Assessment Instructions_Therapist version.docx": "retail-assessment-manual.pdf",
    "VdTMoCA Receptionist Assessment Instructions_Therapist version.docx": "receptionist-assessment-manual.pdf",
}


def blocks(document: DocumentType):
    for child in document.element.body.iterchildren():
        if isinstance(child, CT_P):
            yield DocxParagraph(child, document)
        elif isinstance(child, CT_Tbl):
            yield DocxTable(child, document)


def inline_images(paragraph: DocxParagraph, document: DocumentType):
    for run in paragraph.runs:
        for blip in run._r.xpath(".//*[local-name()='blip']"):
            relationship_id = blip.get(
                "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}embed"
            )
            if not relationship_id:
                continue
            part = document.part.related_parts.get(relationship_id)
            if part is not None and hasattr(part, "blob"):
                yield part.blob


def image_flowable(blob: bytes, max_width: float, max_height: float):
    with PillowImage.open(io.BytesIO(blob)) as picture:
        width, height = picture.size
    scale = min(max_width / width, max_height / height, 1)
    return Image(io.BytesIO(blob), width=width * scale, height=height * scale)


def safe_paragraph(text: str, style: ParagraphStyle):
    lines = [escape(line) for line in text.splitlines()]
    return Paragraph("<br/>".join(lines), style)


def convert(source: Path, destination: Path):
    document = Document(source)
    styles = getSampleStyleSheet()
    body = ParagraphStyle(
        "ManualBody",
        parent=styles["BodyText"],
        fontName="Helvetica",
        fontSize=9.2,
        leading=12.5,
        textColor=colors.HexColor("#18231f"),
        spaceAfter=5,
    )
    heading_styles = {
        "Title": ParagraphStyle(
            "ManualTitle",
            parent=styles["Title"],
            fontName="Helvetica-Bold",
            fontSize=22,
            leading=27,
            textColor=colors.HexColor("#166f58"),
            alignment=TA_CENTER,
            spaceAfter=14,
        ),
        "Heading 1": ParagraphStyle(
            "ManualHeading1",
            parent=styles["Heading1"],
            fontName="Helvetica-Bold",
            fontSize=16,
            leading=20,
            textColor=colors.HexColor("#166f58"),
            spaceBefore=10,
            spaceAfter=7,
        ),
        "Heading 2": ParagraphStyle(
            "ManualHeading2",
            parent=styles["Heading2"],
            fontName="Helvetica-Bold",
            fontSize=12,
            leading=15,
            textColor=colors.HexColor("#244d40"),
            spaceBefore=8,
            spaceAfter=5,
        ),
        "Heading 3": ParagraphStyle(
            "ManualHeading3",
            parent=styles["Heading3"],
            fontName="Helvetica-Bold",
            fontSize=10,
            leading=13,
            textColor=colors.HexColor("#385e52"),
            spaceBefore=6,
            spaceAfter=4,
        ),
    }
    destination.parent.mkdir(parents=True, exist_ok=True)
    pdf = SimpleDocTemplate(
        str(destination),
        pagesize=A4,
        leftMargin=18 * mm,
        rightMargin=18 * mm,
        topMargin=17 * mm,
        bottomMargin=17 * mm,
        title=source.stem,
        author="IMH OT learning resource",
    )
    available_width = A4[0] - pdf.leftMargin - pdf.rightMargin
    available_height = A4[1] - pdf.topMargin - pdf.bottomMargin
    story = []

    for block in blocks(document):
        if isinstance(block, DocxParagraph):
            text = block.text.strip()
            style_name = block.style.name if block.style else ""
            style = heading_styles.get(style_name, body)
            if text:
                story.append(safe_paragraph(text, style))
            for blob in inline_images(block, document):
                try:
                    story.extend(
                        [
                            Spacer(1, 4),
                            image_flowable(blob, available_width, available_height * 0.72),
                            Spacer(1, 7),
                        ]
                    )
                except Exception:
                    story.append(
                        Paragraph(
                            "<i>[An embedded image could not be rendered.]</i>", body
                        )
                    )
            if any(
                element.get(
                    "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}type"
                )
                == "page"
                for element in block._p.xpath(".//*[local-name()='br']")
            ):
                story.append(PageBreak())
        else:
            rows = []
            for row in block.rows:
                rows.append(
                    [
                        safe_paragraph(cell.text.strip() or " ", body)
                        for cell in row.cells
                    ]
                )
            if not rows:
                continue
            column_count = max(len(row) for row in rows)
            for row in rows:
                row.extend([Paragraph(" ", body)] * (column_count - len(row)))
            table = Table(
                rows,
                colWidths=[available_width / column_count] * column_count,
                repeatRows=1,
                hAlign="LEFT",
            )
            table.setStyle(
                TableStyle(
                    [
                        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#dcece5")),
                        ("TEXTCOLOR", (0, 0), (-1, 0), colors.HexColor("#173d31")),
                        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                        ("VALIGN", (0, 0), (-1, -1), "TOP"),
                        ("GRID", (0, 0), (-1, -1), 0.35, colors.HexColor("#aebdb7")),
                        ("LEFTPADDING", (0, 0), (-1, -1), 5),
                        ("RIGHTPADDING", (0, 0), (-1, -1), 5),
                        ("TOPPADDING", (0, 0), (-1, -1), 5),
                        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
                    ]
                )
            )
            story.extend([Spacer(1, 5), table, Spacer(1, 8)])

    pdf.build(story)


if __name__ == "__main__":
    for source_name, output_name in MANUALS.items():
        convert(INPUT / source_name, OUTPUT / output_name)
        print(output_name)
