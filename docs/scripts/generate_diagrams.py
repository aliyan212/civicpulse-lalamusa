#!/usr/bin/env python3
"""
Generate the 11 CivicPulse report diagrams as simple, plain-English SVGs.

Design rules:
- White background, dark slate text, one teal accent.
- Large text (15px minimum) so diagrams stay readable printed at A4 width.
- Short labels placed in clear space (never on top of a line or box edge),
  with a white backing so a crossing line cannot strike through the words.
- Every link drawn goes to the correct box. Where drawing every link would
  make spaghetti, the remaining links are stated in a note under the diagram.
- Only what the code actually does. The one outside service is
  OpenStreetMap map tiles, loaded by Leaflet in the browser.

Run:  python3 docs/scripts/generate_diagrams.py
Output: docs/diagrams/*.svg
"""

from html import escape
from pathlib import Path

OUT_DIR = Path(__file__).resolve().parent.parent / "diagrams"
OUT_DIR.mkdir(parents=True, exist_ok=True)

INK = "#1e293b"
GREY = "#64748b"
TEAL = "#0f766e"
TEAL_DARK = "#115e59"
LIGHT = "#f0fdfa"
PALE = "#f8fafc"
BORDER = "#94a3b8"
FONT = "Arial, Helvetica, sans-serif"


# ---------------------------------------------------------------- helpers

def esc(s):
    return escape(str(s), quote=True)


def text(x, y, lines, size=16, weight="normal", fill=INK, anchor="middle",
         leading=None):
    """One or more lines of text; y is the baseline of the first line."""
    if isinstance(lines, str):
        lines = lines.split("\n")
    leading = leading or size + 6
    style = f"font-family:{FONT};font-size:{size}px;font-weight:{weight};fill:{fill}"
    out = []
    for i, line in enumerate(lines):
        out.append(
            f'<text x="{x}" y="{y + i * leading}" text-anchor="{anchor}" '
            f'style="{style}">{esc(line)}</text>'
        )
    return "\n".join(out)


def label(x, y, lines, size=15, fill=INK, anchor="middle", bg=True):
    """A label with a white backing box, centred on (x, y).

    The backing stops lines from striking through the words, which was the
    main readability problem in earlier versions. y is the vertical centre.
    """
    if isinstance(lines, str):
        lines = lines.split("\n")
    leading = size + 5
    width = max(len(line) for line in lines) * size * 0.56 + 14
    height = len(lines) * leading + 8
    if anchor == "middle":
        rx = x - width / 2
    elif anchor == "start":
        rx = x - 7
    else:
        rx = x - width + 7
    first_baseline = y - (len(lines) - 1) * leading / 2 + size * 0.35
    parts = []
    if bg:
        parts.append(
            f'<rect x="{rx:.0f}" y="{y - height / 2:.0f}" width="{width:.0f}" '
            f'height="{height:.0f}" fill="white"/>')
    parts.append(text(x, first_baseline, lines, size=size, fill=fill,
                      anchor=anchor, leading=leading))
    return "\n".join(parts)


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


def arrow(x1, y1, x2, y2, label_text=None, label_xy=None, dashed=False,
          both=False, colour=INK):
    """Straight arrow. label_xy is the exact centre of the label; if omitted
    the label sits at the midpoint, lifted above the line."""
    dash = ' stroke-dasharray="7 5"' if dashed else ""
    marker = "url(#arrow-grey)" if dashed else "url(#arrow)"
    marker_start = f' marker-start="{marker}"' if both else ""
    parts = [
        f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{colour}" '
        f'stroke-width="2"{dash}{marker_start} marker-end="{marker}"/>'
    ]
    if label_text:
        lx, ly = label_xy or ((x1 + x2) / 2, (y1 + y2) / 2 - 16)
        parts.append(label(lx, ly, label_text))
    return "\n".join(parts)


def elbow(points, label_text=None, label_xy=None, dashed=False, both=False,
          colour=INK):
    """Arrow through a list of (x, y) points, for routing around boxes."""
    dash = ' stroke-dasharray="7 5"' if dashed else ""
    marker = "url(#arrow-grey)" if dashed else "url(#arrow)"
    marker_start = f' marker-start="{marker}"' if both else ""
    path = "M" + " L".join(f"{x} {y}" for x, y in points)
    parts = [
        f'<path d="{path}" fill="none" stroke="{colour}" stroke-width="2"'
        f'{dash}{marker_start} marker-end="{marker}"/>'
    ]
    if label_text and label_xy:
        parts.append(label(label_xy[0], label_xy[1], label_text))
    return "\n".join(parts)


