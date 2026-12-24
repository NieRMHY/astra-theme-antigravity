#!/usr/bin/env python3
"""
Generate & validate the zero-injection Antigravity native UI theme plugin
from Ad Astra // LONE TRAIL design tokens (palettes.ts + ad-astra-design-kit).

Outputs into native-plugin/:
  - plugin.json
  - themes/ad-astra-{starfield,lunar,stasis,rhine,cathode,monochrome}.json
  - assets/{orbital,survey,crt}-{dark,light}-{home,chat,col}.svg
"""

from __future__ import annotations

import json
import math
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent
THEMES_DIR = ROOT / "themes"
ASSETS_DIR = ROOT / "assets"

THEMES_DIR.mkdir(parents=True, exist_ok=True)
ASSETS_DIR.mkdir(parents=True, exist_ok=True)


def hex_to_rgb(h: str) -> tuple[int, int, int]:
    h = h.lstrip("#")
    if len(h) == 3:
        h = "".join(c * 2 for c in h)
    return int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)


def rel_lum(h: str) -> float:
    def ch(c: int) -> float:
        s = c / 255.0
        return s / 12.92 if s <= 0.03928 else ((s + 0.055) / 1.055) ** 2.4

    r, g, b = hex_to_rgb(h)
    return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)


def contrast(fg: str, bg: str) -> float:
    l1, l2 = rel_lum(fg), rel_lum(bg)
    hi, lo = max(l1, l2), min(l1, l2)
    return (hi + 0.05) / (lo + 0.05)


