#!/usr/bin/env python3
"""
Generate the 11 CivicPulse report diagrams as simple, plain-English SVGs.

Design rules:
- White background, dark slate text, one teal accent.
- Large text (15px minimum) so diagrams stay readable printed at A4 width.
- Short labels, few boxes, generous spacing, no gradients or shadows.
- Only what the code actually does. The one outside service is
  OpenStreetMap map tiles, loaded by Leaflet in the browser.

Run:  python3 docs/scripts/generate_diagrams.py
Output: docs/diagrams/*.svg  (same filenames as before)
"""

from html import escape
from pathlib import Path

OUT_DIR = Path(__file__).resolve().parent.parent / "diagrams"
OUT_DIR.mkdir(parents=True, exist_ok=True)

INK = "#1e293b"       # dark slate text
GREY = "#64748b"      # secondary text
TEAL = "#0f766e"      # the one accent
TEAL_DARK = "#115e59"
LIGHT = "#f0fdfa"     # pale teal fill
PALE = "#f8fafc"      # pale grey fill
BORDER = "#94a3b8"
FONT = "Arial, Helvetica, sans-serif"


# ---------------------------------------------------------------- helpers

def esc(s):
    return escape(str(s), quote=True)


def text(x, y, lines, size=16, weight="normal", fill=INK, anchor="middle",
         leading=None, halo=False):
    """One or more lines of text; y is the baseline of the first line."""
    if isinstance(lines, str):
        lines = lines.split("\n")
    leading = leading or size + 6
    style = f"font-family:{FONT};font-size:{size}px;font-weight:{weight};fill:{fill}"
    # Note: no white halo/outline here. Some PDF renderers draw the outline
    # over the letters and hide the label; plain text above the line is safer.
    out = []
    for i, line in enumerate(lines):
        out.append(
            f'<text x="{x}" y="{y + i * leading}" text-anchor="{anchor}" '
            f'style="{style}">{esc(line)}</text>'
        )
    return "\n".join(out)


def box(x, y, w, h, lines, fill="white", stroke=TEAL, size=17, bold_first=True,
        radius=10, text_fill=INK):
    """Rounded box with centred text. First line is bold by default."""
    if isinstance(lines, str):
        lines = lines.split("\n")
    leading = size + 7
    start_y = y + h / 2 - (len(lines) - 1) * leading / 2 + size * 0.35
    parts = [
        f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{radius}" '
        f'fill="{fill}" stroke="{stroke}" stroke-width="2"/>'
    ]
    for i, line in enumerate(lines):
        weight = "bold" if (bold_first and i == 0) else "normal"
        parts.append(text(x + w / 2, start_y + i * leading, line,
                          size=size, weight=weight, fill=text_fill))
    return "\n".join(parts)


def arrow(x1, y1, x2, y2, label=None, label_dy=-10, label_dx=0, dashed=False,
          both=False, colour=INK):
    dash = ' stroke-dasharray="7 5"' if dashed else ""
    marker_end = ' marker-end="url(#arrow)"' if not dashed else ' marker-end="url(#arrow-grey)"'
    marker_start = ' marker-start="url(#arrow)"' if both else ""
    parts = [
        f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{colour}" '
        f'stroke-width="2"{dash}{marker_start}{marker_end}/>'
    ]
    if label:
        parts.append(text((x1 + x2) / 2 + label_dx, (y1 + y2) / 2 + label_dy,
                          label, size=15, fill=INK, halo=True))
    return "\n".join(parts)


def plain_line(x1, y1, x2, y2, colour=BORDER):
    return (f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" '
            f'stroke="{colour}" stroke-width="2"/>')


def actor(cx, top, label):
    """Simple stick figure with a label underneath. top = top of head."""
    head_r = 17
    neck = top + head_r * 2
    hip = neck + 42
    parts = [
        f'<circle cx="{cx}" cy="{top + head_r}" r="{head_r}" fill="white" '
        f'stroke="{INK}" stroke-width="2.5"/>',
        plain_line(cx, neck, cx, hip, INK),
        plain_line(cx - 26, neck + 16, cx + 26, neck + 16, INK),
        plain_line(cx, hip, cx - 24, hip + 42, INK),
        plain_line(cx, hip, cx + 24, hip + 42, INK),
        text(cx, hip + 72, label, size=16, weight="bold"),
    ]
    return "\n".join(parts)


