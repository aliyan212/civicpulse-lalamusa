#!/usr/bin/env python3
"""
Build the editable Word version of the CivicPulse report.

The Markdown report is the single source of truth. This script mirrors the
PDF layout as closely as Word allows: the same navy/teal cover and headings,
compact tables, bordered figures, headers/footers, and flowing chapters
(no forced page break before every chapter, which wasted half-pages).

Needs:  pip install python-docx cairosvg
Run:    python3 docs/scripts/build_report_docx.py
"""

import re
import tempfile
from pathlib import Path

import cairosvg
from docx import Document
from docx.enum.table import (WD_CELL_VERTICAL_ALIGNMENT,
                             WD_ROW_HEIGHT_RULE, WD_TABLE_ALIGNMENT)
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_TAB_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Inches, Pt, RGBColor

DOCS = Path(__file__).resolve().parent.parent
MD_PATH = DOCS / "CivicPulse_Project_Report.md"
DOCX_PATH = DOCS / "CivicPulse_Project_Report.docx"

NAVY = "10375C"
NAVY_DARK = "0F2942"
TEAL = "0D7490"
SKY = "38BDF8"
INK = RGBColor(0x1E, 0x29, 0x3B)
GREY = RGBColor(0x64, 0x74, 0x8B)
LIGHT_GREY = "F8FAFC"
BORDER_GREY = "CBD5E1"
TEXT_WIDTH = 7.17  # A4 with 0.55in margins on both sides

# Same targeted figure widths as the PDF builder.
FIGURE_WIDTH_PCT = {
    "fig-6-2-seq-report-submit.svg": 84,
    "fig-6-3-seq-dispatch-confirm.svg": 78,
    "fig-7-1-architecture-3tier.svg": 86,
    "fig-7-2-er-diagram.svg": 80,
}

# Column widths (inches) for the report's recurring table shapes.
COLUMN_WIDTHS = {
    ("Figure", "Title", "File"): [1.12, 3.35, 2.70],
    ("ID", "Requirement"): [0.92, 6.25],
    ("Item", "Details"): [1.35, 5.82],
    ("User", "What they can do"): [1.55, 5.62],
    ("Who", "Sends to CivicPulse", "Receives from CivicPulse"): [1.35, 2.92, 2.90],
    ("Process", "What it does", "Data stores it uses"): [1.78, 3.24, 2.15],
    ("Record (table)", "What it stores"): [1.85, 5.32],
    ("Table", "Important columns"): [1.62, 5.55],
    ("Method", "Endpoint", "Who can use it", "Purpose"): [0.78, 2.18, 1.42, 2.79],
    ("ID", "Test", "Covers", "Result"): [0.72, 3.65, 1.85, 0.95],
    ("Role", "Name", "Email", "Password", "Try this"): [1.12, 1.12, 1.95, 1.08, 1.90],
    ("Level", "What it checks"): [1.55, 5.62],
}


def set_cell_shading(cell, colour):
    shading = OxmlElement("w:shd")
    shading.set(qn("w:val"), "clear")
    shading.set(qn("w:fill"), colour)
    cell._tc.get_or_add_tcPr().append(shading)


def set_cell_margins(cell, top=45, bottom=45, left=85, right=85):
    tc_pr = cell._tc.get_or_add_tcPr()
    margins = OxmlElement("w:tcMar")
    for edge, value in (("top", top), ("bottom", bottom),
                        ("left", left), ("right", right)):
        node = OxmlElement(f"w:{edge}")
        node.set(qn("w:w"), str(value))
        node.set(qn("w:type"), "dxa")
        margins.append(node)
    tc_pr.append(margins)


def set_table_borders(table, colour=BORDER_GREY, size="5"):
    tbl_pr = table._tbl.tblPr
    borders = OxmlElement("w:tblBorders")
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        node = OxmlElement(f"w:{edge}")
        node.set(qn("w:val"), "single")
        node.set(qn("w:sz"), size)
        node.set(qn("w:space"), "0")
        node.set(qn("w:color"), colour)
        borders.append(node)
    tbl_pr.append(borders)