def plain_line(x1, y1, x2, y2, colour=BORDER):
    return (f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" '
            f'stroke="{colour}" stroke-width="2"/>')


def plain_elbow(points, colour=BORDER):
    path = "M" + " L".join(f"{x} {y}" for x, y in points)
    return (f'<path d="{path}" fill="none" stroke="{colour}" '
            f'stroke-width="2"/>')


def actor(cx, top, label_text):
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
        text(cx, hip + 72, label_text, size=16, weight="bold"),
    ]
    return "\n".join(parts)


def store(x, y, w, h, label_text):
    """DFD data store: rectangle with a thick left edge."""
    return "\n".join([
        f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{PALE}" '
        f'stroke="{INK}" stroke-width="2"/>',
        f'<line x1="{x + 10}" y1="{y}" x2="{x + 10}" y2="{y + h}" '
        f'stroke="{INK}" stroke-width="3"/>',
        text(x + w / 2 + 5, y + h / 2 + 6, label_text, size=15, weight="bold"),
    ])


def table_box(x, y, w, title, fields, row_h=27):
    """Table / data-model box: teal header, then one field per row.
    Returns (svg, height)."""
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
    """Who uses CivicPulse: system in the middle, people around it.
    Labels sit beside their arrow, in clear space, not on the line."""
    b = []
    b.append(box(400, 310, 260, 120,
                 ["CivicPulse", "Report and repair", "town problems"],
                 fill=LIGHT, size=19))
    b.append(box(40, 150, 230, 90, ["Guest", "no account needed"], size=17))
    b.append(box(40, 430, 230, 90, ["Citizen", "reports problems"], size=17))
    b.append(box(790, 120, 230, 90, ["Dispatch Officer", "assigns crews"], size=17))
    b.append(box(790, 310, 230, 90, ["Field Technician", "repairs problems"], size=17))
    b.append(box(790, 490, 230, 90, ["Municipal Admin", "manages setup"], size=17))
    b.append(box(400, 100, 260, 80, ["OpenStreetMap", "map tiles"], size=17))
    # arrows first, labels after, so labels are never struck through
    b.append(arrow(270, 205, 400, 335, both=True))
    b.append(arrow(270, 470, 400, 410, both=True))
    b.append(arrow(660, 335, 790, 195, both=True))
    b.append(arrow(660, 370, 790, 355, both=True))
    b.append(arrow(660, 420, 790, 525, both=True))
    b.append(arrow(530, 180, 530, 310))
    b.append(label(280, 325, "sees public map\nand registers"))
    b.append(label(335, 415, "reports +\nconfirms"))
    b.append(label(725, 260, "merges +\nassigns"))
    b.append(label(725, 400, "jobs + proof"))
    b.append(label(725, 465, "zones, crews,\nusers, stats"))
    b.append(label(445, 245, "map tiles shown\nin the browser"))
    save("fig-2-1-context-diagram.svg",
         svg(1060, 660, "Figure 2.1 — Who uses CivicPulse", "\n".join(b)))


