#!/usr/bin/env node
/**
 * Build standalone `ad-astra-static.css` (Scheme C — Zero-ASAR, Zero-JS, Zero-Animation)
 * and keep the packaged sidecar plugin copy in sync.
 *
 * Key design guarantees:
 *   - Single source of truth on `html` (`:root` defaults to Dark RL-02 Starfield;
 *     `html[data-astra-static-mode="light"]` switches cleanly to Light RL-01 Lunar).
 *   - Full High-Contrast (`data-astra-contrast="strong"`) compatibility without 55% veil.
 *   - Crisp 1:1 DPI CSS blueprint grid + 3-layer atmospheric glows + static chromatic orbits.
 *   - Composer top tri-stripe with native opaque fade bar cleanly stripped (ZERO :has()).
 *   - User bubble: top tri-stripe + right L caliper brackets, clean uniform 1px border.
 *   - AI response: Rhine Vertical Telemetry Rail card (toggleable via data-astra-reply-rail).
 *   - Left sidebar: restrained micro-grid + subtle top/bottom atmospheric tint.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const OUT_CSS = path.join(DIR, 'ad-astra-static.css');
const PLUGIN_CSS = path.join(DIR, 'plugin', 'sidecars', 'ad_astra_static', 'ad-astra-static.css');

function buildCompassTicks(cx, cy, radius, count = 48) {
  const parts = [];
  for (let i = 0; i < count; i += 1) {
    const ang = (i / count) * Math.PI * 2;
    const major = i % 12 === 0;
    const mid = i % 4 === 0 && !major;
    const r0 = radius * (major ? 0.905 : mid ? 0.942 : 0.968);
    const r1 = radius * (major ? 1.055 : mid ? 1.022 : 1.006);
    const x0 = cx + Math.cos(ang) * r0;
    const y0 = cy + Math.sin(ang) * r0;
    const x1 = cx + Math.cos(ang) * r1;
    const y1 = cy + Math.sin(ang) * r1;
    parts.push(`M${x0.toFixed(1)} ${y0.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}`);
  }
  return parts.join('');
}

function buildStaticStars(w, h, count, ink, accent, ochre) {
  if (!count) return '';
  const items = [];
  for (let i = 0; i < count; i += 1) {
    const sx = (((i * 197 + 61) % 960) / 960) * (w - 80) + 40;
    const sy = (((i * 311 + 89) % 940) / 940) * (h - 90) + 45;
    const sz = i % 6 === 0 ? 2.0 : 1.3;
    const col = i % 5 === 0 ? ochre : i % 11 === 0 ? accent : ink;
    const op = i % 4 === 0 ? '0.56' : '0.32';
    items.push(`<rect x="${sx.toFixed(1)}" y="${sy.toFixed(1)}" width="${sz.toFixed(1)}" height="${sz.toFixed(1)}" fill="${col}" fill-opacity="${op}"/>`);
  }
  return items.join('');
}

function makeTransparentOrbitalSvg({
  ink,
  accent,
  ochre,
  teal,
  plateTag,
  orbitOp,
  stars = 0,
  chromatic = true,
  crtScan = false,
}) {
  const ticks = buildCompassTicks(1210, 445, 168, 48);
  const starMarkup = buildStaticStars(1600, 1000, stars, ink, accent, ochre);

  const chromaticGhost = chromatic
    ? `<ellipse cx="838.6" cy="509.3" rx="642" ry="206" stroke="${accent}" stroke-width="1.05" stroke-opacity="0.30"/><ellipse cx="841.4" cy="510.7" rx="642" ry="206" stroke="${teal}" stroke-width="1.05" stroke-opacity="0.32"/>`
    : '';

  const chromaticCompass = chromatic
    ? `<circle cx="1208.8" cy="444.4" r="120" stroke="${accent}" stroke-width="0.75" stroke-dasharray="14 9" stroke-opacity="0.24"/><circle cx="1211.2" cy="445.6" r="120" stroke="${teal}" stroke-width="0.75" stroke-dasharray="14 9" stroke-opacity="0.26"/>`
    : '';

  const scanLayer = crtScan
    ? `<defs><pattern id="scan" width="4" height="3" patternUnits="userSpaceOnUse"><rect width="4" height="1" fill="${ink}" fill-opacity="0.036"/></pattern></defs><rect width="1600" height="1000" fill="url(#scan)"/>`
    : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" fill="none">${scanLayer}<g opacity="0.92">${starMarkup}</g><g opacity="${orbitOp}"><g transform="rotate(-14 840 510)">${chromaticGhost}<ellipse cx="840" cy="510" rx="642" ry="206" stroke="${ochre}" stroke-width="1.3" stroke-opacity="0.78"/><ellipse cx="840" cy="510" rx="560" ry="172" stroke="${ink}" stroke-width="0.8" stroke-dasharray="3 11" stroke-opacity="0.32"/><circle cx="1482" cy="510" r="6.5" stroke="${ochre}" stroke-width="1.2"/><circle cx="1482" cy="510" r="2.4" fill="${ochre}"/><circle cx="198" cy="510" r="5" stroke="${accent}" stroke-width="1.2"/><circle cx="198" cy="510" r="2.1" fill="${accent}"/></g><g transform="rotate(12 850 500)"><ellipse cx="850" cy="500" rx="690" ry="230" stroke="${teal}" stroke-width="1.05" stroke-dasharray="7 10" stroke-opacity="0.68"/><circle cx="1330" cy="336" r="3.6" fill="${teal}"/><circle cx="1330" cy="336" r="10" stroke="${teal}" stroke-width="0.85" stroke-opacity="0.45"/></g><circle cx="830" cy="505" r="330" stroke="${ink}" stroke-width="0.85" stroke-dasharray="28 16 6 16" stroke-opacity="0.24"/><circle cx="830" cy="505" r="465" stroke="${teal}" stroke-width="0.8" stroke-dasharray="4 14" stroke-opacity="0.24"/><line x1="830" y1="120" x2="830" y2="890" stroke="${ink}" stroke-width="0.7" stroke-dasharray="3 11" stroke-opacity="0.16"/><line x1="180" y1="505" x2="1480" y2="505" stroke="${ink}" stroke-width="0.7" stroke-dasharray="3 11" stroke-opacity="0.16"/><g opacity="0.88">${chromaticCompass}<circle cx="1210" cy="445" r="168" stroke="${ink}" stroke-width="0.9" stroke-dasharray="24 12 6 12" stroke-opacity="0.38"/><path d="${ticks}" stroke="${ink}" stroke-width="0.9" stroke-opacity="0.34"/><circle cx="1210" cy="445" r="120" stroke="${ochre}" stroke-width="0.95" stroke-dasharray="14 9" stroke-opacity="0.52"/><circle cx="1210" cy="445" r="56" stroke="${teal}" stroke-width="0.85" stroke-opacity="0.36"/><line x1="1210" y1="445" x2="1406" y2="386" stroke="${ochre}" stroke-width="1.2" stroke-opacity="0.62"/><path d="M1396 383L1406 386L1400 395" stroke="${ochre}" stroke-width="1.2" stroke-opacity="0.68"/><circle cx="1210" cy="445" r="3" fill="${ochre}"/></g><path d="M90 865 Q 820 575 1560 735" stroke="${ink}" stroke-width="0.9" stroke-opacity="0.24"/><path d="M160 895 Q 840 615 1560 770" stroke="${teal}" stroke-width="0.85" stroke-dasharray="6 9" stroke-opacity="0.34"/></g><g font-family="ui-monospace, Consolas, monospace" font-size="10.5" letter-spacing="1.8" fill="${ink}"><text x="1246" y="346" fill="${ochre}" fill-opacity="0.56">INC 51.6°</text><text x="410" y="726" fill-opacity="0.26">${plateTag}</text><text x="1556" y="972" text-anchor="end" fill-opacity="0.30">CRT-01 // AD ASTRA · STATIC</text></g><g stroke-width="1.5"><path d="M1576 58V40H1558" stroke="${teal}" stroke-opacity="0.54"/><path d="M1576 958V976H1558" stroke="${ochre}" stroke-opacity="0.56"/></g></svg>`;

  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

const orbitalDarkSvg = makeTransparentOrbitalSvg({
  ink: '#f4f2ea',
  accent: '#d6493f',
  ochre: '#ebb04c',
  teal: '#7ec5ba',
  plateTag: 'RHINE LAB · TRM-01 // ORBITAL PLATE',
  orbitOp: '0.52',
  stars: 42,
  chromatic: true,
});

const orbitalLightSvg = makeTransparentOrbitalSvg({
  ink: '#181a1f',
  accent: '#b93a32',
  ochre: '#d48522',
  teal: '#3d8c82',
  plateTag: 'RHINE LAB · TRM-01 // ORBITAL PLATE',
  orbitOp: '0.36',
  stars: 0,
  chromatic: true,
});

const surveyDarkSvg = makeTransparentOrbitalSvg({
  ink: '#f2ece0',
  accent: '#eb7626',
  ochre: '#f4a853',
  teal: '#c2491d',
  plateTag: 'RHINE LAB · ARC-01 // SURVEY PLATE',
  orbitOp: '0.48',
  stars: 30,
  chromatic: true,
});

const surveyLightSvg = makeTransparentOrbitalSvg({
  ink: '#1e1c1a',
  accent: '#e0641e',
  ochre: '#d9822b',
  teal: '#b8421a',
  plateTag: 'RHINE LAB · RL-03 // SURVEY PLATE',
  orbitOp: '0.34',
  stars: 0,
  chromatic: false,
});

const crtDarkSvg = makeTransparentOrbitalSvg({
  ink: '#f0f0f0',
  accent: '#e6e6e6',
  ochre: '#a6a6a6',
  teal: '#7a7a7a',
  plateTag: 'PRESERVER · CRT-06 // 525i PLATE',
  orbitOp: '0.38',
  stars: 0,
  chromatic: false,
  crtScan: true,
});

const crtLightSvg = makeTransparentOrbitalSvg({
  ink: '#141414',
  accent: '#181818',
  ochre: '#5c5c5c',
  teal: '#8c8c8c',
  plateTag: 'PRESERVER · CRT-05 // 525i PLATE',
  orbitOp: '0.28',
  stars: 0,
  chromatic: false,
  crtScan: true,
});

const css = `/* ==========================================================================
 * Ad Astra // LONE TRAIL — Standalone Pure Static CSS Theme (Scheme C)
 *
 * All theme polarity & contrast tokens live exclusively on <html> so root,
 * backdrop, sidebar, titlebar, and cards stay 100% locked in sync.
 *
 * Strict Performance & Cleanliness Contract:
 *   - ZERO @keyframes / CSS animations
 *   - ZERO :has() selectors
 *   - ZERO backdrop-filter / blur
 *   - ZERO will-change compositor layer explosion
 *   - ZERO runtime JS / MutationObserver / forced reflow / DOM hijacking
 * ========================================================================== */