def set_table_widths(table, widths):
    table.autofit = False
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl_pr = table._tbl.tblPr
    tbl_w = OxmlElement("w:tblW")
    tbl_w.set(qn("w:w"), str(int(sum(widths) * 1440)))
    tbl_w.set(qn("w:type"), "dxa")
    tbl_pr.append(tbl_w)
    grid = table._tbl.find(qn("w:tblGrid"))
    if grid is not None:
        for node, width in zip(grid.findall(qn("w:gridCol")), widths):
            node.set(qn("w:w"), str(int(width * 1440)))
    for row in table.rows:
        for cell, width in zip(row.cells, widths):
            cell.width = Inches(width)


def repeat_header(row):
    tr_pr = row._tr.get_or_add_trPr()
    node = OxmlElement("w:tblHeader")
    node.set(qn("w:val"), "true")
    tr_pr.append(node)


def keep_row_together(row):
    tr_pr = row._tr.get_or_add_trPr()
    tr_pr.append(OxmlElement("w:cantSplit"))


def paragraph_border(paragraph, edge="bottom", colour=TEAL, size="14", space="4"):
    p_pr = paragraph._p.get_or_add_pPr()
    borders = p_pr.find(qn("w:pBdr"))
    if borders is None:
        borders = OxmlElement("w:pBdr")
        p_pr.append(borders)
    node = OxmlElement(f"w:{edge}")
    node.set(qn("w:val"), "single")
    node.set(qn("w:sz"), size)
    node.set(qn("w:space"), space)
    node.set(qn("w:color"), colour)
    borders.append(node)


def run_shading(run, colour="F1F5F9"):
    r_pr = run._r.get_or_add_rPr()
    shading = OxmlElement("w:shd")
    shading.set(qn("w:val"), "clear")
    shading.set(qn("w:fill"), colour)
    r_pr.append(shading)


def add_inline(paragraph, text, size=9.3, colour=INK, bold_all=False):
    """Add **bold**, *italic*, `code`, and [link](url) as styled runs."""
    text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", text)
    text = text.replace("<br>", " ")
    pattern = r"(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)"
    for part in re.split(pattern, text):
        if not part:
            continue
        bold = bold_all
        italic = False
        code = False
        if part.startswith("**") and part.endswith("**"):
            part, bold = part[2:-2], True
        elif part.startswith("*") and part.endswith("*") and len(part) > 2:
            part, italic = part[1:-1], True
        elif part.startswith("`") and part.endswith("`"):
            part, code = part[1:-1], True
        run = paragraph.add_run(part)
        run.bold = bold
        run.italic = italic
        run.font.size = Pt(size - 0.7 if code else size)
        run.font.color.rgb = colour
        if code:
            run.font.name = "Consolas"
            run_shading(run)


def format_paragraph(paragraph, before=0, after=4, line=1.07,
                     keep_next=False, alignment=None):
    fmt = paragraph.paragraph_format
    fmt.space_before = Pt(before)
    fmt.space_after = Pt(after)
    fmt.line_spacing = line
    fmt.widow_control = True
    fmt.keep_with_next = keep_next
    if alignment is not None:
        paragraph.alignment = alignment
    return paragraph


def add_field(paragraph, instruction):
    run = paragraph.add_run()
    begin = OxmlElement("w:fldChar")
    begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = f" {instruction} "
    end = OxmlElement("w:fldChar")
    end.set(qn("w:fldCharType"), "end")
    run._r.append(begin)
    run._r.append(instr)
    run._r.append(end)
    return run