def fig_3_1_dfd_level_0():
    """DFD Level 0: 6 processes, 7 data stores between them.

    Every arrow drawn goes to the correct store. Links that would cross the
    whole diagram (history writes, statistics reads) are stated in the note
    at the bottom instead of being drawn wrong or omitted silently.
    """
    b = []
    # processes: top row 1-3, bottom row 6-5-4 (flow runs right to left)
    b.append(box(40, 110, 320, 90, ["1. Sign in", "all registered users"], fill=LIGHT))
    b.append(box(390, 110, 320, 90, ["2. Report a problem", "citizen"], fill=LIGHT))
    b.append(box(740, 110, 320, 90,
                 ["3. Merge duplicates", "and assign crew"], fill=LIGHT))
    b.append(box(40, 560, 320, 90, ["6. Admin and statistics", "admin"], fill=LIGHT))
    b.append(box(390, 560, 320, 90, ["5. Confirm or reopen", "citizen"], fill=LIGHT))
    b.append(box(740, 560, 320, 90,
                 ["4. Repair and upload proof", "field technician"], fill=LIGHT))
    # data stores D1-D7 (centres: 109, 257, 405, 553, 701, 849, 997)
    stores = ["D1 users", "D2 zones", "D3 crews", "D4 reports",
              "D5 orders", "D6 proof", "D7 history"]
    for i, name in enumerate(stores):
        b.append(store(40 + i * 148, 335, 138, 56, name))
    # process flow
    b.append(arrow(360, 155, 390, 155))
    b.append(arrow(710, 155, 740, 155))
    b.append(elbow([(1060, 170), (1082, 170), (1082, 605), (1060, 605)]))
    b.append(arrow(740, 605, 710, 605))
    # store links: top processes
    b.append(arrow(150, 200, 120, 335, both=True))          # 1 <-> D1 users
    b.append(arrow(455, 200, 285, 335))                      # 2 -> D2 zones
    b.append(arrow(585, 200, 560, 335))                      # 2 -> D4 reports
    b.append(arrow(805, 200, 600, 335, both=True))           # 3 <-> D4 reports
    b.append(arrow(905, 200, 720, 335))                      # 3 -> D5 orders
    # store links: bottom processes
    b.append(arrow(120, 560, 115, 391, both=True))           # 6 <-> D1 users
    b.append(arrow(205, 560, 250, 391, both=True))           # 6 <-> D2 zones
    b.append(arrow(305, 560, 400, 391, both=True))           # 6 <-> D3 crews
    b.append(arrow(520, 560, 545, 391, both=True))           # 5 <-> D4 reports
    b.append(arrow(785, 560, 710, 391, both=True))           # 4 <-> D5 orders
    b.append(arrow(855, 560, 849, 391))                      # 4 -> D6 proof
    # labels, all in clear space beside their arrow
    b.append(label(105, 268, "checks\nlogin"))
    b.append(label(335, 252, "finds\nzone"))
    b.append(label(630, 268, "saves\nreport"))
    b.append(label(695, 228, "reads / merges\nreports"))
    b.append(label(875, 252, "creates\norder"))
    b.append(label(70, 478, "users"))
    b.append(label(190, 478, "zones"))
    b.append(label(330, 478, "crews"))
    b.append(label(475, 478, "closes or\nreopens"))
    b.append(label(705, 478, "updates\norder"))
    b.append(label(905, 478, "saves\nproof"))
    b.append(label(1045, 300, "repair\norder"))
    b.append(text(550, 700,
                  "Not drawn, to keep it readable: process 3 also checks D3 crews before assigning;",
                  size=15, fill=GREY))
    b.append(text(550, 724,
                  "process 4 updates the report status in D4; process 5 reads proof photos from D6;",
                  size=15, fill=GREY))
    b.append(text(550, 748,
                  "every status change writes to D7 history; process 6 reads all stores for statistics.",
                  size=15, fill=GREY))
    save("fig-3-1-dfd-level-0.svg",
         svg(1100, 780, "Figure 3.1 — Main steps and saved data (7 tables)", "\n".join(b)))


def level1_diagram(filename, title, actor_label, steps, flow_labels, store_rows):
    """DFD Level 1: four sub-steps in a row, data stores under each step.

    steps: list of line-lists for the step boxes.
    flow_labels: label between step i and i+1 (or None).
    store_rows: per step, list of (store label, link label, direction)
      direction "read" = arrow store -> step, "write" = step -> store,
      "both" = double-headed.
    """
    b = [text(40, 100, actor_label, size=17, weight="bold", anchor="start",
              fill=TEAL_DARK)]
    xs = [35, 300, 565, 830]
    for i, step in enumerate(steps):
        b.append(box(xs[i], 135, 235, 125, step, fill=LIGHT, size=16))
        if i < 3:
            b.append(arrow(xs[i] + 235, 197, xs[i + 1], 197))
            if flow_labels[i]:
                b.append(label(xs[i] + 250, 116, flow_labels[i]))
        # stores under this step, stacked. The second store's link is routed
        # around the left side so it does not cross the first store box.
        y = 330
        for j, (store_name, link_label, direction) in enumerate(store_rows[i]):
            b.append(store(xs[i] + 17, y, 200, 52, store_name))
            cx = xs[i] + 117
            if j == 0:
                if direction == "read":
                    b.append(arrow(cx, y, cx, 260))
                elif direction == "write":
                    b.append(arrow(cx, 260, cx, y))
                else:
                    b.append(arrow(cx, 260, cx, y, both=True))
                b.append(label(cx + 62, 297, link_label))
            else:
                side_x = xs[i] + 2
                mid_y = y + 26
                if direction == "read":
                    pts = [(xs[i] + 17, mid_y), (side_x, mid_y),
                           (side_x, 245), (xs[i] + 45, 245)]
                else:
                    pts = [(xs[i] + 45, 260), (side_x, 260),
                           (side_x, mid_y), (xs[i] + 17, mid_y)]
                b.append(elbow(pts))
                b.append(label(side_x + 38, 297, link_label))
            y += 72
    save(filename, svg(1100, 560, title, "\n".join(b)))