# 6 authentic Lone Trail phases grouped into 3 Dark/Light paired labels
THEMES = [
    {
        "id": "ad-astra-starfield",
        "label": "Ad Astra · Orbital",
        "mode": "dark",
        "family": "orbital",
        "code": "RL-02 // AD ASTRA",
        "subtitle": "RHINE LAB · LONE TRAIL VOID",
        "epigraph": "PER ASPERA AD ASTRA",
        "seeds": {
            "background": "#111317",
            "foreground": "#f4f2ea",
            "primary": "#c43b32",          # calibrated for >= 4.9:1 with #ffffff
            "primaryForeground": "#ffffff",
            "codeForeground": "#7ec5ba",
            "sidebar": "#0d0f13",
            "card": "#1b1f26",
            "homeGlow": "#7ec5ba28",
            "border": "#2a2f3acc",
            "cardBorder": "#343b48cc",
            "link": "#7ec5ba",
            "success": "#7ec5ba",
            "warning": "#ebb04c",
            "error": "#f0685e",
            "sidebarStrong": "#090b0e",
            "cardStrong": "#1f242d",
            "borderStrong": "#4a5366e6",
            "cardBorderStrong": "#5a657ae6",
        },
        "syntax": {
            "comment": "#8c95a6",
            "punctuation": "#a8aeb8",
            "property": "#7ec5ba",
            "deleted": "#f0685e",
            "inserted": "#7ec5ba",
            "tag": "#e86a61",
            "constant": "#ebb04c",
            "number": "#ebb04c",
            "string": "#9fd4c8",
            "attrName": "#ebb04c",
            "builtin": "#7ec5ba",
            "operator": "#c4cad4",
            "variable": "#f4f2ea",
            "attrValue": "#9fd4c8",
            "keyword": "#f0685e",
            "function": "#ebb04c",
            "className": "#f2ca7e",
            "regex": "#e88a68",
        },
        "svg": {
            "bg": "#111317",
            "ink": "#f4f2ea",
            "accent": "#d6493f",
            "ochre": "#ebb04c",
            "teal": "#7ec5ba",
            "stripe": ("#82b5a8", "#e5b24d", "#e6782e", "#c6412d"),
            "grid_minor_op": "0.045",
            "grid_major_op": "0.10",
            "orbit_op": "0.44",
            "glow_a": "#7ec5ba",
            "glow_b": "#d6493f",
            "glow_op": "0.16",
            "col_rail_op": "0.22",
        },
    },
    {
        "id": "ad-astra-lunar",
        "label": "Ad Astra · Orbital",
        "mode": "light",
        "family": "orbital",
        "code": "RL-01 // TRIMOUNT",
        "subtitle": "RHINE LAB · TRIMOUNT DOME",
        "epigraph": "PER ASPERA AD ASTRA",
        "seeds": {
            "background": "#f3f1e8",
            "foreground": "#181a1f",
            "primary": "#b0322b",          # calibrated for >= 5.7:1 with #faf9f3
            "primaryForeground": "#faf9f3",
            "codeForeground": "#1f6a62",
            "sidebar": "#e6e3d8",
            "card": "#faf9f3",
            "homeGlow": "#74b8ae30",
            "border": "#c6c1b3cc",
            "cardBorder": "#d1cdc0d9",
            "link": "#1f6a62",
            "success": "#246e63",
            "warning": "#9c5f0e",
            "error": "#b0322b",
            "sidebarStrong": "#dcd8ca",
            "cardStrong": "#ffffff",
            "borderStrong": "#8f8978e6",
            "cardBorderStrong": "#9c9684e6",
        },
        "syntax": {
            "comment": "#5d6470",
            "punctuation": "#4b515c",
            "property": "#1f6a62",
            "deleted": "#b0322b",
            "inserted": "#246e63",
            "tag": "#b0322b",
            "constant": "#9c5f0e",
            "number": "#9c5f0e",
            "string": "#246e63",
            "attrName": "#9c5f0e",
            "builtin": "#1f6a62",
            "operator": "#3b4048",
            "variable": "#181a1f",
            "attrValue": "#246e63",
            "keyword": "#b0322b",
            "function": "#8f4e08",
            "className": "#7d4306",
            "regex": "#9e3e28",
        },
        "svg": {
            "bg": "#f3f1e8",
            "ink": "#181a1f",
            "accent": "#b93a32",
            "ochre": "#d48522",
            "teal": "#3d8c82",
            "stripe": ("#74b8ae", "#e59a38", "#e0641e", "#b93a32"),
            "grid_minor_op": "0.055",
            "grid_major_op": "0.11",
            "orbit_op": "0.40",
            "glow_a": "#74b8ae",
            "glow_b": "#e59a38",
            "glow_op": "0.18",
            "col_rail_op": "0.24",
        },
    },
    {
        "id": "ad-astra-stasis",
        "label": "Ad Astra · Survey",
        "mode": "dark",
        "family": "survey",
        "code": "RL-04 // ARC-01",
        "subtitle": "RHINE LAB · ENERGY WELL",
        "epigraph": "PIONEER SURVEY // ARC-01",
        "seeds": {
            "background": "#161615",
            "foreground": "#f2ece0",
            "primary": "#eb7626",          # contrast with #121211 >= 6.8:1
            "primaryForeground": "#121211",
            "codeForeground": "#f4a853",
            "sidebar": "#121211",
            "card": "#262422",
            "homeGlow": "#eb762626",
            "border": "#383530d9",
            "cardBorder": "#45403ad9",
            "link": "#f4a853",
            "success": "#c7b26b",
            "warning": "#f4a853",
            "error": "#f06d4f",
            "sidebarStrong": "#0c0c0b",
            "cardStrong": "#2c2926",
            "borderStrong": "#665e54e6",
            "cardBorderStrong": "#756c60e6",
        },
        "syntax": {
            "comment": "#948d82",
            "punctuation": "#ada69a",
            "property": "#f4a853",
            "deleted": "#f06d4f",
            "inserted": "#d9c27a",
            "tag": "#eb7626",
            "constant": "#ffab6b",
            "number": "#ffab6b",
            "string": "#e3c083",
            "attrName": "#f4a853",
            "builtin": "#f4a853",
            "operator": "#cfc7ba",
            "variable": "#f2ece0",
            "attrValue": "#e3c083",
            "keyword": "#f2843a",
            "function": "#f4a853",
            "className": "#ffd099",
            "regex": "#eb7626",
        },
        "svg": {
            "bg": "#161615",
            "ink": "#f2ece0",
            "accent": "#eb7626",
            "ochre": "#f4a853",
            "teal": "#c2491d",
            "stripe": ("#c2491d", "#eb7626", "#f4a853", "#b8421a"),
            "grid_minor_op": "0.045",
            "grid_major_op": "0.11",
            "orbit_op": "0.44",
            "glow_a": "#eb7626",
            "glow_b": "#f4a853",
            "glow_op": "0.15",
            "col_rail_op": "0.24",
        },
    },
    {
        "id": "ad-astra-rhine",
        "label": "Ad Astra · Survey",
        "mode": "light",
        "family": "survey",
        "code": "RL-03 // PIONEER",
        "subtitle": "RHINE LAB · PIONEER SURVEY",
        "epigraph": "PIONEER SURVEY // TRIMOUNT",
        "seeds": {
            "background": "#f2ecdf",
            "foreground": "#1e1c1a",
            "primary": "#b84710",          # calibrated for >= 5.1:1 with #faf6ec
            "primaryForeground": "#faf6ec",
            "codeForeground": "#9e3e0b",
            "sidebar": "#e4dbc9",
            "card": "#faf6ec",
            "homeGlow": "#e0641e26",
            "border": "#c2b69fd9",
            "cardBorder": "#d1c6b2d9",
            "link": "#9e3e0b",
            "success": "#5c6828",
            "warning": "#9c510a",
            "error": "#b52d1d",
            "sidebarStrong": "#d9ceb8",
            "cardStrong": "#fffdf7",
            "borderStrong": "#8f816ae6",
            "cardBorderStrong": "#9c8e76e6",
        },
        "syntax": {
            "comment": "#696157",
            "punctuation": "#544d45",
            "property": "#9e3e0b",
            "deleted": "#b52d1d",
            "inserted": "#5c6828",
            "tag": "#b84710",
            "constant": "#8c4608",
            "number": "#8c4608",
            "string": "#6b5418",
            "attrName": "#9e3e0b",
            "builtin": "#8c4608",
            "operator": "#3d3833",
            "variable": "#1e1c1a",
            "attrValue": "#6b5418",
            "keyword": "#b84710",
            "function": "#9e3e0b",
            "className": "#783109",
            "regex": "#b52d1d",
        },
        "svg": {
            "bg": "#f2ecdf",
            "ink": "#1e1c1a",
            "accent": "#e0641e",
            "ochre": "#d9822b",
            "teal": "#b8421a",
            "stripe": ("#b8421a", "#e0641e", "#f09c46", "#9e3e0b"),
            "grid_minor_op": "0.055",
            "grid_major_op": "0.13",
            "orbit_op": "0.40",
            "glow_a": "#e0641e",
            "glow_b": "#f09c46",
            "glow_op": "0.16",
            "col_rail_op": "0.24",
        },
    },
    {
        "id": "ad-astra-cathode",
        "label": "Ad Astra · CRT 525i",
        "mode": "dark",
        "family": "crt",
        "code": "RL-06 // FRISTON",
        "subtitle": "PRESERVER · 525i CATHODE",
        "epigraph": "CH-06 // FRISTON TERMINAL",
        "seeds": {
            "background": "#131313",
            "foreground": "#f0f0f0",
            "primary": "#e6e6e6",          # contrast with #101010 >= 14.5:1
            "primaryForeground": "#101010",
            "codeForeground": "#d4d4d4",
            "sidebar": "#101010",
            "card": "#222222",
            "homeGlow": "#f0f0f018",
            "border": "#333333d9",
            "cardBorder": "#3f3f3fd9",
            "link": "#d9d9d9",
            "success": "#c7c7c7",
            "warning": "#b5b5b5",
            "error": "#e0e0e0",
            "sidebarStrong": "#0a0a0a",
            "cardStrong": "#292929",
            "borderStrong": "#5e5e5ee6",
            "cardBorderStrong": "#6e6e6ee6",
        },
        "syntax": {
            "comment": "#8c8c8c",
            "punctuation": "#a6a6a6",
            "property": "#d9d9d9",
            "deleted": "#b8b8b8",
            "inserted": "#e6e6e6",
            "tag": "#f0f0f0",
            "constant": "#cccccc",
            "number": "#cccccc",
            "string": "#bfbfbf",
            "attrName": "#d4d4d4",
            "builtin": "#dedede",
            "operator": "#b0b0b0",
            "variable": "#f0f0f0",
            "attrValue": "#bfbfbf",
            "keyword": "#ffffff",
            "function": "#e0e0e0",
            "className": "#ededed",
            "regex": "#c9c9c9",
        },
        "svg": {
            "bg": "#131313",
            "ink": "#f0f0f0",
            "accent": "#e6e6e6",
            "ochre": "#a6a6a6",
            "teal": "#7a7a7a",
            "stripe": ("#d4d4d4", "#a0a0a0", "#6b6b6b", "#3a3a3a"),
            "grid_minor_op": "0.04",
            "grid_major_op": "0.095",
            "orbit_op": "0.30",
            "glow_a": "#f0f0f0",
            "glow_b": "#a6a6a6",
            "glow_op": "0.08",
            "col_rail_op": "0.22",
        },
    },
    {
        "id": "ad-astra-monochrome",
        "label": "Ad Astra · CRT 525i",
        "mode": "light",
        "family": "crt",
        "code": "RL-05 // PRESERVER",
        "subtitle": "PRESERVER · 525i ARCHIVE",
        "epigraph": "CH-05 // PRESERVER ARCHIVE",
        "seeds": {
            "background": "#f6f6f6",
            "foreground": "#141414",
            "primary": "#181818",          # contrast with #f6f6f6 >= 16.5:1
            "primaryForeground": "#f6f6f6",
            "codeForeground": "#333333",
            "sidebar": "#e6e6e6",
            "card": "#fcfcfc",
            "homeGlow": "#14141414",
            "border": "#c4c4c4d9",
            "cardBorder": "#ccccccd9",
            "link": "#2b2b2b",
            "success": "#3b3b3b",
            "warning": "#525252",
            "error": "#181818",
            "sidebarStrong": "#dcdcdc",
            "cardStrong": "#ffffff",
            "borderStrong": "#7a7a7ae6",
            "cardBorderStrong": "#8c8c8ce6",
        },
        "syntax": {
            "comment": "#636363",
            "punctuation": "#4d4d4d",
            "property": "#2e2e2e",
            "deleted": "#454545",
            "inserted": "#1f1f1f",
            "tag": "#141414",
            "constant": "#383838",
            "number": "#383838",
            "string": "#4a4a4a",
            "attrName": "#333333",
            "builtin": "#262626",
            "operator": "#454545",
            "variable": "#141414",
            "attrValue": "#4a4a4a",
            "keyword": "#0d0d0d",
            "function": "#242424",
            "className": "#1c1c1c",
            "regex": "#3d3d3d",
        },
        "svg": {
            "bg": "#f6f6f6",
            "ink": "#141414",
            "accent": "#181818",
            "ochre": "#5c5c5c",
            "teal": "#8c8c8c",
            "stripe": ("#181818", "#4d4d4d", "#858585", "#bcbcbc"),
            "grid_minor_op": "0.05",
            "grid_major_op": "0.105",
            "orbit_op": "0.28",
            "glow_a": "#141414",
            "glow_b": "#5c5c5c",
            "glow_op": "0.06",
            "col_rail_op": "0.24",
        },
    },
]