def configure_document(doc):
    section = doc.sections[0]
    section.page_width = Inches(8.27)
    section.page_height = Inches(11.69)
    section.top_margin = Inches(0.48)
    section.bottom_margin = Inches(0.48)
    section.left_margin = Inches(0.55)
    section.right_margin = Inches(0.55)
    section.header_distance = Inches(0.20)
    section.footer_distance = Inches(0.20)
    section.different_first_page_header_footer = True

    normal = doc.styles["Normal"]
    normal.font.name = "Calibri"
    normal.font.size = Pt(9.3)
    normal.font.color.rgb = INK
    normal.paragraph_format.space_after = Pt(4)
    normal.paragraph_format.line_spacing = 1.07
    normal.paragraph_format.widow_control = True

    heading_specs = {
        "Heading 1": (15, NAVY_DARK, 12, 6),
        "Heading 2": (11.2, NAVY_DARK, 10, 4),
        "Heading 3": (9.8, TEAL, 8, 3),
    }
    for name, (size, colour, before, after) in heading_specs.items():
        style = doc.styles[name]
        style.font.name = "Calibri"
        style.font.size = Pt(size)
        style.font.bold = True
        style.font.color.rgb = RGBColor.from_string(colour)
        style.paragraph_format.space_before = Pt(before)
        style.paragraph_format.space_after = Pt(after)
        style.paragraph_format.keep_with_next = True
        style.paragraph_format.widow_control = True
        style.paragraph_format.line_spacing = 1.05

    for name in ("List Bullet", "List Number"):
        style = doc.styles[name]
        style.font.name = "Calibri"
        style.font.size = Pt(9.3)
        style.font.color.rgb = INK
        style.paragraph_format.space_after = Pt(2)
        style.paragraph_format.line_spacing = 1.07
        style.paragraph_format.left_indent = Inches(0.28)
        style.paragraph_format.first_line_indent = Inches(-0.16)

    def header_footer_table(part, left_text, right_builder):
        # A borderless table aligns left/right text reliably in both Word
        # and LibreOffice; tab stops render inconsistently between them.
        table = part.add_table(rows=1, cols=2, width=Inches(TEXT_WIDTH))
        set_table_borders(table, colour="FFFFFF", size="0")
        set_table_widths(table, [4.85, 2.32])
        for cell in table.rows[0].cells:
            set_cell_margins(cell, top=0, bottom=0, left=0, right=0)
        left = table.cell(0, 0).paragraphs[0]
        run = left.add_run(left_text)
        run.font.name = "Calibri"
        run.font.size = Pt(7.5)
        run.font.color.rgb = GREY
        format_paragraph(left, after=0, line=1.0)
        right = table.cell(0, 1).paragraphs[0]
        right.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        right_builder(right)
        format_paragraph(right, after=0, line=1.0)
        return table

    def header_right(paragraph):
        run = paragraph.add_run("Software Engineering Project Report")
        run.font.name = "Calibri"
        run.font.size = Pt(7.5)
        run.font.color.rgb = GREY

    def footer_right(paragraph):
        run = paragraph.add_run("Page ")
        run.font.name = "Calibri"
        run.font.size = Pt(7.5)
        run.font.color.rgb = GREY
        for instruction, suffix in (("PAGE", " of "), ("NUMPAGES", "")):
            field_run = add_field(paragraph, instruction)
            field_run.font.name = "Calibri"
            field_run.font.size = Pt(7.5)
            field_run.font.color.rgb = GREY
            if suffix:
                run = paragraph.add_run(suffix)
                run.font.name = "Calibri"
                run.font.size = Pt(7.5)
                run.font.color.rgb = GREY

    header_footer_table(
        section.header,
        "CivicPulse — Civic Utility & Road Hazard Dispatch Tracker",
        header_right)
    header_footer_table(
        section.footer,
        "Requirements · Diagrams · Architecture · Testing",
        footer_right)


def extract_title_rows(lines):
    rows = {}
    in_title = False
    for line in lines:
        if line.strip() == "## Title Page":
            in_title = True
            continue
        if in_title and line.strip() == "## Table of Contents":
            break
        if in_title and line.strip().startswith("|"):
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            if len(cells) == 2 and cells[0] not in ("Field", "---"):
                rows[re.sub(r"\*\*", "", cells[0])] = cells[1]
    return rows


