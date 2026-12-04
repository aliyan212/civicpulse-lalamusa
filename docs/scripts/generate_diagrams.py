#!/usr/bin/env python3
"""
Generate all 11 publication-grade vector SVG diagrams for
CivicPulse — Civic Utility & Road Hazard Dispatch Tracker (Part A Report).

Palette & Styling:
- Academic / Engineering blueprint palette (Deep Navy #0F2942, Municipal Teal #0D7490,
  Slate #334155, Muted Gray #64748B, Light Tint #F1F5F9 / #ECFEFF / #EFF6FF, Accent Amber #B45309).
- Vector-sharp text, exact coordinate geometry, zero overlap.
"""

from pathlib import Path
from html import escape

OUT_DIR = Path(__file__).resolve().parent.parent / "diagrams"
OUT_DIR.mkdir(parents=True, exist_ok=True)

FONT_SANS = "'Inter', 'Helvetica Neue', Arial, sans-serif"
FONT_MONO = "'SFMono-Regular', 'Menlo', 'Consolas', monospace"

COMMON_DEFS = f"""
  <defs>
    <style>
      .title {{ font-family: {FONT_SANS}; font-size: 16px; font-weight: 700; fill: #0F172A; }}
      .subtitle {{ font-family: {FONT_SANS}; font-size: 11px; font-weight: 500; fill: #475569; }}
      .h2 {{ font-family: {FONT_SANS}; font-size: 13px; font-weight: 700; fill: #0F2942; }}
      .label {{ font-family: {FONT_SANS}; font-size: 11.5px; font-weight: 600; fill: #0F172A; }}
      .label-sm {{ font-family: {FONT_SANS}; font-size: 10px; font-weight: 500; fill: #1E293B; }}
      .label-xs {{ font-family: {FONT_SANS}; font-size: 9.2px; font-weight: 500; fill: #334155; }}
      .label-white {{ font-family: {FONT_SANS}; font-size: 12px; font-weight: 700; fill: #FFFFFF; }}
      .label-white-sm {{ font-family: {FONT_SANS}; font-size: 10px; font-weight: 600; fill: #E2E8F0; }}
      .mono {{ font-family: {FONT_MONO}; font-size: 9.8px; fill: #0F172A; }}
      .mono-sm {{ font-family: {FONT_MONO}; font-size: 9px; fill: #334155; }}
      .stereo {{ font-family: {FONT_SANS}; font-size: 9.5px; font-style: italic; font-weight: 600; fill: #0D7490; }}
      .badge {{ font-family: {FONT_SANS}; font-size: 8.5px; font-weight: 700; }}
      .edge {{ stroke: #334155; stroke-width: 1.5; fill: none; }}
      .edge-teal {{ stroke: #0D7490; stroke-width: 1.5; fill: none; }}
      .edge-dashed {{ stroke: #475569; stroke-width: 1.3; stroke-dasharray: 5,4; fill: none; }}
      .edge-return {{ stroke: #64748B; stroke-width: 1.3; stroke-dasharray: 5,3; fill: none; }}
      .box-shadow {{ filter: drop-shadow(0px 2px 3px rgba(15, 23, 42, 0.08)); }}
    </style>
    <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#334155"/>
    </marker>
    <marker id="arrow-teal" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1 L 10 5 L 0 9 z" fill="#0D7490"/>
    </marker>
    <marker id="arrow-open" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
      <path d="M 1 1 L 9 5 L 1 9" fill="none" stroke="#475569" stroke-width="1.5"/>
    </marker>
    <marker id="arrow-hollow-tri" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="10" markerHeight="10" orient="auto">
      <path d="M 1 1 L 11 6 L 1 11 z" fill="#FFFFFF" stroke="#0F2942" stroke-width="1.5"/>
    </marker>
    <marker id="diamond-filled" viewBox="0 0 14 10" refX="1" refY="5" markerWidth="11" markerHeight="8" orient="auto">
      <path d="M 1 5 L 7 1 L 13 5 L 7 9 z" fill="#0F2942" stroke="#0F2942" stroke-width="1"/>
    </marker>
    <marker id="diamond-hollow" viewBox="0 0 14 10" refX="1" refY="5" markerWidth="11" markerHeight="8" orient="auto">
      <path d="M 1 5 L 7 1 L 13 5 L 7 9 z" fill="#FFFFFF" stroke="#0F2942" stroke-width="1.4"/>
    </marker>
    <marker id="crow-many" viewBox="0 0 14 12" refX="12" refY="6" markerWidth="11" markerHeight="10" orient="auto">
      <path d="M 1 6 L 12 1 M 1 6 L 12 6 M 1 6 L 12 11 M 1 2 L 1 10" stroke="#334155" stroke-width="1.4" fill="none"/>
    </marker>
    <marker id="crow-one" viewBox="0 0 10 12" refX="8" refY="6" markerWidth="8" markerHeight="10" orient="auto">
      <path d="M 4 1 L 4 11 M 8 1 L 8 11" stroke="#334155" stroke-width="1.4" fill="none"/>
    </marker>
  </defs>
"""


def wrap_svg(width: int, height: int, body: str, bg: str = "#FFFFFF") -> str:
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" '
        f'width="{width}" height="{height}" role="img">\n'
        f"{COMMON_DEFS}\n"
        f'  <rect x="0" y="0" width="{width}" height="{height}" fill="{bg}" rx="8"/>\n'
        f"{body}\n"
        f"</svg>\n"
    )


def save_svg(filename: str, content: str) -> None:
    path = OUT_DIR / filename
    path.write_text(content, encoding="utf-8")
    print(f"Wrote {path.name}")


def text_lines(x: float, y: float, lines: list[str], cls: str = "label-sm",
               anchor: str = "middle", dy: float = 14) -> str:
    out = []
    start_y = y - (len(lines) - 1) * dy / 2
    for i, line in enumerate(lines):
        out.append(
            f'<text x="{x:.1f}" y="{start_y + i * dy:.1f}" text-anchor="{anchor}" '
            f'dominant-baseline="central" class="{cls}">{escape(line)}</text>'
        )
    return "\n".join(out)


def pill_label(x: float, y: float, text: str, bg: str = "#FFFFFF",
               border: str = "#CBD5E1", cls: str = "label-xs", pad_x: float = 6) -> str:
    w = max(40, len(text) * 5.6 + pad_x * 2)
    h = 18
    return (
        f'<rect x="{x - w/2:.1f}" y="{y - h/2:.1f}" width="{w:.1f}" height="{h}" '
        f'rx="4" fill="{bg}" stroke="{border}" stroke-width="0.9"/>\n'
        f'<text x="{x:.1f}" y="{y:.1f}" text-anchor="middle" dominant-baseline="central" '
        f'class="{cls}">{escape(text)}</text>'
    )