def make_home_svg(t: dict) -> str:
    s = t["svg"]
    c0, c1, c2, c3 = s["stripe"]
    family = t["family"]
    is_crt = family == "crt"

    crt_layer = ""
    if is_crt:
        crt_layer = f"""
  <defs>
    <pattern id="scan" width="4" height="3" patternUnits="userSpaceOnUse">
      <rect width="4" height="1" fill="{s['ink']}" fill-opacity="0.035"/>
    </pattern>
  </defs>
  <rect width="1600" height="900" fill="url(#scan)"/>
  <!-- 525i Testcard watermark (upper-right quadrant) -->
  <g transform="translate(1220, 120)" opacity="0.52">
    <circle cx="140" cy="140" r="122" stroke="{s['ink']}" stroke-width="1" stroke-opacity="0.32"/>
    <circle cx="140" cy="140" r="96" stroke="{s['ink']}" stroke-width="1.2" stroke-dasharray="10 6" stroke-opacity="0.38"/>
    <circle cx="140" cy="140" r="64" stroke="{s['ink']}" stroke-width="0.9" stroke-opacity="0.28"/>
    <line x1="12" y1="140" x2="268" y2="140" stroke="{s['ink']}" stroke-width="0.8" stroke-opacity="0.26"/>
    <line x1="140" y1="12" x2="140" y2="268" stroke="{s['ink']}" stroke-width="0.8" stroke-opacity="0.26"/>
    <rect x="65" y="196" width="30" height="8" fill="{c0}" fill-opacity="0.55"/>
    <rect x="95" y="196" width="30" height="8" fill="{c1}" fill-opacity="0.55"/>
    <rect x="125" y="196" width="30" height="8" fill="{c2}" fill-opacity="0.55"/>
    <rect x="155" y="196" width="30" height="8" fill="{c3}" fill-opacity="0.55"/>
    <text x="140" y="252" text-anchor="middle" fill="{s['ink']}" fill-opacity="0.48" font-family="ui-monospace, Consolas, monospace" font-size="9" letter-spacing="1.8">{t['code']} · 525i</text>
  </g>"""

    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" fill="none">
  <style>
    @keyframes orbitDrift {{
      0% {{ transform: rotate(0deg); }}
      100% {{ transform: rotate(360deg); }}
    }}
    @keyframes pulseNode {{
      0%, 100% {{ opacity: 0.45; }}
      50% {{ opacity: 0.95; }}
    }}
    .orbit-spin {{
      transform-origin: 800px 410px;
      animation: orbitDrift 180s linear infinite;
    }}
    .compass-spin {{
      transform-origin: 1320px 250px;
      animation: orbitDrift 140s linear infinite reverse;
    }}
    .node-pulse {{
      animation: pulseNode 4.2s ease-in-out infinite;
    }}
    @media (prefers-reduced-motion: reduce) {{
      .orbit-spin, .compass-spin, .node-pulse {{ animation: none; }}
    }}
  </style>
  <defs>
    <pattern id="gridMinor" width="24" height="24" patternUnits="userSpaceOnUse">
      <path d="M24 0H0V24" stroke="{s['ink']}" stroke-width="0.7" stroke-opacity="{s['grid_minor_op']}"/>
    </pattern>
    <pattern id="gridMajor" width="144" height="144" patternUnits="userSpaceOnUse">
      <rect width="144" height="144" fill="url(#gridMinor)"/>
      <path d="M144 0H0V144" stroke="{s['teal']}" stroke-width="0.9" stroke-opacity="{s['grid_major_op']}"/>
    </pattern>
    <radialGradient id="glowA" cx="76%" cy="18%" r="48%">
      <stop offset="0%" stop-color="{s['glow_a']}" stop-opacity="{s['glow_op']}"/>
      <stop offset="100%" stop-color="{s['bg']}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glowB" cx="20%" cy="62%" r="42%">
      <stop offset="0%" stop-color="{s['glow_b']}" stop-opacity="{s['glow_op']}"/>
      <stop offset="100%" stop-color="{s['bg']}" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <!-- Calibrated drafting base & ambient orbital horizons -->
  <rect width="1600" height="900" fill="{s['bg']}"/>
  <rect width="1600" height="900" fill="url(#glowA)"/>
  <rect width="1600" height="900" fill="url(#glowB)"/>
  <rect width="1600" height="900" fill="url(#gridMajor)"/>
  {crt_layer}

  <!-- Top Rhine Lab Quad-Stripe Crown Hairline -->
  <g opacity="0.88">
    <rect x="0" y="0" width="400" height="3" fill="{c0}"/>
    <rect x="400" y="0" width="400" height="3" fill="{c1}"/>
    <rect x="800" y="0" width="400" height="3" fill="{c2}"/>
    <rect x="1200" y="0" width="400" height="3" fill="{c3}"/>
  </g>

  <!-- Upper Telemetry Header Strip -->
  <g font-family="ui-monospace, 'IBM Plex Mono', Consolas, monospace" font-size="10" letter-spacing="1.4">
    <rect x="64" y="34" width="196" height="18" fill="{s['ink']}" fill-opacity="0.82"/>
    <text x="74" y="46.5" fill="{s['bg']}" font-weight="700">OP. LONE TRAIL // RL-OS</text>
    <circle cx="278" cy="43" r="3" fill="{s['accent']}" class="node-pulse"/>
    <text x="290" y="46.5" fill="{s['accent']}" fill-opacity="0.88">{t['code']}</text>
    <text x="462" y="46.5" fill="{s['ink']}" fill-opacity="0.48">31°14'N · 121°28'E · ALT 408.2 KM</text>
    <!-- Mini quad-stripe legend -->
    <rect x="758" y="39" width="9" height="8" fill="{c0}"/>
    <rect x="767" y="39" width="9" height="8" fill="{c1}"/>
    <rect x="776" y="39" width="9" height="8" fill="{c2}"/>
    <rect x="785" y="39" width="9" height="8" fill="{c3}"/>
    <text x="804" y="46.5" fill="{s['ink']}" fill-opacity="0.54">{t['subtitle']}</text>
    <line x1="64" y1="62" x2="1536" y2="62" stroke="{s['ink']}" stroke-width="0.8" stroke-opacity="0.16"/>
  </g>

  <!-- Signature Rhine Lab Inclined Orbital Trajectory Field -->
  <g opacity="{s['orbit_op']}">
    <!-- Primary inclined orbital ellipse (apogee top-right, perigee lower-left) -->
    <g transform="rotate(-17 800 410)">
      <ellipse cx="800" cy="410" rx="590" ry="188" stroke="{s['ochre']}" stroke-width="1.25" stroke-opacity="0.88"/>
      <ellipse cx="800" cy="410" rx="648" ry="214" stroke="{s['teal']}" stroke-width="1" stroke-dasharray="6 9" stroke-opacity="0.72"/>
      <ellipse cx="800" cy="410" rx="512" ry="156" stroke="{s['ink']}" stroke-width="0.8" stroke-dasharray="2 10" stroke-opacity="0.45"/>
      <!-- Apogee & Perigee markers -->
      <circle cx="1390" cy="410" r="6" stroke="{s['ochre']}" stroke-width="1.2"/>
      <circle cx="1390" cy="410" r="2.5" fill="{s['ochre']}"/>
      <circle cx="210" cy="410" r="5" stroke="{s['accent']}" stroke-width="1.2"/>
      <circle cx="210" cy="410" r="2.2" fill="{s['accent']}"/>
      <!-- Orbital node on upper arc -->
      <circle cx="980" cy="231" r="4" fill="{s['teal']}"/>
      <line x1="800" y1="196" x2="800" y2="624" stroke="{s['ink']}" stroke-width="0.7" stroke-dasharray="3 9" stroke-opacity="0.28"/>
      <line x1="152" y1="410" x2="1448" y2="410" stroke="{s['ink']}" stroke-width="0.7" stroke-dasharray="3 9" stroke-opacity="0.28"/>
    </g>
    <!-- Concentric polar orbital reference rings -->
    <g class="orbit-spin">
      <circle cx="800" cy="410" r="310" stroke="{s['ink']}" stroke-width="0.8" stroke-dasharray="28 16 6 16" stroke-opacity="0.34"/>
      <circle cx="800" cy="410" r="430" stroke="{s['teal']}" stroke-width="0.75" stroke-dasharray="4 12" stroke-opacity="0.30"/>
    </g>
    <!-- Secondary upper-right orbital compass reticle -->
    <g class="compass-spin" opacity="0.72">
      <circle cx="1320" cy="250" r="118" stroke="{s['ink']}" stroke-width="0.85" stroke-dasharray="22 10 5 10" stroke-opacity="0.45"/>
      <circle cx="1320" cy="250" r="82" stroke="{s['ochre']}" stroke-width="0.8" stroke-dasharray="14 8" stroke-opacity="0.52"/>
      <path d="M1320 120V136M1320 364V380M1190 250H1206M1434 250H1450" stroke="{s['ink']}" stroke-width="1" stroke-opacity="0.55"/>
    </g>
    <!-- Sweeping horizon arc -->
    <path d="M110 740 Q 800 470 1520 620" stroke="{s['ink']}" stroke-width="1" stroke-opacity="0.38"/>
    <path d="M170 764 Q 820 510 1520 656" stroke="{s['teal']}" stroke-width="0.9" stroke-dasharray="5 8" stroke-opacity="0.46"/>
  </g>

  <!-- Rhine Lab Infinity (+/-) Emblem & Telemetry Callouts -->
  <g transform="translate(1418, 86)" stroke="{s['ink']}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.42">
    <path d="M10 18c-3.3 0-6-2.7-6-6s2.7-6 6-6c4.2 0 7.2 4.2 10 6 2.8 1.8 5.8 6 10 6 3.3 0 6-2.7 6-6s-2.7-6-6-6c-4.2 0-7.2 4.2-10 6-2.8 1.8-5.8 6-10 6z"/>
    <line x1="7.5" y1="12" x2="12.5" y2="12" stroke-width="1.3"/>
    <line x1="10" y1="9.5" x2="10" y2="14.5" stroke-width="1.3"/>
    <line x1="27.5" y1="12" x2="32.5" y2="12" stroke-width="1.3"/>
  </g>

  <!-- Subtle Aerospace Coordinate Callouts -->
  <g font-family="ui-monospace, 'IBM Plex Mono', Consolas, monospace" font-size="9.5" letter-spacing="1.6" fill="{s['ink']}" fill-opacity="0.42">
    <text x="1228" y="218" fill="{s['ochre']}" fill-opacity="0.62">APOGEE SYNC // INC 51.6°</text>
    <text x="64" y="420">SEC-01</text>
    <text x="64" y="436">ARC-09</text>
    <text x="1536" y="420" text-anchor="end">TRM-04</text>
    <text x="1536" y="436" text-anchor="end">ORB-12</text>
    <text x="64" y="648">{t['epigraph']}</text>
  </g>

  <!-- Corner Precision Caliper Registration Brackets -->
  <g stroke="{s['accent']}" stroke-width="1.4" stroke-opacity="0.58">
    <path d="M36 92V76H52M1564 92V76H1548M36 694V710H52M1564 694V710H1548"/>
  </g>
