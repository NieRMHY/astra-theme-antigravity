#!/usr/bin/env python3
"""
Generate & validate the zero-injection, 100%-STATIC Antigravity native UI theme plugin
from Ad Astra // LONE TRAIL design tokens (palettes.ts + ad-astra-design-kit).

Design guarantees:
  - ZERO animations (@keyframes / animation / <animate*>) in every SVG asset.
  - ZERO app.asar modification, ZERO JS runtime, ZERO DOM observers.
  - WCAG AA contrast verified (>= 4.5:1 body/primary, >= 3.0:1 accents/comments).
  - Full static Orbital Drafting Plate in chat.svg matching RL-02 Starfield aesthetic
    (tri-stripe crown, dual blueprint grid, inclined amber/teal orbits, azimuth compass,
    micro-stars, corner registration brackets), plus an Orbital Clean preset.

Outputs into native-plugin/:
  - plugin.json
  - themes/ad-astra-{starfield,lunar,starfield-clean,lunar-clean,stasis,rhine,cathode,monochrome}.json
  - assets/{orbital,orbital-clean,survey,crt}-{dark,light}-{home,chat,col}.svg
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

FORBIDDEN_ANIMATION_TOKENS = (b"@keyframes", b"animation:", b"animation-", b"<animate", b"<set ")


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


def build_compass_ticks(cx: float, cy: float, radius: float, count: int = 48) -> str:
    parts: list[str] = []
    for i in range(count):
        ang = (i / count) * math.tau
        major = i % 12 == 0
        mid = i % 4 == 0 and not major
        r0 = radius * (0.91 if major else 0.945 if mid else 0.968)
        r1 = radius * (1.05 if major else 1.02 if mid else 1.005)
        x0 = cx + math.cos(ang) * r0
        y0 = cy + math.sin(ang) * r0
        x1 = cx + math.cos(ang) * r1
        y1 = cy + math.sin(ang) * r1
        parts.append(f"M{x0:.1f} {y0:.1f}L{x1:.1f} {y1:.1f}")
    return "".join(parts)


def build_static_stars(w: int, h: int, count: int, ink: str, accent: str, ochre: str, is_dark: bool) -> str:
    if not is_dark or count <= 0:
        return ""
    nodes: list[str] = []
    for i in range(count):
        sx = ((i * 197 + 61) % 960) / 960.0 * (w - 80) + 40
        sy = ((i * 311 + 89) % 940) / 940.0 * (h - 90) + 45
        size = 2.0 if i % 6 == 0 else 1.3
        color = ochre if i % 5 == 0 else accent if i % 11 == 0 else ink
        op = "0.52" if i % 4 == 0 else "0.30"
        nodes.append(
            f'    <rect x="{sx:.1f}" y="{sy:.1f}" width="{size:.1f}" height="{size:.1f}" fill="{color}" fill-opacity="{op}"/>'
        )
    return "\n".join(nodes)


# 8 static Lone Trail presets grouped into 4 Dark/Light paired labels
THEMES = [
    {
        "id": "ad-astra-starfield",
        "label": "Ad Astra · Orbital",
        "mode": "dark",
        "family": "orbital",
        "chat_style": "full",
        "code": "RL-02 // AD ASTRA",
        "subtitle": "RHINE LAB · LONE TRAIL VOID",
        "plate_tag": "RHINE LAB · TRM-01 // ORBITAL PLATE",
        "epigraph": "PER ASPERA AD ASTRA",
        "seeds": {
            "background": "#111317",
            "foreground": "#f4f2ea",
            "primary": "#c43b32",          # >= 4.9:1 with #ffffff
            "primaryForeground": "#ffffff",
            "codeForeground": "#f0c57b",   # warm amber inline code matching RL-02 screenshot
            "sidebar": "#0d0f13",
            "card": "#1b1f26",
            "homeGlow": "#7ec5ba24",
            "border": "#2a2f3ad9",
            "cardBorder": "#343b48d9",
            "link": "#7ec5ba",             # Rhine teal links
            "success": "#7ec5ba",
            "warning": "#ebb04c",
            "error": "#f0685e",
            "sidebarStrong": "#090b0e",
            "cardStrong": "#1e222b",
            "borderStrong": "#485266e6",
            "cardBorderStrong": "#566178e6",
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
            "tri_stripe": ("#d6493f", "#ebb04c", "#7ec5ba"),
            "quad_stripe": ("#82b5a8", "#e5b24d", "#e6782e", "#c6412d"),
            "grid_minor_op": "0.055",
            "grid_major_op": "0.125",
            "orbit_op": "0.46",
            "chat_orbit_op": "0.42",       # tuned to stay crisp under Strong contrast 55% veil
            "glow_a": "#7ec5ba",
            "glow_b": "#d6493f",
            "glow_op": "0.15",
            "col_rail_op": "0.24",
            "stars": 36,
        },
    },
    {
        "id": "ad-astra-lunar",
        "label": "Ad Astra · Orbital",
        "mode": "light",
        "family": "orbital",
        "chat_style": "full",
        "code": "RL-01 // TRIMOUNT",
        "subtitle": "RHINE LAB · TRIMOUNT DOME",
        "plate_tag": "RHINE LAB · TRM-01 // ORBITAL PLATE",
        "epigraph": "PER ASPERA AD ASTRA",
        "seeds": {
            "background": "#f3f1e8",
            "foreground": "#181a1f",
            "primary": "#b0322b",          # >= 5.7:1 with #faf9f3
            "primaryForeground": "#faf9f3",
            "codeForeground": "#8c3024",
            "sidebar": "#e6e3d8",
            "card": "#faf9f3",
            "homeGlow": "#74b8ae28",
            "border": "#c6c1b3d9",
            "cardBorder": "#d1cdc0e0",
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
            "tri_stripe": ("#b93a32", "#e59a38", "#74b8ae"),
            "quad_stripe": ("#74b8ae", "#e59a38", "#e0641e", "#b93a32"),
            "grid_minor_op": "0.060",
            "grid_major_op": "0.13",
            "orbit_op": "0.42",
            "chat_orbit_op": "0.34",
            "glow_a": "#74b8ae",
            "glow_b": "#e59a38",
            "glow_op": "0.16",
            "col_rail_op": "0.24",
            "stars": 0,
        },
    },
    {
        "id": "ad-astra-starfield-clean",
        "label": "Ad Astra · Orbital Clean",
        "mode": "dark",
        "family": "orbital-clean",
        "chat_style": "clean",
        "code": "RL-02 // AD ASTRA",
        "subtitle": "RHINE LAB · CLEAN DRAFTING",
        "plate_tag": "RHINE LAB · TRM-01 // CLEAN PLATE",
        "epigraph": "PER ASPERA AD ASTRA",
        "seeds": {
            "background": "#111317",
            "foreground": "#f4f2ea",
            "primary": "#c43b32",
            "primaryForeground": "#ffffff",
            "codeForeground": "#f0c57b",
            "sidebar": "#0d0f13",
            "card": "#1b1f26",
            "homeGlow": "#7ec5ba24",
            "border": "#2a2f3ad9",
            "cardBorder": "#343b48d9",
            "link": "#7ec5ba",
            "success": "#7ec5ba",
            "warning": "#ebb04c",
            "error": "#f0685e",
            "sidebarStrong": "#090b0e",
            "cardStrong": "#1e222b",
            "borderStrong": "#485266e6",
            "cardBorderStrong": "#566178e6",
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
            "tri_stripe": ("#d6493f", "#ebb04c", "#7ec5ba"),
            "quad_stripe": ("#82b5a8", "#e5b24d", "#e6782e", "#c6412d"),
            "grid_minor_op": "0.042",
            "grid_major_op": "0.095",
            "orbit_op": "0.46",
            "chat_orbit_op": "0.00",
            "glow_a": "#7ec5ba",
            "glow_b": "#d6493f",
            "glow_op": "0.10",
            "col_rail_op": "0.18",
            "stars": 28,
        },
    },
    {
        "id": "ad-astra-lunar-clean",
        "label": "Ad Astra · Orbital Clean",
        "mode": "light",
        "family": "orbital-clean",
        "chat_style": "clean",
        "code": "RL-01 // TRIMOUNT",
        "subtitle": "RHINE LAB · CLEAN DRAFTING",
        "plate_tag": "RHINE LAB · TRM-01 // CLEAN PLATE",
        "epigraph": "PER ASPERA AD ASTRA",
        "seeds": {
            "background": "#f3f1e8",
            "foreground": "#181a1f",
            "primary": "#b0322b",
            "primaryForeground": "#faf9f3",
            "codeForeground": "#8c3024",
            "sidebar": "#e6e3d8",
            "card": "#faf9f3",
            "homeGlow": "#74b8ae28",
            "border": "#c6c1b3d9",
            "cardBorder": "#d1cdc0e0",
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
            "tri_stripe": ("#b93a32", "#e59a38", "#74b8ae"),
            "quad_stripe": ("#74b8ae", "#e59a38", "#e0641e", "#b93a32"),
            "grid_minor_op": "0.045",
            "grid_major_op": "0.095",
            "orbit_op": "0.42",
            "chat_orbit_op": "0.00",
            "glow_a": "#74b8ae",
            "glow_b": "#e59a38",
            "glow_op": "0.10",
            "col_rail_op": "0.18",
            "stars": 0,
        },
    },
    {
        "id": "ad-astra-stasis",
        "label": "Ad Astra · Survey",
        "mode": "dark",
        "family": "survey",
        "chat_style": "full",
        "code": "RL-04 // ARC-01",
        "subtitle": "RHINE LAB · ENERGY WELL",
        "plate_tag": "RHINE LAB · ARC-01 // SURVEY PLATE",
        "epigraph": "PIONEER SURVEY // ARC-01",
        "seeds": {
            "background": "#161615",
            "foreground": "#f2ece0",
            "primary": "#eb7626",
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
            "tri_stripe": ("#eb7626", "#f4a853", "#c2491d"),
            "quad_stripe": ("#c2491d", "#eb7626", "#f4a853", "#b8421a"),
            "grid_minor_op": "0.052",
            "grid_major_op": "0.125",
            "orbit_op": "0.44",
            "chat_orbit_op": "0.38",
            "glow_a": "#eb7626",
            "glow_b": "#f4a853",
            "glow_op": "0.14",
            "col_rail_op": "0.24",
            "stars": 26,
        },
    },
    {
        "id": "ad-astra-rhine",
        "label": "Ad Astra · Survey",
        "mode": "light",
        "family": "survey",
        "chat_style": "full",
        "code": "RL-03 // PIONEER",
        "subtitle": "RHINE LAB · PIONEER SURVEY",
        "plate_tag": "RHINE LAB · RL-03 // SURVEY PLATE",
        "epigraph": "PIONEER SURVEY // TRIMOUNT",
        "seeds": {
            "background": "#f2ecdf",
            "foreground": "#1e1c1a",
            "primary": "#b84710",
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
            "tri_stripe": ("#e0641e", "#f09c46", "#b8421a"),
            "quad_stripe": ("#b8421a", "#e0641e", "#f09c46", "#9e3e0b"),
            "grid_minor_op": "0.058",
            "grid_major_op": "0.135",
            "orbit_op": "0.40",
            "chat_orbit_op": "0.32",
            "glow_a": "#e0641e",
            "glow_b": "#f4a853",
            "glow_op": "0.15",
            "col_rail_op": "0.24",
            "stars": 0,
        },
    },
    {
        "id": "ad-astra-cathode",
        "label": "Ad Astra · CRT 525i",
        "mode": "dark",
        "family": "crt",
        "chat_style": "full",
        "code": "RL-06 // FRISTON",
        "subtitle": "PRESERVER · 525i CATHODE",
        "plate_tag": "PRESERVER · CRT-06 // 525i PLATE",
        "epigraph": "CH-06 // FRISTON TERMINAL",
        "seeds": {
            "background": "#131313",
            "foreground": "#f0f0f0",
            "primary": "#e6e6e6",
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
            "tri_stripe": ("#e6e6e6", "#9a9a9a", "#5c5c5c"),
            "quad_stripe": ("#d4d4d4", "#a0a0a0", "#6b6b6b", "#3a3a3a"),
            "grid_minor_op": "0.045",
            "grid_major_op": "0.105",
            "orbit_op": "0.32",
            "chat_orbit_op": "0.28",
            "glow_a": "#f0f0f0",
            "glow_b": "#a6a6a6",
            "glow_op": "0.08",
            "col_rail_op": "0.22",
            "stars": 0,
        },
    },
    {
        "id": "ad-astra-monochrome",
        "label": "Ad Astra · CRT 525i",
        "mode": "light",
        "family": "crt",
        "chat_style": "full",
        "code": "RL-05 // PRESERVER",
        "subtitle": "PRESERVER · 525i ARCHIVE",
        "plate_tag": "PRESERVER · CRT-05 // 525i PLATE",
        "epigraph": "CH-05 // PRESERVER ARCHIVE",
        "seeds": {
            "background": "#f6f6f6",
            "foreground": "#141414",
            "primary": "#181818",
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
            "tri_stripe": ("#181818", "#5c5c5c", "#9e9e9e"),
            "quad_stripe": ("#181818", "#4d4d4d", "#858585", "#bcbcbc"),
            "grid_minor_op": "0.052",
            "grid_major_op": "0.115",
            "orbit_op": "0.30",
            "chat_orbit_op": "0.24",
            "glow_a": "#141414",
            "glow_b": "#5c5c5c",
            "glow_op": "0.06",
            "col_rail_op": "0.24",
            "stars": 0,
        },
    },
]


def make_home_svg(t: dict) -> str:
    """100% STATIC Home orbital blueprint (zero @keyframes, zero CSS animations)."""
    s = t["svg"]
    t0, t1, t2 = s["tri_stripe"]
    q0, q1, q2, q3 = s["quad_stripe"]
    is_crt = t["family"] == "crt"
    is_dark = t["mode"] == "dark"

    compass_ticks = build_compass_ticks(1310, 260, 118, 48)
    stars = build_static_stars(1600, 900, s["stars"], s["ink"], s["accent"], s["ochre"], is_dark)

    crt_layer = ""
    if is_crt:
        crt_layer = f"""
  <defs>
    <pattern id="scan" width="4" height="3" patternUnits="userSpaceOnUse">
      <rect width="4" height="1" fill="{s['ink']}" fill-opacity="0.038"/>
    </pattern>
  </defs>
  <rect width="1600" height="900" fill="url(#scan)"/>
  <!-- 525i Testcard watermark (upper-right quadrant) -->
  <g transform="translate(1205, 115)" opacity="0.54">
    <circle cx="140" cy="140" r="122" stroke="{s['ink']}" stroke-width="1" stroke-opacity="0.32"/>
    <circle cx="140" cy="140" r="96" stroke="{s['ink']}" stroke-width="1.2" stroke-dasharray="10 6" stroke-opacity="0.38"/>
    <circle cx="140" cy="140" r="64" stroke="{s['ink']}" stroke-width="0.9" stroke-opacity="0.28"/>
    <line x1="12" y1="140" x2="268" y2="140" stroke="{s['ink']}" stroke-width="0.8" stroke-opacity="0.26"/>
    <line x1="140" y1="12" x2="140" y2="268" stroke="{s['ink']}" stroke-width="0.8" stroke-opacity="0.26"/>
    <rect x="65" y="196" width="30" height="8" fill="{q0}" fill-opacity="0.55"/>
    <rect x="95" y="196" width="30" height="8" fill="{q1}" fill-opacity="0.55"/>
    <rect x="125" y="196" width="30" height="8" fill="{q2}" fill-opacity="0.55"/>
    <rect x="155" y="196" width="30" height="8" fill="{q3}" fill-opacity="0.55"/>
    <text x="140" y="252" text-anchor="middle" fill="{s['ink']}" fill-opacity="0.48" font-family="ui-monospace, Consolas, monospace" font-size="9" letter-spacing="1.8">{t['code']} · 525i</text>
  </g>"""

    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" fill="none">
  <defs>
    <pattern id="gridMinor" width="24" height="24" patternUnits="userSpaceOnUse">
      <path d="M24 0H0V24" stroke="{s['ink']}" stroke-width="0.7" stroke-opacity="{s['grid_minor_op']}"/>
    </pattern>
    <pattern id="gridMajor" width="144" height="144" patternUnits="userSpaceOnUse">
      <rect width="144" height="144" fill="url(#gridMinor)"/>
      <path d="M144 0H0V144" stroke="{s['teal']}" stroke-width="0.9" stroke-opacity="{s['grid_major_op']}"/>
    </pattern>
    <radialGradient id="glowA" cx="76%" cy="20%" r="48%">
      <stop offset="0%" stop-color="{s['glow_a']}" stop-opacity="{s['glow_op']}"/>
      <stop offset="100%" stop-color="{s['bg']}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glowB" cx="22%" cy="62%" r="42%">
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

  <!-- Top Rhine Lab Signature 3-Color Crown Bar -->
  <g opacity="0.94">
    <rect x="0" y="0" width="544" height="3.5" fill="{t0}"/>
    <rect x="544" y="0" width="528" height="3.5" fill="{t1}"/>
    <rect x="1072" y="0" width="528" height="3.5" fill="{t2}"/>
  </g>

  <!-- Static micro-stars (dark phases) -->
  <g>
{stars}
  </g>

  <!-- Upper Telemetry Header Strip -->
  <g font-family="ui-monospace, 'IBM Plex Mono', Consolas, monospace" font-size="10" letter-spacing="1.4">
    <rect x="64" y="34" width="196" height="18" fill="{s['ink']}" fill-opacity="0.82"/>
    <text x="74" y="46.5" fill="{s['bg']}" font-weight="700">OP. LONE TRAIL // RL-OS</text>
    <circle cx="278" cy="43" r="3" fill="{s['accent']}"/>
    <text x="290" y="46.5" fill="{s['accent']}" fill-opacity="0.90">{t['code']}</text>
    <text x="462" y="46.5" fill="{s['ink']}" fill-opacity="0.48">31°14'N · 121°28'E · ALT 408.2 KM</text>
    <rect x="758" y="39" width="9" height="8" fill="{q0}"/>
    <rect x="767" y="39" width="9" height="8" fill="{q1}"/>
    <rect x="776" y="39" width="9" height="8" fill="{q2}"/>
    <rect x="785" y="39" width="9" height="8" fill="{q3}"/>
    <text x="804" y="46.5" fill="{s['ink']}" fill-opacity="0.54">{t['subtitle']}</text>
    <line x1="64" y1="62" x2="1536" y2="62" stroke="{s['ink']}" stroke-width="0.8" stroke-opacity="0.16"/>
  </g>

  <!-- Signature Rhine Lab Inclined Orbital Trajectory Field (100% Static) -->
  <g opacity="{s['orbit_op']}">
    <g transform="rotate(-17 800 410)">
      <ellipse cx="800" cy="410" rx="590" ry="188" stroke="{s['ochre']}" stroke-width="1.3" stroke-opacity="0.90"/>
      <ellipse cx="800" cy="410" rx="648" ry="214" stroke="{s['teal']}" stroke-width="1" stroke-dasharray="6 9" stroke-opacity="0.74"/>
      <ellipse cx="800" cy="410" rx="512" ry="156" stroke="{s['ink']}" stroke-width="0.8" stroke-dasharray="2 10" stroke-opacity="0.44"/>
      <circle cx="1390" cy="410" r="6" stroke="{s['ochre']}" stroke-width="1.2"/>
      <circle cx="1390" cy="410" r="2.5" fill="{s['ochre']}"/>
      <circle cx="210" cy="410" r="5" stroke="{s['accent']}" stroke-width="1.2"/>
      <circle cx="210" cy="410" r="2.2" fill="{s['accent']}"/>
      <circle cx="980" cy="231" r="4" fill="{s['teal']}"/>
      <line x1="800" y1="196" x2="800" y2="624" stroke="{s['ink']}" stroke-width="0.7" stroke-dasharray="3 9" stroke-opacity="0.28"/>
      <line x1="152" y1="410" x2="1448" y2="410" stroke="{s['ink']}" stroke-width="0.7" stroke-dasharray="3 9" stroke-opacity="0.28"/>
    </g>
    <!-- Concentric polar orbital reference rings -->
    <circle cx="800" cy="410" r="310" stroke="{s['ink']}" stroke-width="0.8" stroke-dasharray="28 16 6 16" stroke-opacity="0.34"/>
    <circle cx="800" cy="410" r="430" stroke="{s['teal']}" stroke-width="0.75" stroke-dasharray="4 12" stroke-opacity="0.30"/>
    <!-- Upper-right precision orbital compass reticle -->
    <g opacity="0.78">
      <circle cx="1310" cy="260" r="118" stroke="{s['ink']}" stroke-width="0.85" stroke-dasharray="22 10 5 10" stroke-opacity="0.45"/>
      <path d="{compass_ticks}" stroke="{s['ink']}" stroke-width="0.85" stroke-opacity="0.38"/>
      <circle cx="1310" cy="260" r="82" stroke="{s['ochre']}" stroke-width="0.85" stroke-dasharray="14 8" stroke-opacity="0.54"/>
      <path d="M1310 130V146M1310 374V390M1180 260H1196M1424 260H1440" stroke="{s['ink']}" stroke-width="1" stroke-opacity="0.55"/>
    </g>
    <!-- Sweeping horizon arcs -->
    <path d="M110 740 Q 800 470 1520 620" stroke="{s['ink']}" stroke-width="1" stroke-opacity="0.38"/>
    <path d="M170 764 Q 820 510 1520 656" stroke="{s['teal']}" stroke-width="0.9" stroke-dasharray="5 8" stroke-opacity="0.46"/>
  </g>

  <!-- Rhine Lab Infinity (+/-) Emblem -->
  <g transform="translate(1418, 86)" stroke="{s['ink']}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.42">
    <path d="M10 18c-3.3 0-6-2.7-6-6s2.7-6 6-6c4.2 0 7.2 4.2 10 6 2.8 1.8 5.8 6 10 6 3.3 0 6-2.7 6-6s-2.7-6-6-6c-4.2 0-7.2 4.2-10 6-2.8 1.8-5.8 6-10 6z"/>
    <line x1="7.5" y1="12" x2="12.5" y2="12" stroke-width="1.3"/>
    <line x1="10" y1="9.5" x2="10" y2="14.5" stroke-width="1.3"/>
    <line x1="27.5" y1="12" x2="32.5" y2="12" stroke-width="1.3"/>
  </g>

  <!-- Subtle Aerospace Coordinate Callouts -->
  <g font-family="ui-monospace, 'IBM Plex Mono', Consolas, monospace" font-size="9.5" letter-spacing="1.6" fill="{s['ink']}" fill-opacity="0.42">
    <text x="1220" y="226" fill="{s['ochre']}" fill-opacity="0.65">APOGEE SYNC // INC 51.6°</text>
    <text x="64" y="420">SEC-01</text>
    <text x="64" y="436">ARC-09</text>
    <text x="1536" y="420" text-anchor="end">TRM-04</text>
    <text x="1536" y="436" text-anchor="end">ORB-12</text>
    <text x="64" y="648">{t['epigraph']}</text>
    <text x="1536" y="868" text-anchor="end" fill-opacity="0.34">CRT-01 // AD ASTRA · STATIC</text>
  </g>

  <!-- Corner Precision Caliper Registration Brackets -->
  <g stroke-width="1.5">
    <path d="M32 90V74H48" stroke="{s['accent']}" stroke-opacity="0.72"/>
    <path d="M1568 90V74H1552" stroke="{s['teal']}" stroke-opacity="0.64"/>
    <path d="M32 850V866H48" stroke="{s['ink']}" stroke-opacity="0.46"/>
    <path d="M1568 850V866H1552" stroke="{s['ochre']}" stroke-opacity="0.62"/>
  </g>
</svg>
"""