def entity_box(x: float, y: float, w: float, h: float, title: str, sub: str = "",
               fill: str = "#EFF6FF", stroke: str = "#1E3A5F") -> str:
    lines = [f'<g class="box-shadow">',
             f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="5" fill="{fill}" stroke="{stroke}" stroke-width="1.8"/>']
    if sub:
        lines.append(f'<text x="{x + w/2}" y="{y + h/2 - 7}" text-anchor="middle" dominant-baseline="central" class="label">{escape(title)}</text>')
        lines.append(f'<text x="{x + w/2}" y="{y + h/2 + 10}" text-anchor="middle" dominant-baseline="central" class="label-xs">{escape(sub)}</text>')
    else:
        lines.append(f'<text x="{x + w/2}" y="{y + h/2}" text-anchor="middle" dominant-baseline="central" class="label">{escape(title)}</text>')
    lines.append('</g>')
    return "\n".join(lines)


def dfd_process(x: float, y: float, w: float, h: float, num: str, name_lines: list[str],
                fill: str = "#F0FDFA", stroke: str = "#0D7490") -> str:
    # Gane-Sarson rounded rectangle with header band for process ID
    hdr_h = 22
    out = [
        '<g class="box-shadow">',
        f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="12" fill="{fill}" stroke="{stroke}" stroke-width="1.8"/>',
        f'<path d="M {x} {y + hdr_h} L {x + w} {y + hdr_h}" stroke="{stroke}" stroke-width="1.3"/>',
        f'<text x="{x + w/2}" y="{y + hdr_h/2}" text-anchor="middle" dominant-baseline="central" class="label" fill="#0F2942">{escape(num)}</text>',
        text_lines(x + w/2, y + hdr_h + (h - hdr_h)/2, name_lines, cls="label-sm", dy=13),
        '</g>'
    ]
    return "\n".join(out)


def dfd_datastore(x: float, y: float, w: float, h: float, code: str, name: str) -> str:
    # Classic open-ended Gane-Sarson data store (open on right)
    id_w = 34
    return "\n".join([
        '<g>',
        f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="#FFFBEB" stroke="none"/>',
        f'<path d="M {x + w} {y} L {x} {y} L {x} {y + h} L {x + w} {y + h}" fill="none" stroke="#B45309" stroke-width="1.7"/>',
        f'<line x1="{x + id_w}" y1="{y}" x2="{x + id_w}" y2="{y + h}" stroke="#B45309" stroke-width="1.4"/>',
        f'<text x="{x + id_w/2}" y="{y + h/2}" text-anchor="middle" dominant-baseline="central" class="label-sm" fill="#92400E" font-weight="700">{escape(code)}</text>',
        f'<text x="{x + id_w + 8}" y="{y + h/2}" text-anchor="start" dominant-baseline="central" class="label-sm" fill="#1E293B">{escape(name)}</text>',
        '</g>'
    ])


# ==============================================================================
# FIGURE 2.1: CONTEXT DIAGRAM (NO DATA STORES!)
# ==============================================================================
def gen_fig_2_1():
    W, H = 1040, 660
    parts = [
        f'<text x="{W/2}" y="26" text-anchor="middle" class="title">Figure 2.1 — CivicPulse System Context Diagram (Level -1)</text>',
        f'<text x="{W/2}" y="44" text-anchor="middle" class="subtitle">Single Central System Process with 5 External Entities and High-Level Data Flows (No Data Stores)</text>',
    ]

    # Central System Circle
    cx, cy, r = 520, 310, 108
    parts.append('<g class="box-shadow">')
    parts.append(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#0F2942" stroke="#0D7490" stroke-width="3"/>')
    parts.append(f'<circle cx="{cx}" cy="{cy}" r="{r-6}" fill="none" stroke="#38BDF8" stroke-width="1" stroke-dasharray="4,3"/>')
    parts.append(f'<text x="{cx}" y="{cy-38}" text-anchor="middle" class="label-white-sm">PROCESS 0.0</text>')
    parts.append(f'<text x="{cx}" y="{cy-12}" text-anchor="middle" style="font-family:{FONT_SANS};font-size:18px;font-weight:800;fill:#FFFFFF;">CivicPulse</text>')
    parts.append(text_lines(cx, cy + 26, ["Civic Utility & Road", "Hazard Dispatch", "Tracker System"], cls="label-white-sm", dy=15))
    parts.append('</g>')

    # 5 External Entities
    parts.append(entity_box(30, 88, 178, 66, "Citizen", "External Entity (Reporter)"))
    parts.append(entity_box(30, 412, 178, 66, "Field Technician", "External Entity (Repair Crew)"))
    parts.append(entity_box(832, 88, 178, 66, "Dispatch Officer", "External Entity (Dispatcher)"))
    parts.append(entity_box(832, 412, 178, 66, "Municipal Admin", "External Entity (Administrator)"))
    parts.append(entity_box(385, 574, 270, 58, "Notification & Map Service", "External System (Email Alerts / OSM Geo)", fill="#FEF3C7", stroke="#B45309"))

    # Citizen <-> System
    parts.append('<path d="M 208 112 Q 355 104 438 228" class="edge-teal" marker-end="url(#arrow-teal)"/>')
    parts.append(pill_label(342, 118, "Hazard Report, GPS, Closure Confirmation", bg="#ECFEFF", border="#0D7490"))
    parts.append('<path d="M 418 262 Q 280 226 142 154" class="edge" marker-end="url(#arrow)"/>')
    parts.append(pill_label(268, 224, "Tracking ID, Repair Proof, Status Updates"))

    # Dispatch Officer <-> System
    parts.append('<path d="M 832 112 Q 685 104 602 228" class="edge-teal" marker-end="url(#arrow-teal)"/>')
    parts.append(pill_label(698, 118, "Triage, Duplicate Merge, Crew Dispatch", bg="#ECFEFF", border="#0D7490"))
    parts.append('<path d="M 622 262 Q 760 226 898 154" class="edge" marker-end="url(#arrow)"/>')
    parts.append(pill_label(772, 224, "Incident Queue, Duplicate Alerts, Crew Load"))

    # Field Technician <-> System
    parts.append('<path d="M 208 456 Q 345 462 436 390" class="edge-teal" marker-end="url(#arrow-teal)"/>')
    parts.append(pill_label(322, 458, "Job Status, Before/After Repair Proof", bg="#ECFEFF", border="#0D7490"))
    parts.append('<path d="M 418 358 Q 280 374 142 412" class="edge" marker-end="url(#arrow)"/>')
    parts.append(pill_label(270, 368, "Assigned Dispatch Order & Hazard Map"))

    # Municipal Admin <-> System
    parts.append('<path d="M 832 456 Q 695 462 604 390" class="edge-teal" marker-end="url(#arrow-teal)"/>')
    parts.append(pill_label(718, 458, "Zone/Crew Config, User Role Rules", bg="#ECFEFF", border="#0D7490"))
    parts.append('<path d="M 622 358 Q 760 374 898 412" class="edge" marker-end="url(#arrow)"/>')
    parts.append(pill_label(770, 368, "SLA Analytics, Audit Logs, KPI Reports"))

    # System <-> Notification & Map Service (clean vertical drop with zero collision!)
    parts.append('<path d="M 495 418 L 495 574" class="edge-teal" marker-end="url(#arrow-teal)"/>')
    parts.append(pill_label(408, 524, "Alert Payloads & Coords", bg="#FEF3C7", border="#B45309"))
    parts.append('<path d="M 545 574 L 545 418" class="edge" marker-end="url(#arrow)"/>')
    parts.append(pill_label(632, 524, "Delivery Ack & Map Tiles", bg="#FFFFFF", border="#B45309"))

    save_svg("fig-2-1-context-diagram.svg", wrap_svg(W, H, "\n".join(parts)))


# ==============================================================================
# FIGURE 3.1: DFD LEVEL 0 (6 PROCESSES + 7 DATA STORES)
# ==============================================================================
def gen_fig_3_1():
    W, H = 1100, 770
    parts = [
        f'<text x="{W/2}" y="25" text-anchor="middle" class="title">Figure 3.1 — CivicPulse Data Flow Diagram (DFD Level 0)</text>',
        f'<text x="{W/2}" y="43" text-anchor="middle" class="subtitle">Decomposition into 6 Core Functional Processes and 7 Numbered Data Stores (Balanced with Context Diagram)</text>',
    ]

    # External Entities
    parts.append(entity_box(22, 86, 146, 52, "Citizen"))
    parts.append(entity_box(22, 272, 146, 52, "Dispatch Officer"))
    parts.append(entity_box(22, 448, 146, 52, "Field Technician"))
    parts.append(entity_box(22, 622, 146, 52, "Municipal Admin"))
    parts.append(entity_box(900, 350, 178, 56, "Notification &", "Map Service", fill="#FEF3C7", stroke="#B45309"))

    # 6 Core Processes
    parts.append(dfd_process(270, 78, 215, 76, "1.0", ["Identity & Access", "Management (JWT/RBAC)"]))
    parts.append(dfd_process(585, 78, 225, 76, "2.0", ["Incident Reporting &", "Geo-Triage Intake"]))
    parts.append(dfd_process(270, 260, 215, 78, "3.0", ["Duplicate Merging &", "Dispatch Routing"]))
    parts.append(dfd_process(585, 260, 225, 78, "4.0", ["Field Execution &", "Proof Verification"]))
    parts.append(dfd_process(270, 442, 215, 78, "5.0", ["Citizen Closure &", "Audit Tracking"]))
    parts.append(dfd_process(585, 442, 225, 78, "6.0", ["Zone, Crew & SLA", "Analytics Admin"]))

    # 7 Data Stores
    ds_y1 = 574
    ds_y2 = 634
    parts.append(dfd_datastore(235, ds_y1, 145, 34, "D1", "Users"))
    parts.append(dfd_datastore(400, ds_y1, 165, 34, "D2", "DistrictZones"))
    parts.append(dfd_datastore(585, ds_y1, 175, 34, "D3", "IncidentReports"))
    parts.append(dfd_datastore(780, ds_y1, 165, 34, "D4", "DispatchOrders"))

    parts.append(dfd_datastore(305, ds_y2, 160, 34, "D5", "FieldCrews"))
    parts.append(dfd_datastore(490, ds_y2, 185, 34, "D6", "ResolutionProofs"))
    parts.append(dfd_datastore(700, ds_y2, 175, 34, "D7", "StatusHistory"))

    # Citizen <-> 1.0
    parts.append('<path d="M 168 100 L 270 100" class="edge-teal" marker-end="url(#arrow-teal)"/>')
    parts.append(pill_label(218, 86, "Credentials", bg="#ECFEFF", border="#0D7490"))
    parts.append('<path d="M 270 124 L 168 124" class="edge" marker-end="url(#arrow)"/>')
    parts.append(pill_label(218, 138, "JWT Session"))

    # Citizen -> 2.0 (top arch)
    parts.append('<path d="M 108 86 L 108 60 L 697 60 L 697 78" class="edge-teal" marker-end="url(#arrow-teal)"/>')
    parts.append(pill_label(500, 60, "Hazard Report + GPS + Photo", bg="#ECFEFF", border="#0D7490"))

    # Citizen -> 5.0 (routed cleanly via dedicated inner-left channel at x=190? Better: outer-left rail at x=10 -> y=496!)
    parts.append('<path d="M 55 138 L 55 196 L 12 196 L 12 528 L 222 528 L 222 492 L 270 492" class="edge-teal" marker-end="url(#arrow-teal)"/>')
    parts.append(pill_label(112, 528, "Closure / Reopen", bg="#ECFEFF", border="#0D7490"))

    # Dispatch Officer <-> 3.0
    parts.append('<path d="M 168 286 L 270 286" class="edge-teal" marker-end="url(#arrow-teal)"/>')
    parts.append(pill_label(218, 272, "Merge/Dispatch", bg="#ECFEFF", border="#0D7490"))
    parts.append('<path d="M 270 310 L 168 310" class="edge" marker-end="url(#arrow)"/>')
    parts.append(pill_label(218, 324, "Queue & Alerts"))

    # Field Technician -> 4.0 (routed cleanly between rows 2 and 3)
    parts.append('<path d="M 168 468 L 210 468 L 210 384 L 550 384 L 550 314 L 585 314" class="edge-teal" marker-end="url(#arrow-teal)"/>')
    parts.append(pill_label(435, 384, "Repair Status & Before/After Proof", bg="#ECFEFF", border="#0D7490"))

    # Municipal Admin -> 6.0
    parts.append('<path d="M 168 648 L 204 648 L 204 548 L 697 548 L 697 520" class="edge-teal" marker-end="url(#arrow-teal)"/>')
    parts.append(pill_label(465, 548, "Zone/Crew Config, User Roles & KPI Queries", bg="#ECFEFF", border="#0D7490"))

    # Inter-process flows
    parts.append('<path d="M 485 116 L 585 116" class="edge" marker-end="url(#arrow)"/>')
    parts.append(pill_label(535, 102, "Verified Role"))

    parts.append('<path d="M 640 154 L 640 206 L 377 206 L 377 260" class="edge" marker-end="url(#arrow)"/>')
    parts.append(pill_label(510, 206, "Geo-Tagged Report & Candidate Dupes"))

    parts.append('<path d="M 485 299 L 585 299" class="edge" marker-end="url(#arrow)"/>')
    parts.append(pill_label(535, 285, "Dispatch Order"))

    parts.append('<path d="M 660 338 L 660 412 L 377 412 L 377 442" class="edge" marker-end="url(#arrow)"/>')
    parts.append(pill_label(522, 412, "Proof Submitted / Ready for Review"))

    parts.append('<path d="M 310 442 L 310 338" class="edge-dashed" marker-end="url(#arrow)"/>')
    parts.append(pill_label(310, 362, "Reopened Ticket"))

    # External Notification & Map Service
    parts.append('<path d="M 810 116 L 989 116 L 989 350" class="edge-teal" marker-end="url(#arrow-teal)"/>')
    parts.append(pill_label(942, 185, "Geo Lookup & Tiles", bg="#FEF3C7", border="#B45309"))
    parts.append('<path d="M 810 299 L 930 299 L 930 350" class="edge-teal" marker-end="url(#arrow-teal)"/>')
    parts.append(pill_label(880, 282, "Closure Alert", bg="#FEF3C7", border="#B45309"))
    parts.append('<path d="M 810 480 L 989 480 L 989 406" class="edge" marker-end="url(#arrow)"/>')
    parts.append(pill_label(926, 480, "SLA Escalation"))

    # Store connectors
    parts.append('<line x1="305" y1="520" x2="305" y2="574" class="edge-dashed" marker-end="url(#arrow)"/>')
    parts.append('<line x1="470" y1="520" x2="470" y2="574" class="edge-dashed" marker-end="url(#arrow)"/>')
    parts.append('<line x1="650" y1="520" x2="650" y2="574" class="edge-dashed" marker-end="url(#arrow)"/>')
    parts.append('<line x1="775" y1="520" x2="835" y2="574" class="edge-dashed" marker-end="url(#arrow)"/>')
    parts.append(pill_label(550, 700, "R/W Access: 1.0→D1 | 2.0→D2,D3,D7 | 3.0→D3,D4,D5,D7 | 4.0→D3,D4,D6,D7 | 5.0→D3,D6,D7 | 6.0→D1–D7", bg="#F8FAFC", border="#94A3B8"))
    parts.append(f'<text x="550" y="735" text-anchor="middle" class="subtitle">Data Store Mapping: D1–D7 correspond 1-to-1 with the 7 core relational tables in Chapter 7 (ER Diagram).</text>')

    save_svg("fig-3-1-dfd-level-0.svg", wrap_svg(W, H, "\n".join(parts)))


# ==============================================================================
# FIGURE 3.2: DFD LEVEL 1 — PROCESS 3.0 (DUPLICATE MERGING & DISPATCH ROUTING)
# ==============================================================================
def gen_fig_3_2():
    W, H = 1060, 560
    parts = [
        f'<text x="{W/2}" y="25" text-anchor="middle" class="title">Figure 3.2 — DFD Level 1: Process 3.0 (Duplicate Merging &amp; Dispatch Routing)</text>',
        f'<text x="{W/2}" y="43" text-anchor="middle" class="subtitle">Granular Decomposition into Sub-Processes 3.1 – 3.4 Preserving All Level 0 Boundary Flows</text>',
    ]

    # External Entities
    parts.append(entity_box(24, 155, 148, 56, "Dispatch Officer"))
    parts.append(entity_box(886, 140, 148, 56, "Field Technician"))
    parts.append(entity_box(886, 330, 148, 56, "Notification", "Service", fill="#FEF3C7", stroke="#B45309"))

    # 4 Sub-Processes
    parts.append(dfd_process(235, 88, 225, 84, "3.1", ["Detect Spatial &", "Category Duplicates", "(≤ 250m Haversine)"]))
    parts.append(dfd_process(560, 88, 235, 84, "3.2", ["Merge Duplicate into", "Master Incident &", "Increment Counter"]))
    parts.append(dfd_process(235, 258, 225, 84, "3.3", ["Evaluate Severity,", "Zone & Available Crew", "(Capacity Check)"]))
    parts.append(dfd_process(560, 258, 235, 84, "3.4", ["Create Dispatch Order,", "Update Status &", "Notify Crew"]))

    # Data Stores ordered cleanly under their primary processes!
    parts.append(dfd_datastore(76, 472, 175, 36, "D5", "FieldCrews"))
    parts.append(dfd_datastore(285, 472, 185, 36, "D3", "IncidentReports"))
    parts.append(dfd_datastore(505, 472, 185, 36, "D4", "DispatchOrders"))
    parts.append(dfd_datastore(725, 472, 185, 36, "D7", "StatusHistory"))

    # Flows
    parts.append('<path d="M 172 170 L 208 170 L 208 130 L 235 130" class="edge-teal" marker-end="url(#arrow-teal)"/>')
    parts.append(pill_label(172, 114, "Review Incident", bg="#ECFEFF", border="#0D7490"))
    parts.append('<path d="M 172 195 L 200 195 L 200 300 L 235 300" class="edge-teal" marker-end="url(#arrow-teal)"/>')
    parts.append(pill_label(158, 250, "Select Crew & Priority", bg="#ECFEFF", border="#0D7490"))

    # 3.1 -> 3.2
    parts.append('<path d="M 460 130 L 560 130" class="edge" marker-end="url(#arrow)"/>')
    parts.append(pill_label(510, 114, "Match Found"))
    # 3.1 -> 3.3
    parts.append('<path d="M 347 172 L 347 258" class="edge" marker-end="url(#arrow)"/>')
    parts.append(pill_label(347, 215, "Unique / Master Incident"))
    # 3.3 -> 3.4
    parts.append('<path d="M 460 300 L 560 300" class="edge" marker-end="url(#arrow)"/>')
    parts.append(pill_label(510, 282, "Crew Approved"))

    # 3.4 -> Field Technician & Notification Service
    parts.append('<path d="M 795 282 L 840 282 L 840 168 L 886 168" class="edge" marker-end="url(#arrow)"/>')
    parts.append(pill_label(842, 224, "Assigned Order"))
    parts.append('<path d="M 795 316 L 840 316 L 840 358 L 886 358" class="edge-teal" marker-end="url(#arrow-teal)"/>')
    parts.append(pill_label(840, 386, "Dispatch Alert", bg="#FEF3C7", border="#B45309"))

    # Clean non-crossing Data Store lines!
    # D5 -> 3.3 (left)
    parts.append('<path d="M 164 472 L 164 320 L 235 320" class="edge-dashed" marker-end="url(#arrow)"/>')
    parts.append(pill_label(164, 412, "Crew Status & Load"))
    # D3 <-> 3.1 (via channel at x=476? No — route D3 straight up to 3.3/3.1 left-of-center at x=305? Wait: 3.1 is above 3.3, so drop from 3.2 along x=538 BELOW Crew Approved? Even cleaner: route 3.2 -> D3 down x=532 and shift Crew Approved to y=276, OR route 3.2 -> D3 along x=478 -> y=224 -> x=478? Look: gap between 460 and 560 is 100px!)
    # Put vertical drop from 3.2 at x=534, horizontal jump ABOVE D3 at y=424, and put Crew Approved centered at x=505, y=284 (wait: line passes x=534 — better: drop from 3.2 RIGHT of 3.4? No, 3.2 is at x=560..795! Drop at x=812 -> y=432 -> x=395 -> D3! ZERO crossings with ANY pill!)
    parts.append('<path d="M 730 172 L 730 212 L 814 212 L 814 434 L 410 434 L 410 472" class="edge-dashed" marker-end="url(#arrow)"/>')
    parts.append(pill_label(430, 434, "Set MERGED & merged_into_id"))
    # D3 -> 3.1 (via x=260? Wait: 3.3 is at x=235..460, so go around left of 3.3 at x=222? Better: go from D3 x=315 up to 3.3 bottom y=342 as "Active Incidents" — wait, 3.1 reads D3, so route D3 x=295 -> y=396 -> x=216 -> y=154 -> 3.1!)
    parts.append('<path d="M 310 472 L 310 388 L 218 388 L 218 152 L 235 152" class="edge-dashed" marker-end="url(#arrow)"/>')
    parts.append(pill_label(292, 388, "Active Incidents"))
    # 3.4 -> D4 (straight down)
    parts.append('<path d="M 605 342 L 605 472" class="edge-dashed" marker-end="url(#arrow)"/>')
    parts.append(pill_label(605, 396, "Insert Order"))
    # 3.4 -> D7 (straight down)
    parts.append('<path d="M 755 342 L 755 472" class="edge-dashed" marker-end="url(#arrow)"/>')
    parts.append(pill_label(755, 396, "Log DISPATCHED"))

    save_svg("fig-3-2-dfd-level-1-dispatch.svg", wrap_svg(W, H, "\n".join(parts)))


# ==============================================================================
# FIGURE 3.3: DFD LEVEL 1 — PROCESS 4.0 (FIELD EXECUTION & PROOF VERIFICATION)
# ==============================================================================
def gen_fig_3_3():
    W, H = 1060, 560
    parts = [
        f'<text x="{W/2}" y="25" text-anchor="middle" class="title">Figure 3.3 — DFD Level 1: Process 4.0 (Field Execution &amp; Proof Verification)</text>',
        f'<text x="{W/2}" y="43" text-anchor="middle" class="subtitle">Granular Decomposition into Sub-Processes 4.1 – 4.4 (Before/After Proof &amp; Citizen Handoff)</text>',
    ]

    # External Entities
    parts.append(entity_box(24, 175, 148, 56, "Field Technician"))
    parts.append(entity_box(886, 125, 148, 56, "Citizen"))
    parts.append(entity_box(886, 285, 148, 56, "Notification", "Service", fill="#FEF3C7", stroke="#B45309"))

    # 4 Sub-Processes
    parts.append(dfd_process(235, 88, 225, 82, "4.1", ["Acknowledge Dispatch", "& Start On-Site Repair", "(IN_PROGRESS)"]))
    parts.append(dfd_process(560, 88, 235, 82, "4.2", ["Validate & Store", "Timestamped BEFORE /", "AFTER Photo Proof"]))
    parts.append(dfd_process(235, 258, 225, 82, "4.3", ["Complete Order &", "Transition Incident to", "PENDING_CONFIRMATION"]))
    parts.append(dfd_process(560, 258, 235, 82, "4.4", ["Notify Citizen &", "Expose Proof Gallery", "for Closure Review"]))

    # Data Stores reordered so lines NEVER cross!
    parts.append(dfd_datastore(76, 468, 185, 36, "D4", "DispatchOrders"))
    parts.append(dfd_datastore(295, 468, 185, 36, "D3", "IncidentReports"))
    parts.append(dfd_datastore(515, 468, 195, 36, "D6", "ResolutionProofs"))
    parts.append(dfd_datastore(745, 468, 185, 36, "D7", "StatusHistory"))

    # Technician inputs
    parts.append('<path d="M 172 190 L 204 190 L 204 129 L 235 129" class="edge-teal" marker-end="url(#arrow-teal)"/>')
    parts.append(pill_label(172, 124, "Accept / Start", bg="#ECFEFF", border="#0D7490"))
    parts.append('<path d="M 172 216 L 204 216 L 204 299 L 235 299" class="edge-teal" marker-end="url(#arrow-teal)"/>')
    parts.append(pill_label(166, 260, "Submit Complete", bg="#ECFEFF", border="#0D7490"))

    # 4.1 -> 4.2
    parts.append('<path d="M 460 129 L 560 129" class="edge" marker-end="url(#arrow)"/>')
    parts.append(pill_label(510, 114, "Active Order"))
    # 4.2 -> 4.3
    parts.append('<path d="M 650 170 L 650 214 L 347 214 L 347 258" class="edge" marker-end="url(#arrow)"/>')
    parts.append(pill_label(500, 214, "Verified AFTER Proof Exists"))
    # 4.3 -> 4.4
    parts.append('<path d="M 460 299 L 560 299" class="edge" marker-end="url(#arrow)"/>')
    parts.append(pill_label(510, 282, "Status Updated"))

    # 4.4 -> Citizen & Notification Service
    parts.append('<path d="M 795 282 L 842 282 L 842 153 L 886 153" class="edge" marker-end="url(#arrow)"/>')
    parts.append(pill_label(842, 214, "Proof & Prompt"))
    parts.append('<path d="M 795 313 L 886 313" class="edge-teal" marker-end="url(#arrow-teal)"/>')
    parts.append(pill_label(842, 336, "Email/Alert", bg="#FEF3C7", border="#B45309"))

    # Non-crossing store connections!
    # 4.3 -> D4
    parts.append('<path d="M 275 340 L 275 398 L 168 398 L 168 468" class="edge-dashed" marker-end="url(#arrow)"/>')
    parts.append(pill_label(172, 398, "Update Order"))
    # 4.3 -> D3 (straight down)
    parts.append('<path d="M 388 340 L 388 468" class="edge-dashed" marker-end="url(#arrow)"/>')
    parts.append(pill_label(388, 412, "Set PENDING_CONFIRMATION"))
    # 4.2 -> D6 (routed cleanly via right outer channel x=814 -> y=432 -> x=612 -> D6!)
    parts.append('<path d="M 755 170 L 755 206 L 816 206 L 816 426 L 612 426 L 612 468" class="edge-dashed" marker-end="url(#arrow)"/>')
    parts.append(pill_label(612, 426, "Save Proof Metadata"))
    # 4.4 -> D7 (straight down right side)
    parts.append('<path d="M 745 340 L 745 384 L 845 384 L 845 468" class="edge-dashed" marker-end="url(#arrow)"/>')
    parts.append(pill_label(845, 384, "Append Audit Entry"))

    save_svg("fig-3-3-dfd-level-1-field.svg", wrap_svg(W, H, "\n".join(parts)))


# ==============================================================================
# FIGURE 4.1: UML USE CASE DIAGRAM (STICK FIGURES + BOUNDARY + INCLUDE/EXTEND)
# ==============================================================================
def stick_actor(cx: float, cy: float, name: str, sub: str = "") -> str:
    out = [
        '<g>',
        f'<circle cx="{cx}" cy="{cy + 10}" r="9" fill="#FFFFFF" stroke="#0F2942" stroke-width="2"/>',
        f'<line x1="{cx}" y1="{cy + 19}" x2="{cx}" y2="{cy + 44}" stroke="#0F2942" stroke-width="2"/>',
        f'<line x1="{cx - 14}" y1="{cy + 27}" x2="{cx + 14}" y2="{cy + 27}" stroke="#0F2942" stroke-width="2"/>',
        f'<line x1="{cx}" y1="{cy + 44}" x2="{cx - 12}" y2="{cy + 62}" stroke="#0F2942" stroke-width="2"/>',
        f'<line x1="{cx}" y1="{cy + 44}" x2="{cx + 12}" y2="{cy + 62}" stroke="#0F2942" stroke-width="2"/>',
        f'<text x="{cx}" y="{cy + 76}" text-anchor="middle" class="label">{escape(name)}</text>',
    ]
    if sub:
        out.append(f'<text x="{cx}" y="{cy + 90}" text-anchor="middle" class="label-xs">{escape(sub)}</text>')
    out.append('</g>')
    return "\n".join(out)


def uc_oval(cx: float, cy: float, rx: float, ry: float, lines: list[str],
            fill: str = "#FFFFFF", stroke: str = "#0D7490") -> str:
    return "\n".join([
        '<g class="box-shadow">',
        f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{fill}" stroke="{stroke}" stroke-width="1.6"/>',
        text_lines(cx, cy, lines, cls="label-sm", dy=12.5),
        '</g>'
    ])


def gen_fig_4_1():
    W, H = 1080, 760
    parts = [
        f'<text x="{W/2}" y="25" text-anchor="middle" class="title">Figure 4.1 — CivicPulse UML Use Case Diagram</text>',
        f'<text x="{W/2}" y="43" text-anchor="middle" class="subtitle">13 Use Cases Across 4 Human Roles + 1 Secondary System with &lt;&lt;include&gt;&gt; and &lt;&lt;extend&gt;&gt; Stereotypes</text>',
    ]

    # System Boundary Box
    parts.append('<rect x="175" y="64" width="730" height="670" rx="10" fill="#F8FAFC" stroke="#0F2942" stroke-width="2"/>')
    parts.append('<rect x="175" y="64" width="730" height="32" rx="10" fill="#0F2942"/>')
    parts.append('<rect x="175" y="84" width="730" height="12" fill="#0F2942"/>')
    parts.append('<text x="540" y="81" text-anchor="middle" dominant-baseline="central" class="label-white">CivicPulse Web System Boundary</text>')

    # Actors (Left side)
    parts.append(stick_actor(78, 130, "Citizen", "(Reporter)"))
    parts.append(stick_actor(78, 365, "Dispatch Officer", "(Triage & Route)"))
    parts.append(stick_actor(78, 575, "Field Technician", "(Repair Crew)"))

    # Actors (Right side)
    parts.append(stick_actor(996, 330, "Municipal Admin", "(System Admin)"))
    parts.append(entity_box(924, 550, 140, 62, "Notification &", "Map Service", fill="#FEF3C7", stroke="#B45309"))
    parts.append('<text x="994" y="542" text-anchor="middle" class="stereo">&lt;&lt;secondary actor&gt;&gt;</text>')

    # Column 1 Use Cases (ordered by actor proximity so ZERO lines cross!)
    parts.append(uc_oval(325, 142, 118, 27, ["UC-02: Submit Geo-Tagged", "Hazard Report"]))
    parts.append(uc_oval(325, 214, 118, 27, ["UC-06: Confirm Incident", "Closure & Feedback"]))
    parts.append(uc_oval(325, 286, 118, 25, ["UC-09: View Incident", "Timeline & Live Map"]))
    parts.append(uc_oval(325, 366, 118, 27, ["UC-07: Triage & Filter", "Incident Queue"]))
    parts.append(uc_oval(325, 444, 118, 27, ["UC-04: Assign Field Crew", "& Priority Dispatch"]))
    parts.append(uc_oval(325, 558, 118, 27, ["UC-08: Accept Dispatch &", "Update Repair Progress"]))
    parts.append(uc_oval(325, 646, 118, 27, ["UC-05: Upload Before/After", "Repair Proof & Resolve"]))

    # Column 2 Use Cases
    parts.append(uc_oval(720, 142, 118, 26, ["UC-01: Authenticate &", "Verify RBAC Session"], fill="#ECFEFF", stroke="#0F2942"))
    parts.append(uc_oval(720, 214, 118, 26, ["UC-10: Reopen Unresolved", "Incident"], fill="#FFF7ED", stroke="#C2410C"))
    parts.append(uc_oval(720, 366, 118, 26, ["UC-03: Merge Duplicate", "Incidents"], fill="#FFF7ED", stroke="#C2410C"))
    parts.append(uc_oval(720, 444, 118, 26, ["UC-11: Manage Zones,", "Crews & User Roles"], fill="#EFF6FF", stroke="#1D4ED8"))
    parts.append(uc_oval(720, 520, 118, 26, ["UC-12: View SLA &", "Zone KPI Analytics"], fill="#EFF6FF", stroke="#1D4ED8"))
    parts.append(uc_oval(720, 610, 118, 28, ["UC-13: Record Audit Trail", "& Dispatch Alert"], fill="#ECFEFF", stroke="#0F2942"))

    # Actor associations (ZERO crossings!)
    # Citizen -> UC-02, UC-06, UC-09
    parts.append('<line x1="100" y1="158" x2="207" y2="142" class="edge"/>')
    parts.append('<line x1="100" y1="170" x2="207" y2="214" class="edge"/>')
    parts.append('<line x1="100" y1="184" x2="207" y2="286" class="edge"/>')
    # Dispatch Officer -> UC-09, UC-07, UC-04
    parts.append('<line x1="100" y1="382" x2="207" y2="294" class="edge"/>')
    parts.append('<line x1="100" y1="395" x2="207" y2="366" class="edge"/>')
    parts.append('<line x1="100" y1="408" x2="207" y2="444" class="edge"/>')
    # Field Technician -> UC-08, UC-05
    parts.append('<line x1="100" y1="600" x2="207" y2="558" class="edge"/>')
    parts.append('<line x1="100" y1="615" x2="207" y2="646" class="edge"/>')
    # Municipal Admin -> UC-01, UC-11, UC-12 (cleanly from left of stick figure torso, zero label overlap!)
    parts.append('<line x1="974" y1="354" x2="838" y2="142" class="edge"/>')
    parts.append('<line x1="974" y1="364" x2="838" y2="444" class="edge"/>')
    parts.append('<line x1="974" y1="374" x2="838" y2="520" class="edge"/>')
    # Secondary actor -> UC-13
    parts.append('<line x1="838" y1="610" x2="924" y2="582" class="edge"/>')

    # <<include>> & <<extend>> relationships
    parts.append('<line x1="443" y1="142" x2="602" y2="142" class="edge-dashed" marker-end="url(#arrow-open)"/>')
    parts.append('<text x="522" y="133" text-anchor="middle" class="stereo">&lt;&lt;include&gt;&gt;</text>')

    parts.append('<line x1="602" y1="214" x2="443" y2="214" class="edge-dashed" marker-end="url(#arrow-open)"/>')
    parts.append('<text x="522" y="205" text-anchor="middle" class="stereo">&lt;&lt;extend&gt;&gt;</text>')

    parts.append('<line x1="602" y1="366" x2="443" y2="366" class="edge-dashed" marker-end="url(#arrow-open)"/>')
    parts.append('<text x="522" y="357" text-anchor="middle" class="stereo">&lt;&lt;extend&gt;&gt;</text>')

    parts.append('<path d="M 412 464 Q 520 535 612 598" class="edge-dashed" marker-end="url(#arrow-open)"/>')
    parts.append(pill_label(518, 530, "<<include>>", bg="#F8FAFC", border="#CBD5E1", cls="stereo"))

    parts.append('<line x1="443" y1="638" x2="602" y2="616" class="edge-dashed" marker-end="url(#arrow-open)"/>')
    parts.append('<text x="522" y="616" text-anchor="middle" class="stereo">&lt;&lt;include&gt;&gt;</text>')

    # Legend inside bottom-right of boundary
    parts.append('<rect x="525" y="660" width="358" height="58" rx="6" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="1"/>')
    parts.append('<text x="538" y="676" class="label-sm" font-weight="700">Notation Legend:</text>')
    parts.append('<circle cx="545" cy="696" r="5" fill="#ECFEFF" stroke="#0F2942"/>')
    parts.append('<text x="556" y="699" class="label-xs">Shared &lt;&lt;include&gt;&gt;</text>')
    parts.append('<circle cx="662" cy="696" r="5" fill="#FFF7ED" stroke="#C2410C"/>')
    parts.append('<text x="673" y="699" class="label-xs">Conditional &lt;&lt;extend&gt;&gt;</text>')
    parts.append('<circle cx="792" cy="696" r="5" fill="#EFF6FF" stroke="#1D4ED8"/>')
    parts.append('<text x="803" y="699" class="label-xs">Admin Scope</text>')

    save_svg("fig-4-1-use-case-diagram.svg", wrap_svg(W, H, "\n".join(parts)))


# ==============================================================================
# FIGURE 5.1: UML CLASS DIAGRAM (7 CORE DOMAIN CLASSES + USER ROLE INHERITANCE)
# ==============================================================================
def uml_class_box(x: float, y: float, w: float, name: str, attrs: list[str],
                  methods: list[str], stereotype: str = "", header_bg: str = "#0F2942") -> tuple[str, float]:
    hdr_h = 38 if stereotype else 28
    attr_h = max(24, len(attrs) * 14 + 12)
    meth_h = max(24, len(methods) * 14 + 12)
    total_h = hdr_h + attr_h + meth_h

    out = [
        '<g class="box-shadow">',
        f'<rect x="{x}" y="{y}" width="{w}" height="{total_h}" rx="5" fill="#FFFFFF" stroke="#0F2942" stroke-width="1.6"/>',
        f'<path d="M {x} {y+5} Q {x} {y} {x+5} {y} L {x+w-5} {y} Q {x+w} {y} {x+w} {y+5} L {x+w} {y+hdr_h} L {x} {y+hdr_h} Z" fill="{header_bg}"/>',
    ]
    if stereotype:
        out.append(f'<text x="{x+w/2}" y="{y+12}" text-anchor="middle" dominant-baseline="central" style="font-family:{FONT_SANS};font-size:8.8px;font-style:italic;fill:#BAE6FD;">{escape(stereotype)}</text>')
        out.append(f'<text x="{x+w/2}" y="{y+26}" text-anchor="middle" dominant-baseline="central" class="label-white">{escape(name)}</text>')
    else:
        out.append(f'<text x="{x+w/2}" y="{y+hdr_h/2}" text-anchor="middle" dominant-baseline="central" class="label-white">{escape(name)}</text>')

    # Attributes
    cy = y + hdr_h + 11
    for a in attrs:
        out.append(f'<text x="{x+8}" y="{cy}" dominant-baseline="central" class="mono-sm">{escape(a)}</text>')
        cy += 14

    # Divider
    div_y = y + hdr_h + attr_h
    out.append(f'<line x1="{x}" y1="{div_y}" x2="{x+w}" y2="{div_y}" stroke="#94A3B8" stroke-width="1"/>')

    # Methods
    my = div_y + 11
    for m in methods:
        out.append(f'<text x="{x+8}" y="{my}" dominant-baseline="central" class="mono-sm">{escape(m)}</text>')
        my += 14

    out.append('</g>')
    return "\n".join(out), total_h


def gen_fig_5_1():
    W, H = 1140, 860
    parts = [
        f'<text x="{W/2}" y="25" text-anchor="middle" class="title">Figure 5.1 — CivicPulse UML Class Diagram</text>',
        f'<text x="{W/2}" y="43" text-anchor="middle" class="subtitle">7 Core Domain Models + Role Generalization Hierarchy (Mapped 1-to-1 to Database Tables)</text>',
    ]

    # Top Row: User (base) + 4 Subclasses (Generalization)
    b_user, _ = uml_class_box(
        40, 66, 265, "User",
        [
            "- id: int",
            "- fullName: string",
            "- email: string",
            "- passwordHash: string",
            "- role: UserRole",
            "- isActive: boolean"
        ],
        [
            "+ authenticate(pw: string): boolean",
            "+ generateJwt(): string"
        ],
        stereotype="<<abstract / STI base>>"
    )
    parts.append(b_user)

    # Role Subtypes (compact subclasses to show UML Generalization cleanly)
    sub_y = 66
    b_cit, _ = uml_class_box(365, sub_y, 175, "Citizen", ["- phone: string"], ["+ submitReport(): Report", "+ confirmClosure(): void"], header_bg="#0D7490")
    b_off, _ = uml_class_box(555, sub_y, 185, "DispatchOfficer", ["- shiftCode: string"], ["+ mergeDuplicates(): void", "+ assignCrew(): Order"], header_bg="#0D7490")
    b_tec, _ = uml_class_box(755, sub_y, 175, "FieldTechnician", ["- crewId: int"], ["+ acceptOrder(): void", "+ uploadProof(): Proof"], header_bg="#0D7490")
    b_adm, _ = uml_class_box(945, sub_y, 170, "MunicipalAdmin", ["- level: string"], ["+ manageZones(): void", "+ viewAnalytics(): KPI"], header_bg="#0D7490")
    parts.extend([b_cit, b_off, b_tec, b_adm])

    # Generalization arrows from subclasses to User (shared bus line under subclasses -> User right side)
    parts.append('<path d="M 452 162 L 452 184 L 1030 184 L 1030 162" class="edge"/>')
    parts.append('<line x1="647" y1="162" x2="647" y2="184" class="edge"/>')
    parts.append('<line x1="842" y1="162" x2="842" y2="184" class="edge"/>')
    parts.append('<path d="M 452 184 L 330 184 L 330 135 L 305 135" class="edge" marker-end="url(#arrow-hollow-tri)"/>')
    parts.append('<text x="530" y="198" text-anchor="middle" class="label-xs" fill="#0F2942">Generalization (STI via users.role)</text>')

    # Middle Row: DistrictZone | IncidentReport | DispatchOrder
    b_zone, _ = uml_class_box(
        40, 275, 250, "DistrictZone",
        [
            "- id: int",
            "- zoneCode: string",
            "- name: string",
            "- centerLat: decimal",
            "- centerLng: decimal",
            "- slaHours: int"
        ],
        [
            "+ getActiveIncidents(): List",
            "+ calcSlaCompliance(): float"
        ]
    )
    b_inc, _ = uml_class_box(
        380, 240, 295, "IncidentReport",
        [
            "- id: int",
            "- trackingCode: string",
            "- reporterId: int",
            "- zoneId: int",
            "- mergedIntoId: int?",
            "- title: string",
            "- category: HazardCategory",
            "- severity: SeverityLevel",
            "- status: IncidentStatus",
            "- latitude: decimal",
            "- longitude: decimal",
            "- duplicateCount: int"
        ],
        [
            "+ findNearbyDuplicates(): List",
            "+ mergeInto(masterId: int): boolean",
            "+ transitionStatus(to: Status): void"
        ]
    )
    b_ord, _ = uml_class_box(
        775, 260, 320, "DispatchOrder",
        [
            "- id: int",
            "- orderCode: string",
            "- incidentId: int",
            "- dispatcherId: int",
            "- crewId: int",
            "- priority: PriorityLevel",
            "- status: OrderStatus",
            "- startedAt: datetime?",
            "- completedAt: datetime?"
        ],
        [
            "+ acceptByCrew(techId: int): boolean",
            "+ completeOrder(): boolean",
            "+ cancelOrder(reason: string): void"
        ]
    )
    parts.extend([b_zone, b_inc, b_ord])

    # Bottom Row: StatusHistory | FieldCrew | ResolutionProof (shifted down slightly for clean routing)
    b_hist, _ = uml_class_box(
        40, 610, 290, "StatusHistory",
        [
            "- id: int",
            "- incidentId: int",
            "- changedById: int",
            "- fromStatus: string?",
            "- toStatus: string",
            "- remarks: string",
            "- changedAt: datetime"
        ],
        [
            "+ recordEntry(incId: int): void"
        ]
    )
    b_crew, _ = uml_class_box(
        405, 615, 285, "FieldCrew",
        [
            "- id: int",
            "- crewCode: string",
            "- name: string",
            "- specialty: CrewSpecialty",
            "- zoneId: int",
            "- status: CrewStatus",
            "- maxActiveOrders: int"
        ],
        [
            "+ hasCapacity(): boolean",
            "+ setStatus(s: CrewStatus): void"
        ]
    )
    b_prf, _ = uml_class_box(
        775, 600, 320, "ResolutionProof",
        [
            "- id: int",
            "- dispatchOrderId: int",
            "- uploadedById: int",
            "- proofType: ProofType (BEFORE|AFTER)",
            "- imageUrl: string",
            "- caption: string",
            "- capturedAt: datetime"
        ],
        [
            "+ validateImageMime(): boolean",
            "+ getGeoMetadata(): GeoPoint"
        ]
    )
    parts.extend([b_hist, b_crew, b_prf])

    # Relationships with Multiplicities & Proper UML Symbols
    # 1. Citizen (User) 1 --> 0..* IncidentReport (submits)
    parts.append('<path d="M 412 162 L 412 240" class="edge" marker-end="url(#arrow)"/>')
    parts.append('<text x="400" y="177" class="label-xs">1</text>')
    parts.append('<text x="386" y="232" class="label-xs">0..*</text>')
    parts.append('<text x="418" y="218" class="label-xs">submits</text>')

    # 2. DistrictZone 1 --> 0..* IncidentReport (contains)
    parts.append('<line x1="290" y1="355" x2="380" y2="355" class="edge" marker-end="url(#arrow)"/>')
    parts.append('<text x="298" y="346" class="label-xs">1</text>')
    parts.append('<text x="355" y="346" class="label-xs">0..*</text>')
    parts.append('<text x="335" y="370" text-anchor="middle" class="label-xs">locates</text>')

    # 3. IncidentReport self-association (0..* mergedInto 0..1)
    parts.append('<path d="M 675 268 L 718 268 L 718 320 L 675 320" class="edge" marker-end="url(#arrow)"/>')
    parts.append('<text x="724" y="295" class="label-xs">mergedInto</text>')
    parts.append('<text x="682" y="261" class="label-xs">0..*</text>')
    parts.append('<text x="682" y="333" class="label-xs">0..1</text>')

    # 4. IncidentReport 1 --> 0..* DispatchOrder (dispatched via)
    parts.append('<line x1="675" y1="380" x2="775" y2="380" class="edge" marker-end="url(#arrow)"/>')
    parts.append('<text x="683" y="371" class="label-xs">1</text>')
    parts.append('<text x="748" y="371" class="label-xs">0..*</text>')
    parts.append('<text x="725" y="396" text-anchor="middle" class="label-xs">routed via</text>')

    # 5. DispatchOfficer 1 --> 0..* DispatchOrder (issues)
    parts.append('<path d="M 685 162 L 685 215 L 860 215 L 860 260" class="edge" marker-end="url(#arrow)"/>')
    parts.append('<text x="692" y="208" class="label-xs">1</text>')
    parts.append('<text x="866" y="250" class="label-xs">0..*</text>')
    parts.append('<text x="772" y="208" text-anchor="middle" class="label-xs">issues</text>')

    # 6. IncidentReport 1 *-- 1..* StatusHistory (COMPOSITION — cleanly below IncidentReport y=502)
    parts.append('<path d="M 435 504 L 435 568 L 220 568 L 220 610" class="edge" marker-start="url(#diamond-filled)"/>')
    parts.append('<text x="444" y="520" class="label-xs">1</text>')
    parts.append('<text x="228" y="600" class="label-xs">1..*</text>')
    parts.append('<text x="328" y="560" text-anchor="middle" class="label-xs">composed of (audit)</text>')

    # 7. DispatchOrder 1 *-- 0..* ResolutionProof (COMPOSITION)
    parts.append('<line x1="935" y1="486" x2="935" y2="600" class="edge" marker-start="url(#diamond-filled)"/>')
    parts.append('<text x="944" y="505" class="label-xs">1</text>')
    parts.append('<text x="944" y="590" class="label-xs">0..*</text>')
    parts.append('<text x="945" y="546" class="label-xs">owns proofs</text>')

    # 8. DistrictZone 1 o-- 0..* FieldCrew (AGGREGATION — cleanly above Composition line)
    parts.append('<path d="M 165 446 L 165 530 L 495 530 L 495 615" class="edge" marker-start="url(#diamond-hollow)"/>')
    parts.append('<text x="174" y="466" class="label-xs">1</text>')
    parts.append('<text x="502" y="606" class="label-xs">0..*</text>')
    parts.append('<text x="295" y="521" text-anchor="middle" class="label-xs">aggregates crews</text>')

    # 9. FieldCrew 1 --> 0..* DispatchOrder (executes)
    parts.append('<path d="M 690 660 L 732 660 L 732 450 L 775 450" class="edge" marker-end="url(#arrow)"/>')
    parts.append('<text x="698" y="652" class="label-xs">1</text>')
    parts.append('<text x="748" y="442" class="label-xs">0..*</text>')
    parts.append('<text x="723" y="555" text-anchor="middle" class="label-xs" transform="rotate(-90 723 555)">assigned to</text>')

    # 10. FieldCrew 1 o-- 1..* FieldTechnician (AGGREGATION routed cleanly around outside margins!)
    parts.append('<path d="M 547 791 L 547 808 L 1126 808 L 1126 56 L 842 56 L 842 66" class="edge" marker-start="url(#diamond-hollow)"/>')
    parts.append('<text x="556" y="803" class="label-xs">1</text>')
    parts.append('<text x="850" y="61" class="label-xs">1..*</text>')
    parts.append('<text x="1115" y="440" text-anchor="middle" class="label-xs" transform="rotate(-90 1115 440)">FieldCrew aggregates FieldTechnicians</text>')

    # Legend at bottom
    parts.append('<rect x="40" y="820" width="1055" height="34" rx="5" fill="#F8FAFC" stroke="#CBD5E1"/>')
    parts.append('<text x="60" y="837" dominant-baseline="central" class="label-xs" font-weight="700">UML Relationships Shown:</text>')
    parts.append('<text x="225" y="837" dominant-baseline="central" class="label-xs">──▷ Generalization (Inheritance)   |   ◆── Composition (Strong Ownership)   |   ◇── Aggregation (Shared Membership)   |   ──▶ Directed Association</text>')

    save_svg("fig-5-1-class-diagram.svg", wrap_svg(W, 870, "\n".join(parts)))


# ==============================================================================
# SEQUENCE DIAGRAM HELPER (4 LIFELINES + ALT COMBINED FRAGMENTS)
# ==============================================================================
def build_sequence_svg(title: str, subtitle: str, lifelines: list[tuple[str, str]],
                       height: int, events: list[dict], fragments: list[dict]) -> str:
    W = 1120
    parts = [
        f'<text x="{W/2}" y="25" text-anchor="middle" class="title">{escape(title)}</text>',
        f'<text x="{W/2}" y="43" text-anchor="middle" class="subtitle">{escape(subtitle)}</text>',
    ]

    xs = [125, 410, 705, 995]
    top_y = 66
    box_w, box_h = 190, 44
    end_y = height - 42

    # Lifelines & Headers
    for i, (name, sub) in enumerate(lifelines):
        x = xs[i]
        fill = "#0F2942" if i > 0 else "#0D7490"
        parts.append(f'<line x1="{x}" y1="{top_y + box_h}" x2="{x}" y2="{end_y}" stroke="#94A3B8" stroke-width="1.5" stroke-dasharray="6,5"/>')
        parts.append('<g class="box-shadow">')
        parts.append(f'<rect x="{x - box_w/2}" y="{top_y}" width="{box_w}" height="{box_h}" rx="6" fill="{fill}"/>')
        parts.append(f'<text x="{x}" y="{top_y + 16}" text-anchor="middle" dominant-baseline="central" class="label-white">{escape(name)}</text>')
        parts.append(f'<text x="{x}" y="{top_y + 32}" text-anchor="middle" dominant-baseline="central" class="label-white-sm">{escape(sub)}</text>')
        parts.append('</g>')
        # Bottom foot cap
        parts.append(f'<rect x="{x - 60}" y="{end_y}" width="120" height="22" rx="4" fill="#F1F5F9" stroke="#94A3B8"/>')
        parts.append(f'<text x="{x}" y="{end_y + 11}" text-anchor="middle" dominant-baseline="central" class="label-xs">{escape(name)}</text>')

    # Combined Fragments (alt / opt) drawn behind arrows
    for f in fragments:
        fx, fy, fw, fh = f["x"], f["y"], f["w"], f["h"]
        kind = f["kind"]
        color = "#0D7490" if kind == "alt" else "#B45309"
        bg = "#F0FDFA" if kind == "alt" else "#FFFBEB"
        parts.append(f'<rect x="{fx}" y="{fy}" width="{fw}" height="{fh}" rx="4" fill="{bg}" fill-opacity="0.48" stroke="{color}" stroke-width="1.6"/>')
        parts.append(f'<path d="M {fx} {fy} L {fx+54} {fy} L {fx+54} {fy+14} L {fx+44} {fy+22} L {fx} {fy+22} Z" fill="{color}"/>')
        parts.append(f'<text x="{fx+24}" y="{fy+11}" text-anchor="middle" dominant-baseline="central" class="label-white-sm">{escape(kind)}</text>')
        parts.append(f'<text x="{fx+64}" y="{fy+12}" dominant-baseline="central" class="label-sm" font-weight="700" fill="{color}">{escape(f["guard1"])}</text>')
        if "split_y" in f:
            sy = f["split_y"]
            parts.append(f'<line x1="{fx}" y1="{sy}" x2="{fx+fw}" y2="{sy}" stroke="{color}" stroke-width="1.3" stroke-dasharray="6,4"/>')
            parts.append(f'<text x="{fx+14}" y="{sy+14}" dominant-baseline="central" class="label-sm" font-weight="700" fill="#B91C1C">{escape(f["guard2"])}</text>')

    # Messages / Arrows
    for ev in events:
        y = ev["y"]
        src = xs[ev["from"]]
        dst = xs[ev["to"]]
        label = ev["label"]
        ret = ev.get("return", False)
        self_call = (ev["from"] == ev["to"])
        if self_call:
            parts.append(f'<path d="M {src} {y} L {src+34} {y} L {src+34} {y+19} L {src} {y+19}" class="edge-teal" marker-end="url(#arrow-teal)"/>')
            parts.append(f'<text x="{src+40}" y="{y+9.5}" dominant-baseline="central" class="label-xs" font-weight="600">{escape(label)}</text>')
        else:
            cls = "edge-return" if ret else "edge"
            mk = "url(#arrow-open)" if ret else "url(#arrow)"
            parts.append(f'<line x1="{src}" y1="{y}" x2="{dst}" y2="{y}" class="{cls}" marker-end="{mk}"/>')
            mid = (src + dst) / 2
            parts.append(f'<text x="{mid}" y="{y - 8}" text-anchor="middle" class="label-xs" font-weight="600">{escape(label)}</text>')

    return wrap_svg(W, height, "\n".join(parts))


# ==============================================================================
# FIGURE 6.1: SEQUENCE DIAGRAM 1 — USER REGISTRATION & LOGIN
# ==============================================================================
def gen_fig_6_1():
    lifelines = [
        ("Citizen / User", "Browser Actor"),
        ("Frontend UI", "React + Vite SPA"),
        ("Backend API", "Express Auth Controller"),
        ("Database", "SQLite / PostgreSQL")
    ]
    fragments = [
        {
            "kind": "alt",
            "x": 46, "y": 286, "w": 1028, "h": 270,
            "guard1": "[Valid Credentials & Active Account]",
            "split_y": 442,
            "guard2": "[Invalid Email / Password Mismatch / Account Disabled]"
        }
    ]
    events = [
        {"from": 0, "to": 1, "y": 144, "label": "1. Enter email & password, click 'Sign In'"},
        {"from": 1, "to": 1, "y": 168, "label": "2. Validate email & password fields"},
        {"from": 1, "to": 2, "y": 212, "label": "3. POST /api/auth/login { email, password }"},
        {"from": 2, "to": 3, "y": 244, "label": "4. SELECT user (hash, role, active) BY email"},
        {"from": 3, "to": 2, "y": 272, "label": "5. Return user record (or null)", "return": True},
        # Alt branch 1
        {"from": 2, "to": 2, "y": 318, "label": "6. bcrypt.compare(pw, hash) == true"},
        {"from": 2, "to": 2, "y": 354, "label": "7. jwt.sign({ sub, role }, exp: '24h')"},
        {"from": 2, "to": 1, "y": 398, "label": "8. 200 OK { token, user: { id, fullName, role } }", "return": True},
        {"from": 1, "to": 0, "y": 426, "label": "9. Store JWT & open role dashboard", "return": True},
        # Alt branch 2
        {"from": 2, "to": 1, "y": 488, "label": "10. 401 Unauthorized { error: 'Invalid credentials' }", "return": True},
        {"from": 1, "to": 0, "y": 526, "label": "11. Render inline auth error alert", "return": True},
    ]
    svg = build_sequence_svg(
        "Figure 6.1 — Sequence Diagram 1: User Authentication & RBAC Session Issuance",
        "End-to-End Login Flow with bcrypt Verification, JWT Signing, and Alt Error Handling",
        lifelines, 620, events, fragments
    )
    save_svg("fig-6-1-seq-auth.svg", svg)


# ==============================================================================
# FIGURE 6.2: SEQUENCE DIAGRAM 2 — SUBMIT HAZARD REPORT & DUPLICATE CHECK
# ==============================================================================
def gen_fig_6_2():
    lifelines = [
        ("Citizen", "Authenticated Actor"),
        ("Frontend UI", "React + Leaflet Map"),
        ("Backend API", "Express Incident API"),
        ("Database", "SQLite / PostgreSQL")
    ]
    fragments = [
        {
            "kind": "alt",
            "x": 46, "y": 248, "w": 1028, "h": 376,
            "guard1": "[Valid JWT, Valid Coordinates & Matched DistrictZone]",
            "split_y": 520,
            "guard2": "[Validation Error (400) / Missing Fields / Out-of-Bounds Coords]"
        },
        {
            "kind": "opt",
            "x": 325, "y": 324, "w": 725, "h": 74,
            "guard1": "[Active Report Exists Within 250m & Same Category]"
        }
    ]
    events = [
        {"from": 0, "to": 1, "y": 140, "label": "1. Drop map pin, choose hazard & attach photo"},
        {"from": 1, "to": 2, "y": 176, "label": "2. POST /api/incidents (JWT + multipart)"},
        {"from": 2, "to": 2, "y": 198, "label": "3. Verify JWT, Zod schema & MIME"},
        # Alt branch 1
        {"from": 2, "to": 3, "y": 286, "label": "4. Match nearest DistrictZone & nearby reports"},
        {"from": 3, "to": 2, "y": 312, "label": "5. Return zone_id + candidate duplicates", "return": True},
        # Opt duplicate flag
        {"from": 2, "to": 2, "y": 360, "label": "6. Attach potentialDuplicates[] flag"},
        # Persist incident + status history atomically
        {"from": 2, "to": 3, "y": 424, "label": "7. TX: INSERT incident_reports + status_history"},
        {"from": 3, "to": 2, "y": 454, "label": "8. COMMIT TX → { id, trackingCode }", "return": True},
        {"from": 2, "to": 1, "y": 484, "label": "9. 201 Created { incident, potentialDuplicates }", "return": True},
        {"from": 1, "to": 0, "y": 506, "label": "10. Show CP-2026-XXXX & pin on map", "return": True},
        # Alt branch 2
        {"from": 2, "to": 1, "y": 566, "label": "11. 400 Bad Request { errors: [...] }", "return": True},
        {"from": 1, "to": 0, "y": 600, "label": "12. Highlight invalid fields & keep input", "return": True},
    ]
    svg = build_sequence_svg(
        "Figure 6.2 — Sequence Diagram 2: Core Transaction — Geo-Tagged Hazard Submission",
        "Atomic Incident Persistence, Automatic Zone Resolution, Spatial Duplicate Detection & Audit Logging",
        lifelines, 680, events, fragments
    )
    save_svg("fig-6-2-seq-report-submit.svg", svg)


# ==============================================================================
# FIGURE 6.3: SEQUENCE DIAGRAM 3 — DISPATCH ASSIGNMENT & PROOF / CLOSURE FLOW
# ==============================================================================
def gen_fig_6_3():
    lifelines = [
        ("Dispatch Officer", "Authorized Moderator"),
        ("Frontend UI", "Dispatch Control Console"),
        ("Backend API", "Express Dispatch API"),
        ("Database", "SQLite / PostgreSQL")
    ]
    fragments = [
        {
            "kind": "alt",
            "x": 46, "y": 266, "w": 1028, "h": 356,
            "guard1": "[Officer Role Valid, Incident Dispatchable & Crew Has Capacity]",
            "split_y": 518,
            "guard2": "[Forbidden Role (403) / Incident Closed or Crew Over Capacity (409)]"
        }
    ]
    events = [
        {"from": 0, "to": 1, "y": 140, "label": "1. Choose FieldCrew, priority & click 'Assign'"},
        {"from": 1, "to": 2, "y": 176, "label": "2. POST /api/dispatches { incidentId, crewId }"},
        {"from": 2, "to": 3, "y": 212, "label": "3. Query incident status & crew active load"},
        {"from": 3, "to": 2, "y": 244, "label": "4. Return incident & crew workload metrics", "return": True},
        # Alt branch 1
        {"from": 2, "to": 3, "y": 310, "label": "5. TX: INSERT dispatch_orders (ASSIGNED)"},
        {"from": 2, "to": 3, "y": 344, "label": "6. UPDATE incident_reports → DISPATCHED"},
        {"from": 2, "to": 3, "y": 378, "label": "7. UPDATE field_crews + INSERT status_history"},
        {"from": 3, "to": 2, "y": 412, "label": "8. COMMIT TX → DispatchOrder + Incident", "return": True},
        {"from": 2, "to": 2, "y": 438, "label": "9. Emit crew & citizen alerts"},
        {"from": 2, "to": 1, "y": 476, "label": "10. 201 Created { dispatchOrder, DISPATCHED }", "return": True},
        {"from": 1, "to": 0, "y": 502, "label": "11. Refresh board badge & order code", "return": True},
        # Alt branch 2
        {"from": 2, "to": 1, "y": 562, "label": "12. 403 / 409 { error: 'Crew busy or invalid' }", "return": True},
        {"from": 1, "to": 0, "y": 598, "label": "13. Show conflict toast & pick other crew", "return": True},
    ]
    svg = build_sequence_svg(
        "Figure 6.3 — Sequence Diagram 3: Dispatch Officer Crew Assignment & Approval",
        "RBAC Enforcement, Crew Capacity Check, Atomic Dispatch Transaction & Conflict Handling",
        lifelines, 680, events, fragments
    )
    save_svg("fig-6-3-seq-dispatch-confirm.svg", svg)


# ==============================================================================
# FIGURE 7.1: 3-TIER SYSTEM & DEPLOYMENT ARCHITECTURE DIAGRAM
# ==============================================================================
def gen_fig_7_1():
    W, H = 1060, 520
    parts = [
        f'<text x="{W/2}" y="25" text-anchor="middle" class="title">Figure 7.1 — CivicPulse 3-Tier Server, Database &amp; Deployment Architecture</text>',
        f'<text x="{W/2}" y="43" text-anchor="middle" class="subtitle">Presentation Tier (React + Vite) ↔ Application Tier (Node.js + Express REST API) ↔ Data Tier (SQLite / PostgreSQL)</text>',
    ]

    # Tier 1: Client / Presentation
    parts.append('<rect x="30" y="72" width="290" height="365" rx="10" fill="#EFF6FF" stroke="#1D4ED8" stroke-width="2"/>')
    parts.append('<rect x="30" y="72" width="290" height="34" rx="10" fill="#1D4ED8"/>')
    parts.append('<rect x="30" y="96" width="290" height="10" fill="#1D4ED8"/>')
    parts.append('<text x="175" y="90" text-anchor="middle" dominant-baseline="central" class="label-white">TIER 1 — PRESENTATION (CLIENT)</text>')
    parts.append(entity_box(50, 122, 250, 58, "React 19 + Vite SPA", "Responsive Web UI (Desktop & Mobile)", fill="#FFFFFF", stroke="#3B82F6"))
    parts.append(entity_box(50, 196, 250, 58, "Leaflet Interactive Map", "Geo-Pin Picker, Zone Overlays & OSM", fill="#FFFFFF", stroke="#3B82F6"))
    parts.append(entity_box(50, 270, 250, 58, "Role-Based Views & Guards", "Citizen | Dispatch | Tech | Admin", fill="#FFFFFF", stroke="#3B82F6"))
    parts.append(entity_box(50, 344, 250, 74, "Hosting: Render Static / Vercel", "HTTPS CDN · SPA Fallback Routing", fill="#DBEAFE", stroke="#1D4ED8"))

    # Tier 2: Application / API Server
    parts.append('<rect x="385" y="72" width="305" height="365" rx="10" fill="#F0FDFA" stroke="#0D7490" stroke-width="2"/>')
    parts.append('<rect x="385" y="72" width="305" height="34" rx="10" fill="#0D7490"/>')
    parts.append('<rect x="385" y="96" width="305" height="10" fill="#0D7490"/>')
    parts.append('<text x="537" y="90" text-anchor="middle" dominant-baseline="central" class="label-white">TIER 2 — APPLICATION (API SERVER)</text>')
    parts.append(entity_box(405, 122, 265, 58, "Node.js 24 + Express.js API", "RESTful Controllers & Zod Validation", fill="#FFFFFF", stroke="#0D7490"))
    parts.append(entity_box(405, 196, 265, 58, "Security & RBAC Middleware", "JWT Auth, bcrypt, CORS, Rate Limit", fill="#FFFFFF", stroke="#0D7490"))
    parts.append(entity_box(405, 270, 265, 58, "Domain Services & Uploads", "Haversine Dupe Check, Multer Proofs", fill="#FFFFFF", stroke="#0D7490"))
    parts.append(entity_box(405, 344, 265, 74, "Hosting: Render / Railway Web", "Env Secrets · Health Check /api/health", fill="#CCFBF1", stroke="#0D7490"))

    # Tier 3: Data & Storage
    parts.append('<rect x="755" y="72" width="275" height="365" rx="10" fill="#FFFBEB" stroke="#B45309" stroke-width="2"/>')
    parts.append('<rect x="755" y="72" width="275" height="34" rx="10" fill="#B45309"/>')
    parts.append('<rect x="755" y="96" width="275" height="10" fill="#B45309"/>')
    parts.append('<text x="892" y="90" text-anchor="middle" dominant-baseline="central" class="label-white">TIER 3 — DATA &amp; STORAGE</text>')
    parts.append(entity_box(775, 122, 235, 78, "Relational Database Engine", "PostgreSQL (Prod) / SQLite (Dev)", fill="#FFFFFF", stroke="#D97706"))
    parts.append(entity_box(775, 218, 235, 62, "7 Normalized Tables + FK", "ACID Transactions & Indexes", fill="#FFFFFF", stroke="#D97706"))
    parts.append(entity_box(775, 298, 235, 52, "Proof Media Storage", "Local /uploads or Cloud Bucket", fill="#FFFFFF", stroke="#D97706"))
    parts.append(entity_box(775, 366, 235, 52, "Managed DB: Neon / Render PG", "Automated Seed & Migrations", fill="#FEF3C7", stroke="#B45309"))

    # Bidirectional Tier Connectors
    parts.append('<line x1="320" y1="185" x2="385" y2="185" class="edge-teal" marker-end="url(#arrow-teal)" marker-start="url(#arrow-teal)"/>')
    parts.append(pill_label(352, 162, "HTTPS", bg="#FFFFFF", border="#0D7490"))
    parts.append(pill_label(352, 208, "JSON/JWT", bg="#FFFFFF", border="#0D7490"))

    parts.append('<line x1="690" y1="185" x2="755" y2="185" class="edge" marker-end="url(#arrow)" marker-start="url(#arrow)"/>')
    parts.append(pill_label(722, 162, "SQL / TLS", bg="#FFFFFF", border="#B45309"))
    parts.append(pill_label(722, 208, "Pool", bg="#FFFFFF", border="#B45309"))

    # External Services Footer Bar
    parts.append('<rect x="30" y="456" width="1000" height="44" rx="7" fill="#F8FAFC" stroke="#94A3B8" stroke-dasharray="5,3"/>')
    parts.append('<text x="530" y="478" text-anchor="middle" dominant-baseline="central" class="label-sm">External Integrations:  OpenStreetMap Tile Server (Client Map)  ·  Nominatim Reverse Geocoding  ·  SMTP / Webhook Notification Dispatcher (Async Alerts)</text>')

    save_svg("fig-7-1-architecture-3tier.svg", wrap_svg(W, H, "\n".join(parts)))


# ==============================================================================
# FIGURE 7.2: ENTITY-RELATIONSHIP (ER) DIAGRAM (7 TABLES, PK/FK, CARDINALITIES)
# ==============================================================================
def er_table(x: float, y: float, w: float, name: str, cols: list[tuple[str, str, str]]) -> tuple[str, float]:
    hdr_h = 26
    row_h = 16
    total_h = hdr_h + len(cols) * row_h + 8
    out = [
        '<g class="box-shadow">',
        f'<rect x="{x}" y="{y}" width="{w}" height="{total_h}" rx="5" fill="#FFFFFF" stroke="#0F2942" stroke-width="1.6"/>',
        f'<path d="M {x} {y+5} Q {x} {y} {x+5} {y} L {x+w-5} {y} Q {x+w} {y} {x+w} {y+5} L {x+w} {y+hdr_h} L {x} {y+hdr_h} Z" fill="#0F2942"/>',
        f'<text x="{x+w/2}" y="{y+hdr_h/2}" text-anchor="middle" dominant-baseline="central" class="label-white">{escape(name)}</text>',
    ]
    ry = y + hdr_h + 11
    for key, col_name, col_type in cols:
        if key:
            badge_fill = "#DBEAFE" if "PK" in key else ("#FEF3C7" if "FK" in key else "#E2E8F0")
            badge_col = "#1D4ED8" if "PK" in key else ("#B45309" if "FK" in key else "#475569")
            out.append(f'<rect x="{x+6}" y="{ry-6.5}" width="26" height="13" rx="3" fill="{badge_fill}"/>')
            out.append(f'<text x="{x+19}" y="{ry}" text-anchor="middle" dominant-baseline="central" class="badge" fill="{badge_col}">{escape(key)}</text>')
        out.append(f'<text x="{x+38}" y="{ry}" dominant-baseline="central" class="mono-sm" font-weight="{"700" if key else "400"}">{escape(col_name)}</text>')
        out.append(f'<text x="{x+w-8}" y="{ry}" text-anchor="end" dominant-baseline="central" class="mono-sm" fill="#64748B">{escape(col_type)}</text>')
        ry += row_h
    out.append('</g>')
    return "\n".join(out), total_h


def gen_fig_7_2():
    W, H = 1140, 840
    parts = [
        f'<text x="{W/2}" y="25" text-anchor="middle" class="title">Figure 7.2 — CivicPulse Relational Database Schema (ER Diagram)</text>',
        f'<text x="{W/2}" y="43" text-anchor="middle" class="subtitle">7 Normalized Relational Tables with Primary Keys (PK), Foreign Keys (FK), Unique Keys (UK) &amp; Crow&#39;s-Foot Cardinalities</text>',
    ]

    # Row 1: users | incident_reports | dispatch_orders (y=94 for generous clearance below top rail)
    t_users, _ = er_table(32, 94, 285, "users", [
        ("PK", "id", "INTEGER"),
        ("", "full_name", "VARCHAR(120)"),
        ("UK", "email", "VARCHAR(180)"),
        ("", "password_hash", "VARCHAR(255)"),
        ("", "phone", "VARCHAR(30)"),
        ("", "role", "VARCHAR(30)"),
        ("FK", "crew_id", "INTEGER NULL"),
        ("", "is_active", "BOOLEAN"),
        ("", "created_at", "TIMESTAMP"),
    ])

    t_inc, _ = er_table(395, 94, 325, "incident_reports", [
        ("PK", "id", "INTEGER"),
        ("UK", "tracking_code", "VARCHAR(24)"),
        ("FK", "reporter_id", "INTEGER → users"),
        ("FK", "zone_id", "INTEGER → zones"),
        ("FK", "merged_into_id", "INTEGER NULL"),
        ("", "title", "VARCHAR(160)"),
        ("", "description", "TEXT"),
        ("", "category", "VARCHAR(30)"),
        ("", "severity", "VARCHAR(20)"),
        ("", "status", "VARCHAR(30)"),
        ("", "latitude / longitude", "DECIMAL(9,6)"),
        ("", "address_label", "VARCHAR(255)"),
        ("", "initial_photo_url", "VARCHAR(500)"),
        ("", "duplicate_count", "INTEGER"),
        ("", "citizen_feedback", "TEXT NULL"),
        ("", "created_at / updated_at", "TIMESTAMP"),
    ])

    t_ord, _ = er_table(800, 94, 305, "dispatch_orders", [
        ("PK", "id", "INTEGER"),
        ("UK", "order_code", "VARCHAR(24)"),
        ("FK", "incident_id", "INTEGER → incidents"),
        ("FK", "dispatcher_id", "INTEGER → users"),
        ("FK", "crew_id", "INTEGER → crews"),
        ("", "priority", "VARCHAR(20)"),
        ("", "status", "VARCHAR(25)"),
        ("", "dispatch_notes", "TEXT NULL"),
        ("", "scheduled_for", "TIMESTAMP NULL"),
        ("", "started_at", "TIMESTAMP NULL"),
        ("", "completed_at", "TIMESTAMP NULL"),
        ("", "created_at", "TIMESTAMP"),
    ])

    # Row 2: district_zones | field_crews | status_history | resolution_proofs
    t_zones, _ = er_table(32, 360, 260, "district_zones", [
        ("PK", "id", "INTEGER"),
        ("UK", "zone_code", "VARCHAR(20)"),
        ("", "name", "VARCHAR(100)"),
        ("", "boundary_summary", "VARCHAR(255)"),
        ("", "center_lat / lng", "DECIMAL(9,6)"),
        ("", "sla_hours", "INTEGER"),
        ("", "created_at", "TIMESTAMP"),
    ])

    t_crews, _ = er_table(32, 585, 275, "field_crews", [
        ("PK", "id", "INTEGER"),
        ("UK", "crew_code", "VARCHAR(20)"),
        ("", "name", "VARCHAR(100)"),
        ("", "specialty", "VARCHAR(40)"),
        ("FK", "zone_id", "INTEGER → zones"),
        ("", "status", "VARCHAR(20)"),
        ("", "max_active_orders", "INTEGER"),
        ("", "created_at", "TIMESTAMP"),
    ])

    t_hist, _ = er_table(395, 555, 310, "status_history", [
        ("PK", "id", "INTEGER"),
        ("FK", "incident_id", "INTEGER → incidents"),
        ("FK", "changed_by_id", "INTEGER → users"),
        ("", "from_status", "VARCHAR(30) NULL"),
        ("", "to_status", "VARCHAR(30)"),
        ("", "remarks", "TEXT NULL"),
        ("", "changed_at", "TIMESTAMP"),
    ])

    t_prf, _ = er_table(800, 515, 305, "resolution_proofs", [
        ("PK", "id", "INTEGER"),
        ("FK", "dispatch_order_id", "INTEGER → orders"),
        ("FK", "uploaded_by_id", "INTEGER → users"),
        ("", "proof_type", "VARCHAR(15)"),
        ("", "image_url", "VARCHAR(500)"),
        ("", "caption", "VARCHAR(255)"),
        ("", "captured_lat / lng", "DECIMAL(9,6)"),
        ("", "captured_at", "TIMESTAMP"),
    ])

    parts.extend([t_users, t_inc, t_ord, t_zones, t_crews, t_hist, t_prf])

    # Crow's-Foot Relationships
    parts.append('<line x1="317" y1="158" x2="395" y2="158" class="edge" marker-start="url(#crow-one)" marker-end="url(#crow-many)"/>')
    parts.append('<text x="356" y="148" text-anchor="middle" class="label-xs">reports (1:N)</text>')

    parts.append('<line x1="720" y1="158" x2="800" y2="158" class="edge" marker-start="url(#crow-one)" marker-end="url(#crow-many)"/>')
    parts.append('<text x="760" y="148" text-anchor="middle" class="label-xs">1:N</text>')

    parts.append('<path d="M 720 195 L 758 195 L 758 240 L 720 240" class="edge-teal" marker-end="url(#crow-one)"/>')
    parts.append('<text x="760" y="256" text-anchor="middle" class="label-xs" fill="#0D7490">merge (N:1)</text>')

    parts.append('<path d="M 292 420 L 346 420 L 346 182 L 395 182" class="edge" marker-start="url(#crow-one)" marker-end="url(#crow-many)"/>')
    parts.append('<text x="322" y="410" text-anchor="middle" class="label-xs">1:N</text>')

    parts.append('<line x1="162" y1="506" x2="162" y2="585" class="edge" marker-start="url(#crow-one)" marker-end="url(#crow-many)"/>')
    parts.append('<text x="195" y="548" class="label-xs">covers (1:N)</text>')

    parts.append('<path d="M 32 650 L 12 650 L 12 224 L 32 224" class="edge-dashed" marker-start="url(#crow-one)" marker-end="url(#crow-many)"/>')

    parts.append('<line x1="550" y1="384" x2="550" y2="555" class="edge" marker-start="url(#crow-one)" marker-end="url(#crow-many)"/>')
    parts.append('<text x="598" y="470" class="label-xs">audit trail (1:N)</text>')

    parts.append('<path d="M 317 268 L 368 268 L 368 608 L 395 608" class="edge-dashed" marker-start="url(#crow-one)" marker-end="url(#crow-many)"/>')

    parts.append('<line x1="952" y1="320" x2="952" y2="515" class="edge" marker-start="url(#crow-one)" marker-end="url(#crow-many)"/>')
    parts.append('<text x="1008" y="418" class="label-xs">proofs (1:N)</text>')

    parts.append('<path d="M 307 715 L 762 715 L 762 290 L 800 290" class="edge" marker-start="url(#crow-one)" marker-end="url(#crow-many)"/>')
    parts.append('<text x="750" y="490" text-anchor="middle" class="label-xs" transform="rotate(-90 750 490)">executes orders (1:N)</text>')

    parts.append('<path d="M 174 94 L 174 70 L 952 70 L 952 94" class="edge-dashed" marker-start="url(#crow-one)" marker-end="url(#crow-many)"/>')
    parts.append(pill_label(560, 70, "dispatcher_id (1:N)", bg="#FFFFFF", border="#94A3B8"))

    parts.append('<rect x="32" y="780" width="1073" height="40" rx="5" fill="#F8FAFC" stroke="#CBD5E1"/>')
    parts.append('<text x="568" y="800" text-anchor="middle" dominant-baseline="central" class="label-xs">Key Badges: [PK] Primary Key  ·  [FK] Foreign Key (Enforced Referential Integrity)  ·  [UK] Unique Index  ·  Solid Lines: Core Domain FKs  ·  Dashed Lines: User/Crew Reference FKs</text>')

    save_svg("fig-7-2-er-diagram.svg", wrap_svg(W, H, "\n".join(parts)))


if __name__ == "__main__":
    gen_fig_2_1()
    gen_fig_3_1()
    gen_fig_3_2()
    gen_fig_3_3()
    gen_fig_4_1()
    gen_fig_5_1()
    gen_fig_6_1()
    gen_fig_6_2()
    gen_fig_6_3()
    gen_fig_7_1()
    gen_fig_7_2()
    print("All 11 SVG diagrams generated successfully.")