def add_cover(doc, rows):
    panel = doc.add_table(rows=1, cols=1)
    set_table_borders(panel, colour=NAVY, size="0")
    set_table_widths(panel, [TEXT_WIDTH])
    cell = panel.cell(0, 0)
    set_cell_shading(cell, NAVY)
    set_cell_margins(cell, top=520, bottom=520, left=620, right=620)
    cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
    panel.rows[0].height = Inches(6.15)
    panel.rows[0].height_rule = WD_ROW_HEIGHT_RULE.EXACTLY

    badge = cell.paragraphs[0]
    run = badge.add_run("SOFTWARE ENGINEERING PROJECT REPORT")
    run.bold = True
    run.font.name = "Calibri"
    run.font.size = Pt(8.5)
    run.font.color.rgb = RGBColor(0xBA, 0xE6, 0xFD)
    format_paragraph(badge, after=24)

    title = cell.add_paragraph()
    run = title.add_run("CivicPulse")
    run.bold = True
    run.font.name = "Calibri"
    run.font.size = Pt(34)
    run.font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)
    format_paragraph(title, after=4, line=1.0)

    subtitle = cell.add_paragraph()
    run = subtitle.add_run("Civic Utility & Road Hazard Dispatch Tracker")
    run.font.name = "Calibri"
    run.font.size = Pt(15)
    run.font.color.rgb = RGBColor(0xCB, 0xD5, 0xE1)
    format_paragraph(subtitle, after=16, line=1.12)

    rule = cell.add_paragraph()
    run = rule.add_run("━" * 12)
    run.font.size = Pt(10)
    run.font.color.rgb = RGBColor.from_string(SKY)
    format_paragraph(rule, after=14, line=1.0)

    summary = cell.add_paragraph()
    run = summary.add_run(
        "Requirements, simple diagrams, how the system is built, and how it "
        "was tested. Citizens report local problems, crews repair them with "
        "photo proof, and citizens confirm the result.")
    run.font.name = "Calibri"
    run.font.size = Pt(10.5)
    run.font.color.rgb = RGBColor(0xE2, 0xE8, 0xF0)
    format_paragraph(summary, after=0, line=1.22)

    spacer = doc.add_paragraph()
    format_paragraph(spacer, after=2, line=0.6)
    spacer.add_run("").font.size = Pt(4)

    heading = doc.add_paragraph()
    run = heading.add_run("SUBMISSION DETAILS")
    run.bold = True
    run.font.name = "Calibri"
    run.font.size = Pt(9)
    run.font.color.rgb = RGBColor.from_string(TEAL)
    format_paragraph(heading, after=5, keep_next=True)
    paragraph_border(heading, colour=BORDER_GREY, size="6")

    details = [
        ("Project Name", "**CivicPulse — Civic Utility & Road Hazard Dispatch Tracker**"),
        ("Prepared By", rows.get("Prepared by", "`[Your Name / Group Members]`")),
        ("Student ID / Roll No.", rows.get("Student ID / Roll No.", "`[Student ID / Roll Number]`")),
        ("Course Title & Code", rows.get("Course", "`[Course Name & Code]`")),
        ("Instructor", rows.get("Instructor", "`[Instructor Name]`")),
        ("Department & Institution", rows.get("Department & Institution", "`[Department, University]`")),
        ("Submission Date", rows.get("Submission date", "`[Submission Date]`")),
        ("Built With", "React 19 + Vite · Node.js + Express 4 · SQLite locally / PostgreSQL online"),
    ]
    table = doc.add_table(rows=0, cols=2)
    set_table_borders(table, colour="E2E8F0", size="4")
    for label, value in details:
        cells = table.add_row().cells
        for cell in cells:
            set_cell_margins(cell, top=55, bottom=55, left=110, right=110)
            cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.CENTER
        label_p = cells[0].paragraphs[0]
        run = label_p.add_run(label)
        run.bold = True
        run.font.name = "Calibri"
        run.font.size = Pt(8.8)
        run.font.color.rgb = RGBColor(0x33, 0x41, 0x55)
        format_paragraph(label_p, after=0, line=1.05)
        value_p = cells[1].paragraphs[0]
        add_inline(value_p, value, size=8.8)
        format_paragraph(value_p, after=0, line=1.05)
    set_table_widths(table, [2.15, 5.02])

    note = doc.add_paragraph()
    note.paragraph_format.tab_stops.add_tab_stop(
        Inches(TEXT_WIDTH), WD_TAB_ALIGNMENT.RIGHT)
    run = note.add_run(
        "Part A: requirements and design · Part B: working web app\t"
        "11 diagrams · 7 database tables · 32 API endpoints")
    run.font.name = "Calibri"
    run.font.size = Pt(7.8)
    run.font.color.rgb = GREY
    format_paragraph(note, before=7, after=0)

    doc.add_page_break()


