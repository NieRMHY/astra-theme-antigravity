#!/usr/bin/env node
/**
 * Ad Astra // LONE TRAIL — Standalone Pure Static CSS Theme (Scheme C)
 *
 * Attaches to Antigravity Desktop via its existing local DevTools port
 * (`--remote-debugging-port=0`, shared safely with agy-capsule) and injects
 * ONLY a single static <style id="ad-astra-static-css"> into every Antigravity
 * Hub window (both local `This computer` and `SSH` windows).
 *
 * Guarantees:
 *   - NEVER touches app.asar, language_server, or any Antigravity installation file.
 *   - Injects ZERO runtime JS, ZERO MutationObserver, ZERO timers, ZERO Canvas.
 *   - Auto-detects host Dark/Light polarity and Strong/High-Contrast mode cleanly
 *     so <html>, backdrop, sidebar, and cards never split into half-light/half-dark.
 *   - `watch` mode automatically styles ALL currently open + newly opened + reloaded
 *     local & SSH windows with a single-instance PID lock.
 *
 * Usage:
 *   node astra-static-css.mjs apply   [--phase orbital|survey|crt] [--mode auto|dark|light] [--contrast auto|normal|strong] [--row slate-rail|amber-glass|minimal-teal]
 *   node astra-static-css.mjs watch   [--phase orbital|survey|crt] [--mode auto|dark|light] [--contrast auto|normal|strong] [--row slate-rail|amber-glass|minimal-teal]
 *   node astra-static-css.mjs remove
 *   node astra-static-css.mjs status
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const CSS_PATH = path.join(SCRIPT_DIR, 'ad-astra-static.css');
const PID_FILE = path.join(os.tmpdir(), 'ad-astra-static-css-watch.pid');
const STYLE_ID = 'ad-astra-static-css';
const VALID_PHASES = new Set(['orbital', 'survey', 'crt']);
const VALID_MODES = new Set(['auto', 'dark', 'light']);
const VALID_CONTRASTS = new Set(['auto', 'normal', 'strong']);
const VALID_ROWS = new Set(['slate-rail', 'amber-glass', 'minimal-teal']);
const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);
const DENIED_PATH_RX = /^\/(?:viewer|preview|sandbox|stream|api|assets|static|files|devtools|__devtools__|node_modules)(?:\/|$)/i;
const DEVTOOLS_PATH_RX = /^\/devtools\/browser\/[A-Za-z0-9._-]{8,}$/;

function log(level, msg) {
  const ts = new Date().toISOString().slice(11, 19);
  const out = level === 'error' || level === 'warn' ? process.stderr : process.stdout;
  out.write(`[astra-css ${ts}] ${msg}\n`);
}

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

export function resolveDevToolsWsUrl(portFileOverride) {
  const candidates = portFileOverride ? [portFileOverride] : defaultPortFileCandidates();
  for (const filePath of candidates) {
    try {
      const stat = fs.lstatSync(filePath);
      if (stat.isSymbolicLink() || !stat.isFile() || stat.size === 0 || stat.size > 512) continue;
      const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/).filter(Boolean);
      if (lines.length < 2) continue;
      const port = Number(lines[0].trim());
      const browserPath = lines[1].trim();
      if (!Number.isInteger(port) || port <= 0 || port > 65535) continue;
      if (!DEVTOOLS_PATH_RX.test(browserPath)) continue;
      return { wsUrl: `ws://127.0.0.1:${port}${browserPath}`, portFile: filePath, port };
    } catch {
      // Try next candidate
    }
  }
  throw new Error(
    `未找到有效的 Antigravity DevToolsActivePort（已检查: ${candidates.join(', ')}）。\n` +
    '请确认 Antigravity 正在运行且启动快捷方式带有 --remote-debugging-port=0 --remote-debugging-address=127.0.0.1。'
  );
}

export function isTrustedHubTarget(target) {
  if (!target || target.type !== 'page') return false;
  let u;
  try {
    u = new URL(target.url);
  } catch {
    return false;
  }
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
      try {
        msg = JSON.parse(text);
      } catch {
        return;
      }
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
        entry.reject(new Error('CDP connection closed'));
      }
      this.#pending.clear();
      for (const fn of this.#closeHandlers) fn();
    });
  }

  static async connect(wsUrl, timeoutMs = 6000) {
    if (typeof globalThis.WebSocket !== 'function') {
      throw new Error('当前 Node.js 缺少原生 WebSocket，请使用 Node 22 或更高版本。');
    }
    const ws = new globalThis.WebSocket(wsUrl);
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        try { ws.close(); } catch { /* ignore */ }
        reject(new Error(`连接 DevTools 超时 (${wsUrl})`));
      }, timeoutMs);
      ws.addEventListener('open', () => { clearTimeout(timer); resolve(); }, { once: true });
      ws.addEventListener('error', () => { clearTimeout(timer); reject(new Error(`无法连接 DevTools (${wsUrl})，请确认 Antigravity 正在运行`)); }, { once: true });
    });
    return new MiniCdp(ws);
  }

  get closed() { return this.#closed; }

  onEvent(fn) {
    this.#events.add(fn);
    return () => this.#events.delete(fn);
  }

  onClose(fn) {
    this.#closeHandlers.add(fn);
    return () => this.#closeHandlers.delete(fn);
  }

  send(method, params = {}, sessionId, timeoutMs = 6000) {
    if (this.#closed) return Promise.reject(new Error('CDP connection is closed'));
    const id = this.#id++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.#pending.delete(id);
        reject(new Error(`CDP call timed out: ${method}`));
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

export function buildApplyScript(cssText, phase, mode, activeRow = 'slate-rail', contrast = 'auto') {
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

    let resolvedMode = ${JSON.stringify(mode)};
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
      if (hasDarkClass) {
        resolvedMode = 'dark';
      } else if (hasLightClass) {
        resolvedMode = 'light';
      } else {
        const probe = document.querySelector('div[role="navigation"]') || document.body || root;
        const bg = probe && typeof getComputedStyle === 'function' ? getComputedStyle(probe).backgroundColor : '';
        const nums = bg ? bg.match(/[\\d.]+/g) : null;
        if (nums && nums.length >= 3 && (nums.length < 4 || Number(nums[3]) >= 0.4)) {
          const lum = (0.2126 * Number(nums[0]) + 0.7152 * Number(nums[1]) + 0.0722 * Number(nums[2])) / 255;
          resolvedMode = lum < 0.5 ? 'dark' : 'light';
        } else if (typeof matchMedia === 'function') {
          resolvedMode = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
        } else {
          resolvedMode = 'dark';
        }
      }
    }

    let resolvedContrast = ${JSON.stringify(contrast)};
    if (resolvedContrast === 'auto') {
      const hasStrongMarker = Boolean(
        root.getAttribute('data-contrast') === 'strong' ||
        document.body?.getAttribute('data-contrast') === 'strong' ||
        root.classList.contains('contrast-strong') ||
        root.classList.contains('high-contrast') ||
        document.body?.classList.contains('contrast-strong') ||
        document.body?.classList.contains('high-contrast') ||
        document.querySelector('[data-contrast="strong"], .contrast-strong, .high-contrast') ||
        (typeof matchMedia === 'function' && matchMedia('(prefers-contrast: more)').matches)
      );
      resolvedContrast = hasStrongMarker ? 'strong' : 'normal';
    }

    root.setAttribute('data-astra-static-phase', ${JSON.stringify(phase)});
    root.setAttribute('data-astra-static-mode', resolvedMode);
    root.setAttribute('data-astra-active-row', ${JSON.stringify(activeRow)});
    if (resolvedContrast === 'strong') {
      root.setAttribute('data-astra-contrast', 'strong');
    } else {
      root.removeAttribute('data-astra-contrast');
    }

    let el = existing;
    if (!el) {
      el = document.createElement('style');
      el.id = ${JSON.stringify(STYLE_ID)};
      (document.head || root).appendChild(el);
    }
    el.disabled = false;
    el.textContent = ${JSON.stringify(cleanCss)};
    return {
      applied: true,
      bytes: el.textContent.length,
      phase: ${JSON.stringify(phase)},
      mode: resolvedMode,
      contrast: resolvedContrast,
      row: ${JSON.stringify(activeRow)},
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
  const root = document.documentElement;
  root?.removeAttribute('data-astra-static-phase');
  root?.removeAttribute('data-astra-static-mode');
  root?.removeAttribute('data-astra-active-row');
  root?.removeAttribute('data-astra-contrast');
  return { removed };
})();`;
}

export function buildStatusScript() {
  return `(() => {
  const el = document.getElementById(${JSON.stringify(STYLE_ID)});
  const root = document.documentElement;
  return {
    active: Boolean(el),
    bytes: el ? el.textContent.length : 0,
    phase: root?.getAttribute('data-astra-static-phase') || null,
    mode: root?.getAttribute('data-astra-static-mode') || 'dark',
    contrast: root?.getAttribute('data-astra-contrast') || 'normal',
    row: root?.getAttribute('data-astra-active-row') || 'slate-rail',
    title: document.title,
  };
})();`;
}

function replacePreviousWatcher() {
  try {
    const prev = Number(fs.readFileSync(PID_FILE, 'utf8').trim());
    if (Number.isInteger(prev) && prev > 0 && prev !== process.pid) {
      try { process.kill(prev, 'SIGTERM'); } catch { /* already gone */ }
    }
  } catch { /* no previous pid */ }
  try { fs.writeFileSync(PID_FILE, String(process.pid), 'utf8'); } catch { /* ignore */ }
}

function clearWatcherPid() {
  try {
    const cur = Number(fs.readFileSync(PID_FILE, 'utf8').trim());
    if (cur === process.pid) fs.unlinkSync(PID_FILE);
  } catch { /* ignore */ }
}

async function evalOnTarget(cdp, targetId, expression, registerOnNewDocument = false) {
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
  try {
    if (registerOnNewDocument) {
      await cdp.send('Page.enable', {}, sessionId);
      await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: expression }, sessionId);
    }
    const res = await cdp.send(
      'Runtime.evaluate',
      { expression, returnByValue: true, awaitPromise: false },
      sessionId
    );
    return { sessionId, value: res?.result?.value ?? null };
  } finally {
    if (!registerOnNewDocument) {
      try { await cdp.send('Target.detachFromTarget', { sessionId }); } catch { /* ignore */ }
    }
  }
}

function parseArgs(argv) {
  const opts = {
    action: 'apply',
    phase: 'orbital',
    mode: 'auto',
    contrast: 'auto',
    row: 'slate-rail',
    portFile: null,
  };
  const positional = [];
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--phase' && argv[i + 1]) { opts.phase = argv[++i]; continue; }
    if (a === '--mode' && argv[i + 1]) { opts.mode = argv[++i]; continue; }
    if (a === '--contrast' && argv[i + 1]) { opts.contrast = argv[++i]; continue; }
    if (a === '--row' && argv[i + 1]) { opts.row = argv[++i]; continue; }
    if (a === '--port-file' && argv[i + 1]) { opts.portFile = argv[++i]; continue; }
    if (a === '-h' || a === '--help') { opts.action = 'help'; continue; }
    positional.push(a);
  }
  if (positional[0]) opts.action = positional[0];
  if (!VALID_PHASES.has(opts.phase)) {
    throw new Error(`无效 --phase=${opts.phase}，可选: orbital | survey | crt`);
  }
  if (!VALID_MODES.has(opts.mode)) {
    throw new Error(`无效 --mode=${opts.mode}，可选: auto | dark | light`);
  }
  if (!VALID_CONTRASTS.has(opts.contrast)) {
    throw new Error(`无效 --contrast=${opts.contrast}，可选: auto | normal | strong`);
  }
  if (!VALID_ROWS.has(opts.row)) {
    throw new Error(`无效 --row=${opts.row}，可选: slate-rail | amber-glass | minimal-teal`);
  }
  return opts;
}

async function runOnce(opts) {
  const { wsUrl, port } = resolveDevToolsWsUrl(opts.portFile);
  const cdp = await MiniCdp.connect(wsUrl);
  try {
    const { targetInfos = [] } = await cdp.send('Target.getTargets');
    const targets = targetInfos.filter(isTrustedHubTarget);
    if (targets.length === 0) {
      log('warn', `已连接 CDP (127.0.0.1:${port})，但未发现 Antigravity Hub 页面窗口。`);
      return;
    }

    const cssText = opts.action === 'apply' ? fs.readFileSync(CSS_PATH, 'utf8') : '';
    const script =
      opts.action === 'apply'
        ? buildApplyScript(cssText, opts.phase, opts.mode, opts.row, opts.contrast)
        : opts.action === 'remove'
          ? buildRemoveScript()
          : buildStatusScript();

    let hitCount = 0;
    for (const t of targets) {
      const { value } = await evalOnTarget(cdp, t.targetId, script, false);
      if (opts.action === 'apply' && value?.applied) {
        hitCount += 1;
        log('info', `已注入窗口「${t.title}」(${value.bytes} bytes, phase=${value.phase}, mode=${value.mode}, contrast=${value.contrast}, row=${value.row})`);
      } else if (opts.action === 'remove') {
        hitCount += value?.removed ? 1 : 0;
        log('info', `窗口「${t.title}」: ${value?.removed ? '已移除静态主题' : '未注入，无需移除'}`);
      } else if (opts.action === 'status') {
        log('info', `窗口「${t.title}」: active=${Boolean(value?.active)}, mode=${value?.mode ?? '-'}, contrast=${value?.contrast ?? 'normal'}, row=${value?.row ?? 'slate-rail'}`);
      }
    }

    if (opts.action === 'apply') {
      log('info', `完成：共注入 ${hitCount}/${targets.length} 个当前已打开窗口（如需后续新开/SSH/重载窗口自动生效，请运行 watch 模式）。`);
    }
  } finally {
    cdp.close();
  }
}

async function runWatch(opts) {
  replacePreviousWatcher();
  const cssText = fs.readFileSync(CSS_PATH, 'utf8');
  const script = buildApplyScript(cssText, opts.phase, opts.mode, opts.row, opts.contrast);
  let stopping = false;
  let currentCdp = null;

  const stop = () => {
    stopping = true;
    currentCdp?.close();
    clearWatcherPid();
    log('info', '收到退出信号，停止监听。');
    process.exit(0);
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);

  while (!stopping) {
    try {
      const { wsUrl, port } = resolveDevToolsWsUrl(opts.portFile);
      const cdp = await MiniCdp.connect(wsUrl);
      currentCdp = cdp;
      const sessionsByTarget = new Map();
      const targetMetaBySession = new Map();

      const evaluateSession = async (sessionId, title, retryLeft = 2) => {
        if (cdp.closed) return;
        try {
          const res = await cdp.send(
            'Runtime.evaluate',
            { expression: script, returnByValue: true, awaitPromise: false },
            sessionId
          );
          const v = res?.result?.value;
          if (v?.applied) {
            log('info', `[watch] 已挂载到「${title || 'Antigravity'}」(mode=${v.mode}, contrast=${v.contrast}, row=${v.row})`);
          } else if (v?.skipped === 'not-hub' && retryLeft > 0) {
            setTimeout(() => { void evaluateSession(sessionId, title, retryLeft - 1); }, retryLeft === 2 ? 900 : 2200);
          }
        } catch {
          // Session closed or navigating
        }
      };

      const attachTarget = async (targetInfo) => {
        if (!isTrustedHubTarget(targetInfo)) return;
        const existingSid = sessionsByTarget.get(targetInfo.targetId);
        if (existingSid) {
          targetMetaBySession.set(existingSid, targetInfo.title || 'Antigravity');
          return;
        }
        sessionsByTarget.set(targetInfo.targetId, 'attaching');
        try {
          const { sessionId, value } = await evalOnTarget(cdp, targetInfo.targetId, script, true);
          sessionsByTarget.set(targetInfo.targetId, sessionId);
          targetMetaBySession.set(sessionId, targetInfo.title || 'Antigravity');
          if (value?.applied) {
            log('info', `[watch] 已挂载到「${targetInfo.title || 'Antigravity'}」(mode=${value.mode}, contrast=${value.contrast}, row=${value.row})`);
          } else if (value?.skipped === 'not-hub') {
            setTimeout(() => { void evaluateSession(sessionId, targetInfo.title, 2); }, 900);
          }
        } catch {
          sessionsByTarget.delete(targetInfo.targetId);
        }
      };

      await cdp.send('Target.setDiscoverTargets', { discover: true });
      cdp.onEvent((msg) => {
        if (msg.method === 'Target.targetCreated' || msg.method === 'Target.targetInfoChanged') {
          void attachTarget(msg.params?.targetInfo);
        } else if (msg.method === 'Target.targetDestroyed') {
          const sid = sessionsByTarget.get(msg.params?.targetId);
          if (sid) targetMetaBySession.delete(sid);
          sessionsByTarget.delete(msg.params?.targetId);
        } else if (
          (msg.method === 'Page.domContentLoaded' || msg.method === 'Page.loadEventFired') &&
          msg.sessionId &&
          targetMetaBySession.has(msg.sessionId)
        ) {
          void evaluateSession(msg.sessionId, targetMetaBySession.get(msg.sessionId), 1);
        }
      });

      const { targetInfos = [] } = await cdp.send('Target.getTargets');
      for (const t of targetInfos) {
        await attachTarget(t);
      }
      log('info', `[watch] 正在守护 Antigravity (127.0.0.1:${port})，所有已开/新开/SSH/重载窗口均会自动挂载静态 CSS。`);

      await new Promise((resolve) => cdp.onClose(resolve));
      currentCdp = null;
      if (!stopping) {
        log('warn', '[watch] Antigravity 已关闭或重启，3 秒后尝试重连...');
      }
    } catch (err) {
      if (!stopping) {
        log('warn', `[watch] 等待 Antigravity CDP 就绪 (${err.message.split('\n')[0]})，3 秒后重试...`);
      }
    }
    if (!stopping) {
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  try {
    const opts = parseArgs(process.argv.slice(2));
    if (opts.action === 'help') {
      console.log(
        'Ad Astra Standalone Static CSS Theme (Zero-ASAR, Zero-JS, Zero-Animation)\n\n' +
        'Usage:\n' +
        '  node astra-static-css.mjs apply   [--phase orbital|survey|crt] [--mode auto|dark|light] [--contrast auto|normal|strong] [--row slate-rail|amber-glass|minimal-teal]\n' +
        '  node astra-static-css.mjs watch   [--phase orbital|survey|crt] [--mode auto|dark|light] [--contrast auto|normal|strong] [--row slate-rail|amber-glass|minimal-teal]\n' +
        '  node astra-static-css.mjs remove\n' +
        '  node astra-static-css.mjs status\n'
      );
      process.exit(0);
    }
    if (opts.action === 'watch') {
      await runWatch(opts);
    } else if (opts.action === 'apply' || opts.action === 'remove' || opts.action === 'status') {
      await runOnce(opts);
    } else {
      throw new Error(`未知命令: ${opts.action}（支持 apply | watch | remove | status）`);
    }
  } catch (err) {
    log('error', err instanceof Error ? err.message : String(err));
    process.exit(1);
  }
}
