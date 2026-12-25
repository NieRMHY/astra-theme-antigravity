#!/usr/bin/env node
/**
 * Cross-platform installer/verifier/uninstaller for the native Antigravity
 * sidecar plugin `ad-astra-static` (zero app.asar modification).
 *
 * Usage:
 *   node install-plugin.mjs install
 *   node install-plugin.mjs verify
 *   node install-plugin.mjs uninstall
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const SRC_PLUGIN = path.join(DIR, 'plugin');
const DEST_PLUGIN = path.join(os.homedir(), '.gemini', 'config', 'plugins', 'ad-astra-static');

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

function verify(target) {
  const required = [
    'plugin.json',
    'logo.svg',
    path.join('sidecars', 'ad_astra_static', 'sidecar.json'),
    path.join('sidecars', 'ad_astra_static', 'server.mjs'),
    path.join('sidecars', 'ad_astra_static', 'panel.html'),
    path.join('sidecars', 'ad_astra_static', 'ad-astra-static.css'),
  ];
  for (const rel of required) {
    const full = path.join(target, rel);
    if (!fs.existsSync(full) || fs.statSync(full).size === 0) {
      throw new Error(`Missing or empty plugin file: ${full}`);
    }
  }
  const manifest = JSON.parse(fs.readFileSync(path.join(target, 'plugin.json'), 'utf8'));
  const sidecar = JSON.parse(fs.readFileSync(path.join(target, 'sidecars', 'ad_astra_static', 'sidecar.json'), 'utf8'));
  return {
    verified: true,
    plugin_dir: target,
    name: manifest.name,
    version: manifest.version,
    sidecar_command: [sidecar.command, ...(sidecar.args || [])].join(' '),
    has_web_ui: Boolean(sidecar.has_web_ui),
    asar_touched: false,
  };
}

const action = process.argv[2] || 'install';
if (action === 'install') {
  if (fs.existsSync(DEST_PLUGIN)) fs.rmSync(DEST_PLUGIN, { recursive: true, force: true });
  copyDir(SRC_PLUGIN, DEST_PLUGIN);
  console.log(JSON.stringify(verify(DEST_PLUGIN), null, 2));
} else if (action === 'verify') {
  console.log(JSON.stringify(verify(DEST_PLUGIN), null, 2));
} else if (action === 'uninstall') {
  const existed = fs.existsSync(DEST_PLUGIN);
  if (existed) fs.rmSync(DEST_PLUGIN, { recursive: true, force: true });
  console.log(JSON.stringify({ uninstalled: true, removed: existed, plugin_dir: DEST_PLUGIN }, null, 2));
} else {
  console.error(`Unknown action: ${action} (use install | verify | uninstall)`);
  process.exit(1);
}
