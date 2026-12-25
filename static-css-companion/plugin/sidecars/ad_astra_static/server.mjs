#!/usr/bin/env node
/**
 * Ad Astra Static — Antigravity Native Sidecar Plugin Server
 *
 * Managed natively by Antigravity (no manual daemon / startup scripts required):
 *   - On plugin enable / Antigravity launch: attaches to local CDP (`--remote-debugging-port=0`)
 *     and injects ONLY `<style id="ad-astra-static-css">` into all open, newly opened,
 *     SSH, and reloaded Antigravity windows (ZERO page JS runtime).
 *   - On plugin disable (`SIGTERM`): cleanly removes `<style id="ad-astra-static-css">` from
 *     every open window and exits.
 *   - Hosts a native Antigravity side-pane control panel via `sidecar_sdk` with live toggles
 *     (phase, mode, high-contrast, sidebar active-row style, AI reply vertical rail) and
 *     one-click update from GitHub Raw or local Git clone (supports optional HTTP proxy).
 */

import { execFile } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import os from 'node:os';
import path from 'node:path';
import tls from 'node:tls';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const SIDECAR_DIR = path.dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = path.resolve(SIDECAR_DIR, '..', '..');
const CSS_PATH = path.join(SIDECAR_DIR, 'ad-astra-static.css');
const PANEL_PATH = path.join(SIDECAR_DIR, 'panel.html');
const MANIFEST_PATH = path.join(PLUGIN_ROOT, 'plugin.json');
const SETTINGS_DIR = path.join(os.homedir(), '.gemini', 'config', 'ad-astra-static');
const SETTINGS_PATH = path.join(SETTINGS_DIR, 'settings.json');

const STYLE_ID = 'ad-astra-static-css';
const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);
const DENIED_PATH_RX = /^\/(?:viewer|preview|sandbox|stream|api|assets|static|files|devtools|__devtools__|node_modules)(?:\/|$)/i;
const DEVTOOLS_PATH_RX = /^\/devtools\/browser\/[A-Za-z0-9._-]{8,}$/;

const GITHUB_RAW_BASE =
  'https://raw.githubusercontent.com/NieRMHY/astra-theme-antigravity/native-theme/static-css-companion/plugin';

const UPDATABLE_FILES = [
  { remote: 'plugin.json', local: path.join(PLUGIN_ROOT, 'plugin.json'), hotCss: false },
  { remote: 'logo.svg', local: path.join(PLUGIN_ROOT, 'logo.svg'), hotCss: false },
  { remote: 'sidecars/ad_astra_static/sidecar.json', local: path.join(SIDECAR_DIR, 'sidecar.json'), hotCss: false },
  { remote: 'sidecars/ad_astra_static/ad-astra-static.css', local: CSS_PATH, hotCss: true },
  { remote: 'sidecars/ad_astra_static/panel.html', local: PANEL_PATH, hotCss: false },
  { remote: 'sidecars/ad_astra_static/server.mjs', local: path.join(SIDECAR_DIR, 'server.mjs'), hotCss: false },
];

const DEFAULT_SETTINGS = Object.freeze({
  enabled: true,
  phase: 'orbital',
  mode: 'auto',
  contrast: 'strong',
  sidebarTint: 'rhine-teal',
  row: 'slate-rail',
  replyRail: true,
  quickBtn: true,
  proxyUrl: process.platform === 'win32' ? 'http://127.0.0.1:7897' : '',
  localRepoDir: process.platform === 'win32'
    ? 'D:\\Workspace\\Antigravity\\plugins\\astra-theme-antigravity'
    : '/home/niermhy/Agent/plugin/astra-theme-antigravity',
});

const VALID = {
  phase: new Set(['orbital', 'survey', 'crt']),
  mode: new Set(['auto', 'dark', 'light']),
  contrast: new Set(['auto', 'normal', 'strong']),
  sidebarTint: new Set(['rhine-teal', 'warm-amber', 'deep-indigo', 'crimson-dusk']),
  row: new Set(['slate-rail', 'amber-glass', 'minimal-teal']),
};

function log(msg) {
  const ts = new Date().toISOString().slice(11, 19);
  process.stdout.write(`[ad-astra-static ${ts}] ${msg}\n`);
}

function readManifest() {
  try {
    return JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  } catch {
    return { name: 'ad-astra-static', version: '1.0.0' };
  }
}

function normalizeSettings(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    enabled: typeof src.enabled === 'boolean' ? src.enabled : DEFAULT_SETTINGS.enabled,
    phase: VALID.phase.has(src.phase) ? src.phase : DEFAULT_SETTINGS.phase,
    mode: VALID.mode.has(src.mode) ? src.mode : DEFAULT_SETTINGS.mode,
    contrast: VALID.contrast.has(src.contrast) ? src.contrast : DEFAULT_SETTINGS.contrast,
    sidebarTint: VALID.sidebarTint.has(src.sidebarTint) ? src.sidebarTint : DEFAULT_SETTINGS.sidebarTint,
    row: VALID.row.has(src.row) ? src.row : DEFAULT_SETTINGS.row,
    replyRail: typeof src.replyRail === 'boolean' ? src.replyRail : DEFAULT_SETTINGS.replyRail,
    quickBtn: typeof src.quickBtn === 'boolean' ? src.quickBtn : DEFAULT_SETTINGS.quickBtn,
    proxyUrl: typeof src.proxyUrl === 'string' ? src.proxyUrl.trim().slice(0, 200) : DEFAULT_SETTINGS.proxyUrl,
    localRepoDir: typeof src.localRepoDir === 'string' ? src.localRepoDir.trim().slice(0, 400) : DEFAULT_SETTINGS.localRepoDir,
  };
}