def fig_3_2_dfd_dispatch():
    level1_diagram(
        "fig-3-2-dfd-level-1-dispatch.svg",
        "Figure 3.2 — Merging duplicates and assigning a crew",
        "Done by: Dispatch Officer (process 3.0 in Figure 3.1)",
        [["3.1 See report queue", "SUBMITTED, TRIAGED", "or REOPENED"],
         ["3.2 Check duplicates", "same category,", "within 250 metres"],
         ["3.3 Merge duplicate", "duplicate becomes", "MERGED, count +1"],
         ["3.4 Assign crew", "not off duty, not full;", "set priority"]],
        [None, "if duplicate", "main report"],
        [[("D4 reports", "reads", "read")],
         [("D4 reports", "reads", "read")],
         [("D4 reports", "writes", "write"),
          ("D7 history", "writes", "write")],
         [("D3 crews", "checks", "read"),
          ("D5 orders", "creates", "write")]],
    )


def fig_3_3_dfd_field():
    level1_diagram(
        "fig-3-3-dfd-level-1-field.svg",
        "Figure 3.3 — Repairing a problem and uploading proof",
        "Done by: Field Technician (process 4.0 in Figure 3.1)",
        [["4.1 See assigned order", "own crew only,", "status ASSIGNED"],
         ["4.2 Accept and start", "ACCEPTED, then", "IN_PROGRESS"],
         ["4.3 Upload proof", "BEFORE and AFTER", "photos"],
         ["4.4 Finish repair", "needs AFTER photo;", "order COMPLETED"]],
        [None, None, None],
        [[("D5 orders", "reads", "read")],
         [("D5 orders", "writes", "write"),
          ("D4 reports", "writes", "write")],
         [("D6 proof", "writes", "write")],
         [("D5 orders", "writes", "write"),
          ("D4 reports", "writes", "write")]],
    )


def fig_4_1_use_case():
    """Use cases UC-01 to UC-08. Every actor is linked to every use case
    they actually perform, including sign-in and the admin/guest cases."""
    b = []
    b.append(f'<rect x="305" y="95" width="490" height="700" rx="14" '
             f'fill="{PALE}" stroke="{TEAL}" stroke-width="2"/>')
    b.append(text(550, 132, "CivicPulse", size=19, weight="bold", fill=TEAL_DARK))
    cases = {  # key: (centre x, centre y, radius x, lines)
        "UC-01": (550, 195, 105, ["UC-01", "Sign in"]),
        "UC-02": (435, 310, 102, ["UC-02", "Report a problem"]),
        "UC-03": (670, 310, 102, ["UC-03", "Merge duplicates"]),
        "UC-06": (435, 425, 102, ["UC-06", "Confirm or reopen"]),
        "UC-04": (670, 425, 102, ["UC-04", "Assign a crew"]),
        "UC-08": (435, 540, 102, ["UC-08", "View public map,", "register"]),
        "UC-05": (670, 540, 102, ["UC-05", "Upload proof,", "finish repair"]),
        "UC-07": (550, 665, 140, ["UC-07", "Manage zones, crews,", "users and statistics"]),
    }
    for cx, cy, rx, lines in cases.values():
        b.append(f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="46" fill="white" '
                 f'stroke="{TEAL}" stroke-width="2"/>')
        leading = 21
        start_y = cy - (len(lines) - 1) * leading / 2 + 6
        for i, line in enumerate(lines):
            b.append(text(cx, start_y + i * leading, line, size=15,
                          weight="bold" if i == 0 else "normal"))
    # actors: guest + citizen left; dispatch, technician, admin right
    b.append(actor(140, 480, "Guest"))
    b.append(actor(140, 220, "Citizen"))
    b.append(actor(950, 220, "Dispatch\nOfficer"))
    b.append(actor(950, 450, "Field\nTechnician"))
    b.append(actor(950, 640, "Municipal\nAdmin"))
    # straight links
    links = [
        ((175, 540), "UC-08"),                    # guest
        ((175, 270), "UC-01"), ((175, 295), "UC-02"), ((175, 330), "UC-06"),
        ((915, 270), "UC-01"), ((915, 290), "UC-03"), ((915, 320), "UC-04"),
        ((915, 500), "UC-05"),                    # technician
        ((915, 680), "UC-07"),                    # admin
    ]
    for (x, y), key in links:
        cx, cy, rx, _ = cases[key]
        edge_x = cx - rx if x < cx else cx + rx
        b.append(plain_line(x, y, edge_x, cy))
    # technician and admin also sign in: route around the right side so the
    # lines do not cross the ovals
    b.append(plain_elbow([(915, 485), (845, 485), (845, 210), (655, 200)]))
    b.append(plain_elbow([(915, 660), (820, 660), (820, 180), (655, 185)]))
    b.append(text(550, 838,
                  "Guest does not sign in. Everyone else signs in first (UC-01).",
                  size=15, fill=GREY))
    b.append(text(550, 862,
                  "Admin can also merge, assign and upload proof; officer can view statistics.",
                  size=15, fill=GREY))
    save("fig-4-1-use-case-diagram.svg",
         svg(1100, 895, "Figure 4.1 — What each user can do", "\n".join(b)))


