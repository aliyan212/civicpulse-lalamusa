#!/usr/bin/env python3
"""
Build publication-grade HTML and PDF from CivicPulse_Project_Report.md
with inline vector SVGs, formal academic Cover Page, clean page breaks,
and running headers/footers via Chromium headless PDF export.
"""

import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

DOCS_DIR = Path(__file__).resolve().parent.parent
MD_PATH = DOCS_DIR / "CivicPulse_Project_Report.md"
HTML_PATH = DOCS_DIR / "CivicPulse_Project_Report.html"
PDF_PATH = DOCS_DIR / "CivicPulse_Project_Report.pdf"
# Browser used to print the HTML to PDF. Set CHROME=/path/to/browser to override.
# If no browser is found, the script falls back to WeasyPrint (pip install weasyprint).
CHROME_CANDIDATES = [
    os.environ.get("CHROME", ""),
    shutil.which("chromium") or "",
    shutil.which("chromium-browser") or "",
    shutil.which("google-chrome") or "",
    shutil.which("google-chrome-stable") or "",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/Applications/Helium.app/Contents/MacOS/Helium",
]
CHROME = next((c for c in CHROME_CANDIDATES if c and Path(c).exists()), "")


def slugify(text: str) -> str:
    s = re.sub(r"[^a-zA-Z0-9\s-]", "", text).strip().lower()
    return re.sub(r"\s+", "-", s)


def inline_fmt(text: str) -> str:
    # Preserve <br> tags from table cells
    text = text.replace("<br>", "%%BR%%")
    # Escape HTML special chars
    text = text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    # Inline code
    text = re.sub(r"`([^`]+)`", r"<code>\1</code>", text)
    # Bold + Italic
    text = re.sub(r"\*\*\*([^*]+)\*\*\*", r"<strong><em>\1</em></strong>", text)
    text = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"\*([^*]+)\*", r"<em>\1</em>", text)
    # Links [label](href)
    text = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", r'<a href="\2">\1</a>', text)
    text = text.replace("%%BR%%", "<br>")
    return text