/* Default Polarity on <html>: Dark Phase (RL-02 Starfield) */
:root {
  --astra-font-ui: "HarmonyOS Sans SC", "Inter", "Segoe UI", "PingFang SC", "Microsoft YaHei", system-ui, -apple-system, sans-serif;
  --astra-font-mono: "JetBrains Mono", "Cascadia Code", "Fira Code", Consolas, ui-monospace, monospace;

  --astra-bg: #111317;
  --astra-bg-2: #171a20;
  --astra-side: #0d0f13;
  --astra-elev: #1b1f26;
  --astra-pop-bg: #181b22;
  --astra-ink: #f4f2ea;
  --astra-ink-2: #a8aeb8;
  --astra-ink-3: #868e9c;
  --astra-ink-strong: #ffffff;
  --astra-line: #2a2f3a;
  --astra-line-soft: #1f242d;
  --astra-side-border: #343b48;
  --astra-side-hover: rgba(214, 73, 63, 0.12);
  --astra-row-hover-bg: rgba(255, 255, 255, 0.04);
  --astra-chrome: #0b0d10;
  --astra-accent: #d6493f;
  --astra-accent-soft: rgba(214, 73, 63, 0.18);
  --astra-accent-ring: rgba(214, 73, 63, 0.42);
  --astra-accent-ink: #ffffff;
  --astra-ochre: #ebb04c;
  --astra-teal: #7ec5ba;
  --astra-status-done: #4fd1a5;
  --astra-status-done-halo: rgba(79, 209, 165, 0.24);
  --astra-status-done-ink: #091714;
  --astra-code-bg: rgba(255, 255, 255, 0.055);
  --astra-code-ink: #f0c57b;
  --astra-terminal-bg: #14171d;
  --astra-terminal-ink: #f4f2ea;
  --astra-send-bg: #f4f2ea;
  --astra-send-ink: #16181c;
  --astra-shadow-card: 0 3px 14px rgba(0, 0, 0, 0.28);
  --astra-shadow-composer: 0 10px 28px rgba(0, 0, 0, 0.44);
  --astra-scrim: rgba(6, 8, 12, 0.68);

  /* Crisp 1:1 DPI Blueprint Grid & 3-Layer Atmospheric Glows (RL-02 Starfield) */
  --astra-grid-minor: rgba(244, 242, 234, 0.064);
  --astra-grid-major: rgba(126, 197, 186, 0.155);
  --astra-glow-horizon: rgba(126, 197, 186, 0.21);
  --astra-glow-core: rgba(235, 176, 76, 0.13);
  --astra-glow-core-mid: rgba(126, 197, 186, 0.065);
  --astra-glow-secondary: rgba(214, 73, 63, 0.165);
  --astra-vignette: rgba(5, 7, 11, 0.42);

  /* Left Sidebar Colored Translucent Wash (default: rhine-teal over continuous main backdrop) */
  --astra-side-veil: rgba(14, 30, 42, 0.56);
  --astra-side-tint-grad:
    linear-gradient(180deg, rgba(126, 197, 186, 0.16) 0%, rgba(28, 62, 82, 0.14) 44%, rgba(214, 73, 63, 0.10) 100%),
    radial-gradient(ellipse 140% 42% at 15% 0%, rgba(126, 197, 186, 0.18) 0%, transparent 72%),
    radial-gradient(ellipse 130% 36% at 10% 100%, rgba(235, 176, 76, 0.11) 0%, transparent 72%);
  --astra-side-divider: rgba(126, 197, 186, 0.30);
  --astra-aux-veil: rgba(10, 13, 19, 0.22);

  /* AI Reply Left Vertical Telemetry Marker (rail-only, uniform full luminance top-to-bottom) */
  --astra-reply-rail-cap: #ebb04c;
  --astra-reply-rail-shaft: linear-gradient(180deg, #ebb04c 0px, #ebb04c 24px, #7ec5ba 24px, #7ec5ba 100%);

  /* Single-layer translucent Markdown table tokens */
  --astra-table-bg: color-mix(in srgb, var(--astra-elev) 72%, transparent);
  --astra-table-head-tint: rgba(126, 197, 186, 0.09);
  --astra-table-stripe: rgba(244, 242, 234, 0.035);

  /* Standalone Media Preview Lightbox tokens */
  --astra-lightbox-bg: color-mix(in srgb, var(--astra-pop-bg) 94%, var(--astra-bg));
  --astra-lightbox-header-bg: color-mix(in srgb, var(--astra-side) 84%, var(--astra-pop-bg));
  --astra-lightbox-border: color-mix(in srgb, var(--astra-teal) 46%, var(--astra-side-border));
  --astra-lightbox-shadow: 0 24px 64px rgba(0, 0, 0, 0.62), inset 0 1px 0 rgba(244, 242, 234, 0.06);

  --astra-tri-stripe: linear-gradient(90deg, #d6493f 0%, #d6493f 34%, #ebb04c 34%, #ebb04c 67%, #7ec5ba 67%, #7ec5ba 100%);
  --astra-quad-stripe-v: linear-gradient(180deg, #82b5a8 0%, #82b5a8 25%, #e5b24d 25%, #e5b24d 50%, #e6782e 50%, #e6782e 75%, #c6412d 75%, #c6412d 100%);
  --astra-fastener: radial-gradient(circle, rgba(244, 242, 234, 0.36) 0 1.4px, transparent 1.6px);
  --astra-orbital-svg: ${orbitalDarkSvg};

  /* Default Dark Active Row (slate-rail): Refined Obsidian Slate + Left 3.5px Quad Rail */
  --astra-active-bg: #1d222c;
  --astra-active-border: rgba(244, 242, 234, 0.16);
  --astra-active-ink: #f4f2ea;
  --astra-active-shadow: 0 3px 12px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(244, 242, 234, 0.07);
  --astra-active-rail: var(--astra-quad-stripe-v);
  --astra-active-rail-w: 3.5px;
}

/* Light Polarity Override (strictly on <html>) */
html[data-astra-static-mode="light"] {
  --astra-bg: #f3f1e8;
  --astra-bg-2: #eae7dc;
  --astra-side: #e6e3d8;
  --astra-elev: #faf9f3;
  --astra-pop-bg: #f8f6ee;
  --astra-ink: #181a1f;
  --astra-ink-2: #3b4048;
  --astra-ink-3: #59606b;
  --astra-ink-strong: #0e1014;
  --astra-line: #d1cdc0;
  --astra-line-soft: #e2dfd4;
  --astra-side-border: #c6c1b3;
  --astra-side-hover: rgba(185, 58, 50, 0.08);
  --astra-row-hover-bg: rgba(24, 26, 31, 0.05);
  --astra-chrome: #16181c;
  --astra-accent: #b93a32;
  --astra-accent-soft: rgba(185, 58, 50, 0.14);
  --astra-accent-ring: rgba(185, 58, 50, 0.34);
  --astra-accent-ink: #faf9f3;
  --astra-ochre: #e59a38;
  --astra-teal: #2a786e;
  --astra-status-done: #1a7f62;
  --astra-status-done-halo: rgba(26, 127, 98, 0.20);
  --astra-status-done-ink: #faf9f3;
  --astra-code-bg: rgba(24, 26, 31, 0.055);
  --astra-code-ink: #8c3024;
  --astra-terminal-bg: #16181c;
  --astra-terminal-ink: #f4f2ea;
  --astra-send-bg: #16181c;
  --astra-send-ink: #f4f2ea;
  --astra-shadow-card: 0 2px 10px rgba(0, 0, 0, 0.06);
  --astra-shadow-composer: 0 6px 22px rgba(22, 24, 28, 0.10);
  --astra-scrim: rgba(16, 18, 22, 0.42);

  --astra-grid-minor: rgba(22, 24, 28, 0.062);
  --astra-grid-major: rgba(42, 120, 110, 0.14);
  --astra-glow-horizon: rgba(116, 184, 174, 0.22);
  --astra-glow-core: rgba(229, 154, 56, 0.12);
  --astra-glow-core-mid: rgba(116, 184, 174, 0.06);
  --astra-glow-secondary: rgba(185, 58, 50, 0.12);
  --astra-vignette: rgba(22, 24, 28, 0.07);

  --astra-side-veil: rgba(214, 228, 224, 0.56);
  --astra-side-tint-grad:
    linear-gradient(180deg, rgba(42, 120, 110, 0.13) 0%, rgba(116, 184, 174, 0.08) 50%, rgba(229, 154, 56, 0.09) 100%),
    radial-gradient(ellipse 140% 42% at 15% 0%, rgba(42, 120, 110, 0.14) 0%, transparent 72%);
  --astra-side-divider: rgba(42, 120, 110, 0.28);
  --astra-aux-veil: rgba(243, 241, 232, 0.26);

  --astra-reply-rail-cap: #d48522;
  --astra-reply-rail-shaft: linear-gradient(180deg, #d48522 0px, #d48522 24px, #2a786e 24px, #2a786e 100%);

  --astra-table-bg: color-mix(in srgb, var(--astra-elev) 74%, transparent);
  --astra-table-head-tint: rgba(42, 120, 110, 0.08);
  --astra-table-stripe: rgba(24, 26, 31, 0.032);

  --astra-lightbox-bg: color-mix(in srgb, var(--astra-pop-bg) 96%, var(--astra-bg));
  --astra-lightbox-header-bg: color-mix(in srgb, var(--astra-side) 78%, var(--astra-pop-bg));
  --astra-lightbox-border: color-mix(in srgb, var(--astra-teal) 44%, var(--astra-side-border));
  --astra-lightbox-shadow: 0 22px 58px rgba(18, 22, 28, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.72);

  --astra-tri-stripe: linear-gradient(90deg, #b93a32 0%, #b93a32 34%, #e59a38 34%, #e59a38 67%, #74b8ae 67%, #74b8ae 100%);
  --astra-quad-stripe-v: linear-gradient(180deg, #74b8ae 0%, #74b8ae 25%, #e59a38 25%, #e59a38 50%, #e0641e 50%, #e0641e 75%, #b93a32 75%, #b93a32 100%);
  --astra-fastener: radial-gradient(circle, rgba(24, 26, 31, 0.34) 0 1.4px, transparent 1.6px);
  --astra-orbital-svg: ${orbitalLightSvg};

  --astra-active-bg: #1e2128;
  --astra-active-border: #1e2128;
  --astra-active-ink: #f4f2ea;
  --astra-active-shadow: 0 3px 10px rgba(0, 0, 0, 0.14);
  --astra-active-rail: var(--astra-quad-stripe-v);
  --astra-active-rail-w: 4px;
}

/* Switchable Dark Active Row Design 2: amber-glass */
html[data-astra-active-row="amber-glass"]:not([data-astra-static-mode="light"]) {
  --astra-active-bg: rgba(235, 176, 76, 0.11);
  --astra-active-border: rgba(235, 176, 76, 0.34);
  --astra-active-ink: #ffffff;
  --astra-active-shadow: 0 2px 10px rgba(0, 0, 0, 0.24), inset 0 1px 0 rgba(235, 176, 76, 0.12);
  --astra-active-rail: var(--astra-ochre);
  --astra-active-rail-w: 3px;
}

/* Switchable Dark Active Row Design 3: minimal-teal */
html[data-astra-active-row="minimal-teal"]:not([data-astra-static-mode="light"]) {
  --astra-active-bg: #181d26;
  --astra-active-border: #2c3544;
  --astra-active-ink: #f4f2ea;
  --astra-active-shadow: 0 2px 8px rgba(0, 0, 0, 0.26);
  --astra-active-rail: var(--astra-teal);
  --astra-active-rail-w: 3px;
}

/* Optional Survey Phase (Stasis dark / Rhine light) */
html[data-astra-static-phase="survey"]:not([data-astra-static-mode="light"]) {
  --astra-bg: #161615;
  --astra-bg-2: #1d1b19;
  --astra-side: #121211;
  --astra-elev: #242220;
  --astra-pop-bg: #201e1c;
  --astra-ink: #f2ece0;
  --astra-ink-2: #a8a095;
  --astra-ink-3: #827b72;
  --astra-line: #383530;
  --astra-line-soft: #292622;
  --astra-side-border: #45403a;
  --astra-accent: #eb7626;
  --astra-ochre: #f4a853;
  --astra-teal: #f4a853;
  --astra-status-done: #6ec498;
  --astra-status-done-halo: rgba(110, 196, 152, 0.22);
  --astra-status-done-ink: #0c1711;
  --astra-code-ink: #f4a853;
  --astra-grid-major: rgba(235, 118, 38, 0.15);
  --astra-glow-horizon: rgba(235, 118, 38, 0.19);
  --astra-glow-core: rgba(244, 168, 83, 0.12);
  --astra-glow-core-mid: rgba(235, 118, 38, 0.06);
  --astra-glow-secondary: rgba(194, 73, 29, 0.15);
  --astra-side-veil: rgba(34, 23, 16, 0.56);
  --astra-side-tint-grad:
    linear-gradient(180deg, rgba(235, 118, 38, 0.16) 0%, rgba(74, 42, 24, 0.14) 50%, rgba(194, 73, 29, 0.12) 100%),
    radial-gradient(ellipse 140% 42% at 15% 0%, rgba(244, 168, 83, 0.16) 0%, transparent 72%);
  --astra-side-divider: rgba(244, 168, 83, 0.30);
  --astra-aux-veil: rgba(18, 17, 16, 0.22);
  --astra-reply-rail-cap: #eb7626;
  --astra-reply-rail-shaft: linear-gradient(180deg, #eb7626 0px, #eb7626 24px, #f4a853 24px, #f4a853 100%);
  --astra-table-head-tint: rgba(244, 168, 83, 0.095);
  --astra-table-stripe: rgba(242, 236, 224, 0.035);
  --astra-tri-stripe: linear-gradient(90deg, #eb7626 0%, #eb7626 34%, #f4a853 34%, #f4a853 67%, #c2491d 67%, #c2491d 100%);
  --astra-quad-stripe-v: linear-gradient(180deg, #c2491d 0%, #c2491d 25%, #eb7626 25%, #eb7626 50%, #f4a853 50%, #f4a853 75%, #b8421a 75%, #b8421a 100%);
  --astra-orbital-svg: ${surveyDarkSvg};
  --astra-active-bg: #27231e;
}
html[data-astra-static-phase="survey"][data-astra-static-mode="light"] {
  --astra-bg: #f2ecdf;
  --astra-bg-2: #e8e0d0;
  --astra-side: #e4dbc9;
  --astra-elev: #faf6ec;
  --astra-pop-bg: #f7f2e6;
  --astra-ink: #1e1c1a;
  --astra-ink-2: #5e574e;
  --astra-ink-3: #80776b;
  --astra-line: #d1c6b2;
  --astra-line-soft: #e4dccb;
  --astra-side-border: #c2b69f;
  --astra-accent: #e0641e;
  --astra-accent-soft: rgba(224, 100, 30, 0.16);
  --astra-ochre: #f09c46;
  --astra-teal: #b8421a;
  --astra-status-done: #237857;
  --astra-status-done-halo: rgba(35, 120, 87, 0.18);
  --astra-status-done-ink: #faf6ec;
  --astra-grid-major: rgba(224, 100, 30, 0.15);
  --astra-glow-horizon: rgba(224, 100, 30, 0.16);
  --astra-glow-core: rgba(240, 156, 70, 0.11);
  --astra-glow-secondary: rgba(184, 66, 26, 0.11);
  --astra-side-veil: rgba(232, 219, 198, 0.56);
  --astra-side-tint-grad:
    linear-gradient(180deg, rgba(224, 100, 30, 0.12) 0%, rgba(240, 156, 70, 0.08) 55%, rgba(184, 66, 26, 0.09) 100%);
  --astra-side-divider: rgba(224, 100, 30, 0.28);
  --astra-aux-veil: rgba(242, 236, 223, 0.26);
  --astra-reply-rail-cap: #e0641e;
  --astra-reply-rail-shaft: linear-gradient(180deg, #e0641e 0px, #e0641e 24px, #b8421a 24px, #b8421a 100%);
  --astra-table-head-tint: rgba(224, 100, 30, 0.08);
  --astra-table-stripe: rgba(30, 28, 26, 0.032);
  --astra-tri-stripe: linear-gradient(90deg, #e0641e 0%, #e0641e 34%, #f09c46 34%, #f09c46 67%, #b8421a 67%, #b8421a 100%);
  --astra-quad-stripe-v: linear-gradient(180deg, #b8421a 0%, #b8421a 25%, #e0641e 25%, #e0641e 50%, #f09c46 50%, #f09c46 75%, #9e3e0b 75%, #9e3e0b 100%);
  --astra-orbital-svg: ${surveyLightSvg};
}

/* Optional CRT 525i Phase (Cathode dark / Monochrome light) */
html[data-astra-static-phase="crt"]:not([data-astra-static-mode="light"]) {
  --astra-bg: #131313;
  --astra-bg-2: #1b1b1b;
  --astra-side: #101010;
  --astra-elev: #222222;
  --astra-pop-bg: #1e1e1e;
  --astra-ink: #f0f0f0;
  --astra-ink-2: #a6a6a6;
  --astra-ink-3: #828282;
  --astra-line: #333333;
  --astra-line-soft: #262626;
  --astra-side-border: #424242;
  --astra-accent: #e6e6e6;
  --astra-accent-soft: rgba(230, 230, 230, 0.16);
  --astra-ochre: #a6a6a6;
  --astra-teal: #d4d4d4;
  --astra-status-done: #d8e2de;
  --astra-status-done-halo: rgba(216, 226, 222, 0.22);
  --astra-status-done-ink: #111312;
  --astra-code-ink: #d4d4d4;
  --astra-grid-major: rgba(240, 240, 240, 0.12);
  --astra-glow-horizon: rgba(240, 240, 240, 0.08);
  --astra-glow-core: rgba(240, 240, 240, 0.05);
  --astra-glow-core-mid: rgba(240, 240, 240, 0.02);
  --astra-glow-secondary: rgba(200, 200, 200, 0.07);
  --astra-side-veil: rgba(22, 24, 28, 0.58);
  --astra-side-tint-grad:
    linear-gradient(180deg, rgba(230, 230, 230, 0.10) 0%, rgba(120, 128, 140, 0.08) 55%, rgba(230, 230, 230, 0.06) 100%);
  --astra-side-divider: rgba(230, 230, 230, 0.24);
  --astra-aux-veil: rgba(16, 16, 16, 0.24);
  --astra-reply-rail-cap: #ffffff;
  --astra-reply-rail-shaft: linear-gradient(180deg, #ffffff 0px, #ffffff 24px, #d4d4d4 24px, #d4d4d4 100%);
  --astra-table-head-tint: rgba(240, 240, 240, 0.075);
  --astra-table-stripe: rgba(240, 240, 240, 0.032);
  --astra-tri-stripe: linear-gradient(90deg, #e6e6e6 0%, #e6e6e6 34%, #9a9a9a 34%, #9a9a9a 67%, #5c5c5c 67%, #5c5c5c 100%);
  --astra-quad-stripe-v: linear-gradient(180deg, #d4d4d4 0%, #d4d4d4 25%, #a0a0a0 25%, #a0a0a0 50%, #6b6b6b 50%, #6b6b6b 75%, #3a3a3a 75%, #3a3a3a 100%);
  --astra-orbital-svg: ${crtDarkSvg};
  --astra-active-bg: #222222;
}
html[data-astra-static-phase="crt"][data-astra-static-mode="light"] {
  --astra-bg: #f6f6f6;
  --astra-bg-2: #ececec;
  --astra-side: #e6e6e6;
  --astra-elev: #fcfcfc;
  --astra-pop-bg: #fafafa;
  --astra-ink: #141414;
  --astra-ink-2: #4d4d4d;
  --astra-ink-3: #6b6b6b;
  --astra-line: #cccccc;
  --astra-line-soft: #e0e0e0;
  --astra-side-border: #bdbdbd;
  --astra-accent: #181818;
  --astra-accent-soft: rgba(24, 24, 24, 0.14);
  --astra-ochre: #5c5c5c;
  --astra-teal: #333333;
  --astra-status-done: #2b3330;
  --astra-status-done-halo: rgba(43, 51, 48, 0.18);
  --astra-status-done-ink: #f6f6f6;
  --astra-grid-major: rgba(20, 20, 20, 0.12);
  --astra-glow-horizon: rgba(20, 20, 20, 0.06);
  --astra-glow-core: rgba(20, 20, 20, 0.04);
  --astra-glow-secondary: rgba(20, 20, 20, 0.05);
  --astra-side-veil: rgba(224, 226, 230, 0.58);
  --astra-side-tint-grad: linear-gradient(180deg, rgba(24, 24, 24, 0.08) 0%, rgba(92, 92, 92, 0.04) 100%);
  --astra-side-divider: rgba(24, 24, 24, 0.22);
  --astra-aux-veil: rgba(246, 246, 246, 0.28);
  --astra-reply-rail-cap: #181818;
  --astra-reply-rail-shaft: linear-gradient(180deg, #181818 0px, #181818 24px, #5c5c5c 24px, #5c5c5c 100%);
  --astra-table-head-tint: rgba(20, 20, 20, 0.07);
  --astra-table-stripe: rgba(20, 20, 20, 0.03);
  --astra-tri-stripe: linear-gradient(90deg, #181818 0%, #181818 34%, #5c5c5c 34%, #5c5c5c 67%, #9e9e9e 67%, #9e9e9e 100%);
  --astra-quad-stripe-v: linear-gradient(180deg, #181818 0%, #181818 25%, #4d4d4d 25%, #4d4d4d 50%, #858585 50%, #858585 75%, #bcbcbc 75%, #bcbcbc 100%);
  --astra-orbital-svg: ${crtLightSvg};
}

/* High-Contrast Compatibility Mode (Antigravity Contrast: Strong — ZERO 55% wallpaper veil!) */
html[data-astra-contrast="strong"]:not([data-astra-static-mode="light"]) {
  --astra-side: #080a0e;
  --astra-elev: #1f242e;
  --astra-bg-2: #181c24;
  --astra-pop-bg: #1b2029;
  --astra-ink: #ffffff;
  --astra-ink-2: #cbd2de;
  --astra-ink-3: #a2adbf;
  --astra-line: #495468;
  --astra-line-soft: #323a4a;
  --astra-side-border: #5c6a82;
  --astra-grid-minor: rgba(244, 242, 234, 0.072);
  --astra-grid-major: rgba(126, 197, 186, 0.175);
  --astra-aux-veil: rgba(9, 12, 18, 0.22);
  --astra-active-border: rgba(244, 242, 234, 0.34);
  --astra-table-bg: color-mix(in srgb, var(--astra-elev) 78%, transparent);
  --astra-table-head-tint: color-mix(in srgb, var(--astra-teal) 12%, transparent);
  --astra-table-stripe: rgba(255, 255, 255, 0.045);
  --astra-lightbox-border: color-mix(in srgb, var(--astra-teal) 58%, var(--astra-side-border));
}
html[data-astra-contrast="strong"][data-astra-static-mode="light"] {
  --astra-side: #dcd8ca;
  --astra-elev: #ffffff;
  --astra-pop-bg: #ffffff;
  --astra-ink: #0d0f14;
  --astra-ink-2: #282c34;
  --astra-ink-3: #464c57;
  --astra-line: #8f8978;
  --astra-line-soft: #b5afa0;
  --astra-side-border: #7a7464;
  --astra-grid-minor: rgba(22, 24, 28, 0.075);
  --astra-grid-major: rgba(42, 120, 110, 0.18);
  --astra-aux-veil: rgba(243, 241, 232, 0.28);
  --astra-table-bg: color-mix(in srgb, var(--astra-elev) 80%, transparent);
  --astra-table-head-tint: color-mix(in srgb, var(--astra-teal) 11%, transparent);
  --astra-table-stripe: rgba(13, 15, 20, 0.042);
  --astra-lightbox-border: color-mix(in srgb, var(--astra-teal) 56%, var(--astra-side-border));
}

/* Switchable Left Sidebar Colored Translucent Tints (Dark Polarity) */
html[data-astra-sidebar-tint="rhine-teal"]:not([data-astra-static-mode="light"]) {
  --astra-side-veil: rgba(14, 30, 42, 0.56);
  --astra-side-tint-grad:
    linear-gradient(180deg, rgba(126, 197, 186, 0.16) 0%, rgba(28, 62, 82, 0.14) 44%, rgba(214, 73, 63, 0.10) 100%),
    radial-gradient(ellipse 140% 42% at 15% 0%, rgba(126, 197, 186, 0.18) 0%, transparent 72%),
    radial-gradient(ellipse 130% 36% at 10% 100%, rgba(235, 176, 76, 0.11) 0%, transparent 72%);
  --astra-side-divider: rgba(126, 197, 186, 0.32);
}
html[data-astra-sidebar-tint="warm-amber"]:not([data-astra-static-mode="light"]) {
  --astra-side-veil: rgba(36, 24, 17, 0.56);
  --astra-side-tint-grad:
    linear-gradient(180deg, rgba(235, 176, 76, 0.16) 0%, rgba(76, 44, 24, 0.14) 50%, rgba(214, 73, 63, 0.12) 100%),
    radial-gradient(ellipse 140% 42% at 15% 0%, rgba(235, 176, 76, 0.18) 0%, transparent 72%),
    radial-gradient(ellipse 130% 36% at 10% 100%, rgba(214, 73, 63, 0.11) 0%, transparent 72%);
  --astra-side-divider: rgba(235, 176, 76, 0.32);
}
html[data-astra-sidebar-tint="deep-indigo"]:not([data-astra-static-mode="light"]) {
  --astra-side-veil: rgba(20, 24, 54, 0.58);
  --astra-side-tint-grad:
    linear-gradient(180deg, rgba(98, 148, 236, 0.17) 0%, rgba(36, 44, 96, 0.15) 52%, rgba(126, 197, 186, 0.10) 100%),
    radial-gradient(ellipse 140% 42% at 15% 0%, rgba(116, 162, 244, 0.18) 0%, transparent 72%),
    radial-gradient(ellipse 130% 36% at 10% 100%, rgba(126, 197, 186, 0.10) 0%, transparent 72%);
  --astra-side-divider: rgba(116, 162, 244, 0.32);
}
html[data-astra-sidebar-tint="crimson-dusk"]:not([data-astra-static-mode="light"]) {
  --astra-side-veil: rgba(40, 18, 23, 0.55);
  --astra-side-tint-grad:
    linear-gradient(180deg, rgba(214, 73, 63, 0.17) 0%, rgba(76, 26, 34, 0.14) 50%, rgba(235, 176, 76, 0.11) 100%),
    radial-gradient(ellipse 140% 42% at 15% 0%, rgba(214, 73, 63, 0.19) 0%, transparent 72%),
    radial-gradient(ellipse 130% 36% at 10% 100%, rgba(235, 176, 76, 0.10) 0%, transparent 72%);
  --astra-side-divider: rgba(214, 73, 63, 0.34);
}

/* --------------------------------------------------------------------------
 * 1. Standalone Host Theme Token Bridge (inherits single source from <html>)
 * -------------------------------------------------------------------------- */
:root,
body {
  /* Keep solid --astra-bg on <html>/<body> so third-party sidecar iframes (e.g. agy-capsule) that receive theme-change --background from documentElement stay crisp dark instead of falling back to Chromium's white canvas. */
  --background: var(--astra-bg) !important;
  --content: var(--astra-bg) !important;
  --shell: var(--astra-bg) !important;
  --body-background: var(--astra-bg) !important;
  --bg-canvas: var(--astra-bg) !important;
  --bg-primary: var(--astra-bg) !important;
  --bg-secondary: var(--astra-bg-2) !important;
  --bg-surface: var(--astra-elev) !important;
  --bg-app: var(--astra-bg) !important;
  --bg-header: var(--astra-side) !important;
  --bg-titlebar: var(--astra-side) !important;
  --color-background: var(--astra-bg) !important;
  --color-bg: var(--astra-bg) !important;
  --color-bg-primary: var(--astra-bg) !important;
  --titlebar-bg: var(--astra-side) !important;
  --header-bg: var(--astra-side) !important;
  --window-bg: var(--astra-bg) !important;
  --surface: var(--astra-elev) !important;
  --surface-primary: var(--astra-bg) !important;
  --surface-secondary: var(--astra-bg-2) !important;
  --sidebar: var(--astra-side) !important;
  --bg-sidebar: var(--astra-side) !important;
  --color-sidebar: var(--astra-side) !important;
  --sidebar-background: var(--astra-side) !important;
  --sidebar-foreground: var(--astra-ink) !important;
  --sidebar-primary: var(--astra-status-done) !important;
  --color-sidebar-primary: var(--astra-status-done) !important;
  --sidebar-primary-foreground: var(--astra-status-done-ink) !important;
  --sidebar-secondary: var(--astra-active-bg) !important;
  --sidebar-accent: var(--astra-side-hover) !important;
  --sidebar-accent-foreground: var(--astra-ink) !important;
  --sidebar-border: var(--astra-line) !important;
  --card: var(--astra-elev) !important;
  --card-border: var(--astra-line) !important;
  --card-foreground: var(--astra-ink) !important;
  --color-card: var(--astra-elev) !important;
  --popover: var(--astra-pop-bg) !important;
  --color-popover: var(--astra-pop-bg) !important;
  --popover-foreground: var(--astra-ink) !important;
  --secondary: var(--astra-bg-2) !important;
  --secondary-foreground: var(--astra-ink) !important;
  --muted: var(--astra-bg-2) !important;
  --muted-foreground: var(--astra-ink-2) !important;
  --placeholder: var(--astra-ink-3) !important;
  --link: var(--astra-teal) !important;
  --scrim: var(--astra-scrim) !important;
  --accent: var(--astra-accent-soft) !important;
  --accent-foreground: var(--astra-ink) !important;
  --border: var(--astra-line) !important;
  --color-border: var(--astra-line) !important;
  --input: var(--astra-line) !important;
  --ring: var(--astra-accent-ring) !important;
  --foreground: var(--astra-ink) !important;
  --color-foreground: var(--astra-ink) !important;
  --primary: var(--astra-accent) !important;
  --primary-foreground: var(--astra-accent-ink) !important;
  --color-brand-primary: var(--astra-accent) !important;
}

/* Inside #root React layout tree, make canvas tokens transparent so all panes, empty tabs, Monitor & Ad Astra Static reveal body::before/::after continuously */
#root,
#root .dark,
#root .light,
#root .theme-dark,
#root .theme-light,
#root [data-theme] {
  --background: transparent !important;
  --content: transparent !important;
  --shell: transparent !important;
  --body-background: transparent !important;
  --bg-canvas: transparent !important;
  --bg-primary: transparent !important;
  --bg-secondary: var(--astra-bg-2) !important;
  --bg-surface: var(--astra-elev) !important;
  --bg-app: transparent !important;
  --bg-header: var(--astra-side) !important;
  --bg-titlebar: var(--astra-side) !important;
  --color-background: transparent !important;
  --color-bg: transparent !important;
  --color-bg-primary: transparent !important;
  --titlebar-bg: var(--astra-side) !important;
  --header-bg: var(--astra-side) !important;
  --window-bg: transparent !important;
  --surface: var(--astra-elev) !important;
  --surface-primary: transparent !important;
  --surface-secondary: var(--astra-bg-2) !important;
  --sidebar: var(--astra-side) !important;
  --bg-sidebar: var(--astra-side) !important;
  --color-sidebar: var(--astra-side) !important;
  --sidebar-background: var(--astra-side) !important;
  --sidebar-foreground: var(--astra-ink) !important;
  --sidebar-primary: var(--astra-status-done) !important;
  --color-sidebar-primary: var(--astra-status-done) !important;
  --sidebar-primary-foreground: var(--astra-status-done-ink) !important;
  --sidebar-secondary: var(--astra-active-bg) !important;
  --sidebar-accent: var(--astra-side-hover) !important;
  --sidebar-accent-foreground: var(--astra-ink) !important;
  --sidebar-border: var(--astra-line) !important;
  --card: var(--astra-elev) !important;
  --card-border: var(--astra-line) !important;
  --card-foreground: var(--astra-ink) !important;
  --color-card: var(--astra-elev) !important;
  --popover: var(--astra-pop-bg) !important;
  --color-popover: var(--astra-pop-bg) !important;
  --popover-foreground: var(--astra-ink) !important;
  --secondary: var(--astra-bg-2) !important;
  --secondary-foreground: var(--astra-ink) !important;
  --muted: var(--astra-bg-2) !important;
  --muted-foreground: var(--astra-ink-2) !important;
  --placeholder: var(--astra-ink-3) !important;
  --link: var(--astra-teal) !important;
  --scrim: var(--astra-scrim) !important;
  --accent: var(--astra-accent-soft) !important;
  --accent-foreground: var(--astra-ink) !important;
  --border: var(--astra-line) !important;
  --color-border: var(--astra-line) !important;
  --input: var(--astra-line) !important;
  --ring: var(--astra-accent-ring) !important;
  --foreground: var(--astra-ink) !important;
  --color-foreground: var(--astra-ink) !important;
  --primary: var(--astra-accent) !important;
  --primary-foreground: var(--astra-accent-ink) !important;
  --color-brand-primary: var(--astra-accent) !important;
}

/* Left Sidebar Task Status Semantics: keep completed/unread indicators in calm Rhine Emerald-Teal instead of Signal Red */
#root :is(div, nav, aside)[role="navigation"],
#root :is(div, nav, aside)[role="navigation"] :is(.dark, .light, [data-theme]),
#root div[data-testid="conversation-row-sidebar"] {
  --sidebar-primary: var(--astra-status-done) !important;
  --color-sidebar-primary: var(--astra-status-done) !important;
  --sidebar-primary-foreground: var(--astra-status-done-ink) !important;
  --primary: var(--astra-status-done) !important;
  --color-primary: var(--astra-status-done) !important;
  --primary-foreground: var(--astra-status-done-ink) !important;
  --color-brand-primary: var(--astra-status-done) !important;
}

/* --------------------------------------------------------------------------
 * 2. Static Full-Viewport Backdrop & Composer Fade Veil Cleanup
 * -------------------------------------------------------------------------- */
html {
  background-color: var(--astra-bg) !important;
  color: var(--astra-ink) !important;
  color-scheme: dark !important;
  font-family: var(--astra-font-ui) !important;
  text-rendering: optimizeLegibility;
}

html[data-astra-static-mode="light"] {
  color-scheme: light !important;
}

body {
  background-color: transparent !important;
  background-image: none !important;
  color: var(--astra-ink) !important;
  font-family: var(--astra-font-ui) !important;
}

body::before {
  content: "" !important;
  position: fixed !important;
  inset: 0 !important;
  z-index: -2 !important;
  pointer-events: none !important;
  contain: strict;
  background-image:
    radial-gradient(ellipse 88% 50% at 76% 10%, var(--astra-glow-horizon) 0%, transparent 66%),
    radial-gradient(ellipse 64% 56% at 62% 48%, var(--astra-glow-core) 0%, var(--astra-glow-core-mid) 44%, transparent 72%),
    radial-gradient(circle at 16% 88%, var(--astra-glow-secondary) 0%, transparent 54%),
    radial-gradient(ellipse 105% 95% at 54% 50%, transparent 56%, var(--astra-vignette) 100%),
    linear-gradient(to right, var(--astra-grid-major) 1px, transparent 1px),
    linear-gradient(to bottom, var(--astra-grid-major) 1px, transparent 1px),
    linear-gradient(to right, var(--astra-grid-minor) 1px, transparent 1px),
    linear-gradient(to bottom, var(--astra-grid-minor) 1px, transparent 1px) !important;
  background-size:
    100% 100%,
    100% 100%,
    100% 100%,
    100% 100%,
    144px 144px,
    144px 144px,
    24px 24px,
    24px 24px !important;
  background-position:
    0 0,
    0 0,
    0 0,
    0 0,
    -1px -1px,
    -1px -1px,
    -1px -1px,
    -1px -1px !important;
  background-repeat:
    no-repeat,
    no-repeat,
    no-repeat,
    no-repeat,
    repeat,
    repeat,
    repeat,
    repeat !important;
}

body::after {
  content: "" !important;
  position: fixed !important;
  inset: 0 !important;
  z-index: -1 !important;
  pointer-events: none !important;
  contain: strict;
  background-image: var(--astra-orbital-svg) !important;
  background-position: center !important;
  background-size: cover !important;
  background-repeat: no-repeat !important;
}

/* Yield cleanly when Antigravity opens its native embedded browser WebContentsView */
body[data-has-browser-hole="true"]::before,
body[data-has-browser-hole="true"]::after,
body[data-has-drawer-browser-hole="true"]::before,
body[data-has-drawer-browser-hole="true"]::after {
  opacity: 0 !important;
}

/* Yield outer shell, split columns, tiling panes & side-panel wrappers so grid + glows + orbital plate span the entire window */
#root,
.agy-shell,
.agy-sheet,
.agy-inset-shell,
.agy-home,
[data-testid="sidebar-split"],
[data-testid="sidebar-split"] > div:not([role="navigation"]):not([role="dialog"]):not([role="menu"]):not([role="listbox"]),
[data-main-content-body],
[data-panel-group],
[data-panel],
[data-panel] > div:not([role="navigation"]):not([role="dialog"]):not([role="menu"]):not([role="listbox"]):not([popover]):not(.surface-composer):not(.surface-composer-card),
[data-pane-id],
[data-pane-id] > div:not([role="dialog"]):not([role="menu"]):not([role="listbox"]):not([popover]):not(.surface-composer):not(.surface-composer-card),
[data-tiling-pane],
[data-tiling-pane] > div:not([role="dialog"]):not([role="menu"]):not([role="listbox"]):not([popover]):not(.surface-composer):not(.surface-composer-card),
[data-side-panel-body],
[data-side-panel-body] > div:not([role="dialog"]):not([role="menu"]):not([role="listbox"]):not([popover]):not(.monaco-editor):not(.cm-editor):not(.xterm),
[data-side-panel-body] > div > div:not([role="dialog"]):not([role="menu"]):not([role="listbox"]):not([popover]):not(button):not(input):not(textarea):not(.monaco-editor):not(.cm-editor):not(.xterm),
[data-side-panel-body] > div > div > div:not([role="dialog"]):not([role="menu"]):not([role="listbox"]):not([popover]):not(button):not(input):not(textarea):not(.monaco-editor):not(.cm-editor):not(.xterm) {
  background: transparent !important;
  background-color: transparent !important;
}

[data-tiling-pane] + [data-tiling-pane],
[data-pane-id] + [data-pane-id] {
  border-left: 1px solid rgba(126, 197, 186, 0.14) !important;
}

:where(.bg-background, .bg-canvas, .bg-content, .bg-shell, .bg-surface, .bg-surface-primary):where(:not([role="dialog"]):not([role="menu"]):not([role="listbox"]):not([popover]):not([data-testid="conversation-row-sidebar"]):not(.surface-composer):not(.surface-composer-card):not([data-testid="user-message-bubble"]):not([data-testid="thinking-block"]):not([data-testid="tool-call-card"]):not([data-testid="aux-pane"]):not(.agy-aux-pane):not(table):not(thead):not(tbody):not(tr):not(th):not(td):not([role="table"]):not(pre):not(blockquote):not(button):not(input):not(textarea):not(select)) {
  background-color: transparent !important;
}

:where([data-pane-id], [data-tiling-pane], [data-side-panel-body], [data-testid="aux-pane"], .agy-aux-pane) :where(
  .bg-background,
  .bg-canvas,
  .bg-content,
  .bg-shell,
  .bg-sidebar,
  .bg-surface,
  .bg-surface-primary,
  .bg-surface-secondary,
  .bg-panel,
  .bg-card,
  .bg-secondary,
  .bg-muted,
  .bg-white,
  .bg-black
):where(:not([role="dialog"]):not([role="menu"]):not([role="listbox"]):not([popover]):not(.surface-composer):not(.surface-composer-card):not(button):not(a):not(input):not(textarea):not(select):not([role="button"]):not([role="tab"]):not(.monaco-editor):not(.cm-editor):not(.xterm):not([data-testid="user-message-bubble"]):not([data-testid="thinking-block"]):not([data-testid="tool-call-card"]):not(table):not(thead):not(tbody):not(tr):not(th):not(td):not([role="table"]):not(pre):not(blockquote)) {
  background: transparent !important;
  background-color: transparent !important;
}

/* Remove native opaque fade-to-background bar floating above the composer (Tailwind v3 & v4, ZERO :has()) */
:is(div, span).pointer-events-none:empty:is(
  [class*="gradient"],
  [class*="bg-linear"],
  [class*="from-background"],
  [class*="from-surface"],
  [class*="from-canvas"],
  [class*="to-transparent"],
  [style*="gradient"],
  [style*="mask"]
),
.pointer-events-none[class*="bg-gradient-to-t"],
.pointer-events-none[class*="bg-gradient-to-b"],
.pointer-events-none[class*="bg-linear-to-t"],
.pointer-events-none[class*="bg-linear-to-b"],
.pointer-events-none[class*="from-background"],
[class*="bg-gradient-to-t"][class*="from-background"],
[class*="bg-gradient-to-b"][class*="from-background"],
[class*="bg-linear-to-t"][class*="from-background"],
[class*="bg-linear-to-b"][class*="from-background"],
[data-testid="conversation-view"] [class*="bg-gradient-to-t"]:not(.surface-composer):not(.surface-composer-card),
[data-testid="conversation-view"] [class*="bg-linear-to-t"]:not(.surface-composer):not(.surface-composer-card),
[data-testid="conversation-view"] [class*="from-background"]:not(.surface-composer):not(.surface-composer-card):not([role="dialog"]):not([role="menu"]):not(button) {
  background: transparent !important;
  background-color: transparent !important;
  background-image: none !important;
  mask-image: none !important;
  -webkit-mask-image: none !important;
  box-shadow: none !important;
}

/* Preserve crisp solid surfaces on dialogs, menus, popovers, tooltips, editors & composer (excluding standalone media-modal lightbox) */
[role="dialog"]:not([data-testid="media-modal"]),
[role="alertdialog"],
dialog,
[role="menu"],
[role="listbox"],
[role="tooltip"],
[popover],
[data-radix-menu-content],
[data-radix-popper-content-wrapper] > *,
[data-testid="model-selector-panel"],
.agy-overlay {
  --background: var(--astra-pop-bg) !important;
  --content: var(--astra-pop-bg) !important;
  --shell: var(--astra-pop-bg) !important;
  --surface-primary: var(--astra-pop-bg) !important;
  --color-background: var(--astra-pop-bg) !important;
  background-color: var(--astra-pop-bg) !important;
  border-color: var(--astra-side-border) !important;
}

.monaco-editor,
.cm-editor,
.xterm {
  --background: var(--astra-terminal-bg) !important;
  --content: var(--astra-terminal-bg) !important;
  background-color: var(--astra-terminal-bg) !important;
}

.surface-composer,
.surface-composer-card {
  --background: var(--astra-elev) !important;
  --content: var(--astra-elev) !important;
}

/* Left Sidebar: Colored translucent Lone Trail atmospheric wash over continuous full-window backdrop */
div[role="navigation"].bg-sidebar,
div[role="navigation"][aria-label="Sidebar"] {
  background-color: var(--astra-side-veil) !important;
  background-image: var(--astra-side-tint-grad) !important;
  background-repeat: no-repeat !important;
  color: var(--astra-ink) !important;
  border-right: 1px solid var(--astra-side-divider) !important;
}

/* Strip opaque inner wrappers inside left nav so the colored translucent wash & main backdrop flow end-to-end */
div[role="navigation"] .bg-sidebar:not([data-testid="conversation-row-sidebar"]):not(.rounded-full),
div[role="navigation"] [class*="bg-sidebar"]:not([data-testid="conversation-row-sidebar"]):not([class*="bg-sidebar-primary"]):not(.rounded-full):not(button):not(a),
div[role="navigation"] :where(.bg-background, .bg-canvas, .bg-content, .bg-shell, .bg-surface, .bg-surface-primary):not([data-testid="conversation-row-sidebar"]):not(button):not(a):not(input):not([role="dialog"]):not([role="menu"]) {
  background: transparent !important;
  background-color: transparent !important;
}

/* Right Aux Pane & Embedded Plugin/Monitor Iframes: Unified Continuous Backdrop Pass-Through */
[data-testid="aux-pane"],
.agy-aux-pane {
  background: var(--astra-aux-veil) !important;
  background-color: var(--astra-aux-veil) !important;
  border-left: 1px solid var(--astra-line) !important;
}

/* Keep right-pane tab bar softly translucent instead of solid opaque black */
.agy-aux-tabs,
[data-testid="aux-tabs"] {
  background: rgba(12, 16, 24, 0.46) !important;
  border-bottom: 1px solid var(--astra-line) !important;
}
html[data-astra-static-mode="light"] .agy-aux-tabs,
html[data-astra-static-mode="light"] [data-testid="aux-tabs"] {
  background: rgba(236, 233, 222, 0.56) !important;
}

/* Match iframe/webview color-scheme & symmetric 10px corners so Monitor & Ad Astra panel frame evenly on all 4 corners */
[data-testid="aux-pane"] iframe,
.agy-aux-pane iframe,
[data-side-panel-body] iframe,
[data-pane-id] iframe,
iframe,
webview {
  background: transparent !important;
  background-color: transparent !important;
  color-scheme: dark !important;
}
[data-side-panel-body] iframe,
[data-testid="aux-pane"] iframe,
.agy-aux-pane iframe {
  border-radius: 10px !important;
}
html[data-astra-static-mode="light"] iframe,
html[data-astra-static-mode="light"] webview {
  color-scheme: light !important;
}

/* --------------------------------------------------------------------------
 * 3. Typography
 * -------------------------------------------------------------------------- */
code,
pre,
kbd,
samp {
  font-family: var(--astra-font-mono) !important;
}

/* --------------------------------------------------------------------------
 * 4. Top Window & Titlebar Signature Full-Width Tri-Stripe Bar
 * -------------------------------------------------------------------------- */
html::after {
  content: "" !important;
  position: fixed !important;
  top: 0 !important;
  left: 0 !important;
  right: 0 !important;
  height: 2px !important;
  background: var(--astra-tri-stripe) !important;
  pointer-events: none !important;
  z-index: 2147483000 !important;
}

[data-testid="title-bar"],
.titlebar {
  background-color: var(--astra-side) !important;
  color: var(--astra-ink) !important;
  background-image: var(--astra-tri-stripe) !important;
  background-size: 100% 2px !important;
  background-position: 0 100% !important;
  background-repeat: no-repeat !important;
}

/* --------------------------------------------------------------------------
 * 5. Composer ("对话框色条"): Signature 3-Color Top Bar + Corner Rivets
 * -------------------------------------------------------------------------- */
.surface-composer {
  position: relative !important;
  border: 1.5px solid var(--astra-side-border) !important;
  border-radius: 14px !important;
  background: var(--astra-elev) !important;
  box-shadow: var(--astra-shadow-composer) !important;
  overflow: visible !important;
}

.surface-composer:focus-within {
  border-color: color-mix(in srgb, var(--astra-accent) 68%, var(--astra-side-border)) !important;
  box-shadow: 0 0 0 2px var(--astra-accent-soft), var(--astra-shadow-composer) !important;
}

.surface-composer-card {
  position: relative !important;
  border-radius: 12.5px !important;
  overflow: visible !important;
}

.surface-composer-card::before {
  content: "" !important;
  position: absolute !important;
  inset: 0 !important;
  border-radius: inherit !important;
  background-color: transparent !important;
  background-image: var(--astra-tri-stripe), var(--astra-fastener), var(--astra-fastener) !important;
  background-size: 100% 3.5px, 5px 5px, 5px 5px !important;
  background-position: 0 0, left 7px top 7px, right 7px top 7px !important;
  background-repeat: no-repeat !important;
  pointer-events: none !important;
  z-index: 3 !important;
}

button[data-testid="input-send-button"],
.surface-composer button[type="submit"]:not([aria-haspopup]) {
  background: var(--astra-send-bg) !important;
  color: var(--astra-send-ink) !important;
  border: 1.5px solid var(--astra-accent) !important;
  border-radius: 10px !important;
}

button[data-testid="input-send-button"]:disabled,
button[data-testid="input-send-button"][aria-disabled="true"],
.surface-composer button[type="submit"]:not([aria-haspopup]):disabled,
.surface-composer button[type="submit"]:not([aria-haspopup])[aria-disabled="true"] {
  background: var(--astra-bg-2) !important;
  color: var(--astra-ink-3) !important;
  border-color: var(--astra-line) !important;
}

/* --------------------------------------------------------------------------
 * 6. Left Sidebar: New Chat Top Stripe & Tasteful Active Conversation Row
 * -------------------------------------------------------------------------- */
a[data-testid="new-conversation-button"] {
  border: 1px solid var(--astra-side-border) !important;
  border-radius: 10px !important;
  background-image: var(--astra-tri-stripe) !important;
  background-size: 100% 2px !important;
  background-position: 0 0 !important;
  background-repeat: no-repeat !important;
}

div[data-testid="conversation-row-sidebar"] {
  position: relative !important;
  contain: layout style;
  border-radius: 8px !important;
  border: 1px solid transparent !important;
  color: var(--astra-ink) !important;
}

div[data-testid="conversation-row-sidebar"]:hover {
  border-color: var(--astra-line) !important;
  background-color: var(--astra-row-hover-bg) !important;
}

div[data-testid="conversation-row-sidebar"][data-selected="true"],
div[data-testid="conversation-row-sidebar"].bg-sidebar-secondary,
div[data-testid="conversation-row-sidebar"][aria-selected="true"] {
  background: var(--astra-active-bg) !important;
  background-color: var(--astra-active-bg) !important;
  border-color: var(--astra-active-border) !important;
  color: var(--astra-active-ink) !important;
  box-shadow: var(--astra-active-shadow) !important;
  padding-left: 14px !important;
}

div[data-testid="conversation-row-sidebar"][data-selected="true"]::before,
div[data-testid="conversation-row-sidebar"].bg-sidebar-secondary::before,
div[data-testid="conversation-row-sidebar"][aria-selected="true"]::before {
  content: "" !important;
  position: absolute !important;
  left: 0 !important;
  top: 3px !important;
  bottom: 3px !important;
  width: var(--astra-active-rail-w) !important;
  border-radius: 0 3px 3px 0 !important;
  background: var(--astra-active-rail) !important;
  pointer-events: none !important;
}

div[data-testid="conversation-row-sidebar"][data-selected="true"] :not([class*="text-primary"]):not([class*="text-amber"]):not([class*="text-yellow"]):not([class*="text-orange"]):not([class*="text-red"]):not([class*="text-destructive"]),
div[data-testid="conversation-row-sidebar"].bg-sidebar-secondary :not([class*="text-primary"]):not([class*="text-amber"]):not([class*="text-yellow"]):not([class*="text-orange"]):not([class*="text-red"]):not([class*="text-destructive"]),
div[data-testid="conversation-row-sidebar"][aria-selected="true"] :not([class*="text-primary"]):not([class*="text-amber"]):not([class*="text-yellow"]):not([class*="text-orange"]):not([class*="text-red"]):not([class*="text-destructive"]) {
  color: var(--astra-active-ink) !important;
}

/* Completed / Unread Task Dot in Left Sidebar: calm Rhine Emerald-Teal + soft halo (preserves amber waiting & red error dots) */
:is(div[role="navigation"], nav[role="navigation"], div[data-testid="conversation-row-sidebar"]) :is(span, div).rounded-full:empty:is(
  .bg-primary,
  .bg-sidebar-primary,
  [class*="bg-primary"],
  [class*="bg-sidebar-primary"],
  [class*="bg-blue-"],
  [class*="bg-sky-"],
  [data-status="unread"],
  [data-status="completed"],
  [aria-label*="Unread" i],
  [aria-label*="未读"]
):not([class*="amber"]):not([class*="yellow"]):not([class*="orange"]):not([class*="red"]):not([class*="rose"]):not([class*="destructive"]):not([class*="animate-"]) {
  background-color: var(--astra-status-done) !important;
  box-shadow: 0 0 0 2px var(--astra-status-done-halo) !important;
}

/* --------------------------------------------------------------------------
 * 7. User Command Bubble & AI Vertical Telemetry Rail Bubble (ZERO :has())
 * -------------------------------------------------------------------------- */
/* Sent User Message Bubble: Top Tri-Stripe + Right Caliper Corner Brackets (clean 1px left edge) */
[data-testid="user-message-bubble"] {
  position: relative !important;
  background-color: var(--astra-elev) !important;
  background-image:
    var(--astra-tri-stripe),
    linear-gradient(var(--astra-accent), var(--astra-accent)),
    linear-gradient(var(--astra-ochre), var(--astra-ochre)),
    linear-gradient(var(--astra-teal), var(--astra-teal)),
    linear-gradient(var(--astra-teal), var(--astra-teal)) !important;
  background-size:
    100% 2.5px,
    12px 1.5px, 1.5px 12px,
    10px 1.5px, 1.5px 10px !important;
  background-position:
    0 0,
    right 8px top 7px, right 8px top 7px,
    right 8px bottom 6px, right 8px bottom 6px !important;
  background-repeat: no-repeat !important;
  border: 1px solid var(--astra-side-border) !important;
  border-radius: 10px !important;
  padding-top: 12px !important;
  color: var(--astra-ink) !important;
  box-shadow: var(--astra-shadow-card), inset 0 1px 0 rgba(244, 242, 234, 0.06) !important;
}

/* Harmonize with manual single-turn agy-capsule color tags cleanly */
[data-agy-turn-color] [data-testid="user-message-bubble"] {
  border-color: color-mix(in srgb, var(--agy-turn-accent) 48%, var(--astra-side-border)) !important;
  background-color: color-mix(in srgb, var(--agy-turn-accent) 11%, var(--astra-elev)) !important;
}

/* AI Reply Left Vertical Telemetry Marker (rail-only: NO background fill, NO outer box border) */
html:not([data-astra-reply-rail="off"]) [data-testid="agent-response"] {
  position: relative !important;
  background: transparent !important;
  background-color: transparent !important;
  background-image:
    var(--astra-reply-rail-shaft),
    linear-gradient(var(--astra-reply-rail-cap), var(--astra-reply-rail-cap)),
    linear-gradient(var(--astra-teal), var(--astra-teal)) !important;
  background-size:
    2.5px calc(100% - 8px),
    9px 1.5px,
    9px 1.5px !important;
  background-position:
    0 4px,
    0 4px,
    0 calc(100% - 4px) !important;
  background-repeat: no-repeat !important;
  border: none !important;
  border-radius: 0 !important;
  padding: 2px 0 4px 16px !important;
  margin-top: 4px !important;
}

/* Respect manual single-turn agy-capsule color tag on AI response */
html:not([data-astra-reply-rail="off"]) [data-agy-turn-color] > [data-testid="agent-response"]:not([data-agy-no-rail]) {
  border-left: 2.5px solid color-mix(in srgb, var(--agy-turn-accent) 72%, transparent) !important;
  background-image: none !important;
}

[data-testid="thinking-block"] {
  background-color: var(--astra-bg-2) !important;
  border: 1px solid var(--astra-line) !important;
  border-left: 3.5px solid var(--astra-teal) !important;
  border-radius: 8px !important;
}

[data-testid="tool-call-card"] {
  background-color: var(--astra-elev) !important;
  border: 1px solid var(--astra-line) !important;
  border-left: 3.5px solid var(--astra-ochre) !important;
  border-radius: 8px !important;
}

/* --------------------------------------------------------------------------
 * 8. 4-Layer Markdown Editorial Hierarchy
 * -------------------------------------------------------------------------- */
:is(.markdown-body, [data-quotable="true"], [data-testid="planner-response-text"]) {
  font-family: var(--astra-font-ui) !important;
  line-height: 1.72 !important;
}

:is(.markdown-body, [data-quotable="true"], [data-testid="planner-response-text"]) :is(h1, h2) {
  font-weight: 700 !important;
  color: var(--astra-ink-strong) !important;
  border-left: 3.5px solid var(--astra-accent) !important;
  border-bottom: 1px solid var(--astra-line) !important;
  padding: 2px 0 6px 11px !important;
  margin-top: 16px !important;
}

:is(.markdown-body, [data-quotable="true"], [data-testid="planner-response-text"]) :is(strong, b) {
  color: var(--astra-ink-strong) !important;
}

:is(.markdown-body, [data-quotable="true"], [data-testid="planner-response-text"]) h3 {
  font-weight: 700 !important;
  border-left: 3px solid var(--astra-teal) !important;
  padding-left: 9px !important;
  margin-top: 14px !important;
}

:is(.markdown-body, [data-quotable="true"], [data-testid="planner-response-text"]) h4 {
  font-weight: 700 !important;
  color: var(--astra-ochre) !important;
}

:is(.markdown-body, [data-quotable="true"], [data-testid="planner-response-text"]) blockquote {
  background: color-mix(in srgb, var(--astra-ochre) 8%, var(--astra-elev)) !important;
  border: 1px solid var(--astra-line) !important;
  border-left: 3.5px solid var(--astra-ochre) !important;
  border-radius: 8px !important;
  padding: 10px 14px !important;
}

:is(.markdown-body, [data-quotable="true"], [data-testid="planner-response-text"]) pre {
  background: var(--astra-terminal-bg) !important;
  border: 1px solid var(--astra-line) !important;
  border-top: 2px solid color-mix(in srgb, var(--astra-accent) 45%, var(--astra-side-border)) !important;
  border-radius: 8px !important;
}

:is(.markdown-body, [data-quotable="true"], [data-testid="planner-response-text"]) :not(pre):not(a) > code {
  background: var(--astra-code-bg) !important;
  color: var(--astra-code-ink) !important;
  border: none !important;
  border-radius: 3px !important;
  padding: 0 3px !important;
  font-size: 0.9em !important;
  font-weight: 500 !important;
}

:is(.markdown-body, [data-quotable="true"], [data-testid="planner-response-text"]) a[href] {
  color: var(--astra-teal) !important;
  text-decoration: none !important;
  border-bottom: 1px dashed var(--astra-teal) !important;
  background: transparent !important;
  box-shadow: none !important;
}

:is(.markdown-body, [data-quotable="true"], [data-testid="planner-response-text"]) a[href]:hover {
  color: var(--astra-ochre) !important;
  border-bottom: 1px solid var(--astra-ochre) !important;
}

/* Right-Only Wide Table Breakout inside AI Reply Rail: locks table left edge inside the teal rail while allowing wide tables to expand smoothly into empty right-hand space */
.md-table-bleed [data-testid="agent-response"] .md-table-host[data-width-mode] {
  width: fit-content !important;
  min-width: 100% !important;
  max-width: max(100%, calc(50% + 50cqw - var(--md-table-bleed-inset, 0px) - var(--md-table-bleed-skew, 0px) - var(--md-table-end-reserve, 0px) - 24px)) !important;
  margin-inline-start: 0 !important;
  transform: none !important;
}

/* Single-Layer Translucent Data Plate for Markdown Tables: lets blueprint grid/glows/orbits breathe through without multi-layer stacking or z-index inflation */
:is(.markdown-body, [data-quotable="true"], [data-testid="planner-response-text"], [data-testid="agent-response"]) table {
  border-collapse: collapse !important;
  background: transparent !important;
  background-color: var(--astra-table-bg) !important;
  border: 1px solid var(--astra-side-border) !important;
  border-top: 2px solid color-mix(in srgb, var(--astra-teal) 54%, var(--astra-side-border)) !important;
  border-radius: 8px !important;
  box-shadow: var(--astra-shadow-card) !important;
  overflow: hidden !important;
}

:is(.markdown-body, [data-quotable="true"], [data-testid="planner-response-text"], [data-testid="agent-response"]) :is(thead, tbody, tfoot, tr, td) {
  background: transparent !important;
  background-color: transparent !important;
}

:is(.markdown-body, [data-quotable="true"], [data-testid="planner-response-text"], [data-testid="agent-response"]) th {
  font-family: var(--astra-font-mono) !important;
  font-size: 11px !important;
  letter-spacing: 0.04em !important;
  background: transparent !important;
  background-color: var(--astra-table-head-tint) !important;
  color: var(--astra-ink-2) !important;
  border-bottom: 1px solid var(--astra-line) !important;
}

:is(.markdown-body, [data-quotable="true"], [data-testid="planner-response-text"], [data-testid="agent-response"]) td {
  border-top: 1px solid var(--astra-line-soft) !important;
  font-variant-numeric: tabular-nums;
}

:is(.markdown-body, [data-quotable="true"], [data-testid="planner-response-text"], [data-testid="agent-response"]) tbody tr:nth-child(even) td {
  background-color: var(--astra-table-stripe) !important;
}

:is(.markdown-body, [data-quotable="true"], [data-testid="planner-response-text"]) ul > li::marker {
  color: var(--astra-teal) !important;
}

:is(.markdown-body, [data-quotable="true"], [data-testid="planner-response-text"]) ol > li::marker {
  color: var(--astra-ochre) !important;
  font-weight: 600 !important;
}

/* --------------------------------------------------------------------------
 * 9. Standalone Image Preview Lightbox ([data-testid="media-modal"], ZERO :has())
 *    Decouples the media viewer from the top OS window bar (— ❏ ×) into a
 *    framed Rhine Lab optical viewport with an isolated header capsule bar.
 * -------------------------------------------------------------------------- */
[role="dialog"][data-testid="media-modal"] {
  --background: var(--astra-pop-bg) !important;
  --content: var(--astra-pop-bg) !important;
  --shell: var(--astra-pop-bg) !important;
  --surface-primary: var(--astra-pop-bg) !important;
  --color-background: var(--astra-pop-bg) !important;
  --card: var(--astra-elev) !important;
  --border: var(--astra-side-border) !important;
  position: fixed !important;
  top: 58px !important;
  right: clamp(24px, 3.5vw, 56px) !important;
  bottom: 24px !important;
  left: clamp(24px, 3.5vw, 56px) !important;
  inset: 58px clamp(24px, 3.5vw, 56px) 24px clamp(24px, 3.5vw, 56px) !important;
  width: auto !important;
  height: auto !important;
  max-width: none !important;
  max-height: none !important;
  background-color: var(--astra-lightbox-bg) !important;
  background-image: var(--astra-tri-stripe) !important;
  background-size: 100% 3px !important;
  background-position: 0 0 !important;
  background-repeat: no-repeat !important;
  border: 1.5px solid var(--astra-lightbox-border) !important;
  border-radius: 14px !important;
  box-shadow: var(--astra-lightbox-shadow) !important;
  color: var(--astra-ink) !important;
  overflow: hidden !important;
}

[role="dialog"][data-testid="media-modal"] [data-testid="media-modal-header"] {
  height: 52px !important;
  margin-top: 3px !important;
  padding: 6px 14px 6px 18px !important;
  background-color: var(--astra-lightbox-header-bg) !important;
  border-bottom: 1px solid var(--astra-line) !important;
  display: flex !important;
  align-items: center !important;
  justify-content: flex-end !important;
  gap: 12px !important;
}

[role="dialog"][data-testid="media-modal"] [data-testid="media-modal-header"]::before {
  content: "OPTICAL PREVIEW // MEDIA VIEWPORT" !important;
  margin-right: auto !important;
  font-family: var(--astra-font-mono) !important;
  font-size: 11px !important;
  font-weight: 600 !important;
  letter-spacing: 0.08em !important;
  color: var(--astra-ink-2) !important;
  padding-left: 10px !important;
  border-left: 3px solid var(--astra-teal) !important;
  line-height: 1.2 !important;
  white-space: nowrap !important;
  overflow: hidden !important;
  text-overflow: ellipsis !important;
  pointer-events: none !important;
  user-select: none !important;
}

[role="dialog"][data-testid="media-modal"] [data-testid="media-modal-header"] > div {
  display: inline-flex !important;
  align-items: center !important;
  gap: 6px !important;
  padding: 4px 6px !important;
  background-color: var(--astra-bg-2) !important;
  border: 1px solid var(--astra-side-border) !important;
  border-radius: 11px !important;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.05) !important;
}

[role="dialog"][data-testid="media-modal"] [data-testid="media-modal-copy"],
[role="dialog"][data-testid="media-modal"] [data-testid="media-modal-download"] {
  width: 34px !important;
  height: 32px !important;
  border-radius: 8px !important;
  background-color: var(--astra-elev) !important;
  border: 1px solid var(--astra-line) !important;
  color: var(--astra-ink) !important;
}

[role="dialog"][data-testid="media-modal"] [data-testid="media-modal-copy"]:hover,
[role="dialog"][data-testid="media-modal"] [data-testid="media-modal-download"]:hover {
  background-color: color-mix(in srgb, var(--astra-teal) 18%, var(--astra-elev)) !important;
  border-color: var(--astra-teal) !important;
  color: var(--astra-ink-strong) !important;
}

[role="dialog"][data-testid="media-modal"] [data-testid="media-modal-close"] {
  position: relative !important;
  overflow: visible !important;
  margin-left: 10px !important;
  width: auto !important;
  min-width: 68px !important;
  height: 32px !important;
  padding: 0 11px 0 9px !important;
  gap: 5px !important;
  border-radius: 8px !important;
  background-color: color-mix(in srgb, var(--astra-accent) 22%, var(--astra-elev)) !important;
  border: 1.5px solid color-mix(in srgb, var(--astra-accent) 76%, var(--astra-side-border)) !important;
  color: var(--astra-ink-strong) !important;
}

[role="dialog"][data-testid="media-modal"] [data-testid="media-modal-close"]::before {
  content: "" !important;
  position: absolute !important;
  left: -9px !important;
  top: 5px !important;
  bottom: 5px !important;
  width: 1px !important;
  background-color: var(--astra-side-border) !important;
  pointer-events: none !important;
}

[role="dialog"][data-testid="media-modal"] [data-testid="media-modal-close"]::after {
  content: "ESC" !important;
  font-family: var(--astra-font-mono) !important;
  font-size: 10.5px !important;
  font-weight: 700 !important;
  letter-spacing: 0.06em !important;
  line-height: 1 !important;
}

[role="dialog"][data-testid="media-modal"] [data-testid="media-modal-close"]:hover {
  background-color: var(--astra-accent) !important;
  border-color: var(--astra-accent) !important;
  color: var(--astra-accent-ink) !important;
}

[role="dialog"][data-testid="media-modal"] [data-testid="media-modal-copy"] svg,
[role="dialog"][data-testid="media-modal"] [data-testid="media-modal-download"] svg,
[role="dialog"][data-testid="media-modal"] [data-testid="media-modal-close"] svg {
  width: 18px !important;
  height: 18px !important;
}

[role="dialog"][data-testid="media-modal"] [data-testid="media-modal-stage"] {
  background-color: transparent !important;
}

[role="dialog"][data-testid="media-modal"] [data-testid="media-modal-image"] {
  border: 1px solid var(--astra-line) !important;
  border-radius: 6px !important;
}

[role="dialog"][data-testid="media-modal"] [data-testid="media-modal-zoom-controls"] {
  background-color: var(--astra-bg-2) !important;
  border: 1px solid var(--astra-side-border) !important;
  color: var(--astra-ink) !important;
  box-shadow: var(--astra-shadow-card) !important;
}
`;

fs.writeFileSync(OUT_CSS, css, 'utf8');
fs.mkdirSync(path.dirname(PLUGIN_CSS), { recursive: true });
fs.writeFileSync(PLUGIN_CSS, css, 'utf8');
console.log(`Generated ${OUT_CSS} & synced plugin copy (${Buffer.byteLength(css, 'utf8')} bytes, ${css.split('\n').length} lines)`);