</svg>
"""


def make_chat_svg(t: dict) -> str:
    """Whisper-quiet drafting canvas for chat conversations so prose & code remain 100% legible."""
    s = t["svg"]
    c0, c1, c2, c3 = s["stripe"]
    # Lower opacity in chat so assistant prose (no bubble) stays razor crisp
    minor = f"{float(s['grid_minor_op']) * 0.72:.3f}"
    major = f"{float(s['grid_major_op']) * 0.65:.3f}"
    glow = f"{float(s['glow_op']) * 0.55:.3f}"
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" fill="none">
  <defs>
    <pattern id="cGridMinor" width="24" height="24" patternUnits="userSpaceOnUse">
      <path d="M24 0H0V24" stroke="{s['ink']}" stroke-width="0.6" stroke-opacity="{minor}"/>
    </pattern>
    <pattern id="cGridMajor" width="144" height="144" patternUnits="userSpaceOnUse">
      <rect width="144" height="144" fill="url(#cGridMinor)"/>
      <path d="M144 0H0V144" stroke="{s['teal']}" stroke-width="0.8" stroke-opacity="{major}"/>
    </pattern>
    <radialGradient id="cGlowA" cx="88%" cy="10%" r="44%">
      <stop offset="0%" stop-color="{s['glow_a']}" stop-opacity="{glow}"/>
      <stop offset="100%" stop-color="{s['bg']}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="cGlowB" cx="12%" cy="88%" r="38%">
      <stop offset="0%" stop-color="{s['glow_b']}" stop-opacity="{glow}"/>
      <stop offset="100%" stop-color="{s['bg']}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1600" height="1000" fill="{s['bg']}"/>
  <rect width="1600" height="1000" fill="url(#cGlowA)"/>
  <rect width="1600" height="1000" fill="url(#cGlowB)"/>
  <rect width="1600" height="1000" fill="url(#cGridMajor)"/>
  <!-- Ultra-faint outer orbital horizon arcs pinned to margins -->
  <g opacity="0.14">
    <path d="M-80 280 Q 420 40 940 -40" stroke="{s['teal']}" stroke-width="1" stroke-dasharray="6 10"/>
    <path d="M840 1040 Q 1240 820 1680 680" stroke="{s['ochre']}" stroke-width="1" stroke-dasharray="5 9"/>
  </g>
  <!-- Top 2px Rhine quad-stripe hairline -->
  <g opacity="0.72">
    <rect x="0" y="0" width="400" height="2" fill="{c0}"/>
    <rect x="400" y="0" width="400" height="2" fill="{c1}"/>
    <rect x="800" y="0" width="400" height="2" fill="{c2}"/>
    <rect x="1200" y="0" width="400" height="2" fill="{c3}"/>
  </g>
</svg>
"""