def md_to_html_sections(md_text: str) -> str:
    # Strip the top cover block from MD (we render a dedicated formal cover page)
    marker = "## Table of Contents"
    idx = md_text.find(marker)
    body_md = md_text[idx:] if idx != -1 else md_text

    lines = body_md.splitlines()
    html_out = []
    i = 0
    n = len(lines)

    while i < n:
        line = lines[i].rstrip()

        if not line.strip():
            i += 1
            continue

        if line.strip() == "---":
            i += 1
            continue

        # Image / SVG Figure: ![Caption](diagrams/fig-...)
        img_m = re.match(r"^!\[([^\]]*)\]\(([^)]+)\)$", line.strip())
        if img_m:
            caption, rel_path = img_m.group(1), img_m.group(2)
            svg_file = DOCS_DIR / rel_path
            if svg_file.exists() and svg_file.suffix.lower() == ".svg":
                svg_content = svg_file.read_text(encoding="utf-8")
                # Scale tall diagrams down a little; wide diagrams use the full
                # text width. This keeps labels readable while avoiding the
                # large blank areas caused by forcing every figure to 100%.
                view_box = re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', svg_content)
                width_pct = 100
                if view_box:
                    ratio = float(view_box.group(2)) / float(view_box.group(1))
                    if ratio > 0.80:
                        width_pct = 82
                    elif ratio > 0.70:
                        width_pct = 88
                    elif ratio > 0.60:
                        width_pct = 94
                # A few figures sit immediately before another large figure.
                # Slightly smaller widths let the following heading and figure
                # share the page instead of leaving half of it blank.
                width_pct = {
                    "fig-6-2-seq-report-submit.svg": 84,
                    "fig-6-3-seq-dispatch-confirm.svg": 78,
                    "fig-7-1-architecture-3tier.svg": 86,
                    "fig-7-2-er-diagram.svg": 80,
                }.get(svg_file.name, width_pct)
                svg_content = re.sub(
                    r'<svg\s+([^>]*?)width="[^"]+"\s+height="[^"]+"',
                    rf'<svg \1style="width:{width_pct}%;height:auto;display:block;margin:0 auto;"',
                    svg_content,
                    count=1,
                )
                html_out.append(
                    f'<figure class="diagram-figure">'
                    f'<div class="svg-wrap">{svg_content}</div>'
                    f'<figcaption>{inline_fmt(caption)}</figcaption>'
                    f'</figure>'
                )
            else:
                html_out.append(f'<figure class="diagram-figure"><img src="{rel_path}" alt="{caption}"/><figcaption>{inline_fmt(caption)}</figcaption></figure>')
            i += 1
            continue

        # Headings
        h_m = re.match(r"^(#{1,4})\s+(.*)$", line)
        if h_m:
            lvl = len(h_m.group(1))
            txt = h_m.group(2).strip()
            sid = slugify(txt)
            cls = ""
            if lvl == 2 and (txt.startswith("Chapter ") or txt.startswith("Appendix ") or txt.startswith("List of ")):
                cls = ' class="chapter-break"'
            html_out.append(f"<h{lvl} id=\"{sid}\"{cls}>{inline_fmt(txt)}</h{lvl}>")
            i += 1
            continue

        # Markdown Table
        if line.startswith("|") and i + 1 < n and re.match(r"^\|[\s:|-]+\|$", lines[i + 1].strip()):
            headers = [c.strip() for c in line.strip().strip("|").split("|")]
            i += 2
            rows = []
            while i < n and lines[i].strip().startswith("|"):
                cols = [c.strip() for c in lines[i].strip().strip("|").split("|")]
                rows.append(cols)
                i += 1
            tbl = [f'<table class="report-table cols-{len(headers)}"><thead><tr>']
            for h in headers:
                tbl.append(f"<th>{inline_fmt(h)}</th>")
            tbl.append("</tr></thead><tbody>")
            for r in rows:
                tbl.append("<tr>")
                for c in r:
                    tbl.append(f"<td>{inline_fmt(c)}</td>")
                tbl.append("</tr>")
            tbl.append("</tbody></table>")
            html_out.append("".join(tbl))
            continue

        # Ordered List
        if re.match(r"^\d+\.\s+", line):
            items = []
            while i < n and (re.match(r"^\d+\.\s+", lines[i]) or re.match(r"^\s+-\s+", lines[i])):
                if re.match(r"^\d+\.\s+", lines[i]):
                    item_txt = re.sub(r"^\d+\.\s+", "", lines[i].strip())
                    items.append(f"<li>{inline_fmt(item_txt)}")
                    i += 1
                    sub_items = []
                    while i < n and re.match(r"^\s+-\s+", lines[i]):
                        sub_txt = re.sub(r"^\s+-\s+", "", lines[i])
                        sub_items.append(f"<li>{inline_fmt(sub_txt.strip())}</li>")
                        i += 1
                    if sub_items:
                        items[-1] += "<ul>" + "".join(sub_items) + "</ul>"
                    items[-1] += "</li>"
                else:
                    i += 1
            html_out.append("<ol>" + "".join(items) + "</ol>")
            continue

        # Unordered List
        if re.match(r"^-\s+", line):
            items = []
            while i < n and re.match(r"^-\s+", lines[i]):
                item_txt = re.sub(r"^-\s+", "", lines[i].strip())
                items.append(f"<li>{inline_fmt(item_txt)}</li>")
                i += 1
            html_out.append("<ul>" + "".join(items) + "</ul>")
            continue

        # Paragraph
        para_lines = [line]
        i += 1
        while i < n and lines[i].strip() and not lines[i].startswith(("#", "|", "-", "![")) and not re.match(r"^\d+\.\s+", lines[i]):
            para_lines.append(lines[i].rstrip())
            i += 1
        html_out.append(f"<p>{inline_fmt(' '.join(para_lines))}</p>")

    return "\n".join(html_out)


def build_html() -> str:
    md_text = MD_PATH.read_text(encoding="utf-8")
    body = md_to_html_sections(md_text)

    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>CivicPulse — Software Engineering Project Report</title>