def fig_5_1_data_model():
    """The 7 data models. The code has no classes, so these are the tables.
    Main relationships drawn; the remaining user links are in Figure 7.2."""
    b = []
    users, _ = table_box(35, 120, 300, "users",
                         ["id", "name", "role", "crew_id (if technician)"])
    zones, _ = table_box(400, 120, 300, "district_zones",
                         ["id", "zone_code", "name", "sla_hours"])
    crews, _ = table_box(765, 120, 300, "field_crews",
                         ["id", "crew_code", "name", "status", "zone_id"])
    reports, _ = table_box(35, 390, 360, "incident_reports",
                           ["id", "tracking_code", "title, category, severity",
                            "status", "reporter_id, zone_id"])
    orders, _ = table_box(640, 390, 360, "dispatch_orders",
                          ["id", "order_code", "status, priority",
                           "incident_id, crew_id"])
    proofs, _ = table_box(640, 620, 360, "resolution_proofs",
                          ["id", "proof_type (BEFORE/AFTER)", "dispatch_order_id"])
    history, _ = table_box(35, 620, 360, "status_history",
                           ["id", "from_status, to_status", "incident_id"])
    b += [users, zones, crews, reports, orders, proofs, history]
    # relationships (box edges: top row ends y=280/307, middle y=390-577/550)
    b.append(elbow([(915, 120), (915, 88), (185, 88), (185, 120)]))  # crew -> users
    b.append(arrow(150, 280, 150, 390))                              # user -> reports
    b.append(arrow(470, 280, 340, 390))                              # zone -> reports
    b.append(arrow(700, 205, 765, 205))                              # zone -> crews
    b.append(arrow(915, 307, 880, 390))                              # crew -> orders
    b.append(arrow(395, 475, 640, 475))                              # report -> orders
    b.append(arrow(760, 550, 760, 620))                              # order -> proofs
    b.append(arrow(160, 577, 160, 620))                              # report -> history
    b.append(label(550, 88, "1 crew : 0..many technicians (users)"))
    b.append(label(215, 335, "1 : many"))
    b.append(label(455, 322, "1 : many"))
    b.append(label(732, 178, "1:many"))
    b.append(label(950, 348, "1 : many"))
    b.append(label(517, 452, "1 : many"))
    b.append(label(825, 585, "1 : many"))
    b.append(label(225, 598, "1 : many"))
    b.append(text(550, 790,
                  "Each box is one database table. Arrows go from the one to the many.",
                  size=16, fill=GREY))
    b.append(text(550, 816,
                  "Users also link to orders (dispatcher), proofs (uploader) and history — see Figure 7.2.",
                  size=15, fill=GREY))
    save("fig-5-1-class-diagram.svg",
         svg(1100, 850, "Figure 5.1 — The 7 kinds of saved data", "\n".join(b)))