def make_chat_col_svg(t: dict) -> str:
    """Stretch-safe reading-column caliper rails using vector-effect='non-scaling-stroke'."""
    s = t["svg"]
    c0, c1, c2, c3 = s["stripe"]
    op = s["col_rail_op"]
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" preserveAspectRatio="none" fill="none">
  <!-- Left & right 1px precision caliper rails pinned cleanly to reading-column edges -->
  <line x1="6" y1="0" x2="6" y2="1000" stroke="{s['ink']}" stroke-width="1" stroke-opacity="{op}" vector-effect="non-scaling-stroke"/>
  <line x1="994" y1="0" x2="994" y2="1000" stroke="{s['ink']}" stroke-width="1" stroke-opacity="{op}" vector-effect="non-scaling-stroke"/>
  <!-- Accent tick segments along left/right rails (non-scaling vertical ticks) -->
  <line x1="6" y1="36" x2="6" y2="92" stroke="{s['accent']}" stroke-width="2" stroke-opacity="0.62" vector-effect="non-scaling-stroke"/>
  <line x1="994" y1="36" x2="994" y2="92" stroke="{s['teal']}" stroke-width="2" stroke-opacity="0.52" vector-effect="non-scaling-stroke"/>
  <line x1="6" y1="908" x2="6" y2="964" stroke="{s['ochre']}" stroke-width="2" stroke-opacity="0.52" vector-effect="non-scaling-stroke"/>
  <line x1="994" y1="908" x2="994" y2="964" stroke="{s['accent']}" stroke-width="2" stroke-opacity="0.62" vector-effect="non-scaling-stroke"/>
  <!-- Subtle horizontal top caliper crown -->
  <line x1="6" y1="2" x2="256" y2="2" stroke="{c0}" stroke-width="2" stroke-opacity="0.52" vector-effect="non-scaling-stroke"/>
  <line x1="256" y1="2" x2="500" y2="2" stroke="{c1}" stroke-width="2" stroke-opacity="0.52" vector-effect="non-scaling-stroke"/>
  <line x1="500" y1="2" x2="750" y2="2" stroke="{c2}" stroke-width="2" stroke-opacity="0.52" vector-effect="non-scaling-stroke"/>
  <line x1="750" y1="2" x2="994" y2="2" stroke="{c3}" stroke-width="2" stroke-opacity="0.52" vector-effect="non-scaling-stroke"/>