<style>
  @page {{
    size: A4 portrait;
    margin: 14mm 14mm 14mm 14mm;
    @top-left {{
      content: "CivicPulse — Civic Utility & Road Hazard Dispatch Tracker";
      font-family: 'Inter', 'Helvetica Neue', Arial, sans-serif;
      font-size: 8pt;
      color: #64748B;
    }}
    @top-right {{
      content: "Software Engineering Project Report";
      font-family: 'Inter', 'Helvetica Neue', Arial, sans-serif;
      font-size: 8pt;
      color: #64748B;
    }}
    @bottom-left {{
      content: "Requirements · Diagrams · Architecture · Testing";
      font-family: 'Inter', 'Helvetica Neue', Arial, sans-serif;
      font-size: 7.5pt;
      color: #94A3B8;
    }}
    @bottom-right {{
      content: "Page " counter(page) " of " counter(pages);
      font-family: 'Inter', 'Helvetica Neue', Arial, sans-serif;
      font-size: 8pt;
      font-weight: 600;
      color: #334155;
    }}
  }}
  @page :first {{
    margin: 0;
    @top-left {{ content: none; }}
    @top-right {{ content: none; }}
    @bottom-left {{ content: none; }}
    @bottom-right {{ content: none; }}
  }}

  * {{ box-sizing: border-box; }}
  body {{
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif;
    font-size: 9.3pt;
    line-height: 1.40;
    color: #1E293B;
    margin: 0;
    padding: 0;
    background: #FFFFFF;
  }}

  /* Cover Page */
  .cover-page {{
    height: 296mm;
    width: 100%;
    padding: 26mm 22mm 22mm 22mm;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    background: #10375C;
    color: #FFFFFF;
    page-break-after: always;
    position: relative;
  }}
  .cover-badge {{
    display: inline-block;
    padding: 6px 14px;
    border-radius: 999px;
    background: rgba(56, 189, 248, 0.18);
    border: 1px solid rgba(56, 189, 248, 0.5);
    color: #BAE6FD;
    font-size: 9pt;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }}
  .cover-hero {{
    margin-top: 24mm;
  }}
  .cover-title {{
    font-size: 32pt;
    font-weight: 800;
    line-height: 1.12;
    margin: 14px 0 10px 0;
    letter-spacing: -0.02em;
    color: #FFFFFF;
  }}
  .cover-subtitle {{
    font-size: 14.5pt;
    font-weight: 400;
    line-height: 1.4;
    color: #CBD5E1;
    max-width: 92%;
    margin: 0;
  }}
  .cover-rule {{
    width: 82px;
    height: 4px;
    background: #38BDF8;
    border-radius: 2px;
    margin: 22px 0;
  }}
  .cover-summary {{
    font-size: 10pt;
    color: #E2E8F0;
    max-width: 88%;
    line-height: 1.6;
  }}
  .cover-meta-card {{
    background: rgba(255, 255, 255, 0.96);
    color: #0F172A;
    border-radius: 10px;
    padding: 18px 22px;
    
  }}
  .cover-meta-card h3 {{
    margin: 0 0 10px 0;
    font-size: 9.5pt;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: #0D7490;
    border-bottom: 1px solid #E2E8F0;
    padding-bottom: 6px;
  }}
  .meta-grid {{
    width: 100%;
    border-collapse: collapse;
    font-size: 9.2pt;
  }}
  .meta-grid td {{
    padding: 5.5px 6px;
    border-bottom: 1px solid #F1F5F9;
    vertical-align: top;
  }}
  .meta-grid td:first-child {{
    width: 34%;
    font-weight: 700;
    color: #334155;
  }}
  .meta-grid tr:last-child td {{
    border-bottom: none;
  }}
  .cover-footer {{
    display: flex;
    justify-content: space-between;
    font-size: 8.5pt;
    color: #94A3B8;
    border-top: 1px solid rgba(255,255,255,0.16);
    padding-top: 10px;
  }}

  /* Main Report Body */
  .report-body {{
    max-width: 100%;
  }}
  h2 {{
    font-size: 15pt;
    font-weight: 800;
    color: #0F2942;
    border-bottom: 2.5px solid #0D7490;
    padding-bottom: 4px;
    margin: 16px 0 9px 0;
    page-break-after: avoid;
  }}
  h2.chapter-break {{
    /* Chapters flow on instead of forcing a new page. This removes the
       half-empty pages at chapter ends while the heading rule still makes
       each chapter easy to find. */
    page-break-before: auto;
    margin-top: 20px;
  }}
  h3 {{
    font-size: 11.2pt;
    font-weight: 700;
    color: #0F2942;
    margin: 10px 0 4px 0;
    page-break-after: avoid;
  }}
  h4 {{
    font-size: 9.8pt;
    font-weight: 700;
    color: #0D7490;
    margin: 10px 0 4px 0;
    page-break-after: avoid;
  }}
  p {{
    margin: 0 0 5px 0;
    text-align: left;
  }}
  a {{
    color: #0D7490;
    text-decoration: none;
  }}
  code {{
    font-family: 'SFMono-Regular', 'Menlo', 'Consolas', monospace;
    font-size: 8.4pt;
    background: #F1F5F9;
    color: #0F2942;
    padding: 1px 4px;
    border-radius: 3px;
  }}
  ul, ol {{
    margin: 3px 0 7px 0;
    padding-left: 20px;
  }}
  li {{
    margin-bottom: 2px;
  }}

  /* Tables */
  table.report-table {{
    width: 100%;
    border-collapse: collapse;
    margin: 6px 0 10px 0;
    font-size: 8.2pt;
    line-height: 1.34;
    page-break-inside: auto;
  }}
  table.report-table thead {{
    display: table-header-group;
  }}
  table.report-table tr {{
    page-break-inside: avoid;
    page-break-after: auto;
  }}
  table.report-table th {{
    background: #0F2942;
    color: #FFFFFF;
    font-weight: 700;
    text-align: left;
    padding: 4.5px 6px;
    border: 1px solid #0F2942;
  }}
  table.report-table td {{
    padding: 3.6px 6px;
    border: 1px solid #CBD5E1;
    vertical-align: top;
  }}
  table.report-table tbody tr:nth-child(even) td {{
    background: #F8FAFC;
  }}
  table.report-table.cols-4 {{
    font-size: 7.9pt;
  }}
  table.report-table.cols-5 {{
    font-size: 7.6pt;
    line-height: 1.28;
  }}
  table.report-table.cols-5 th,
  table.report-table.cols-5 td {{
    padding: 3px 4px;
  }}

  /* Diagram Figures */
  figure.diagram-figure {{
    margin: 7px 0 11px 0;
    padding: 6px;
    border: 1px solid #CBD5E1;
    border-radius: 8px;
    background: #FFFFFF;
    page-break-inside: avoid;
  }}
  .svg-wrap {{
    width: 100%;
    overflow: hidden;
  }}
  figure.diagram-figure figcaption {{
    text-align: center;
    font-size: 8.3pt;
    font-weight: 600;
    color: #475569;
    margin-top: 5px;
    padding-top: 4px;
    border-top: 1px solid #E2E8F0;
  }}

  @media screen {{
    body {{
      background: #E2E8F0;
      padding: 24px 0;
    }}
    .cover-page, .report-body {{
      max-width: 210mm;
      margin: 0 auto 24px auto;
      box-shadow: 0 10px 30px rgba(15, 23, 42, 0.14);
    }}
    .report-body {{
      background: #FFFFFF;
      padding: 14mm;
    }}
  }}