def column_widths(rows):
    headers = tuple(re.sub(r"[*`]", "", c.strip()) for c in rows[0])
    if headers in COLUMN_WIDTHS:
        return COLUMN_WIDTHS[headers]
    weights = []
    for col in range(len(rows[0])):
        lengths = [len(re.sub(r"[*`\[\]()]", "", row[col])) for row in rows]
        weights.append(max(4.0, min(42.0, (sum(lengths) / len(lengths)) ** 0.72
                                     + max(lengths) ** 0.35)))
    total = sum(weights)
    return [TEXT_WIDTH * weight / total for weight in weights]


def add_table(doc, rows):
    cols = len(rows[0])
    font_size = 7.6 if cols >= 5 else 7.9 if cols == 4 else 8.2
    table = doc.add_table(rows=0, cols=cols)
    set_table_borders(table)
    for r, row in enumerate(rows):
        cells = table.add_row().cells
        if r == 0:
            repeat_header(table.rows[0])
        for c, value in enumerate(row):
            cell = cells[c]
            set_cell_margins(cell, top=38, bottom=38, left=80, right=80)
            cell.vertical_alignment = WD_CELL_VERTICAL_ALIGNMENT.TOP
            if r == 0:
                set_cell_shading(cell, NAVY_DARK)
            elif r % 2 == 0:
                set_cell_shading(cell, LIGHT_GREY)
            paragraph = cell.paragraphs[0]
            add_inline(
                paragraph,
                value.strip(),
                size=font_size,
                colour=RGBColor(0xFF, 0xFF, 0xFF) if r == 0 else INK,
                bold_all=(r == 0),
            )
            format_paragraph(paragraph, after=0, line=1.04)
    set_table_widths(table, column_widths(rows))
    spacer = doc.add_paragraph()
    format_paragraph(spacer, after=1, line=0.55)
    spacer.add_run("").font.size = Pt(3)


def figure_width(svg_path):
    if svg_path.name in FIGURE_WIDTH_PCT:
        return TEXT_WIDTH * FIGURE_WIDTH_PCT[svg_path.name] / 100
    match = re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"',
                      svg_path.read_text(encoding="utf-8"))
    if not match:
        return TEXT_WIDTH
    ratio = float(match.group(2)) / float(match.group(1))
    if ratio > 0.80:
        return TEXT_WIDTH * 0.82
    if ratio > 0.70:
        return TEXT_WIDTH * 0.88
    if ratio > 0.60:
        return TEXT_WIDTH * 0.94
    return TEXT_WIDTH