function loadSettings() {
  try {
    return normalizeSettings(JSON.parse(fs.readFileSync(SETTINGS_PATH, 'utf8')));
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function saveSettings(next) {
  const clean = normalizeSettings(next);
  fs.mkdirSync(SETTINGS_DIR, { recursive: true });
  const tmp = `${SETTINGS_PATH}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(clean, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, SETTINGS_PATH);
  return clean;
}

// ---------------------------------------------------------------------------
// CDP discovery & lightweight event-driven static CSS injector
// ---------------------------------------------------------------------------

function defaultPortFileCandidates() {
  const home = os.homedir();
  if (process.platform === 'win32') {
    const appData = process.env.APPDATA || path.join(home, 'AppData', 'Roaming');
    const localAppData = process.env.LOCALAPPDATA || path.join(home, 'AppData', 'Local');
    return [
      path.join(appData, 'Antigravity', 'DevToolsActivePort'),
      path.join(localAppData, 'Antigravity', 'DevToolsActivePort'),
    ];
  }
  if (process.platform === 'darwin') {
    return [path.join(home, 'Library', 'Application Support', 'Antigravity', 'DevToolsActivePort')];
  }
  const xdg = process.env.XDG_CONFIG_HOME || path.join(home, '.config');
  return [path.join(xdg, 'Antigravity', 'DevToolsActivePort')];
}

function resolveDevToolsWsUrl() {
  for (const filePath of defaultPortFileCandidates()) {
    try {
      const stat = fs.lstatSync(filePath);
      if (stat.isSymbolicLink() || !stat.isFile() || stat.size === 0 || stat.size > 512) continue;
      const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/).filter(Boolean);
      if (lines.length < 2) continue;
      const port = Number(lines[0].trim());
      const browserPath = lines[1].trim();
      if (!Number.isInteger(port) || port <= 0 || port > 65535) continue;
      if (!DEVTOOLS_PATH_RX.test(browserPath)) continue;
      return { wsUrl: `ws://127.0.0.1:${port}${browserPath}`, port };
    } catch { /* next */ }
  }
  return null;
}

function isTrustedHubTarget(target) {
  if (!target || target.type !== 'page') return false;
  let u;
  try { u = new URL(target.url); } catch { return false; }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
  if (!LOOPBACK_HOSTS.has(u.hostname.toLowerCase())) return false;
  if (DENIED_PATH_RX.test(u.pathname)) return false;
  const title = String(target.title || '');
  if (/antigravity/i.test(title)) return true;
  if (u.pathname === '/' || /^\/(?:chat|conversation|session)(?:\/|$)/i.test(u.pathname)) return true;
  return false;
}

class MiniCdp {
  #ws;
  #id = 1;
  #pending = new Map();
  #events = new Set();
  #closeHandlers = new Set();
  #closed = false;