def store(x, y, w, h, label):
    """DFD data store: rectangle with a thick left edge."""
    return "\n".join([
        f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{PALE}" '
        f'stroke="{INK}" stroke-width="2"/>',
        f'<line x1="{x + 10}" y1="{y}" x2="{x + 10}" y2="{y + h}" '
        f'stroke="{INK}" stroke-width="3"/>',
        text(x + w / 2 + 5, y + h / 2 + 6, label, size=15, weight="bold"),
    ])


def table_box(x, y, w, title, fields, row_h=27):
    """Table / data-model box: teal header, then one field per row."""
    h = 42 + row_h * len(fields) + 10
    parts = [
        f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="8" fill="white" '
        f'stroke="{TEAL}" stroke-width="2"/>',
        f'<path d="M{x} {y + 42} L{x} {y + 8} Q{x} {y} {x + 8} {y} '
        f'L{x + w - 8} {y} Q{x + w} {y} {x + w} {y + 8} L{x + w} {y + 42} Z" '
        f'fill="{TEAL}"/>',
        text(x + w / 2, y + 29, title, size=17, weight="bold", fill="white"),
    ]
    for i, field in enumerate(fields):
        parts.append(text(x + 16, y + 42 + row_h * (i + 1) - 7, field,
                          size=15, anchor="start"))
    return "\n".join(parts), h