def make_chat_svg(t: dict) -> str:
    """
    100% STATIC Chat orbital drafting canvas.
    - 'full' style: reproduces the iconic RL-02 Starfield background (dual blueprint grid,
      sweeping golden-amber & Rhine-teal orbital ellipses, precision azimuth compass with
      INC 51.6° callout, micro-stars, top 3-color crown bar, corner L brackets) with zero motion.
    - 'clean' style: whisper-quiet blueprint grid + top 3-color crown bar + corner brackets only.
    """
    s = t["svg"]
    t0, t1, t2 = s["tri_stripe"]
    is_dark = t["mode"] == "dark"
    is_crt = t["family"] == "crt"
    is_clean = t.get("chat_style") == "clean"

    minor = f"{float(s['grid_minor_op']):.3f}"
    major = f"{float(s['grid_major_op']):.3f}"
    glow = f"{float(s['glow_op']) * (0.65 if is_clean else 0.85):.3f}"

    crt_scan = ""
    if is_crt:
        crt_scan = f"""
  <defs>
    <pattern id="cScan" width="4" height="3" patternUnits="userSpaceOnUse">
      <rect width="4" height="1" fill="{s['ink']}" fill-opacity="0.032"/>
    </pattern>
  </defs>
  <rect width="1600" height="1000" fill="url(#cScan)"/>"""

    orbital_plate = ""
    if not is_clean:
        compass_ticks = build_compass_ticks(1180, 445, 168, 48)
        stars = build_static_stars(1600, 1000, s["stars"], s["ink"], s["accent"], s["ochre"], is_dark)
        op = s["chat_orbit_op"]
        orbital_plate = f"""
  <!-- Static micro-stars -->
  <g opacity="0.88">
{stars}
  </g>

  <!-- Full Static Orbital Drafting Plate (calibrated for Normal & Strong contrast) -->
  <g opacity="{op}">
    <!-- Primary inclined solar-amber orbital trajectory -->
    <g transform="rotate(-14 820 510)">
      <ellipse cx="820" cy="510" rx="640" ry="205" stroke="{s['ochre']}" stroke-width="1.35" stroke-opacity="0.88"/>
      <ellipse cx="820" cy="510" rx="560" ry="172" stroke="{s['ink']}" stroke-width="0.8" stroke-dasharray="3 11" stroke-opacity="0.34"/>
      <!-- Apogee & perigee calibration pips -->
      <circle cx="1460" cy="510" r="6.5" stroke="{s['ochre']}" stroke-width="1.2"/>
      <circle cx="1460" cy="510" r="2.4" fill="{s['ochre']}"/>
      <circle cx="180" cy="510" r="5" stroke="{s['accent']}" stroke-width="1.2"/>
      <circle cx="180" cy="510" r="2.1" fill="{s['accent']}"/>
    </g>

    <!-- Counter-inclined Rhine-teal dashed relay orbit -->
    <g transform="rotate(12 830 500)">
      <ellipse cx="830" cy="500" rx="690" ry="230" stroke="{s['teal']}" stroke-width="1.05" stroke-dasharray="7 10" stroke-opacity="0.72"/>
      <circle cx="1310" cy="336" r="3.6" fill="{s['teal']}"/>
      <circle cx="1310" cy="336" r="10" stroke="{s['teal']}" stroke-width="0.8" stroke-opacity="0.45"/>
    </g>

    <!-- Concentric polar drafting reference rings & crosshairs -->
    <circle cx="810" cy="505" r="330" stroke="{s['ink']}" stroke-width="0.85" stroke-dasharray="28 16 6 16" stroke-opacity="0.28"/>
    <circle cx="810" cy="505" r="465" stroke="{s['teal']}" stroke-width="0.8" stroke-dasharray="4 14" stroke-opacity="0.26"/>
    <line x1="810" y1="130" x2="810" y2="880" stroke="{s['ink']}" stroke-width="0.7" stroke-dasharray="3 11" stroke-opacity="0.18"/>
    <line x1="180" y1="505" x2="1440" y2="505" stroke="{s['ink']}" stroke-width="0.7" stroke-dasharray="3 11" stroke-opacity="0.18"/>

    <!-- Right-side precision azimuth compass ring (matches RL-02 cockpit dial) -->
    <g opacity="0.85">
      <circle cx="1180" cy="445" r="168" stroke="{s['ink']}" stroke-width="0.9" stroke-dasharray="24 12 6 12" stroke-opacity="0.40"/>
      <path d="{compass_ticks}" stroke="{s['ink']}" stroke-width="0.9" stroke-opacity="0.34"/>
      <circle cx="1180" cy="445" r="120" stroke="{s['ochre']}" stroke-width="0.95" stroke-dasharray="14 9" stroke-opacity="0.54"/>
      <circle cx="1180" cy="445" r="56" stroke="{s['teal']}" stroke-width="0.85" stroke-opacity="0.38"/>
      <!-- Trajectory vector arrow -->
      <line x1="1180" y1="445" x2="1376" y2="386" stroke="{s['ochre']}" stroke-width="1.25" stroke-opacity="0.62"/>
      <path d="M1366 383L1376 386L1370 395" stroke="{s['ochre']}" stroke-width="1.2" stroke-opacity="0.68"/>
      <circle cx="1180" cy="445" r="3" fill="{s['ochre']}"/>
    </g>

    <!-- Subtle sweeping lower horizon arc -->
    <path d="M70 860 Q 800 570 1550 730" stroke="{s['ink']}" stroke-width="0.9" stroke-opacity="0.28"/>
    <path d="M140 890 Q 820 610 1550 765" stroke="{s['teal']}" stroke-width="0.85" stroke-dasharray="6 9" stroke-opacity="0.38"/>
  </g>

  <!-- Subtle Aerospace Plate Stamps -->
  <g font-family="ui-monospace, 'IBM Plex Mono', Consolas, monospace" font-size="10.5" letter-spacing="1.8" fill="{s['ink']}">
    <text x="1216" y="346" fill="{s['ochre']}" fill-opacity="0.52">INC 51.6°</text>
    <text x="410" y="726" fill-opacity="0.28">{t['plate_tag']}</text>
    <text x="1552" y="968" text-anchor="end" fill-opacity="0.32">CRT-01 // AD ASTRA · STATIC</text>
  </g>"""

    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" fill="none">
  <defs>
    <pattern id="cGridMinor" width="24" height="24" patternUnits="userSpaceOnUse">
      <path d="M24 0H0V24" stroke="{s['ink']}" stroke-width="0.65" stroke-opacity="{minor}"/>
    </pattern>
    <pattern id="cGridMajor" width="144" height="144" patternUnits="userSpaceOnUse">
      <rect width="144" height="144" fill="url(#cGridMinor)"/>
      <path d="M144 0H0V144" stroke="{s['teal']}" stroke-width="0.85" stroke-opacity="{major}"/>
    </pattern>
    <radialGradient id="cGlowA" cx="72%" cy="38%" r="48%">
      <stop offset="0%" stop-color="{s['glow_a']}" stop-opacity="{glow}"/>
      <stop offset="100%" stop-color="{s['bg']}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="cGlowB" cx="24%" cy="74%" r="42%">
      <stop offset="0%" stop-color="{s['glow_b']}" stop-opacity="{glow}"/>
      <stop offset="100%" stop-color="{s['bg']}" stop-opacity="0"/>
    </radialGradient>
  </defs>

  <rect width="1600" height="1000" fill="{s['bg']}"/>
  <rect width="1600" height="1000" fill="url(#cGlowA)"/>
  <rect width="1600" height="1000" fill="url(#cGlowB)"/>
  <rect width="1600" height="1000" fill="url(#cGridMajor)"/>
  {crt_scan}
  {orbital_plate}

  <!-- Top Signature 3-Color Rhine Crown Bar (Red -> Amber -> Teal) -->
  <g opacity="0.92">
    <rect x="0" y="0" width="544" height="3" fill="{t0}"/>
    <rect x="544" y="0" width="528" height="3" fill="{t1}"/>
    <rect x="1072" y="0" width="528" height="3" fill="{t2}"/>
  </g>

  <!-- 4-Corner Precision Caliper Registration Brackets -->
  <g stroke-width="1.5">
    <path d="M22 44V26H40" stroke="{s['accent']}" stroke-opacity="0.72"/>
    <path d="M1578 44V26H1560" stroke="{s['teal']}" stroke-opacity="0.62"/>
    <path d="M22 958V976H40" stroke="{s['ink']}" stroke-opacity="0.48"/>
    <path d="M1578 958V976H1560" stroke="{s['ochre']}" stroke-opacity="0.60"/>
  </g>