  constructor(ws) {
    this.#ws = ws;
    ws.addEventListener('message', async (ev) => {
      let text = ev.data;
      if (typeof text !== 'string') {
        text = typeof text?.text === 'function' ? await text.text() : String(text);
      }
      let msg;
      try { msg = JSON.parse(text); } catch { return; }
      if (msg.id !== undefined && this.#pending.has(msg.id)) {
        const entry = this.#pending.get(msg.id);
        this.#pending.delete(msg.id);
        clearTimeout(entry.timer);
        if (msg.error) entry.reject(new Error(`${entry.method}: ${msg.error.message || 'CDP error'}`));
        else entry.resolve(msg.result ?? {});
        return;
      }
      if (msg.method) {
        for (const fn of this.#events) {
          try { fn(msg); } catch { /* ignore */ }
        }
      }
    });
    ws.addEventListener('close', () => {
      this.#closed = true;
      for (const entry of this.#pending.values()) {
        clearTimeout(entry.timer);
        entry.reject(new Error('CDP closed'));
      }
      this.#pending.clear();
      for (const fn of this.#closeHandlers) fn();
    });
  }

  static async connect(wsUrl, timeoutMs = 5000) {
    if (typeof globalThis.WebSocket !== 'function') {
      throw new Error('Node 22+ WebSocket is required');
    }
    const ws = new globalThis.WebSocket(wsUrl);
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        try { ws.close(); } catch { /* ignore */ }
        reject(new Error('CDP connect timeout'));
      }, timeoutMs);
      ws.addEventListener('open', () => { clearTimeout(timer); resolve(); }, { once: true });
      ws.addEventListener('error', () => { clearTimeout(timer); reject(new Error('CDP connect error')); }, { once: true });
    });
    return new MiniCdp(ws);
  }

  get closed() { return this.#closed; }
  onEvent(fn) { this.#events.add(fn); return () => this.#events.delete(fn); }
  onClose(fn) { this.#closeHandlers.add(fn); return () => this.#closeHandlers.delete(fn); }

  send(method, params = {}, sessionId, timeoutMs = 5000) {
    if (this.#closed) return Promise.reject(new Error('CDP closed'));
    const id = this.#id++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.#pending.delete(id);
        reject(new Error(`CDP timeout: ${method}`));
      }, timeoutMs);
      this.#pending.set(id, { resolve, reject, timer, method });
      this.#ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
  }

  close() {
    this.#closed = true;
    try { this.#ws.close(); } catch { /* ignore */ }
  }
}

export function buildInjectScript(cssText, prefs) {
  if (!prefs.enabled) {
    return buildRemoveScript();
  }
  const cleanCss = String(cssText).replace(/\/\*[\s\S]*?\*\//g, '').trim();
  return `(() => {
  try {
    if (window.top !== window) return { skipped: 'iframe' };
    const isHub = Boolean(window.electronNative || window.nativeStorage || document.querySelector('.surface-composer, [data-testid="sidebar-split"]'));
    if (!isHub) return { skipped: 'not-hub' };
    const root = document.documentElement;
    if (!root) return { skipped: 'no-root' };

    const existing = document.getElementById(${JSON.stringify(STYLE_ID)});
    if (existing) existing.disabled = true;

    let resolvedMode = ${JSON.stringify(prefs.mode)};
    if (resolvedMode === 'auto') {
      const hasDarkClass = Boolean(
        root.classList.contains('dark') ||
        root.classList.contains('theme-dark') ||
        document.body?.classList.contains('dark') ||
        document.body?.classList.contains('theme-dark') ||
        document.querySelector('[data-theme="dark"], .dark, .theme-dark')
      );
      const hasLightClass = Boolean(
        root.classList.contains('light') ||
        root.classList.contains('theme-light') ||
        document.body?.classList.contains('light') ||
        document.body?.classList.contains('theme-light')
      );
      if (hasDarkClass) resolvedMode = 'dark';
      else if (hasLightClass) resolvedMode = 'light';
      else {
        const probe = document.querySelector('div[role="navigation"]') || document.body || root;
        const bg = probe && typeof getComputedStyle === 'function' ? getComputedStyle(probe).backgroundColor : '';
        const nums = bg ? bg.match(/[\\d.]+/g) : null;
        if (nums && nums.length >= 3 && (nums.length < 4 || Number(nums[3]) >= 0.4)) {
          const lum = (0.2126 * Number(nums[0]) + 0.7152 * Number(nums[1]) + 0.0722 * Number(nums[2])) / 255;
          resolvedMode = lum < 0.5 ? 'dark' : 'light';
        } else {
          resolvedMode = (typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: light)').matches) ? 'light' : 'dark';
        }
      }
    }

    let resolvedContrast = ${JSON.stringify(prefs.contrast)};
    if (resolvedContrast === 'auto') {
      const hasStrong = Boolean(
        root.getAttribute('data-contrast') === 'strong' ||
        document.body?.getAttribute('data-contrast') === 'strong' ||
        root.classList.contains('contrast-strong') ||
        root.classList.contains('high-contrast') ||
        document.querySelector('[data-contrast="strong"], .contrast-strong, .high-contrast') ||
        (typeof matchMedia === 'function' && matchMedia('(prefers-contrast: more)').matches)
      );
      resolvedContrast = hasStrong ? 'strong' : 'normal';
    }

    root.setAttribute('data-astra-static-phase', ${JSON.stringify(prefs.phase)});
    root.setAttribute('data-astra-static-mode', resolvedMode);
    root.setAttribute('data-astra-sidebar-tint', ${JSON.stringify(prefs.sidebarTint || 'rhine-teal')});
    root.setAttribute('data-astra-active-row', ${JSON.stringify(prefs.row)});
    if (resolvedContrast === 'strong') root.setAttribute('data-astra-contrast', 'strong');
    else root.removeAttribute('data-astra-contrast');
    if (${JSON.stringify(Boolean(prefs.replyRail))}) root.removeAttribute('data-astra-reply-rail');
    else root.setAttribute('data-astra-reply-rail', 'off');
    if (${JSON.stringify(prefs.quickBtn !== false)}) root.removeAttribute('data-astra-quick-btn');
    else root.setAttribute('data-astra-quick-btn', 'off');

    let el = existing;
    if (!el) {
      el = document.createElement('style');
      el.id = ${JSON.stringify(STYLE_ID)};
      (document.head || root).appendChild(el);
    }
    el.disabled = false;
    el.textContent = ${JSON.stringify(cleanCss)};

    // Mount lightweight static quick polarity toggle pill (zero observers / zero layout read)
    const pillId = 'ad-astra-polarity-pill';
    let pill = document.getElementById(pillId);
    if (!pill && document.body) {
      pill = document.createElement('button');
      pill.id = pillId;
      pill.type = 'button';
      pill.title = '一键切换深色 / 浅色模式并联动 Monitor (Alt+Shift+T)';
      pill.addEventListener('click', () => {
        if (typeof window.__adAstraSetMode === 'function') window.__adAstraSetMode('toggle');
      });
      document.body.appendChild(pill);
    }
    if (pill) {
      pill.textContent = resolvedMode === 'light' ? '☾ 深色' : '☀ 浅色';
      pill.setAttribute('aria-label', resolvedMode === 'light' ? '切换到深色模式' : '切换到浅色模式');
    }

    // Bind idempotent keyboard shortcut (Alt+Shift+T) + two-way Monitor postMessage bridge
    if (!window.__adAstraBridge) {
      const onKey = (ev) => {
        if (ev.altKey && ev.shiftKey && !ev.ctrlKey && !ev.metaKey && String(ev.key || '').toLowerCase() === 't') {
          ev.preventDefault();
          if (typeof window.__adAstraSetMode === 'function') window.__adAstraSetMode('toggle');
        }
      };
      const onMsg = (ev) => {
        const d = ev.data;
        if (!d || typeof d !== 'object') return;
        if (d.type === 'ad-astra-theme-request' && (d.theme === 'dark' || d.theme === 'light')) {
          if (typeof window.__adAstraSetMode === 'function') window.__adAstraSetMode(d.theme);
        } else if (d.type === 'ad-astra-theme-query' && ev.source && typeof ev.source.postMessage === 'function') {
          const cur = document.documentElement.getAttribute('data-astra-static-mode') || 'dark';
          try { ev.source.postMessage({ type: 'ad-astra-theme', theme: cur }, '*'); } catch {}
        }
      };
      window.addEventListener('keydown', onKey);
      window.addEventListener('message', onMsg);
      window.__adAstraBridge = { onKey, onMsg };
    }

    const opaqueIframeAncestors = [];
    const seen = new Set();
    const frames = Array.from(document.querySelectorAll('iframe, webview'));
    for (const f of frames) {
      try {
        f.contentWindow?.postMessage({ type: 'ad-astra-theme', theme: resolvedMode }, '*');
      } catch {}
    }
    const probeEl = typeof document.elementFromPoint === 'function'
      ? document.elementFromPoint(Math.max(10, window.innerWidth - 60), Math.max(80, Math.round(window.innerHeight / 2)))
      : null;
    const seeds = [...frames, ...(probeEl ? [probeEl] : [])];
    if (typeof getComputedStyle === 'function') {
      for (const seed of seeds) {
        let cur = seed;
        for (let depth = 0; cur && cur !== document.documentElement && depth < 40; depth += 1) {
          if (!seen.has(cur)) {
            seen.add(cur);
            const cs = getComputedStyle(cur);
            const bg = cs.backgroundColor || '';
            const nums = bg.match(/[\\d.]+/g);
            const alpha = nums && nums.length >= 4 ? Number(nums[3]) : (nums && nums.length === 3 ? 1 : 0);
            if (alpha > 0.25) {
              const tid = cur.getAttribute('data-testid');
              const cls = typeof cur.className === 'string' ? cur.className.trim().split(/\\s+/).slice(0, 4).join('.') : '';
              opaqueIframeAncestors.push((cur.tagName || '').toLowerCase() + (tid ? '[data-testid=' + tid + ']' : '') + (cls ? '.' + cls : '') + '=' + bg);
            }
          }
          cur = cur.parentElement;
        }
      }
    }

    return {
      applied: true,
      bytes: el.textContent.length,
      phase: ${JSON.stringify(prefs.phase)},
      mode: resolvedMode,
      contrast: resolvedContrast,
      sidebarTint: ${JSON.stringify(prefs.sidebarTint || 'rhine-teal')},
      row: ${JSON.stringify(prefs.row)},
      replyRail: ${JSON.stringify(Boolean(prefs.replyRail))},
      title: document.title,
      frameCount: frames.length,
      opaqueIframeAncestors: opaqueIframeAncestors.slice(0, 8),
    };
  } catch (err) {
    return { error: String(err) };
  }
})();`;
}

export function buildRemoveScript() {
  return `(() => {
  const el = document.getElementById(${JSON.stringify(STYLE_ID)});
  const removed = Boolean(el);
  if (el) el.remove();
  const pill = document.getElementById('ad-astra-polarity-pill');
  if (pill) pill.remove();
  if (window.__adAstraBridge) {
    window.removeEventListener('keydown', window.__adAstraBridge.onKey);
    window.removeEventListener('message', window.__adAstraBridge.onMsg);
    delete window.__adAstraBridge;
  }
  const root = document.documentElement;
  root?.removeAttribute('data-astra-static-phase');
  root?.removeAttribute('data-astra-static-mode');
  root?.removeAttribute('data-astra-sidebar-tint');
  root?.removeAttribute('data-astra-active-row');
  root?.removeAttribute('data-astra-contrast');
  root?.removeAttribute('data-astra-reply-rail');
  root?.removeAttribute('data-astra-quick-btn');
  return { removed };
})();`;
}

class StaticCssController {
  #prefs;
  #cdp = null;
  #cdpPort = null;
  #stopping = false;
  #reconnectTimer = null;
  #sessions = new Map();       // targetId -> { sessionId, title, scriptId, lastResult }
  #sessionToTarget = new Map(); // sessionId -> targetId
  #lastError = '';

  constructor(initialPrefs) {
    this.#prefs = initialPrefs;
  }

  getPrefs() { return { ...this.#prefs }; }

  setPrefs(next) {
    this.#prefs = saveSettings({ ...this.#prefs, ...next });
    void this.reapplyAll();
    return this.getPrefs();
  }

  getResolvedMode() {
    if (this.#prefs.mode === 'dark' || this.#prefs.mode === 'light') return this.#prefs.mode;
    for (const entry of this.#sessions.values()) {
      if (entry.lastResult?.mode === 'dark' || entry.lastResult?.mode === 'light') {
        return entry.lastResult.mode;
      }
    }
    return 'dark';
  }

  toggleMode() {
    const next = this.getResolvedMode() === 'light' ? 'dark' : 'light';
    return this.setPrefs({ mode: next });
  }

  getStatus() {
    const windows = [];
    for (const entry of this.#sessions.values()) {
      windows.push({
        title: entry.title,
        applied: Boolean(entry.lastResult?.applied),
        mode: entry.lastResult?.mode || null,
        contrast: entry.lastResult?.contrast || null,
        frameCount: entry.lastResult?.frameCount ?? 0,
        opaqueIframeAncestors: Array.isArray(entry.lastResult?.opaqueIframeAncestors)
          ? entry.lastResult.opaqueIframeAncestors
          : [],
      });
    }
    return {
      connected: Boolean(this.#cdp && !this.#cdp.closed),
      cdpPort: this.#cdpPort,
      resolvedMode: this.getResolvedMode(),
      windowCount: windows.length,
      appliedCount: windows.filter((w) => w.applied).length,
      windows,
      lastError: this.#lastError,
      cssBytes: fs.existsSync(CSS_PATH) ? fs.statSync(CSS_PATH).size : 0,
      version: readManifest().version || '1.0.0',
      prefs: this.getPrefs(),
    };
  }

  start() {
    this.#stopping = false;
    void this.#connectLoop();
  }

  async stop({ removeStyles = true } = {}) {
    this.#stopping = true;
    if (this.#reconnectTimer) {
      clearTimeout(this.#reconnectTimer);
      this.#reconnectTimer = null;
    }
    if (removeStyles && this.#cdp && !this.#cdp.closed) {
      const rm = buildRemoveScript();
      for (const entry of this.#sessions.values()) {
        if (!entry.sessionId || entry.sessionId === 'attaching') continue;
        try {
          if (entry.scriptId) {
            await this.#cdp.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: entry.scriptId }, entry.sessionId);
          }
          await this.#cdp.send('Runtime.evaluate', { expression: rm, returnByValue: true, awaitPromise: false }, entry.sessionId);
        } catch { /* ignore */ }
      }
    }
    this.#sessions.clear();
    this.#sessionToTarget.clear();
    this.#cdp?.close();
    this.#cdp = null;
  }

  #buildCurrentScript() {
    const css = fs.existsSync(CSS_PATH) ? fs.readFileSync(CSS_PATH, 'utf8') : '';
    return buildInjectScript(css, this.#prefs);
  }

  async reapplyAll() {
    if (!this.#cdp || this.#cdp.closed) return { applied: 0 };
    const script = this.#buildCurrentScript();
    let count = 0;
    // Also discover any newly opened targets we missed
    try {
      const { targetInfos = [] } = await this.#cdp.send('Target.getTargets');
      for (const t of targetInfos) {
        if (isTrustedHubTarget(t) && !this.#sessions.has(t.targetId)) {
          await this.#attachTarget(t);
        }
      }
    } catch { /* ignore */ }

    for (const entry of this.#sessions.values()) {
      if (!entry.sessionId || entry.sessionId === 'attaching') continue;
      try {
        if (entry.scriptId) {
          await this.#cdp.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: entry.scriptId }, entry.sessionId).catch(() => {});
        }
        const added = await this.#cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: script }, entry.sessionId);
        entry.scriptId = added?.identifier || null;
        const res = await this.#cdp.send('Runtime.evaluate', { expression: script, returnByValue: true, awaitPromise: false }, entry.sessionId);
        entry.lastResult = res?.result?.value ?? null;
        if (entry.lastResult?.applied || entry.lastResult?.removed) count += 1;
      } catch { /* target closed */ }
    }
    if (this.#prefs.enabled) {
      void this.#syncLinkedIframes(this.getResolvedMode());
    }
    return { applied: count };
  }

  async #syncLinkedIframes(theme, onlyTargetId = null) {
    if (!this.#cdp || this.#cdp.closed || (theme !== 'dark' && theme !== 'light')) return;
    try {
      const { targetInfos = [] } = await this.#cdp.send('Target.getTargets');
      const expr = `(() => {
        if (document.title === 'Codex Monitor' || document.getElementById('chat-pane') || document.getElementById('ad-astra-panel-root')) {
          window.postMessage({ type: 'ad-astra-theme', theme: ${JSON.stringify(theme)} }, '*');
          return true;
        }
        return false;
      })();`;
      for (const t of targetInfos) {
        if (t.type !== 'iframe') continue;
        if (onlyTargetId && t.targetId !== onlyTargetId) continue;
        let sid = null;
        try {
          const attached = await this.#cdp.send('Target.attachToTarget', { targetId: t.targetId, flatten: true }, undefined, 2000);
          sid = attached?.sessionId || null;
          if (sid) {
            await this.#cdp.send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: false }, sid, 2000);
          }
        } catch { /* ignore inaccessible iframe */ } finally {
          if (sid) {
            await this.#cdp.send('Target.detachFromTarget', { sessionId: sid }, undefined, 1500).catch(() => {});
          }
        }
      }
    } catch { /* ignore */ }
  }

  async #evaluateSession(entry, retryLeft = 2) {
    if (!this.#cdp || this.#cdp.closed || !entry.sessionId || entry.sessionId === 'attaching') return;
    try {
      const script = this.#buildCurrentScript();
      const res = await this.#cdp.send('Runtime.evaluate', { expression: script, returnByValue: true, awaitPromise: false }, entry.sessionId);
      const v = res?.result?.value ?? null;
      entry.lastResult = v;
      if (v?.skipped === 'not-hub' && retryLeft > 0) {
        setTimeout(() => { void this.#evaluateSession(entry, retryLeft - 1); }, retryLeft === 2 ? 900 : 2200);
      }
    } catch { /* ignore */ }
  }

  async #attachTarget(targetInfo) {
    if (!this.#cdp || this.#cdp.closed || !isTrustedHubTarget(targetInfo)) return;
    const existing = this.#sessions.get(targetInfo.targetId);
    if (existing) {
      existing.title = targetInfo.title || existing.title;
      return;
    }
    const entry = { sessionId: 'attaching', title: targetInfo.title || 'Antigravity', scriptId: null, lastResult: null };
    this.#sessions.set(targetInfo.targetId, entry);
    try {
      const { sessionId } = await this.#cdp.send('Target.attachToTarget', { targetId: targetInfo.targetId, flatten: true });
      entry.sessionId = sessionId;
      this.#sessionToTarget.set(sessionId, targetInfo.targetId);
      await this.#cdp.send('Page.enable', {}, sessionId);
      await this.#cdp.send('Runtime.enable', {}, sessionId).catch(() => {});
      await this.#cdp.send('Runtime.addBinding', { name: '__adAstraSetMode' }, sessionId).catch(() => {});
      const script = this.#buildCurrentScript();
      const added = await this.#cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: script }, sessionId);
      entry.scriptId = added?.identifier || null;
      await this.#evaluateSession(entry, 2);
      if (entry.lastResult?.applied) {
        log(`Attached static CSS to "${entry.title}" (mode=${entry.lastResult.mode}, contrast=${entry.lastResult.contrast})`);
        void this.#syncLinkedIframes(entry.lastResult.mode || this.getResolvedMode());
      }
    } catch {
      this.#sessions.delete(targetInfo.targetId);
    }
  }

  async #connectLoop() {
    if (this.#stopping) return;
    try {
      const info = resolveDevToolsWsUrl();
      if (!info) {
        this.#lastError = '未检测到 DevToolsActivePort（请确保快捷方式带 --remote-debugging-port=0）';
        this.#scheduleReconnect(4000);
        return;
      }
      const cdp = await MiniCdp.connect(info.wsUrl);
      this.#cdp = cdp;
      this.#cdpPort = info.port;
      this.#lastError = '';
      this.#sessions.clear();
      this.#sessionToTarget.clear();

      await cdp.send('Target.setDiscoverTargets', { discover: true });
      cdp.onEvent((msg) => {
        if (msg.method === 'Target.targetCreated' || msg.method === 'Target.targetInfoChanged') {
          const info = msg.params?.targetInfo;
          if (info?.type === 'iframe' && this.#prefs.enabled) {
            const tid = info.targetId;
            setTimeout(() => { void this.#syncLinkedIframes(this.getResolvedMode(), tid); }, 450);
          } else {
            void this.#attachTarget(info);
          }
        } else if (msg.method === 'Target.targetDestroyed') {
          const entry = this.#sessions.get(msg.params?.targetId);
          if (entry?.sessionId) this.#sessionToTarget.delete(entry.sessionId);
          this.#sessions.delete(msg.params?.targetId);
        } else if (msg.method === 'Runtime.bindingCalled' && msg.params?.name === '__adAstraSetMode') {
          const payload = String(msg.params?.payload || '').trim();
          if (payload === 'toggle') this.toggleMode();
          else if (payload === 'dark' || payload === 'light') this.setPrefs({ mode: payload });
        } else if (
          (msg.method === 'Page.domContentLoaded' || msg.method === 'Page.loadEventFired') &&
          msg.sessionId
        ) {
          const tid = this.#sessionToTarget.get(msg.sessionId);
          const entry = tid ? this.#sessions.get(tid) : null;
          if (entry) void this.#evaluateSession(entry, 1);
        }
      });

      const { targetInfos = [] } = await cdp.send('Target.getTargets');
      for (const t of targetInfos) {
        await this.#attachTarget(t);
      }
      log(`Watching Antigravity CDP on 127.0.0.1:${info.port} (${this.#sessions.size} window(s))`);

      cdp.onClose(() => {
        this.#cdp = null;
        this.#cdpPort = null;
        this.#sessions.clear();
        this.#sessionToTarget.clear();
        if (!this.#stopping) this.#scheduleReconnect(3000);
      });
    } catch (err) {
      this.#lastError = err instanceof Error ? err.message : String(err);
      this.#scheduleReconnect(4000);
    }
  }

  #scheduleReconnect(ms) {
    if (this.#stopping || this.#reconnectTimer) return;
    this.#reconnectTimer = setTimeout(() => {
      this.#reconnectTimer = null;
      void this.#connectLoop();
    }, ms);
    this.#reconnectTimer.unref?.();
  }
}

// ---------------------------------------------------------------------------
// Zero-dependency HTTPS fetcher with optional HTTP proxy (CONNECT tunnel)
// ---------------------------------------------------------------------------

function fetchText(urlStr, proxyUrl = '', timeoutMs = 15000) {
  return new Promise((resolve, reject) => {
    const target = new URL(urlStr);
    const onResponse = (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        res.resume();
        fetchText(new URL(res.headers.location, urlStr).href, proxyUrl, timeoutMs).then(resolve, reject);
        return;
      }
      if (res.statusCode !== 200) {
        res.resume();
        reject(new Error(`HTTP ${res.statusCode} fetching ${target.pathname}`));
        return;
      }
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
      res.on('error', reject);
    };

    if (proxyUrl && /^https?:\/\//i.test(proxyUrl)) {
      const proxy = new URL(proxyUrl);
      const port = Number(target.port) || 443;
      const connectReq = http.request({
        host: proxy.hostname,
        port: Number(proxy.port) || 80,
        method: 'CONNECT',
        path: `${target.hostname}:${port}`,
        timeout: timeoutMs,
      });
      connectReq.on('connect', (res, socket) => {
        if (res.statusCode !== 200) {
          socket.destroy();
          reject(new Error(`代理 CONNECT 失败: HTTP ${res.statusCode}`));
          return;
        }
        const tlsSocket = tls.connect({ socket, servername: target.hostname });
        const req = https.request(
          {
            agent: false,
            host: target.hostname,
            port,
            path: target.pathname + target.search,
            method: 'GET',
            headers: {
              Host: target.host,
              'User-Agent': 'ad-astra-static-sidecar/1.0',
              'Cache-Control': 'no-cache',
            },
            createConnection: () => tlsSocket,
            timeout: timeoutMs,
          },
          onResponse
        );
        req.on('timeout', () => req.destroy(new Error('通过代理下载超时')));
        req.on('error', reject);
        req.end();
      });
      connectReq.on('timeout', () => connectReq.destroy(new Error('连接本地代理超时')));
      connectReq.on('error', (err) => reject(new Error(`无法连接代理 ${proxyUrl}: ${err.message}`)));
      connectReq.end();
      return;
    }

    const req = https.get(
      urlStr,
      {
        headers: {
          'User-Agent': 'ad-astra-static-sidecar/1.0',
          'Cache-Control': 'no-cache',
        },
        timeout: timeoutMs,
      },
      onResponse
    );
    req.on('timeout', () => req.destroy(new Error('直连 GitHub 超时（可尝试填写本地代理如 http://127.0.0.1:7897）')));
    req.on('error', reject);
  });
}

function writeAtomic(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const tmp = `${filePath}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, content, 'utf8');
  fs.renameSync(tmp, filePath);
}

async function performGitHubUpdate(controller, proxyUrl) {
  const updated = [];
  let restartRequired = false;
  for (const item of UPDATABLE_FILES) {
    const url = `${GITHUB_RAW_BASE}/${item.remote}?t=${Date.now()}`;
    const nextContent = await fetchText(url, proxyUrl);
    if (!nextContent || nextContent.length < 16) {
      throw new Error(`下载内容异常: ${item.remote}`);
    }
    const prevContent = fs.existsSync(item.local) ? fs.readFileSync(item.local, 'utf8') : '';
    if (nextContent !== prevContent) {
      writeAtomic(item.local, nextContent);
      updated.push(item.remote);
      if (!item.hotCss) restartRequired = true;
    }
  }
  await controller.reapplyAll();
  return {
    ok: true,
    source: 'github',
    updatedCount: updated.length,
    updatedFiles: updated,
    restartRequired,
    version: readManifest().version || '1.0.0',
    message: updated.length === 0
      ? '已是最新版本，已重新刷新所有窗口样式。'
      : restartRequired
        ? `已更新 ${updated.length} 个文件（含后端/面板），CSS 已热生效；点击下方「重启插件服务」或开关插件即可加载新版面板。`
        : `已热更新样式文件并刷新全部窗口，无需重启插件！`,
  };
}

async function performLocalRepoSync(controller, localRepoDir, proxyUrl, runGitPull) {
  if (!localRepoDir || !fs.existsSync(localRepoDir)) {
    throw new Error(`本地仓库目录不存在: ${localRepoDir}`);
  }
  let gitOutput = '';
  if (runGitPull) {
    const gitArgs = [];
    if (proxyUrl) {
      gitArgs.push('-c', `http.proxy=${proxyUrl}`, '-c', `https.proxy=${proxyUrl}`);
    }
    gitArgs.push('pull', '--ff-only', 'origin', 'native-theme');
    const { stdout, stderr } = await execFileAsync('git', gitArgs, {
      cwd: localRepoDir,
      timeout: 25000,
      windowsHide: true,
    });
    gitOutput = (stdout || stderr || '').trim();
  }

  const srcRoot = path.join(localRepoDir, 'static-css-companion', 'plugin');
  if (!fs.existsSync(srcRoot)) {
    throw new Error(`本地仓库缺少 static-css-companion/plugin，请确认分支已切至 native-theme`);
  }

  const updated = [];
  let restartRequired = false;
  for (const item of UPDATABLE_FILES) {
    const srcPath = path.join(srcRoot, ...item.remote.split('/'));
    if (!fs.existsSync(srcPath)) continue;
    const nextContent = fs.readFileSync(srcPath, 'utf8');
    const prevContent = fs.existsSync(item.local) ? fs.readFileSync(item.local, 'utf8') : '';
    if (nextContent !== prevContent) {
      writeAtomic(item.local, nextContent);
      updated.push(item.remote);
      if (!item.hotCss) restartRequired = true;
    }
  }
  await controller.reapplyAll();
  return {
    ok: true,
    source: 'local',
    gitOutput,
    updatedCount: updated.length,
    updatedFiles: updated,
    restartRequired,
    version: readManifest().version || '1.0.0',
    message: updated.length === 0
      ? '本地仓库与插件已是最新，已刷新全部窗口。'
      : restartRequired
        ? `已同步 ${updated.length} 个文件，CSS 已热生效；点击「重启插件服务」或开关插件加载新版面板。`
        : `已同步最新样式并热刷全部窗口！`,
  };
}

// ---------------------------------------------------------------------------
// Language-server liveness watchdog (never leave orphan Node processes)
// ---------------------------------------------------------------------------

function startLsWatchdog(onDead) {
  const lsAddr = process.env.ANTIGRAVITY_LS_ADDRESS?.trim();
  if (!lsAddr) return () => {};
  let misses = 0;
  const timer = setInterval(() => {
    const req = http.get(`http://${lsAddr}/healthz`, { timeout: 3000 }, (res) => {
      res.resume();
      misses = 0;
    });
    req.on('error', () => {
      misses += 1;
      if (misses >= 3) onDead('language server exited');
    });
    req.on('timeout', () => {
      req.destroy();
      misses += 1;
      if (misses >= 3) onDead('language server timeout');
    });
  }, 15000);
  timer.unref?.();
  return () => clearInterval(timer);
}

// ---------------------------------------------------------------------------
// Boot sidecar + optional SidecarApp Web UI
// ---------------------------------------------------------------------------

async function main() {
  const controller = new StaticCssController(loadSettings());
  controller.start();

  let app = null;
  let stopping = false;

  const shutdown = async (reason, { removeStyles = true } = {}) => {
    if (stopping) return;
    stopping = true;
    log(`Stopping sidecar (${reason}, removeStyles=${removeStyles})`);
    stopWatchdog();
    try { await app?.close?.(); } catch { /* ignore */ }
    try { await controller.stop({ removeStyles }); } catch { /* ignore */ }
    process.exit(0);
  };

  const stopWatchdog = startLsWatchdog((reason) => {
    void shutdown(reason, { removeStyles: false });
  });

  process.once('SIGTERM', () => void shutdown('SIGTERM', { removeStyles: true }));
  process.once('SIGINT', () => void shutdown('SIGINT', { removeStyles: true }));

  if (process.env.ANTIGRAVITY_SIDECAR_WEB_PORT && process.env.ANTIGRAVITY_SIDECAR_UI_TOKEN?.trim()) {
    try {
      const { SidecarApp } = await import('sidecar_sdk');
      app = new SidecarApp();

      app.page('/', () => fs.readFileSync(PANEL_PATH, 'utf8'));

      app.api('/api/status', () => controller.getStatus(), 'GET');
      app.api('/api/status', () => controller.getStatus(), 'POST');

      app.api('/api/settings', (data) => {
        const prefs = controller.setPrefs(data);
        return { ok: true, prefs, status: controller.getStatus() };
      }, 'POST');

      app.api('/api/refresh', async () => {
        const res = await controller.reapplyAll();
        return { ok: true, ...res, status: controller.getStatus() };
      }, 'POST');

      app.api('/api/update', async (data) => {
        const prefs = controller.getPrefs();
        const proxyUrl = typeof data?.proxyUrl === 'string' ? data.proxyUrl.trim() : prefs.proxyUrl;
        const localRepoDir = typeof data?.localRepoDir === 'string' ? data.localRepoDir.trim() : prefs.localRepoDir;
        if (proxyUrl !== prefs.proxyUrl || localRepoDir !== prefs.localRepoDir) {
          controller.setPrefs({ proxyUrl, localRepoDir });
        }
        if (data?.source === 'local') {
          return await performLocalRepoSync(controller, localRepoDir, proxyUrl, Boolean(data?.gitPull));
        }
        return await performGitHubUpdate(controller, proxyUrl);
      }, 'POST');

      app.api('/api/restart', () => {
        // Exit cleanly without removing styles; Antigravity restart_policy="always" relaunches new code immediately.
        setTimeout(() => void shutdown('user-requested-restart', { removeStyles: false }), 150);
        return { ok: true, restarting: true };
      }, 'POST');

      await app.run();
      log(`Sidecar UI ready on port ${process.env.ANTIGRAVITY_SIDECAR_WEB_PORT}`);
    } catch (err) {
      log(`Sidecar Web UI unavailable (${err instanceof Error ? err.message : String(err)}); CDP watcher remains active.`);
    }
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  void main();
}
