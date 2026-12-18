#!/usr/bin/env python3
"""
Build the editable Word version of the CivicPulse report.

Reads docs/CivicPulse_Project_Report.md (the single source of truth, same as
the HTML/PDF builder) and writes docs/CivicPulse_Project_Report.docx with the
diagrams embedded as images. Edit the Markdown, then re-run this script;
do not edit the .docx and the .md separately or they will drift apart.

Needs:  pip install python-docx cairosvg
Run:    python3 docs/scripts/build_report_docx.py
"""

import re
import tempfile
from pathlib import Path

import cairosvg
from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
from docx.shared import Inches, Pt, RGBColor

DOCS = Path(__file__).resolve().parent.parent
MD_PATH = DOCS / "CivicPulse_Project_Report.md"
DOCX_PATH = DOCS / "CivicPulse_Project_Report.docx"
TEAL = "0F766E"
INK = RGBColor(0x1E, 0x29, 0x3B)


def add_inline(paragraph, text):
    """Add text with **bold**, `code`, and [link](url) -> link text."""
    text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", text)
    for part in re.split(r"(\*\*[^*]+\*\*|`[^`]+`)", text):
        if not part:
            continue
        if part.startswith("**") and part.endswith("**"):
            run = paragraph.add_run(part[2:-2])
            run.bold = True
        elif part.startswith("`") and part.endswith("`"):
            run = paragraph.add_run(part[1:-1])
            run.font.name = "Consolas"
            run.font.size = Pt(10)
        else:
            paragraph.add_run(part)


def shade_cell(cell, colour):
    shading = OxmlElement("w:shd")
    shading.set(qn("w:fill"), colour)
    cell._tc.get_or_add_tcPr().append(shading)


def add_table(doc, rows):
    table = doc.add_table(rows=0, cols=len(rows[0]))
    table.style = "Table Grid"
    for r, row in enumerate(rows):
        cells = table.add_row().cells
        for c, value in enumerate(row):
            cell = cells[c]
            cell.text = ""
            paragraph = cell.paragraphs[0]
            add_inline(paragraph, value.strip())
            for run in paragraph.runs:
                run.font.size = Pt(9)
                if r == 0:
                    run.bold = True
                    run.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
            if r == 0:
                shade_cell(cell, TEAL)
    doc.add_paragraph()


def add_page_number_footer(doc):
    footer = doc.sections[0].footer
    paragraph = footer.paragraphs[0]
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = paragraph.add_run("CivicPulse — Software Engineering Project Report  ·  Page ")
    run.font.size = Pt(8)
    field = OxmlElement("w:fldSimple")
    field.set(qn("w:instr"), "PAGE")
    paragraph._p.append(field)


def main():
    lines = MD_PATH.read_text(encoding="utf-8").splitlines()
    doc = Document()
    for section in doc.sections:
        section.top_margin = Inches(0.7)
        section.bottom_margin = Inches(0.7)
        section.left_margin = Inches(0.8)
        section.right_margin = Inches(0.8)
    style = doc.styles["Normal"]
    style.font.name = "Calibri"
    style.font.size = Pt(11)
    style.font.color.rgb = INK
    add_page_number_footer(doc)

    tmp = Path(tempfile.mkdtemp(prefix="civicpulse-diagrams-"))
    i = 0
    first_heading = True
    subtitle_done = False
    while i < len(lines):
        line = lines[i].rstrip()
        stripped = line.strip()
        i += 1
        if not stripped or stripped == "---":
            continue
        # table block
        if stripped.startswith("|"):
            rows = []
            while stripped.startswith("|"):
                cells = [c for c in stripped.strip("|").split("|")]
                if not all(re.fullmatch(r"[\s:-]+", c) for c in cells):
                    rows.append(cells)
                if i >= len(lines):
                    break
                stripped = lines[i].strip()
                i += 1
            if rows:
                add_table(doc, rows)
            continue
        # image (diagram)
        image = re.fullmatch(r"!\[([^\]]*)\]\(([^)]+)\)", stripped)
        if image:
            alt, rel = image.groups()
            svg_path = DOCS / rel
            png_path = tmp / (svg_path.stem + ".png")
            cairosvg.svg2png(url=str(svg_path), write_to=str(png_path),
                             output_width=1600, background_color="white")
            paragraph = doc.add_paragraph()
            paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
            paragraph.add_run().add_picture(str(png_path), width=Inches(6.3))
            caption = doc.add_paragraph()
            caption.alignment = WD_ALIGN_PARAGRAPH.CENTER
            run = caption.add_run(alt)
            run.italic = True
            run.font.size = Pt(9)
            continue
        # headings
        heading = re.match(r"(#{1,4})\s+(.*)", stripped)
        if heading:
            level = len(heading.group(1))
            title = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", heading.group(2))
            if level == 1 and first_heading:
                for _ in range(6):
                    doc.add_paragraph()
                paragraph = doc.add_paragraph()
                paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
                run = paragraph.add_run(title)
                run.bold = True
                run.font.size = Pt(26)
                run.font.color.rgb = RGBColor(0x10, 0x37, 0x5C)
                first_heading = False
            elif level == 3 and not subtitle_done:
                paragraph = doc.add_paragraph()
                paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
                run = paragraph.add_run(title)
                run.font.size = Pt(14)
                run.font.color.rgb = RGBColor(0x0F, 0x76, 0x6E)
                subtitle_done = True
            elif level == 2 and title == "Title Page":
                doc.add_heading(title, level=1)
            elif level == 2 and re.match(
                    r"(Chapter|Appendix|Table of Contents|List of Figures)",
                    title):
                doc.add_page_break()
                doc.add_heading(title, level=1)
            else:
                doc.add_heading(title, level=min(level, 3))
            continue
        # lists
        bullet = re.match(r"\s*[-*]\s+(.*)", line)
        numbered = re.match(r"\s*\d+\.\s+(.*)", line)
        if bullet or numbered:
            paragraph = doc.add_paragraph(
                style="List Bullet" if bullet else "List Number")
            add_inline(paragraph, (bullet or numbered).group(1))
            continue
        # plain paragraph (join wrapped lines)
        text = stripped
        while i < len(lines) and lines[i].strip() and not re.match(
                r"\s*(#|\||!\[|[-*]\s|\d+\.\s|---)", lines[i]):
            text += " " + lines[i].strip()
            i += 1
        paragraph = doc.add_paragraph()
        add_inline(paragraph, text)

    doc.save(DOCX_PATH)
    print(f"Wrote {DOCX_PATH.name} ({DOCX_PATH.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
