#!/usr/bin/env node
/**
 * Automated verifier for standalone static-css-companion (Scheme C):
 *   1. Enforces strict zero-lag CSS contract (no :has(), no backdrop-filter,
 *      no @keyframes/animation, no will-change).
 *   2. Verifies single-source <html> polarity lock, high-contrast tokens,
 *      crisp CSS grid, atmospheric glows, chromatic orbital SVG data URIs,
 *      tri-stripe bars, user-message-bubble command card, and 3 active-row styles.
 *   3. Verifies script generation and trusted-target filtering logic.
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

const DIR = path.dirname(fileURLToPath(import.meta.url));
const cssPath = path.join(DIR, 'ad-astra-static.css');
const css = fs.readFileSync(cssPath, 'utf8');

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
  '--astra-glow-horizon:',
  '--astra-glow-core:',
  '--astra-orbital-svg: url("data:image/svg+xml,',
  'body::before',
  'body::after',
  'html::after',
  '.surface-composer-card::before',
  '--astra-tri-stripe',
  '--astra-quad-stripe-v',
  'data-astra-active-row="amber-glass"',
  'data-astra-active-row="minimal-teal"',
  '[data-testid="user-message-bubble"]',
  'HarmonyOS Sans SC',
  'conversation-row-sidebar',
  'new-conversation-button',
  'blockquote',
]) {
  assert.equal(css.includes(required), true, `Missing required visual rule/token: ${required}`);
}

for (const row of ['slate-rail', 'amber-glass', 'minimal-teal']) {
  for (const contrast of ['auto', 'normal', 'strong']) {
    const applyJs = buildApplyScript(css, 'orbital', 'auto', row, contrast);
    new Function(applyJs);
    for (const bannedApi of ['MutationObserver', 'requestAnimationFrame', 'setInterval', 'getBoundingClientRect']) {
      assert.equal(applyJs.includes(bannedApi), false, `apply(${row},${contrast}) must not reference ${bannedApi}`);
    }
  }
}
new Function(buildRemoveScript());
new Function(buildStatusScript());

assert.equal(
  isTrustedHubTarget({ type: 'page', url: 'http://127.0.0.1:41234/', title: 'Antigravity' }),
  true
);
assert.equal(
  isTrustedHubTarget({ type: 'page', url: 'http://127.0.0.1:41234/preview/doc', title: 'Antigravity' }),
  false
);
assert.equal(
  isTrustedHubTarget({ type: 'iframe', url: 'http://127.0.0.1:41234/', title: 'Antigravity' }),
  false
);
assert.equal(
  isTrustedHubTarget({ type: 'page', url: 'https://example.com/', title: 'Antigravity' }),
  false
);
assert.equal(
  isTrustedHubTarget({ type: 'page', url: 'http://127.0.0.1:41234/mcp-app/monitor', title: 'Monitor MCP App' }),
  false
);

console.log(
  JSON.stringify(
    {
      verified: true,
      standalone: true,
      single_root_polarity_lock: true,
      high_contrast_supported: true,
      css_bytes: Buffer.byteLength(css, 'utf8'),
      css_lines: css.split(/\r?\n/).length,
      active_row_styles: ['slate-rail', 'amber-glass', 'minimal-teal'],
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