</style>
</head>
<body>
  <section class="cover-page">
    <div>
      <span class="cover-badge">Software Engineering Project Report</span>
      <div class="cover-hero">
        <h1 class="cover-title">CivicPulse</h1>
        <p class="cover-subtitle">Civic Utility &amp; Road Hazard Dispatch Tracker</p>
        <div class="cover-rule"></div>
        <p class="cover-summary">
          Requirements, simple diagrams, how the system is built, and how it was tested.
          Citizens report local problems, crews repair them with photo proof, and citizens confirm the result.
        </p>
      </div>
    </div>

    <div class="cover-meta-card">
      <h3>Submission Details</h3>
      <table class="meta-grid">
        <tr><td>Project Name</td><td><strong>CivicPulse — Civic Utility &amp; Road Hazard Dispatch Tracker</strong></td></tr>
        <tr><td>Prepared By</td><td><code>[Your Name / Group Members]</code></td></tr>
        <tr><td>Student ID / Roll No.</td><td><code>[Student ID / Roll Number]</code></td></tr>
        <tr><td>Course Title &amp; Code</td><td><code>[Course Name &amp; Code — e.g., CS-304 Software Engineering]</code></td></tr>
        <tr><td>Instructor</td><td><code>[Instructor Name]</code></td></tr>
        <tr><td>Department &amp; Institution</td><td><code>[Department of Computer Science, University Name]</code></td></tr>
        <tr><td>Submission Date</td><td><code>[Submission Date]</code></td></tr>
        <tr><td>Built With</td><td>React 19 + Vite · Node.js + Express 4 · SQLite locally / PostgreSQL online</td></tr>
      </table>
    </div>

    <div class="cover-footer">
      <span>Part A: requirements and design · Part B: working web app</span>
      <span>11 diagrams · 7 database tables · 32 API endpoints</span>
    </div>
  </section>

  <main class="report-body">
    {body}
  </main>
</body>
</html>
"""


def main():
    html = build_html()
    HTML_PATH.write_text(html, encoding="utf-8")
    print(f"Wrote {HTML_PATH.name} ({len(html):,} bytes)")

    if CHROME:
        cmd = [
            CHROME,
            "--headless=new",
            "--disable-gpu",
            "--no-sandbox",
            "--no-pdf-header-footer",
            f"--print-to-pdf={PDF_PATH}",
            HTML_PATH.as_uri(),
        ]
        subprocess.run(cmd, check=True)
    else:
        try:
            from weasyprint import HTML
        except ImportError:
            sys.exit(
                "No Chromium/Chrome browser found and WeasyPrint is not installed.\n"
                "Install one of them, or set CHROME=/path/to/browser, then run again.\n"
                "The HTML report was still written."
            )
        HTML(filename=str(HTML_PATH)).write_pdf(str(PDF_PATH))

    print(f"Exported {PDF_PATH.name} ({PDF_PATH.stat().st_size:,} bytes)")


if __name__ == "__main__":
    main()