</svg>
"""


def make_chat_col_svg(t: dict) -> str:
    """Stretch-safe reading-column caliper rails using vector-effect='non-scaling-stroke'."""
    s = t["svg"]
    t0, t1, t2 = s["tri_stripe"]
    op = s["col_rail_op"]
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" preserveAspectRatio="none" fill="none">
  <!-- Left & right 1px precision caliper rails pinned cleanly to reading-column edges -->
  <line x1="6" y1="0" x2="6" y2="1000" stroke="{s['ink']}" stroke-width="1" stroke-opacity="{op}" vector-effect="non-scaling-stroke"/>
  <line x1="994" y1="0" x2="994" y2="1000" stroke="{s['ink']}" stroke-width="1" stroke-opacity="{op}" vector-effect="non-scaling-stroke"/>
  <!-- Corner accent tick segments along left/right rails (non-scaling vertical ticks) -->
  <line x1="6" y1="28" x2="6" y2="82" stroke="{s['accent']}" stroke-width="2" stroke-opacity="0.66" vector-effect="non-scaling-stroke"/>
  <line x1="994" y1="28" x2="994" y2="82" stroke="{s['teal']}" stroke-width="2" stroke-opacity="0.56" vector-effect="non-scaling-stroke"/>
  <line x1="6" y1="918" x2="6" y2="972" stroke="{s['ochre']}" stroke-width="2" stroke-opacity="0.56" vector-effect="non-scaling-stroke"/>
  <line x1="994" y1="918" x2="994" y2="972" stroke="{s['accent']}" stroke-width="2" stroke-opacity="0.66" vector-effect="non-scaling-stroke"/>
  <!-- Top 3-color Rhine hairline aligned to reading column -->
  <line x1="6" y1="2" x2="342" y2="2" stroke="{t0}" stroke-width="2" stroke-opacity="0.58" vector-effect="non-scaling-stroke"/>
  <line x1="342" y1="2" x2="668" y2="2" stroke="{t1}" stroke-width="2" stroke-opacity="0.58" vector-effect="non-scaling-stroke"/>
  <line x1="668" y1="2" x2="994" y2="2" stroke="{t2}" stroke-width="2" stroke-opacity="0.58" vector-effect="non-scaling-stroke"/>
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
        "displayName": "Ad Astra · Lone Trail (Static Native)",
        "version": "2.0.0",
        "description": "100% static, zero-injection Arknights: Lone Trail (Ad Astra / Rhine Lab) native UI themes for Antigravity — 4 paired Dark/Light presets (Orbital, Orbital Clean, Survey, CRT 525i) with full static orbital drafting wallpapers and tri-stripe accents. Zero app.asar patching, zero animations, zero JS runtime.",
    }
    (ROOT / "plugin.json").write_text(
        json.dumps(plugin_manifest, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    # Clean old generated assets/themes before regenerating
    for old_f in list(THEMES_DIR.glob("*.json")) + list(ASSETS_DIR.glob("*.svg")):
        old_f.unlink()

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
            for bad in FORBIDDEN_ANIMATION_TOKENS:
                if bad in raw:
                    all_errors.append(f"{rel} contains forbidden animation token {bad!r}")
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
                "chatColumn": {"src": col_rel, "rendering": "auto", "opacity": 0.92},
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
        print(f"OK  {t['id']:26s} | {t['label']:24s} ({mode:5s}) | body={bg_c:5.2f}:1 primary={pr_c:5.2f}:1 comment={cm_c:4.2f}:1")

    if all_errors:
        print("\nVALIDATION FAILED:")
        for e in all_errors:
            print("  -", e)
        raise SystemExit(1)

    print(f"\nGenerated {len(THEMES)} static native themes and {len(THEMES)*3} zero-animation SVG wallpapers with 0 errors.")


if __name__ == "__main__":
    main()
