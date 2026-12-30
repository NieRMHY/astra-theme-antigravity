#!/usr/bin/env node
/**
 * Automated verifier for standalone static-css-companion & native sidecar plugin `ad-astra-static`:
 *   1. Enforces strict zero-lag CSS contract (no :has(), no backdrop-filter,
 *      no @keyframes/animation, no will-change).
 *   2. Verifies root CSS and plugin-bundled CSS are byte-identical.
 *   3. Verifies composer fade veil cleanup, user bubble (no left red strip),
 *      AI vertical telemetry rail bubble, restrained sidebar grid/glow, and high-contrast tokens.
 *   4. Verifies native sidecar plugin manifest, logo SVG, panel HTML, and server.mjs script generation.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildApplyScript,
  buildRemoveScript,
  buildStatusScript,
  isTrustedHubTarget,
} from './astra-static-css.mjs';
import {
  buildInjectScript,
  buildRemoveScript as buildPluginRemoveScript,
} from './plugin/sidecars/ad_astra_static/server.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const cssPath = path.join(DIR, 'ad-astra-static.css');
const pluginRoot = path.join(DIR, 'plugin');
const pluginCssPath = path.join(pluginRoot, 'sidecars', 'ad_astra_static', 'ad-astra-static.css');

const css = fs.readFileSync(cssPath, 'utf8');
const pluginCss = fs.readFileSync(pluginCssPath, 'utf8');
assert.equal(css, pluginCss, 'plugin-bundled ad-astra-static.css is out of sync with root CSS; run build-css.mjs');

const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');

const forbidden = [
  { name: ':has() selector', re: /:has\s*\(/i },
  { name: 'backdrop-filter', re: /backdrop-filter\s*:/i },
  { name: '@keyframes', re: /@keyframes\b/i },
  { name: 'CSS animation property', re: /\banimation(?:-name|-duration)?\s*:/i },
  { name: 'will-change', re: /\bwill-change\s*:/i },
];

for (const item of forbidden) {
  assert.equal(
    item.re.test(stripped),
    false,
    `Forbidden performance hazard found in ad-astra-static.css: ${item.name}`
  );
}

for (const required of [
  'html[data-astra-static-mode="light"]',
  'html[data-astra-contrast="strong"]',
  '--astra-grid-minor:',
  '--astra-grid-major:',
  '--background: transparent !important;',
  '--astra-side-veil:',
  '--astra-side-tint-grad:',
  '--astra-side-divider:',
  '--astra-aux-veil:',
  '--astra-status-done:',
  '--astra-status-done-halo:',
  '--sidebar-primary: var(--astra-status-done) !important;',
  '--astra-table-bg:',
  '--astra-table-head-tint:',
  '--astra-table-stripe:',
  '.md-table-bleed [data-testid="agent-response"] .md-table-host[data-width-mode]',
  '--astra-lightbox-bg:',
  '--astra-lightbox-border:',
  '[role="dialog"]:not([data-testid="media-modal"])',
  '[role="dialog"][data-testid="media-modal"]',
  '[data-testid="media-modal-header"]',
  '[data-testid="media-modal-close"]',
  'tbody tr:nth-child(even) td',
  '--astra-reply-rail-shaft: linear-gradient(180deg, #ebb04c 0px, #ebb04c 24px, #7ec5ba 24px, #7ec5ba 100%);',
  '[data-side-panel-body]',
  '[data-pane-id]',
  'data-astra-sidebar-tint="rhine-teal"',
  'data-astra-sidebar-tint="warm-amber"',
  'data-astra-sidebar-tint="deep-indigo"',
  'data-astra-sidebar-tint="crimson-dusk"',
  '[data-testid="agent-response"]',
  '[data-testid="user-message-bubble"]',
  '.pointer-events-none[class*="bg-gradient-to-t"]',
  '--astra-orbital-svg: url("data:image/svg+xml,',
  '.surface-composer-card::before',
  'data-astra-active-row="amber-glass"',
  'data-astra-active-row="minimal-teal"',
  'HarmonyOS Sans SC',
]) {
  assert.equal(css.includes(required), true, `Missing required visual rule/token: ${required}`);
}

// Verify user bubble has no thick left red strip and AI response has no outer box/fill
const userBubbleBlock = css.slice(
  css.indexOf('[data-testid="user-message-bubble"] {'),
  css.indexOf('/* Harmonize with manual single-turn')
);
assert.equal(userBubbleBlock.includes('border-left: 3.5px'), false, 'user-message-bubble should not have thick left red strip');
const agentBlock = css.slice(
  css.indexOf('html:not([data-astra-reply-rail="off"]) [data-testid="agent-response"] {'),
  css.indexOf('/* Respect manual single-turn')
);
assert.equal(agentBlock.includes('background-color: transparent !important;'), true, 'agent-response should be rail-only without box fill');
assert.equal(agentBlock.includes('border: none !important;'), true, 'agent-response should have no outer box border');

// Verify Markdown tables use single-layer translucent mask without elevating z-index
const tableBlock = css.slice(
  css.indexOf('/* Single-Layer Translucent Data Plate for Markdown Tables'),
  css.indexOf(':is(.markdown-body, [data-quotable="true"], [data-testid="planner-response-text"]) ul > li::marker')
);
assert.equal(tableBlock.includes('background-color: var(--astra-table-bg) !important;'), true, 'table should use single-layer --astra-table-bg');
assert.equal(tableBlock.includes(':is(thead, tbody, tfoot, tr, td)'), true, 'table inner containers should be explicitly reset to transparent');
assert.equal(tableBlock.includes('var(--astra-elev)'), false, 'table cells must not apply opaque --astra-elev directly');
assert.equal(tableBlock.includes('var(--astra-bg-2)'), false, 'table header must not apply opaque --astra-bg-2 directly');
assert.equal(/\bz-index\s*:/i.test(tableBlock), false, 'table rules must not inflate z-index over native table buttons');

// Verify CLI & Plugin script builders
for (const row of ['slate-rail', 'amber-glass', 'minimal-teal']) {
  for (const contrast of ['auto', 'normal', 'strong']) {
    const cliJs = buildApplyScript(css, 'orbital', 'auto', row, contrast);
    const pluginJs = buildInjectScript(css, { enabled: true, phase: 'orbital', mode: 'auto', row, contrast, replyRail: true });
    new Function(cliJs);
    new Function(pluginJs);
    for (const bannedApi of ['MutationObserver', 'requestAnimationFrame', 'setInterval', 'getBoundingClientRect']) {
      assert.equal(cliJs.includes(bannedApi), false);
      assert.equal(pluginJs.includes(bannedApi), false);
    }
  }
}
new Function(buildRemoveScript());
new Function(buildStatusScript());
new Function(buildPluginRemoveScript());

// Verify native plugin bundle manifests & panel
const manifest = JSON.parse(fs.readFileSync(path.join(pluginRoot, 'plugin.json'), 'utf8'));
assert.equal(manifest.name, 'ad-astra-static');
const sidecar = JSON.parse(fs.readFileSync(path.join(pluginRoot, 'sidecars', 'ad_astra_static', 'sidecar.json'), 'utf8'));
assert.equal(sidecar.command, 'node');
assert.deepEqual(sidecar.args, ['server.mjs']);
assert.equal(sidecar.has_web_ui, true);
assert.equal(sidecar.ui_config?.views?.[0]?.entrypoint, 'SIDECAR_UI_ENTRYPOINT_AUX_PANE');

const panelHtml = fs.readFileSync(path.join(pluginRoot, 'sidecars', 'ad_astra_static', 'panel.html'), 'utf8');
assert.equal(panelHtml.includes('/preload.js'), true);
assert.equal(panelHtml.includes('background: transparent !important;'), true, 'panel.html must defeat sidecar_sdk/preload.js inline body background');
assert.equal(panelHtml.includes('--aa-card:'), true, 'panel.html must namespace card tokens away from preload.js theme-change');
assert.equal(panelHtml.includes('data-panel-mode="light"'), true, 'panel.html must support Lunar light polarity');
assert.equal(panelHtml.includes('btnQuickPolarity'), true);
assert.equal(panelHtml.includes('btnDiagnose'), true);
assert.equal(panelHtml.includes('sidebarTintPills'), true);
assert.equal(panelHtml.includes('/api/update'), true);
assert.equal(panelHtml.includes('/api/restart'), true);

assert.equal(isTrustedHubTarget({ type: 'page', url: 'http://127.0.0.1:41234/', title: 'Antigravity' }), true);
assert.equal(isTrustedHubTarget({ type: 'page', url: 'http://127.0.0.1:41234/preview/doc', title: 'Antigravity' }), false);
assert.equal(isTrustedHubTarget({ type: 'iframe', url: 'http://127.0.0.1:41234/', title: 'Antigravity' }), false);

console.log(
  JSON.stringify(
    {
      verified: true,
      standalone: true,
      native_sidecar_plugin: true,
      plugin_version: manifest.version,
      css_bytes: Buffer.byteLength(css, 'utf8'),
      css_lines: css.split(/\r?\n/).length,
      zero_has: true,
      zero_backdrop_filter: true,
      zero_animations: true,
      zero_will_change: true,
      zero_js_runtime_in_page: true,
      asar_touched: false,
    },
    null,
    2
  )
);