def sequence(filename, title, participants, messages, spacing=58):
    """Simple sequence diagram. messages: (from, to, label, dashed).
    Labels are centred above their arrow; self-call labels sit right of
    the loop. Height is worked out from the number of messages."""
    n = len(participants)
    width = 1100
    xs = [140 + i * (width - 280) / (n - 1) for i in range(n)]
    height = 215 + spacing * len(messages) + 45
    b = []
    for x, name in zip(xs, participants):
        b.append(box(x - 95, 90, 190, 68, name.split("\n"), fill=LIGHT, size=16))
        b.append(f'<line x1="{x}" y1="158" x2="{x}" y2="{height - 35}" '
                 f'stroke="{BORDER}" stroke-width="2" stroke-dasharray="6 6"/>')
    y = 215
    for src, dst, label_text, dashed in messages:
        if src == dst:  # self-call: small loop to the right of the lifeline
            x = xs[src]
            b.append(f'<path d="M{x} {y} L{x + 55} {y} L{x + 55} {y + 30} '
                     f'L{x} {y + 30}" fill="none" stroke="{INK}" '
                     f'stroke-width="2" marker-end="url(#arrow)"/>')
            b.append(label(x + 68, y + 15, label_text, anchor="start", bg=False))
        else:
            b.append(arrow(xs[src], y, xs[dst], y, dashed=dashed,
                           colour=GREY if dashed else INK))
            b.append(label((xs[src] + xs[dst]) / 2, y - 18, label_text, bg=False))
        y += spacing
    save(filename, svg(width, height, title, "\n".join(b)))


def fig_6_1_seq_sign_in():
    sequence(
        "fig-6-1-seq-auth.svg",
        "Figure 6.1 — Signing in",
        ["User", "React app\n(browser)", "Express API", "Database"],
        [(0, 1, "1. Enter email and password", False),
         (1, 2, "2. Send login request", False),
         (2, 3, "3. Find user by email", False),
         (3, 2, "4. User record (or none)", True),
         (2, 2, "5. Check password, make token (24h)", False),
         (2, 1, "6. Token and user details", True),
         (1, 0, "7. Show dashboard for the role", True)],
    )


def fig_6_2_seq_report():
    sequence(
        "fig-6-2-seq-report-submit.svg",
        "Figure 6.2 — Reporting a problem",
        ["Citizen", "React app\n(browser)", "Express API", "Database"],
        [(0, 1, "1. Pin location, fill form, add photo", False),
         (1, 2, "2. Send report with token", False),
         (2, 2, "3. Check token + input", False),
         (2, 3, "4. Find zone, look for duplicates", False),
         (3, 2, "5. Zone + possible duplicates", True),
         (2, 3, "6. Save report + history", False),
         (2, 1, "7. Tracking code and duplicate warning", True),
         (1, 0, "8. Show tracking code", True)],
    )


def fig_6_3_seq_dispatch():
    sequence(
        "fig-6-3-seq-dispatch-confirm.svg",
        "Figure 6.3 — Assigning a crew and finishing the repair",
        ["Dispatch\nOfficer", "React app\n(browser)", "Express API",
         "Database", "Field\nTechnician"],
        [(0, 1, "1. Choose crew and priority", False),
         (1, 2, "2. Send assignment", False),
         (2, 3, "3. Check report and crew are free", False),
         (3, 2, "4. Crew is available", True),
         (2, 3, "5. Save order (ASSIGNED)", False),
         (2, 1, "6. Assignment saved", True),
         (4, 1, "7. Accept, start, upload proof photos", False),
         (1, 2, "8. Send proof photo", False),
         (2, 3, "9. Save proof photo", False),
         (4, 1, "10. Mark repair finished", False),
         (1, 2, "11. Send finish request", False),
         (2, 3, "12. Check AFTER photo, complete", False),
         (2, 1, "13. Done — citizen must confirm", True)],
        spacing=54,
    )


def fig_7_1_architecture():
    b = []
    b.append(box(35, 300, 170, 110, ["User"], size=17))
    b.append(box(265, 255, 265, 200,
                 ["Browser", "React 19 + Vite app", "plain CSS", "Leaflet map"],
                 fill=LIGHT, size=16))
    b.append(box(600, 255, 265, 200,
                 ["Server", "Node.js + Express 4 API", "JWT login, Zod checks",
                  "photo upload (Multer)"],
                 fill=LIGHT, size=16))
    b.append(box(925, 255, 150, 200,
                 ["Database", "SQLite locally,", "PostgreSQL", "on Render"],
                 fill=LIGHT, size=16))
    b.append(box(265, 110, 265, 80, ["OpenStreetMap", "map tiles"], size=16))
    b.append(arrow(205, 355, 265, 355))
    b.append(arrow(397, 190, 397, 255))
    b.append(arrow(530, 330, 600, 330, both=True))
    b.append(arrow(865, 330, 925, 330, both=True))
    b.append(label(235, 330, "uses"))
    b.append(label(455, 222, "tiles"))
    b.append(label(565, 300, "JSON"))
    b.append(label(895, 305, "SQL"))
    b.append(box(265, 520, 810, 130,
                 ["On Render: one web service + one database",
                  "The server also serves the built React app in production.",
                  "Photos are saved as base64 text in the database (max 2.5 MB each)."],
                 fill=PALE, stroke=BORDER, size=16, bold_first=True))
    save("fig-7-1-architecture-3tier.svg",
         svg(1100, 710, "Figure 7.1 — How the parts fit together", "\n".join(b)))