</svg>
"""


def validate_theme(theme_obj: dict) -> list[str]:
    errors: list[str] = []
    seeds = theme_obj["seeds"]
    syntax = theme_obj["syntax"]
    tid = theme_obj["id"]

    # Core seeds must be strictly opaque #rrggbb
    for k in ("background", "foreground", "primary", "primaryForeground", "codeForeground"):
        val = seeds[k]
        if not (val.startswith("#") and len(val) in (4, 7)):
            errors.append(f"{tid}: core seed {k}={val} must be opaque #rgb or #rrggbb")

    bg = seeds["background"]
    card = seeds["card"]
    for surface_name, surf in (("background", bg), ("card", card)):
        if contrast(seeds["foreground"], surf) < 4.5:
            errors.append(f"{tid}: foreground on {surface_name} contrast={contrast(seeds['foreground'], surf):.2f} < 4.5")
        for tok_name, tok in (
            ("codeForeground", seeds["codeForeground"]),
            ("link", seeds["link"]),
            ("success", seeds["success"]),
            ("warning", seeds["warning"]),
            ("error", seeds["error"]),
            ("syntax.comment", syntax["comment"]),
        ):
            c = contrast(tok, surf)
            if c < 3.0:
                errors.append(f"{tid}: {tok_name} ({tok}) on {surface_name} ({surf}) contrast={c:.2f} < 3.0")

    pc = contrast(seeds["primaryForeground"], seeds["primary"])
    if pc < 4.5:
        errors.append(f"{tid}: primaryForeground on primary contrast={pc:.2f} < 4.5")

    return errors


def main() -> None:
    plugin_manifest = {
        "name": "ad-astra-native",
        "description": "Zero-injection Arknights: Lone Trail (Ad Astra / Rhine Lab) native UI themes for Antigravity — 3 paired Dark/Light phase families (Orbital, Survey, CRT 525i) with SVG orbital drafting wallpapers. No app.asar patching, no CDP.",
    }
    (ROOT / "plugin.json").write_text(
        json.dumps(plugin_manifest, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    all_errors: list[str] = []
    for t in THEMES:
        fam = t["family"]
        mode = t["mode"]
        home_rel = f"assets/{fam}-{mode}-home.svg"
        chat_rel = f"assets/{fam}-{mode}-chat.svg"
        col_rel = f"assets/{fam}-{mode}-col.svg"

        for rel, content in (
            (home_rel, make_home_svg(t)),
            (chat_rel, make_chat_svg(t)),
            (col_rel, make_chat_col_svg(t)),
        ):
            p = ROOT / rel
            p.write_text(content.strip() + "\n", encoding="utf-8")
            raw = p.read_bytes()
            if len(raw) > 512 * 1024:
                all_errors.append(f"{rel} exceeds 512 KiB ({len(raw)} bytes)")
            if b"<!DOCTYPE" in raw:
                all_errors.append(f"{rel} contains disallowed DTD")
            root_el = ET.fromstring(raw.decode("utf-8"))
            if not root_el.tag.endswith("}svg"):
                all_errors.append(f"{rel} root tag is not svg: {root_el.tag}")

        theme_json = {
            "id": t["id"],
            "label": t["label"],
            "mode": mode,
            "seeds": t["seeds"],
            "syntax": t["syntax"],
            "wallpapers": {
                "home": {"src": home_rel, "rendering": "auto", "opacity": 1},
                "chat": {"src": chat_rel, "rendering": "auto", "opacity": 1},
                "chatColumn": {"src": col_rel, "rendering": "auto", "opacity": 0.9},
            },
        }
        all_errors.extend(validate_theme(theme_json))
        out_path = THEMES_DIR / f"{t['id']}.json"
        out_bytes = (json.dumps(theme_json, indent=2, ensure_ascii=False) + "\n").encode("utf-8")
        if len(out_bytes) > 64 * 1024:
            all_errors.append(f"{out_path.name} exceeds 64 KiB")
        out_path.write_bytes(out_bytes)

        bg_c = contrast(t["seeds"]["foreground"], t["seeds"]["background"])
        pr_c = contrast(t["seeds"]["primaryForeground"], t["seeds"]["primary"])
        cm_c = contrast(t["syntax"]["comment"], t["seeds"]["card"])
        print(f"OK  {t['id']:22s} | {t['label']:20s} ({mode:5s}) | body={bg_c:5.2f}:1 primary={pr_c:5.2f}:1 comment={cm_c:4.2f}:1")

    if all_errors:
        print("\nVALIDATION FAILED:")
        for e in all_errors:
            print("  -", e)
        raise SystemExit(1)

    print(f"\nGenerated {len(THEMES)} native themes and {len(THEMES)*3} SVG wallpapers with 0 validation errors.")


if __name__ == "__main__":
    main()