def svg(width, height, title, body):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}" role="img">
<defs>
<marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="{INK}"/></marker>
<marker id="arrow-grey" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="{GREY}"/></marker>
</defs>
<rect x="0" y="0" width="{width}" height="{height}" fill="white"/>
{text(40, 50, title, size=25, weight="bold", anchor="start")}
{body}
</svg>
'''


def save(filename, content):
    path = OUT_DIR / filename
    path.write_text(content, encoding="utf-8")
    print(f"wrote {filename} ({path.stat().st_size:,} bytes)")


# ---------------------------------------------------------------- diagrams

def fig_2_1_context():
    """Who uses CivicPulse: system in the middle, people around it."""
    b = []
    # centre system
    b.append(box(400, 300, 260, 120,
                 ["CivicPulse", "Report and repair", "town problems"],
                 fill=LIGHT, size=19))
    # people / outside service
    b.append(box(40, 150, 230, 90, ["Guest", "no account needed"], size=17))
    b.append(box(40, 420, 230, 90, ["Citizen", "reports problems"], size=17))
    b.append(box(790, 120, 230, 90, ["Dispatch Officer", "assigns crews"], size=17))
    b.append(box(790, 300, 230, 90, ["Field Technician", "repairs problems"], size=17))
    b.append(box(790, 480, 230, 90, ["Municipal Admin", "manages setup"], size=17))
    b.append(box(400, 95, 260, 80, ["OpenStreetMap", "map tiles"], size=17))
    # arrows (both ways where people send and receive)
    b.append(arrow(270, 200, 400, 320, "sees public\nmap and totals", both=True))
    b.append(arrow(270, 465, 400, 400, "reports a problem\nchecks progress", both=True))
    b.append(arrow(660, 320, 790, 190, "merges duplicates\nassigns a crew", both=True))
    b.append(arrow(660, 360, 790, 345, "uploads proof\nphotos", both=True))
    b.append(arrow(660, 410, 790, 515, "zones, crews\nand users", both=True))
    b.append(arrow(530, 175, 530, 300, "map shown\nin browser", label_dx=95))
    save("fig-2-1-context-diagram.svg",
         svg(1060, 650, "Figure 2.1 — Who uses CivicPulse", "\n".join(b)))


def fig_3_1_dfd_level_0():
    """Main steps (top row, then bottom row) and the 7 data stores between."""
    b = []
    # top row processes 1-3
    b.append(box(40, 120, 320, 95, ["1. Sign in", "all registered users"], fill=LIGHT))
    b.append(box(390, 120, 320, 95, ["2. Report a problem", "citizen"], fill=LIGHT))
    b.append(box(740, 120, 320, 95,
                 ["3. Merge duplicates", "and assign crew"], fill=LIGHT))
    # bottom row processes 6-5-4 (flow runs right to left)
    b.append(box(40, 520, 320, 95, ["6. Admin and statistics", "admin"], fill=LIGHT))
    b.append(box(390, 520, 320, 95, ["5. Confirm or reopen", "citizen"], fill=LIGHT))
    b.append(box(740, 520, 320, 95,
                 ["4. Repair and", "upload proof"], fill=LIGHT))
    # process flow
    b.append(arrow(360, 167, 390, 167))
    b.append(arrow(710, 167, 740, 167))
    b.append(arrow(900, 215, 900, 520, "repair\norder", label_dx=52))
    b.append(arrow(740, 567, 710, 567))
    b.append(text(550, 500, "repair finished", size=15, halo=True))
    # data stores D1-D7 in the middle
    stores = ["D1 users", "D2 zones", "D3 crews", "D4 reports",
              "D5 orders", "D6 proof", "D7 history"]
    for i, label in enumerate(stores):
        b.append(store(40 + i * 148, 330, 138, 58, label))
    b.append(text(550, 320, "Saved data (7 database tables)", size=16,
                  weight="bold", fill=GREY))
    # a few key reads/writes only, to keep it readable
    b.append(arrow(150, 215, 120, 330, "checks\nlogin", both=True, label_dx=-55))
    b.append(arrow(550, 215, 540, 330, "saves\nreport", label_dx=58))
    b.append(arrow(820, 215, 800, 330, "reads reports", both=True, label_dx=80))
    b.append(arrow(960, 520, 950, 388, "saves proof", label_dx=62))
    b.append(arrow(550, 520, 560, 388, "closes or\nreopens", label_dx=72))
    b.append(arrow(200, 520, 230, 388, "reads totals", both=True, label_dx=-78))
    save("fig-3-1-dfd-level-0.svg",
         svg(1100, 680, "Figure 3.1 — Main steps and saved data", "\n".join(b)))


def step_diagram(filename, title, actor_label, steps, notes):
    """Four steps in a row, with a plain note under each step."""
    b = [text(40, 105, actor_label, size=17, weight="bold", anchor="start",
              fill=TEAL_DARK)]
    xs = [35, 300, 565, 830]
    for i, (step, note) in enumerate(zip(steps, notes)):
        b.append(box(xs[i], 150, 235, 115, step, fill=LIGHT, size=17))
        b.append(box(xs[i], 330, 235, 130, note, fill=PALE, stroke=BORDER,
                     size=15, bold_first=False))
        b.append(arrow(xs[i] + 117, 265, xs[i] + 117, 330))
        if i < 3:
            b.append(arrow(xs[i] + 235, 207, xs[i + 1], 207))
    save(filename, svg(1100, 530, title, "\n".join(b)))


def fig_3_2_dfd_dispatch():
    step_diagram(
        "fig-3-2-dfd-level-1-dispatch.svg",
        "Figure 3.2 — Merging duplicates and assigning a crew",
        "Done by: Dispatch Officer",
        [["3.1 See new", "reports"],
         ["3.2 Check for", "duplicates"],
         ["3.3 Merge", "duplicates"],
         ["3.4 Assign an", "available crew"]],
        [["Reads reports with", "status SUBMITTED"],
         ["Same category and", "within 250 metres"],
         ["Duplicate status", "becomes MERGED"],
         ["Crew not off duty and", "not already full.", "Creates a repair order"]],
    )


def fig_3_3_dfd_field():
    step_diagram(
        "fig-3-3-dfd-level-1-field.svg",
        "Figure 3.3 — Repairing a problem and uploading proof",
        "Done by: Field Technician",
        [["4.1 See assigned", "repair order"],
         ["4.2 Start", "the repair"],
         ["4.3 Upload AFTER", "proof photo"],
         ["4.4 Finish", "the repair"]],
        [["Order status is", "ASSIGNED"],
         ["Order status becomes", "IN_PROGRESS"],
         ["At least one AFTER", "photo is required", "to finish"],
         ["Order COMPLETED.", "Report waits for", "citizen to confirm"]],
    )


def fig_4_1_use_case():
    b = []
    # system boundary
    b.append(f'<rect x="305" y="100" width="490" height="520" rx="14" '
             f'fill="{PALE}" stroke="{TEAL}" stroke-width="2"/>')
    b.append(text(550, 140, "CivicPulse", size=19, weight="bold", fill=TEAL_DARK))
    cases = {  # key: (centre x, centre y, lines)
        "UC-01": (435, 220, ["UC-01", "Sign in"]),
        "UC-02": (435, 355, ["UC-02", "Report a problem"]),
        "UC-06": (435, 490, ["UC-06", "Confirm or reopen"]),
        "UC-03": (670, 220, ["UC-03", "Merge duplicates"]),
        "UC-04": (670, 355, ["UC-04", "Assign a crew"]),
        "UC-05": (670, 490, ["UC-05", "Upload proof,", "finish repair"]),
    }
    for cx, cy, lines in cases.values():
        b.append(f'<ellipse cx="{cx}" cy="{cy}" rx="102" ry="50" fill="white" '
                 f'stroke="{TEAL}" stroke-width="2"/>')
        leading = 22
        start_y = cy - (len(lines) - 1) * leading / 2 + 6
        for i, line in enumerate(lines):
            b.append(text(cx, start_y + i * leading, line, size=15,
                          weight="bold" if i == 0 else "normal"))
    # actors: citizen left; the other three right
    b.append(actor(140, 300, "Citizen"))
    b.append(actor(950, 125, "Dispatch\nOfficer"))
    b.append(actor(950, 315, "Field\nTechnician"))
    b.append(actor(950, 505, "Municipal\nAdmin"))
    # who does what (simple lines; everyone signs in first, see note below)
    links = [
        ((175, 345), "UC-01"), ((175, 360), "UC-02"), ((175, 380), "UC-06"),
        ((915, 190), "UC-03"), ((915, 210), "UC-04"),
        ((915, 380), "UC-05"),
    ]
    for (x, y), key in links:
        cx, cy, _ = cases[key]
        edge_x = cx - 102 if x < cx else cx + 102
        b.append(plain_line(x, y, edge_x, cy))
    b.append(text(550, 665, "Everyone signs in first (UC-01). The Municipal Admin manages",
                  size=15, fill=GREY))
    b.append(text(550, 688, "zones, crews and users, and sees statistics (FR-15, FR-16).",
                  size=15, fill=GREY))
    save("fig-4-1-use-case-diagram.svg",
         svg(1100, 720, "Figure 4.1 — What each user can do", "\n".join(b)))


def fig_5_1_data_model():
    """The 7 data models. The code has no classes, so these are the tables."""
    b = []
    users, _ = table_box(35, 105, 300, "users",
                         ["id", "name", "role", "crew_id (if technician)"])
    zones, _ = table_box(400, 105, 300, "district_zones",
                         ["id", "zone_code", "name", "sla_hours"])
    crews, _ = table_box(765, 105, 300, "field_crews",
                         ["id", "crew_code", "name", "status", "zone_id"])
    reports, _ = table_box(35, 365, 360, "incident_reports",
                           ["id", "tracking_code", "title, category, severity",
                            "status", "reporter_id, zone_id"])
    orders, _ = table_box(640, 365, 360, "dispatch_orders",
                          ["id", "order_code", "status, priority",
                           "incident_id, crew_id"])
    proofs, _ = table_box(640, 590, 360, "resolution_proofs",
                          ["id", "proof_type (BEFORE/AFTER)", "dispatch_order_id"])
    history, _ = table_box(35, 590, 360, "status_history",
                           ["id", "from_status, to_status", "incident_id"])
    b += [users, zones, crews, reports, orders, proofs, history]
    # plain relationships
    b.append(arrow(150, 265, 150, 365, "1 : many", label_dx=52, label_dy=-30))
    b.append(arrow(470, 265, 340, 365, "1 : many", label_dx=70, label_dy=-30))
    b.append(arrow(700, 190, 765, 190, "1 : many", label_dy=-12))
    b.append(arrow(915, 292, 880, 365, "1 : many", label_dx=58, label_dy=-24))
    b.append(arrow(395, 450, 640, 450, "1 : many", label_dy=-12))
    b.append(arrow(760, 525, 760, 590, "1 : many", label_dx=52, label_dy=-16))
    b.append(arrow(160, 552, 160, 590, "1 : many", label_dx=52, label_dy=-8))
    b.append(text(550, 790, "Each box is one database table. Arrows go from the one to the many.",
                  size=16, fill=GREY))
    save("fig-5-1-class-diagram.svg",
         svg(1100, 820, "Figure 5.1 — The 7 kinds of saved data", "\n".join(b)))


def sequence(filename, title, participants, messages, height=700):
    """Simple sequence diagram. messages: (from, to, label, dashed)."""
    n = len(participants)
    width = 1100
    xs = [140 + i * (width - 280) / (n - 1) for i in range(n)]
    b = []
    for x, name in zip(xs, participants):
        lines = name.split("\n")
        b.append(box(x - 95, 90, 190, 68, lines, fill=LIGHT, size=16))
        b.append(f'<line x1="{x}" y1="158" x2="{x}" y2="{height - 35}" '
                 f'stroke="{BORDER}" stroke-width="2" stroke-dasharray="6 6"/>')
    y = 215
    for src, dst, label, dashed in messages:
        if src == dst:  # note to self: small loop
            x = xs[src]
            b.append(f'<path d="M{x} {y} L{x + 55} {y} L{x + 55} {y + 30} L{x} {y + 30}" '
                     f'fill="none" stroke="{INK}" stroke-width="2" marker-end="url(#arrow)"/>')
            b.append(text(x + 68, y + 22, label, size=15, anchor="start", halo=True))
            y += 62
        else:
            b.append(arrow(xs[src], y, xs[dst], y, label, dashed=dashed,
                           colour=GREY if dashed else INK))
            y += 62
    save(filename, svg(width, height, title, "\n".join(b)))


def fig_6_1_seq_sign_in():
    sequence(
        "fig-6-1-seq-auth.svg",
        "Figure 6.1 — Signing in",
        ["User", "React app\n(browser)", "Express API", "Database"],
        [(0, 1, "1. Enter login details", False),
         (1, 2, "2. Send login request", False),
         (2, 3, "3. Find the user", False),
         (3, 2, "4. User record", True),
         (2, 2, "5. Check password, make token (24h)", False),
         (2, 1, "6. Token and user details", True),
         (1, 0, "7. Show dashboard for the role", True)],
        height=680,
    )


def fig_6_2_seq_report():
    sequence(
        "fig-6-2-seq-report-submit.svg",
        "Figure 6.2 — Reporting a problem",
        ["Citizen", "React app\n(browser)", "Express API", "Database"],
        [(0, 1, "1. Pin location, add photo", False),
         (1, 2, "2. Send the report", False),
         (2, 2, "3. Check the details are valid", False),
         (2, 3, "4. Look for duplicates within 250 m", False),
         (3, 2, "5. Possible duplicates", True),
         (2, 3, "6. Save report (SUBMITTED)", False),
         (2, 1, "7. Saved report and tracking code", True),
         (1, 0, "8. Show tracking code", True)],
        height=740,
    )


def fig_6_3_seq_dispatch():
    sequence(
        "fig-6-3-seq-dispatch-confirm.svg",
        "Figure 6.3 — Assigning a crew and finishing the repair",
        ["Dispatch\nOfficer", "React app\n(browser)", "Express API",
         "Database", "Field\nTechnician"],
        [(0, 1, "1. Choose a crew", False),
         (1, 2, "2. Send assignment", False),
         (2, 3, "3. Check crew is free", False),
         (3, 2, "4. Crew is available", True),
         (2, 3, "5. Save order (ASSIGNED)", False),
         (4, 1, "6. Upload AFTER photo", False),
         (1, 2, "7. Send photo and finish request", False),
         (2, 3, "8. Check AFTER photo exists", False),
         (2, 3, "9. Order COMPLETED", False),
         (2, 1, "10. Citizen must confirm", True)],
        height=860,
    )


def fig_7_1_architecture():
    b = []
    b.append(box(35, 300, 170, 110, ["Person", "in a browser"], size=17))
    b.append(box(265, 255, 265, 200,
                 ["Browser", "React 19 + Vite app", "plain CSS", "Leaflet map"],
                 fill=LIGHT, size=16))
    b.append(box(600, 255, 265, 200,
                 ["Server", "Node.js + Express 4 API", "JWT login, Zod checks",
                  "photo upload (Multer)"],
                 fill=LIGHT, size=16))
    b.append(box(925, 255, 150, 200,
                 ["Database", "SQLite here,", "PostgreSQL", "on Render"],
                 fill=LIGHT, size=16))
    b.append(box(265, 110, 265, 80, ["OpenStreetMap", "map tiles"], size=16))
    b.append(arrow(205, 355, 265, 355, "uses", label_dy=-14))
    b.append(arrow(397, 190, 397, 255, "map tiles", label_dx=72))
    b.append(arrow(530, 330, 600, 330, "requests\n(JSON)", both=True, label_dy=-34))
    b.append(arrow(865, 330, 925, 330, "SQL", both=True, label_dy=-14))
    b.append(box(265, 520, 810, 105,
                 ["On Render: one web service + one database",
                  "Photos are saved as base64 text in the database (max 2.5 MB each)"],
                 fill=PALE, stroke=BORDER, size=16, bold_first=True))
    save("fig-7-1-architecture-3tier.svg",
         svg(1100, 690, "Figure 7.1 — How the parts fit together", "\n".join(b)))


def fig_7_2_er():
    """ER diagram: 7 tables, key fields, plain 1-to-many labels."""
    b = []
    zones, _ = table_box(35, 105, 300, "district_zones",
                         ["id (PK)", "zone_code", "name", "sla_hours"])
    crews, _ = table_box(400, 105, 300, "field_crews",
                         ["id (PK)", "crew_code", "status", "zone_id (FK)"])
    users, _ = table_box(765, 105, 300, "users",
                         ["id (PK)", "name", "role", "crew_id (FK)"])
    reports, _ = table_box(35, 380, 360, "incident_reports",
                           ["id (PK)", "tracking_code", "status",
                            "reporter_id (FK)", "zone_id (FK)",
                            "merged_into_id (FK)"])
    orders, _ = table_box(640, 380, 360, "dispatch_orders",
                          ["id (PK)", "order_code", "status",
                           "incident_id (FK)", "crew_id (FK)",
                           "dispatcher_id (FK)"])
    history, _ = table_box(35, 665, 360, "status_history",
                           ["id (PK)", "from_status, to_status",
                            "incident_id (FK)", "changed_by_id (FK)"])
    proofs, _ = table_box(640, 665, 360, "resolution_proofs",
                          ["id (PK)", "proof_type",
                           "dispatch_order_id (FK)", "uploaded_by_id (FK)"])
    b += [zones, crews, users, reports, orders, history, proofs]
    # relationships: label reads "1 to many" in plain words
    b.append(arrow(335, 190, 400, 190, "1 : many", label_dy=-12))
    b.append(arrow(700, 190, 765, 190, "1 : many", label_dy=-12))
    b.append(arrow(150, 265, 150, 380, "1 : many", label_dx=52, label_dy=-40))
    b.append(arrow(880, 265, 330, 380, "1 : many", label_dy=-16))
    b.append(arrow(395, 490, 640, 490, "1 : many", label_dy=-12))
    b.append(arrow(650, 265, 760, 380, "1 : many", label_dx=62, label_dy=-40))
    b.append(arrow(160, 594, 160, 665, "1 : many", label_dx=52, label_dy=-16))
    b.append(arrow(760, 594, 760, 665, "1 : many", label_dx=52, label_dy=-16))
    b.append(text(550, 868, "PK = main ID of the row.  FK = ID of a row in another table.",
                  size=16, fill=GREY))
    save("fig-7-2-er-diagram.svg",
         svg(1100, 900, "Figure 7.2 — Database tables and links", "\n".join(b)))


def main():
    fig_2_1_context()
    fig_3_1_dfd_level_0()
    fig_3_2_dfd_dispatch()
    fig_3_3_dfd_field()
    fig_4_1_use_case()
    fig_5_1_data_model()
    fig_6_1_seq_sign_in()
    fig_6_2_seq_report()
    fig_6_3_seq_dispatch()
    fig_7_1_architecture()
    fig_7_2_er()
    print("Done: 11 diagrams in", OUT_DIR)


if __name__ == "__main__":
    main()