def fig_7_2_er():
    """ER diagram: 7 tables, key fields, and every foreign-key link drawn,
    including dispatcher/uploader/changed-by and merged-into."""
    b = []
    zones, _ = table_box(35, 120, 300, "district_zones",
                         ["id (PK)", "zone_code", "name", "sla_hours"])
    crews, _ = table_box(400, 120, 300, "field_crews",
                         ["id (PK)", "crew_code", "status", "zone_id (FK)"])
    users, _ = table_box(765, 120, 300, "users",
                         ["id (PK)", "name", "role", "crew_id (FK)"])
    reports, _ = table_box(35, 405, 360, "incident_reports",
                           ["id (PK)", "tracking_code", "status",
                            "reporter_id (FK)", "zone_id (FK)",
                            "merged_into_id (FK)"])
    orders, _ = table_box(640, 405, 360, "dispatch_orders",
                          ["id (PK)", "order_code", "status",
                           "incident_id (FK)", "crew_id (FK)",
                           "dispatcher_id (FK)"])
    history, _ = table_box(35, 695, 360, "status_history",
                           ["id (PK)", "from_status, to_status",
                            "incident_id (FK)", "changed_by_id (FK)"])
    proofs, _ = table_box(640, 695, 360, "resolution_proofs",
                          ["id (PK)", "proof_type",
                           "dispatch_order_id (FK)", "uploaded_by_id (FK)"])
    b += [zones, crews, users, reports, orders, history, proofs]
    # main links
    b.append(arrow(335, 200, 400, 200))                    # zone -> crews
    b.append(arrow(700, 200, 765, 200))                    # crew -> users
    b.append(arrow(150, 280, 150, 405))                    # zone -> reports
    b.append(arrow(880, 280, 330, 405))                    # user -> reports
    b.append(arrow(650, 280, 760, 405))                    # crew -> orders
    b.append(arrow(395, 512, 640, 512))                    # report -> orders
    b.append(arrow(160, 619, 160, 695))                    # report -> history
    b.append(arrow(760, 619, 760, 695))                    # order -> proofs
    # remaining foreign keys, routed around the outside
    b.append(elbow([(1065, 215), (1090, 215), (1090, 545), (1000, 545)]))   # dispatcher
    b.append(elbow([(1065, 250), (1120, 250), (1120, 760), (1000, 760)]))   # uploader
    b.append(elbow([(880, 120), (880, 88), (18, 88), (18, 760), (35, 760)]))  # changed_by
    b.append(elbow([(395, 575), (455, 575), (455, 640), (395, 640)]))       # merged_into
    # labels in clear space, with white backing
    b.append(label(367, 178, "1:many"))
    b.append(label(732, 178, "1:many"))
    b.append(label(215, 342, "1 : many"))
    b.append(label(640, 322, "1 : many"))
    b.append(label(745, 322, "1 : many"))
    b.append(label(517, 490, "1 : many"))
    b.append(label(225, 657, "1 : many"))
    b.append(label(825, 657, "1 : many"))
    b.append(label(1028, 380, "dispatcher\n1 : many"))
    b.append(label(1045, 672, "uploaded by\n1 : many"))
    b.append(label(450, 68, "changed by: 1 user : many history rows"))
    b.append(label(520, 607, "0..many duplicates\nmerged into main"))
    b.append(text(575, 900,
                  "PK = main ID of the row.  FK = ID of a row in another table.  Arrows go from the one to the many.",
                  size=15, fill=GREY))
    save("fig-7-2-er-diagram.svg",
         svg(1150, 940, "Figure 7.2 — Database tables and links", "\n".join(b)))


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