def add_figure(doc, alt, rel_path, tmp):
    svg_path = DOCS / rel_path
    png_path = tmp / (svg_path.stem + ".png")
    cairosvg.svg2png(url=str(svg_path), write_to=str(png_path),
                     output_width=1800, background_color="white")

    table = doc.add_table(rows=1, cols=1)
    set_table_borders(table)
    set_table_widths(table, [TEXT_WIDTH])
    keep_row_together(table.rows[0])
    cell = table.cell(0, 0)
    set_cell_margins(cell, top=75, bottom=65, left=90, right=90)

    picture_p = cell.paragraphs[0]
    picture_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    picture_p.add_run().add_picture(
        str(png_path), width=Inches(figure_width(svg_path) - 0.14))
    format_paragraph(picture_p, after=3, line=1.0)

    caption = cell.add_paragraph()
    caption.alignment = WD_ALIGN_PARAGRAPH.CENTER
    add_inline(caption, alt, size=8.3, colour=RGBColor(0x47, 0x55, 0x69),
               bold_all=True)
    format_paragraph(caption, before=2, after=0, line=1.04)
    paragraph_border(caption, edge="top", colour="E2E8F0", size="5", space="4")

    spacer = doc.add_paragraph()
    format_paragraph(spacer, after=1, line=0.55)
    spacer.add_run("").font.size = Pt(3)


def add_heading(doc, level, title):
    # Markdown H2 chapters become Word Heading 1, H3 -> Heading 2, H4 -> 3.
    word_level = {2: 1, 3: 2, 4: 3}.get(level, 3)
    paragraph = doc.add_heading(title, level=word_level)
    if word_level == 1:
        paragraph_border(paragraph, colour=TEAL, size="14", space="4")
    return paragraph


def main():
    lines = MD_PATH.read_text(encoding="utf-8").splitlines()
    doc = Document()
    configure_document(doc)
    add_cover(doc, extract_title_rows(lines))

    start = next(i for i, line in enumerate(lines)
                 if line.strip() == "## Table of Contents")
    lines = lines[start:]
    tmp = Path(tempfile.mkdtemp(prefix="civicpulse-diagrams-"))
    i = 0
    in_contents = False

    while i < len(lines):
        line = lines[i].rstrip()
        stripped = line.strip()
        i += 1
        if not stripped or stripped == "---":
            continue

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

        image = re.fullmatch(r"!\[([^\]]*)\]\(([^)]+)\)", stripped)
        if image:
            add_figure(doc, image.group(1), image.group(2), tmp)
            continue

        heading = re.match(r"(#{1,4})\s+(.*)", stripped)
        if heading:
            level = len(heading.group(1))
            title = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", heading.group(2))
            in_contents = title == "Table of Contents"
            add_heading(doc, level, title)
            continue

        numbered = re.match(r"\s*\d+\.\s+(.*)", line)
        bullet = re.match(r"(\s*)[-*]\s+(.*)", line)
        if numbered or bullet:
            nested = bool(bullet and len(bullet.group(1)) >= 2)
            paragraph = doc.add_paragraph(
                style="List Number" if numbered else "List Bullet")
            text = (numbered or bullet).group(1 if numbered else 2)
            add_inline(paragraph, text, size=9.0 if in_contents else 9.3,
                       bold_all=bool(numbered and in_contents))
            fmt = paragraph.paragraph_format
            fmt.space_after = Pt(1.5 if in_contents else 2)
            fmt.line_spacing = 1.05
            fmt.left_indent = Inches(0.58 if nested else 0.30)
            fmt.first_line_indent = Inches(-0.16)
            continue

        text = stripped
        while i < len(lines) and lines[i].strip() and not re.match(
                r"\s*(#|\||!\[|[-*]\s|\d+\.\s|---)", lines[i]):
            text += " " + lines[i].strip()
            i += 1
        paragraph = doc.add_paragraph()
        add_inline(paragraph, text)
        format_paragraph(paragraph, after=4, line=1.07)

    doc.core_properties.title = "CivicPulse — Software Engineering Project Report"
    doc.core_properties.subject = "Civic Utility & Road Hazard Dispatch Tracker"
    doc.save(DOCX_PATH)
    print(f"Wrote {DOCX_PATH.name} ({DOCX_PATH.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
