/* Graphite Translator v3 — Synced with VPNTrinhHg3 (customer.js + KV + Multi-Provider Bridge) */
(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const escHtml = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  /* ===== STORAGE KEYS ===== */
  const LS = {
    CFG: 'gt_models_cfg_v1',
    WORKER_URL: 'gt_worker_url_v1',
    WORKER_TOK: 'gt_worker_tok_v1',
    KEYS: 'gt_provider_keys_v1',
    GH: 'gt_github_sync_v1',
    RAIL: 'gt_rail_collapsed_v1',
    SITE_URL: 'gt_site_url_v1',
    USAGE_PREFIX: 'gt_usage_'
  };

  /* ===== I18N CORE v1 (ĐỒNG BỘ VỚI vpntrinhhg3/src/customer.js) ===== */
  const VI_RE = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/;
  const normWs = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();

  const h53 = (str) => {
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    for (let i = 0, c; i < str.length; i++) {
      c = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ c, 2654435761);
      h2 = Math.imul(h2 ^ c, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
    h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
    h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 4294967296 * (2097151 & h2) + (h1 >>> 0);
  };
  const keyOf = (s) => 't' + h53(s).toString(36);

  const I_ATTRS = ['placeholder', 'title', 'alt', 'aria-label'];
  const I_SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'SELECT', 'OPTION', 'SVG', 'CODE', 'PRE', 'HEAD', 'TEMPLATE', 'IFRAME']);
  const I_INLINE = new Set(['A', 'B', 'I', 'U', 'S', 'EM', 'STRONG', 'SPAN', 'SMALL', 'MARK', 'SUB', 'SUP', 'BR', 'FONT', 'ABBR', 'IMG']);
  const I_VOID = new Set(['BR', 'IMG']);
  const tg = (el) => el.tagName.toUpperCase();
  const skipEl = (el) => I_SKIP.has(tg(el)) || el.getAttribute('translate') === 'no';
  const isInlineOnly = (el) => Array.prototype.every.call(el.children, (c) => !skipEl(c) && I_INLINE.has(tg(c)) && isInlineOnly(c));
  const openTag = (c) => {
    const s = c.cloneNode(false).outerHTML;
    return I_VOID.has(tg(c)) ? s : s.slice(0, s.length - tg(c).length - 3);
  };

  function protectEl(el) {
    const parts = [], raw = [], kind = [], pair = {}, openOf = {};
    let n = 0;
    (function rec(node) {
      for (const c of node.childNodes) {
        if (c.nodeType === 3) parts.push(c.nodeValue);
        else if (c.nodeType === 1) {
          const o = ++n;
          raw[o] = openTag(c);
          parts.push({ id: o });
          if (I_VOID.has(tg(c))) kind[o] = 'v';
          else {
            kind[o] = 'o';
            rec(c);
            const k = ++n;
            raw[k] = '</' + c.tagName.toLowerCase() + '>';
            kind[k] = 'c';
            pair[o] = k;
            openOf[k] = o;
            parts.push({ id: k });
          }
        }
      }
    })(el);

    const lead = [], trail = [], isWs = (p) => typeof p === 'string' && !p.trim();
    for (let ch = true; ch;) {
      ch = false;
      while (parts.length && isWs(parts[0])) parts.shift();
      while (parts.length && isWs(parts[parts.length - 1])) parts.pop();
      const a = parts[0], z = parts[parts.length - 1];
      if (a && typeof a === 'object') {
        if (kind[a.id] === 'v') { lead.push(raw[a.id]); parts.shift(); ch = true; continue; }
        const b = parts[1];
        if (kind[a.id] === 'o' && b && typeof b === 'object' && b.id === pair[a.id]) {
          lead.push(raw[a.id], raw[b.id]); parts.splice(0, 2); ch = true; continue;
        }
        if (kind[a.id] === 'o' && parts.length > 1 && z && typeof z === 'object' && z.id === pair[a.id]) {
          lead.push(raw[a.id]); trail.unshift(raw[z.id]); parts.shift(); parts.pop(); ch = true; continue;
        }
      }
      if (z && typeof z === 'object') {
        if (kind[z.id] === 'v') { trail.unshift(raw[z.id]); parts.pop(); ch = true; continue; }
        const b = parts[parts.length - 2];
        if (kind[z.id] === 'c' && b && typeof b === 'object' && b.id === openOf[z.id]) {
          trail.unshift(raw[b.id], raw[z.id]); parts.splice(parts.length - 2, 2); ch = true; continue;
        }
      }
    }
    if (typeof parts[0] === 'string' && /^\s/.test(parts[0])) lead.push(' ');
    if (typeof parts[parts.length - 1] === 'string' && /\s$/.test(parts[parts.length - 1])) trail.unshift(' ');
    const tags = [];
    let text = '';
    for (const p of parts) {
      if (typeof p === 'string') text += p;
      else { tags.push(raw[p.id]); text += '[[' + tags.length + ']]'; }
    }
    return { text: normWs(text), tags, lead: lead.join(''), trail: trail.join('') };
  }

  function unescJs(s) {
    return s.replace(/\\(u\{([0-9a-fA-F]+)\}|u([0-9a-fA-F]{4})|x([0-9a-fA-F]{2})|\r?\n|[\s\S])/g, (m, a, b, c, d) => {
      if (b) return String.fromCodePoint(parseInt(b, 16));
      if (c) return String.fromCharCode(parseInt(c, 16));
      if (d) return String.fromCharCode(parseInt(d, 16));
      if (/^\r?\n$/.test(a)) return '';
      const map = { n: ' ', t: ' ', r: ' ', b: '', f: '', v: '', 0: '' };
      return a in map ? map[a] : a;
    });
  }

  function extractLiterals(src) {
    const out = [];
    function str(i, q) {
      let j = i + 1, s = '';
      while (j < src.length && src[j] !== q) {
        if (src[j] === '\\') { s += src[j] + src[j + 1]; j += 2; }
        else { if (src[j] === '\n') break; s += src[j++]; }
      }
      return { v: unescJs(s), i: j + 1 };
    }
    function tpl(i) {
      let j = i, v = '', raw = '', k = 0;
      while (j < src.length && src[j] !== '`') {
        if (src[j] === '\\') { raw += src[j] + src[j + 1]; j += 2; }
        else if (src[j] === '$' && src[j + 1] === '{') {
          v += unescJs(raw) + '\uE000' + (k++) + '\uE001';
          raw = '';
          j = code(j + 2, true);
        } else raw += src[j++];
      }
      return { v: v + unescJs(raw), i: j + 1 };
    }
    function code(i, inExpr) {
      let depth = 0, prev = '';
      while (i < src.length) {
        const c = src[i], n = src[i + 1];
        if (c === '/' && n === '/') { const e = src.indexOf('\n', i); i = e < 0 ? src.length : e; continue; }
        if (c === '/' && n === '*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? src.length : e + 2; continue; }
        if (c === '"' || c === "'") { const r = str(i, c); out.push(r.v); i = r.i; prev = '"'; continue; }
        if (c === '`') { const r = tpl(i + 1); out.push(r.v); i = r.i; prev = '"'; continue; }
        if (c === '/') {
          const before = src.slice(Math.max(0, i - 8), i);
          if (prev === '' || /[(,=:\[!&|?{};+\-*%<>~^]/.test(prev) || /(return|typeof|case|else|do|in|of)\s*$/.test(before)) {
            let j = i + 1, cls = false;
            while (j < src.length) {
              const d = src[j];
              if (d === '\\') j += 2;
              else if (d === '\n') break;
              else if (d === '[') { cls = true; j++; }
              else if (d === ']') { cls = false; j++; }
              else if (d === '/' && !cls) { j++; break; }
              else j++;
            }
            while (/[a-z]/i.test(src[j] || '')) j++;
            i = j; prev = ')'; continue;
          }
          i++; prev = '/'; continue;
        }
        if (inExpr) {
          if (c === '{') depth++;
          else if (c === '}') { if (depth === 0) return i + 1; depth--; }
        }
        if (!/\s/.test(c)) prev = c;
        i++;
      }
      return i;
    }
    code(0, false);
    return out;
  }

  /* ===== APP STATE ===== */
  const DEFAULT_MODEL_CONFIG = {
    version: 1,
    activeModelId: 'groq-gpt-oss-120b',
    workerUrl: 'https://translator.doicucden.workers.dev',
    extraTerms: ['link subscription url', 'subscription url', 'copy link'],
    models: [
      {
        id: 'groq-gpt-oss-120b',
        label: 'Groq · GPT-OSS 120B (Free)',
        provider: 'groq',
        model: 'openai/gpt-oss-120b',
        tier: '100% Free',
        rpm: 30,
        rpd: 1000,
        tpm: 6500,
        tpd: 200000,
        batchReserve: 2400,
        maxOutputTokens: 3200,
        minDelayMs: 2200,
        extra: { reasoning_effort: 'low' },
        notes: 'Mặc định Free Groq: 30 RPM, 1.000 RPD, 8.000 TPM, 200.000 TPD.'
      }
    ]
  };

  let modelConfig = structuredClone(DEFAULT_MODEL_CONFIG);
  let editingModelId = null;
  let codeFiles = []; // [{ id, name, kind: 'html'|'js', text, size }]
  let kvData = { pkg: null, guide: null, cms: null };
  let activeKvPasteTarget = null;
  let oldMap = {}; // key -> { en, zh }
  let rows = [];
  let byKey = {};
  let selectedKeys = new Set();
  let activeKindTab = 'all';

  let running = false;
  let stopFlag = false;
  let runStart = 0;
  let lastRunMs = 0;
  let ledger = []; // [{ t, tokens }]
  let liveMsg = '';
  let lastReqTs = 0;
  let activeCtrl = null;
  let logs = [];

  /* ===== HELPERS ===== */
  function toast(msg) {
    const box = $('toastStack');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => { el.remove(); }, 3000);
  }

  const fmtTimer = (ms) => {
    const s = Math.max(0, Math.floor(ms / 1000));
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  };
  const fmtClock = (ts) => new Date(ts).toLocaleTimeString('vi-VN');
  const fmtCompact = (n) => n >= 1000000 ? (n / 1000000).toFixed(1).replace(/\.0$/, '') + 'M' : n >= 1000 ? (n / 1000).toFixed(1).replace(/\.0$/, '') + 'K' : String(n);

  function addLog(msg, level = 'info') {
    const stamp = running ? fmtTimer(Date.now() - runStart) : fmtClock(Date.now());
    logs.push({ stamp, msg, level });
    if (logs.length > 800) logs.shift();
    const box = $('logBox');
    if (box) {
      const line = document.createElement('div');
      line.className = 'log-line log-' + level;
      line.textContent = `[${stamp}] ${msg}`;
      box.appendChild(line);
      box.scrollTop = box.scrollHeight;
    }
  }

  function getExtraTerms() {
    return (modelConfig.extraTerms || []).map((s) => String(s).trim().toLowerCase()).filter(Boolean);
  }

  function hasVi(s) {
    const str = String(s || '').toLowerCase().trim();
    if (!str) return false;
    if (VI_RE.test(str)) return true;
    return getExtraTerms().some((t) => str.includes(t));
  }

  function looksTechnical(s) {
    const t = String(s || '').trim();
    if (!t) return true;
    if (/^https?:\/\/\S+$/i.test(t)) return true;
    if (/^#[0-9a-f]{3,8}$/i.test(t)) return true;
    if (/^[\w.-]+@[\w.-]+\.[a-z]{2,}$/i.test(t)) return true;
    if (/^[a-z0-9_./:-]{2,}$/i.test(t) && !hasVi(t)) return true;
    return false;
  }

  /* ===== CORE EXTRACTION ===== */
  function collectDom(root, cb, kind) {
    if (!root) return;
    for (const el of [root, ...root.querySelectorAll('*')]) {
      if (skipEl(el) || el.closest('[translate="no"]')) continue;
      for (const a of I_ATTRS) {
        const v = el.getAttribute(a);
        if (v && hasVi(v)) cb(v, 'attr');
      }
      if (el.tagName === 'INPUT' && /^(button|submit|reset)$/i.test(el.type || '')) {
        const v = el.value;
        if (v && hasVi(v)) cb(v, 'attr');
      }
    }
    (function walk(el) {
      if (skipEl(el)) return;
      if (isInlineOnly(el)) {
        if (hasVi(el.textContent)) cb(protectEl(el).text, kind);
        return;
      }
      for (const c of el.childNodes) {
        if (c.nodeType === 3) {
          if (hasVi(c.nodeValue)) cb(c.nodeValue, kind);
        } else if (c.nodeType === 1) walk(c);
      }
    })(root);
  }

  function scanLiteral(v, cb, kind = 'js') {
    if (!hasVi(v)) return;
    if (!/[<&]/.test(v)) { cb(v, kind); return; }
    const body = new DOMParser().parseFromString('<!DOCTYPE html><body>' + v, 'text/html').body;
    collectDom(body, cb, kind);
    if (v.indexOf('\uE000') >= 0) {
      const tw = body.ownerDocument.createTreeWalker(body, 4);
      let n;
      while ((n = tw.nextNode())) {
        if (hasVi(n.nodeValue)) cb(n.nodeValue, kind);
      }
    }
  }

  function scanHtmlString(htmlText, add) {
    const doc = new DOMParser().parseFromString(htmlText, 'text/html');
    collectDom(doc.body, add, 'html');
    if (doc.title && hasVi(doc.title)) add(doc.title, 'html');
    doc.querySelectorAll('script:not([src])').forEach((s) => {
      const ty = (s.getAttribute('type') || '').toLowerCase();
      if (ty && !/javascript|module/.test(ty)) return;
      for (const v of extractLiterals(s.textContent)) scanLiteral(v, add, 'js');
    });
  }

  function scanJsString(jsText, add) {
    for (const v of extractLiterals(jsText)) scanLiteral(v, add, 'js');
  }

  function scanHtmlOrPlain(val, kind, add) {
    if (typeof val !== 'string') return;
    const raw = val.trim();
    if (!raw || looksTechnical(raw) || !hasVi(raw)) return;
    if (/[<&]/.test(raw)) {
      const body = new DOMParser().parseFromString('<!DOCTYPE html><body>' + raw, 'text/html').body;
      collectDom(body, (t) => add(t, kind), kind);
    } else {
      add(raw, kind);
    }
  }

  function extractPackagesKv(raw, add) {
    const list = Array.isArray(raw) ? raw : (Array.isArray(raw && raw.packages) ? raw.packages : []);
    for (const p of list) {
      if (!p || typeof p !== 'object') continue;
      scanHtmlOrPlain(p.vi && p.vi.name ? p.vi.name : (p.name || p.n || ''), 'pkg', add);
      scanHtmlOrPlain(p.data || p.d || '', 'pkg', add);
      if (typeof p.dev === 'string' && !/^\d+$/.test(p.dev.trim())) scanHtmlOrPlain(p.dev, 'pkg', add);
      scanHtmlOrPlain(p.promo_sticker || '', 'pkg', add);
      scanHtmlOrPlain(p.desc || p.subtitle || '', 'pkg', add);
      for (const tk of ['tag1', 'tag2', 'tag3', 'tag4']) scanHtmlOrPlain(p[tk] || '', 'pkg', add);
      if (p.tag) scanHtmlOrPlain(typeof p.tag === 'string' ? p.tag : (p.tag.vi || ''), 'pkg', add);
      if (Array.isArray(p.features)) p.features.forEach((f) => scanHtmlOrPlain(f, 'pkg', add));
    }
  }

  function extractGuidesKv(raw, add) {
    const g = (raw && raw.guides && typeof raw.guides === 'object') ? raw.guides : raw;
    if (!g || typeof g !== 'object') return;
    if (Array.isArray(g._tabs)) {
      for (const t of g._tabs) {
        if (t && typeof t === 'object') {
          scanHtmlOrPlain(t.name || t.label || t.title || '', 'guide', add);
        }
      }
    }
    if (g._articles && typeof g._articles === 'object') {
      for (const list of Object.values(g._articles)) {
        if (!Array.isArray(list)) continue;
        for (const art of list) {
          if (!art || typeof art !== 'object') continue;
          scanHtmlOrPlain(art.name || art.title || '', 'guide', add);
          scanHtmlOrPlain(art.desc || art.summary || '', 'guide', add);
          if (typeof art.html === 'string' && art.html.trim()) {
            const body = new DOMParser().parseFromString('<!DOCTYPE html><body>' + art.html, 'text/html').body;
            collectDom(body, (t) => add(t, 'guide'), 'guide');
          }
          if (Array.isArray(art.faqs)) {
            for (const f of art.faqs) {
              if (!f || typeof f !== 'object') continue;
              scanHtmlOrPlain(f.q || '', 'guide', add);
              scanHtmlOrPlain(f.a || '', 'guide', add);
            }
          }
        }
      }
    }
    // Legacy block / shortcode guides
    for (const [k, v] of Object.entries(g)) {
      if (k.startsWith('_')) continue;
      if (typeof v === 'string') {
        v.split('\n').forEach((line) => {
          const m = line.trim().match(/^\[(HEADER|SUB|STEP|NOTE|BTN|TOC)\]\s*(.*)$/i);
          if (m) {
            const payload = m[1].toUpperCase() === 'BTN' ? m[2].split('|')[0] : m[2];
            scanHtmlOrPlain(payload, 'guide', add);
          } else if (!/^\[IMG\]/i.test(line.trim())) {
            scanHtmlOrPlain(line, 'guide', add);
          }
        });
      } else if (Array.isArray(v)) {
        v.forEach((b) => {
          if (b && typeof b === 'object' && b.t !== 'img') scanHtmlOrPlain(b.x || b.text || '', 'guide', add);
        });
      }
    }
  }

  function extractCmsKv(raw, add) {
    if (!raw || typeof raw !== 'object') return;
    const walkCustomerCms = (val, keyHint = '') => {
      if (val == null) return;
      if (typeof val === 'string') {
        if (/^(id|code|url|href|img|icon|bg|color|route|slug|token|secret|key|provider)$/i.test(keyHint)) return;
        scanHtmlOrPlain(val, 'cms', add);
        return;
      }
      if (Array.isArray(val)) { val.forEach((x) => walkCustomerCms(x, keyHint)); return; }
      if (typeof val === 'object') {
        for (const [k, v] of Object.entries(val)) {
          if (/^(id|code|url|href|img|icon|bg|route|routes|slug|link_origins|settings|pkgRates|rates|enabled|active|blur|lock|verify|isTest)$/i.test(k)) continue;
          walkCustomerCms(v, k);
        }
      }
    };

    const allowSections = [
      'faqs', 'footer', 'headerDrawer', 'flashSale', 'giftRules',
      'coupons', 'dock', 'announcements', 'banners', 'notices', 'policy'
    ];
    for (const sec of allowSections) {
      if (raw[sec] !== undefined) walkCustomerCms(raw[sec], sec);
    }
    if (raw.sales && raw.sales.campaign) walkCustomerCms(raw.sales.campaign, 'flashSale');
    if (raw.settings && raw.settings.headerDrawer) walkCustomerCms(raw.settings.headerDrawer, 'headerDrawer');
  }

  /* ===== SCAN ALL SOURCES ===== */
  function runFullScan() {
    const pastedCode = ($('pasteCodeText').value || '').trim();
    const hasKv = Boolean(kvData.pkg || kvData.guide || kvData.cms);
    if (!codeFiles.length && !pastedCode && !hasKv) {
      toast('Chưa có nguồn nào! Hãy nạp file code, dán mã hoặc kéo KV.');
      return;
    }

    const map = new Map();
    const add = (t, kind) => {
      t = normWs(String(t).replace(/\uE000(\d+)\uE001/g, '{$1}'));
      if (!t || !hasVi(t)) return;
      const dyn = /\{\d+\}/.test(t);
      if (dyn && t.replace(/\{\d+\}|\[\[\d+\]\]/g, '').trim().length < 4) return;
      const key = keyOf(t);
      let u = map.get(key);
      if (!u) { u = { key, vi: t, kinds: new Set(), n: 0, dyn }; map.set(key, u); }
      u.kinds.add(kind);
      u.n++;
    };

    // Giữ lại các chuỗi thêm thủ công nếu có
    rows.filter((r) => r.kinds.includes('tay')).forEach((r) => {
      map.set(r.key, { key: r.key, vi: r.vi, kinds: new Set(r.kinds), n: r.n || 1, dyn: r.dyn, manualKeep: r });
    });

    for (const f of codeFiles) {
      if (f.kind === 'js') scanJsString(f.text, add);
      else scanHtmlString(f.text, add);
    }
    if (pastedCode) {
      if ($('pasteCodeKind').value === 'js') scanJsString(pastedCode, add);
      else scanHtmlString(pastedCode, add);
    }
    if (kvData.pkg) extractPackagesKv(kvData.pkg, add);
    if (kvData.guide) extractGuidesKv(kvData.guide, add);
    if (kvData.cms) extractCmsKv(kvData.cms, add);

    // Giữ nguyên các bản dịch đã nhập/dịch ở phiên hiện tại nếu cùng key
    const prevByKey = { ...byKey };
    rows = [...map.values()].map((u) => {
      const prev = u.manualKeep || prevByKey[u.key];
      return {
        key: u.key,
        vi: u.vi,
        kinds: [...u.kinds],
        dyn: u.dyn,
        n: u.n,
        skip: prev ? !!prev.skip : false,
        en: prev ? (prev.en || '') : '',
        zh: prev ? (prev.zh || '') : '',
        reuse: prev ? !!prev.reuse : false,
        tries: 0
      };
    });

    byKey = {};
    rows.forEach((r) => { byKey[r.key] = r; });
    selectedKeys = new Set([...selectedKeys].filter((k) => byKey[k]));

    applyOldMapToRows();
    updateScanBreakdown();
    renderDataGrid();
    addLog(`Quét xong ${rows.length} chuỗi duy nhất (HTML: ${countKind('html')}, JS: ${countKind('js')}, ATTR: ${countKind('attr')}, PKG: ${countKind('pkg')}, GUIDE: ${countKind('guide')}, CMS: ${countKind('cms')}).`, 'ok');
    toast(`Đã quét ${rows.length} chuỗi tiếng Việt`);
    switchScreen('grid');
  }

  const countKind = (k) => rows.filter((r) => r.kinds.includes(k)).length;

  function updateScanBreakdown() {
    $('scanTotalChip').textContent = `${rows.length} chuỗi`;
    $('bdHtml').textContent = countKind('html');
    $('bdJs').textContent = countKind('js');
    $('bdAttr').textContent = countKind('attr');
    $('bdPkg').textContent = countKind('pkg');
    $('bdGuide').textContent = countKind('guide');
    $('bdCms').textContent = countKind('cms');
    $('cnt-all').textContent = rows.length;
    ['html', 'js', 'attr', 'pkg', 'guide', 'cms', 'tay'].forEach((k) => {
      const el = $('cnt-' + k);
      if (el) el.textContent = countKind(k);
    });
    const todoCount = rows.filter((r) => !r.skip && !isRowValid(r)).length;
    $('railGridBadge').textContent = `${todoCount}/${rows.length}`;
  }

  /* ===== ROW STATE & MARKERS ===== */
  const markerSig = (s) => (String(s).match(/\[\[\d+\]\]|\{\d+\}/g) || []).sort().join(',');
  const tokSame = (a, b) => markerSig(a) === markerSig(b);
  const isRowValid = (r) => !!(r.en && r.zh && tokSame(r.vi, r.en) && tokSame(r.vi, r.zh));
  const stateOf = (r) => r.skip ? 'skip' : (!r.en || !r.zh) ? 'todo' : !isRowValid(r) ? 'warn' : r.reuse ? 'reuse' : 'ok';

  function applyOldMapToRows() {
    if (!Object.keys(oldMap).length || !rows.length) return;
    let reused = 0;
    for (const r of rows) {
      if (r.en && r.zh && !r.reuse) continue; // Không ghi đè bản mới sửa
      const o = oldMap[r.key];
      if (o && o.en && o.zh && tokSame(r.vi, o.en) && tokSame(r.vi, o.zh)) {
        r.en = o.en;
        r.zh = o.zh;
        r.reuse = true;
        reused++;
      }
    }
    addLog(`Áp dụng bản dịch cũ: tái sử dụng ${reused} chuỗi khớp key.`, 'info');
  }

  function parseOldJsonText(raw) {
    let j;
    try { j = JSON.parse(raw); } catch { toast('JSON translations cũ không hợp lệ!'); return; }
    oldMap = {};
    for (const k in (j.vi || {})) {
      oldMap[k] = { en: (j.en || {})[k] || '', zh: (j.zh || {})[k] || '' };
    }
    const n = Object.keys(oldMap).length;
    $('oldJsonChip').textContent = `Đã nạp ${n} khóa`;
    $('oldJsonChip').className = 'chip chip-amber';
    addLog(`Đã nạp translations.json cũ (${n} khóa).`, 'ok');
    if (rows.length) {
      applyOldMapToRows();
      updateScanBreakdown();
      renderDataGrid();
    }
  }

  /* ===== DATA-GRID RENDER & BULK ACTIONS ===== */
  function getFilteredRows() {
    const q = ($('gridSearch').value || '').trim().toLowerCase();
    const st = $('gridStateFilter').value;
    return rows.filter((r) => {
      if (activeKindTab !== 'all' && !r.kinds.includes(activeKindTab)) return false;
      if (st && stateOf(r) !== st) return false;
      if (q) {
        const hit = r.vi.toLowerCase().includes(q)
          || r.en.toLowerCase().includes(q)
          || r.zh.toLowerCase().includes(q)
          || r.key.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }

  function renderGridStats() {
    const counts = { ok: 0, reuse: 0, todo: 0, warn: 0, skip: 0 };
    rows.forEach((r) => { counts[stateOf(r)]++; });
    $('gridStatsStrip').innerHTML = `
      <span class="stat-pill">Tổng: <b>${rows.length}</b></span>
      <span class="stat-pill">Hoàn tất: <b style="color:var(--ok-ink)">${counts.ok}</b></span>
      <span class="stat-pill">Dùng lại: <b style="color:var(--blue-ink)">${counts.reuse}</b></span>
      <span class="stat-pill">Chưa dịch: <b>${counts.todo}</b></span>
      ${counts.warn ? `<span class="stat-pill">Lỗi marker: <b style="color:var(--amber-hover)">${counts.warn}</b></span>` : ''}
      ${counts.skip ? `<span class="stat-pill">Bỏ qua: <b>${counts.skip}</b></span>` : ''}
    `;
    const todoCount = rows.filter((r) => !r.skip && !isRowValid(r)).length;
    $('railGridBadge').textContent = `${todoCount}/${rows.length}`;
  }

  function updateBulkBar(visibleRows) {
    const n = selectedKeys.size;
    $('bulkCount').textContent = String(n);
    $('bulkBar').classList.toggle('visible', n > 0);
    const vis = visibleRows || getFilteredRows();
    const chkAll = $('chkSelectAll');
    if (chkAll) {
      chkAll.checked = vis.length > 0 && vis.every((r) => selectedKeys.has(r.key));
      chkAll.indeterminate = vis.some((r) => selectedKeys.has(r.key)) && !chkAll.checked;
    }
  }

  const STATE_LABELS = {
    ok: 'HOÀN TẤT',
    reuse: 'DÙNG LẠI',
    todo: 'CHƯA DỊCH',
    warn: 'LỖI MARKER',
    skip: 'BỎ QUA'
  };

  function paintRowDom(r) {
    const tr = $('gridBody').querySelector(`tr[data-k="${r.key}"]`);
    if (!tr) return;
    const s = stateOf(r);
    tr.dataset.s = s;
    tr.classList.toggle('row-selected', selectedKeys.has(r.key));
    const chk = tr.querySelector('input[data-act="sel"]');
    if (chk) chk.checked = selectedKeys.has(r.key);
    const taEn = tr.querySelector('textarea[data-f="en"]');
    const taZh = tr.querySelector('textarea[data-f="zh"]');
    if (taEn && taEn !== document.activeElement) taEn.value = r.en;
    if (taZh && taZh !== document.activeElement) taZh.value = r.zh;
    const stWrap = tr.querySelector('.st-badge');
    if (stWrap) {
      stWrap.className = 'st-badge st-' + s;
      stWrap.textContent = STATE_LABELS[s];
    }
  }

  function renderDataGrid() {
    updateScanBreakdown();
    renderGridStats();
    const list = getFilteredRows();
    const body = $('gridBody');
    if (!list.length) {
      body.innerHTML = `<tr class="empty-row"><td colspan="6">${rows.length ? 'Không có chuỗi nào khớp bộ lọc hiện tại.' : 'Chưa có dữ liệu. Chuyển sang mục <b>1. Nạp nguồn</b> để nạp file hoặc kéo KV từ web.'}</td></tr>`;
      updateBulkBar([]);
      return;
    }

    body.innerHTML = list.map((r) => {
      const s = stateOf(r);
      const sel = selectedKeys.has(r.key);
      return `
        <tr data-k="${r.key}" data-s="${s}" class="${sel ? 'row-selected' : ''}">
          <td class="col-chk">
            <input type="checkbox" data-act="sel" ${sel ? 'checked' : ''} aria-label="Chọn dòng ${escHtml(r.key)}">
          </td>
          <td class="col-src">
            <div>${r.kinds.map((k) => `<span class="tag tag-${k}">${k.toUpperCase()}</span>`).join('')}${r.dyn ? '<span class="tag tag-dyn">ĐỘNG</span>' : ''}</div>
            <span class="key-code">${r.key}</span>
          </td>
          <td class="col-vi">
            <div class="cell-head">
              <div class="vi-text">${escHtml(r.vi)}</div>
              <button type="button" class="btn-cell-copy" data-copy="vi" title="Copy Tiếng Việt" aria-label="Copy Tiếng Việt">📋</button>
            </div>
          </td>
          <td class="col-en">
            <div class="cell-edit-wrap">
              <textarea class="cell-ta" data-f="en" placeholder="English...">${escHtml(r.en)}</textarea>
              <button type="button" class="btn-cell-copy" data-copy="en" title="Copy English" aria-label="Copy English">📋</button>
            </div>
          </td>
          <td class="col-zh">
            <div class="cell-edit-wrap">
              <textarea class="cell-ta" data-f="zh" placeholder="中文...">${escHtml(r.zh)}</textarea>
              <button type="button" class="btn-cell-copy" data-copy="zh" title="Copy tiếng Trung" aria-label="Copy tiếng Trung">📋</button>
            </div>
          </td>
          <td class="col-st">
            <div class="st-cell-actions">
              <span class="st-badge st-${s}">${STATE_LABELS[s]}</span>
              <div class="row-gap">
                <button type="button" class="btn btn-xs btn-ghost" data-act="reone" title="Dịch lại dòng này">↻ Dịch</button>
                <button type="button" class="btn btn-xs btn-ghost" data-act="toggleskip" title="Bật/tắt bỏ qua">${r.skip ? '↩' : '⏭'}</button>
              </div>
            </div>
          </td>
        </tr>
      `;
    }).join('');
    updateBulkBar(list);
  }

  /* ===== MODELS CONFIG & RATE LIMITING ===== */
  async function loadModelsConfig() {
    let repoCfg = null;
    try {
      const r = await fetch('./models.config.json?_t=' + Date.now(), { cache: 'no-store' });
      if (r.ok) repoCfg = await r.json();
    } catch {}

    let savedCfg = null;
    try {
      savedCfg = JSON.parse(localStorage.getItem(LS.CFG) || 'null');
    } catch {}

    const base = repoCfg && Array.isArray(repoCfg.models) ? repoCfg : structuredClone(DEFAULT_MODEL_CONFIG);
    if (savedCfg && Array.isArray(savedCfg.models) && savedCfg.models.length) {
      modelConfig = savedCfg;
    } else {
      modelConfig = base;
    }
    if (!modelConfig.models.some((m) => m.id === modelConfig.activeModelId) && modelConfig.models[0]) {
      modelConfig.activeModelId = modelConfig.models[0].id;
    }

    const savedUrl = localStorage.getItem(LS.WORKER_URL);
    $('workerUrlInput').value = (savedUrl !== null ? savedUrl : (modelConfig.workerUrl || '')).trim();
    $('workerTokenInput').value = localStorage.getItem(LS.WORKER_TOK) || '';
    $('extraTermsInput').value = (modelConfig.extraTerms || []).join(', ');
    editingModelId = modelConfig.activeModelId;

    loadLocalProviderKeysAndGh();
    renderModelsUi();
  }

  function persistModelsConfig() {
    modelConfig.workerUrl = $('workerUrlInput').value.trim().replace(/\/$/, '');
    localStorage.setItem(LS.CFG, JSON.stringify(modelConfig));
  }

  function getActiveModel() {
    return modelConfig.models.find((m) => m.id === modelConfig.activeModelId) || modelConfig.models[0];
  }

  function renderModelsUi() {
    const topSel = $('topModelSelect');
    topSel.innerHTML = modelConfig.models.map((m) =>
      `<option value="${escHtml(m.id)}" ${m.id === modelConfig.activeModelId ? 'selected' : ''}>${escHtml(m.label || m.model)}</option>`
    ).join('');

    const listEl = $('modelPresetList');
    listEl.innerHTML = modelConfig.models.map((m) => `
      <button type="button" class="model-item ${m.id === editingModelId ? 'active' : ''}" data-mid="${escHtml(m.id)}">
        <div class="model-item-top">
          <span>${escHtml(m.label || m.model)}</span>
          ${m.id === modelConfig.activeModelId ? '<span class="chip chip-amber">Đang dùng</span>' : ''}
        </div>
        <div class="model-item-sub">${escHtml(m.provider)} · ${escHtml(m.model)}</div>
        <div class="model-item-limits">${m.rpm} RPM · ${fmtCompact(m.tpm)} TPM · ${fmtCompact(m.rpd)} RPD</div>
      </button>
    `).join('');

    const ed = modelConfig.models.find((m) => m.id === editingModelId) || getActiveModel();
    if (ed) fillModelForm(ed);
  }

  function fillModelForm(m) {
    $('editingModelBadge').textContent = m.id === modelConfig.activeModelId ? 'Đang kích hoạt' : 'Đang chỉnh sửa';
    $('mId').value = m.id || '';
    $('mLabel').value = m.label || '';
    $('mProvider').value = m.provider || 'groq';
    $('mModel').value = m.model || '';
    $('mRpm').value = m.rpm || 20;
    $('mRpd').value = m.rpd || 1000;
    $('mTpm').value = m.tpm || 6000;
    $('mTpd').value = m.tpd || 200000;
    $('mBatchReserve').value = m.batchReserve || 2400;
    $('mMaxOut').value = m.maxOutputTokens || 3200;
    $('mMinDelay').value = m.minDelayMs != null ? m.minDelayMs : 1500;
    $('mTier').value = m.tier || '100% Free';
    $('mExtra').value = JSON.stringify(m.extra || {});
    $('mNotes').value = m.notes || '';
  }

  function saveModelFromForm() {
    const id = ($('mId').value || '').trim() || ('custom-' + Date.now());
    let extra = {};
    const extraRaw = ($('mExtra').value || '').trim();
    if (extraRaw) {
      try { extra = JSON.parse(extraRaw); } catch { toast('Tham số Extra JSON không hợp lệ!'); return; }
    }
    const next = {
      id,
      label: ($('mLabel').value || '').trim() || $('mModel').value.trim() || id,
      provider: $('mProvider').value,
      model: ($('mModel').value || '').trim(),
      tier: ($('mTier').value || '').trim() || '100% Free',
      rpm: Math.max(1, Number($('mRpm').value) || 15),
      rpd: Math.max(1, Number($('mRpd').value) || 200),
      tpm: Math.max(500, Number($('mTpm').value) || 6000),
      tpd: Math.max(1000, Number($('mTpd').value) || 100000),
      batchReserve: Math.max(800, Number($('mBatchReserve').value) || 2400),
      maxOutputTokens: Math.max(1000, Number($('mMaxOut').value) || 3000),
      minDelayMs: Math.max(0, Number($('mMinDelay').value) || 0),
      extra,
      notes: ($('mNotes').value || '').trim()
    };
    if (!next.model) { toast('Cần nhập Model ID chính xác!'); return; }

    const idx = modelConfig.models.findIndex((x) => x.id === editingModelId || x.id === id);
    if (idx >= 0) modelConfig.models[idx] = next;
    else modelConfig.models.push(next);

    modelConfig.activeModelId = next.id;
    editingModelId = next.id;
    persistModelsConfig();
    renderModelsUi();
    toast(`Đã lưu & chọn model ${next.label}`);
    addLog(`Cập nhật model active: ${next.provider}/${next.model} (${next.rpm} RPM, ${next.tpm} TPM)`, 'info');
  }

  function loadLocalProviderKeysAndGh() {
    let keys = {};
    try { keys = JSON.parse(localStorage.getItem(LS.KEYS) || '{}'); } catch {}
    document.querySelectorAll('.provider-key-inp').forEach((inp) => {
      inp.value = keys[inp.dataset.prov] || '';
      inp.addEventListener('change', () => {
        let cur = {};
        try { cur = JSON.parse(localStorage.getItem(LS.KEYS) || '{}'); } catch {}
        cur[inp.dataset.prov] = inp.value.trim();
        localStorage.setItem(LS.KEYS, JSON.stringify(cur));
        toast(`Đã lưu key dự phòng (${inp.dataset.prov}) vào trình duyệt`);
      });
    });

    let gh = {};
    try { gh = JSON.parse(localStorage.getItem(LS.GH) || '{}'); } catch {}
    if (gh.repo) $('ghRepo').value = gh.repo;
    if (gh.branch) $('ghBranch').value = gh.branch;
    if (gh.pat) $('ghPat').value = gh.pat;
    ['ghRepo', 'ghBranch', 'ghPat'].forEach((id) => {
      $(id).addEventListener('change', () => {
        localStorage.setItem(LS.GH, JSON.stringify({
          repo: $('ghRepo').value.trim(),
          branch: $('ghBranch').value.trim(),
          pat: $('ghPat').value.trim()
        }));
      });
    });
  }

  function getProviderOverrideKey(provider) {
    try {
      const keys = JSON.parse(localStorage.getItem(LS.KEYS) || '{}');
      return String(keys[provider] || '').trim();
    } catch { return ''; }
  }

  /* ===== DAILY USAGE TRACKING ===== */
  function getTodayKey() { return LS.USAGE_PREFIX + new Date().toISOString().slice(0, 10); }
  function getDailyUsage() {
    try { return JSON.parse(localStorage.getItem(getTodayKey()) || '{}'); } catch { return {}; }
  }
  function addDailyUsage(provider, tokens, reqs = 1) {
    const u = getDailyUsage();
    if (!u[provider]) u[provider] = { reqs: 0, tokens: 0 };
    u[provider].reqs += reqs;
    u[provider].tokens += (tokens || 0);
    localStorage.setItem(getTodayKey(), JSON.stringify(u));
    renderDailyUsageStrip();
  }
  function renderDailyUsageStrip() {
    const u = getDailyUsage();
    const entries = Object.entries(u);
    $('dailyUsageStrip').innerHTML = entries.length
      ? entries.map(([p, v]) => `<span class="stat-pill"><b>${p.toUpperCase()}</b>: ${v.reqs} req · ${fmtCompact(v.tokens)} tok</span>`).join('')
      : '<span class="stat-pill">Hôm nay chưa phát sinh request nào.</span>';
  }

  /* ===== TRANSLATION ENGINE ===== */
  const SYS_PROMPT = `You are a professional software UI & technical guide translator for a Vietnamese VPN service (VPNTrinhHg).
Translate Vietnamese strings into natural English ("en") and Simplified Chinese ("zh").
Input is a JSON object mapping numeric IDs to Vietnamese strings.
Output ONLY a valid JSON object mapping the SAME numeric IDs to {"en": "...", "zh": "..."}.
Rules:
1. Keep every input ID in the output.
2. Keep placeholders like [[1]], [[2]], {0}, {1} EXACTLY intact in both "en" and "zh". Never translate, drop or renumber them.
3. Keep brand & product names (VPN Trinh Hg, VPNTrinhHg, Shadowrocket, Clash, FlClash, Hiddify, Mihomo, v2rayN, Sing-box, Zalo, WeChat, Telegram, Alipay, VietQR, Facebook, TikTok, Netflix, YouTube) and protocols/units (VLESS, VMess, Trojan, Shadowsocks, GB, MB, Gbps, Mbps, ms, VND, ¥) accurate and natural.`;

  const tokSys = Math.ceil(SYS_PROMPT.length / 3.2) + 30;
  const estIn = (r) => Math.ceil(r.vi.length / 2) + 12;
  const estOut = (r) => Math.ceil(24 + 1.25 * r.vi.length + 12 * ((r.vi.match(/\[\[\d+\]\]|\{\d+\}/g) || []).length));

  function planBatch(batch, model, boost) {
    const ids = {}, payload = {};
    batch.forEach((r, idx) => { ids[idx + 1] = r; payload[idx + 1] = r.vi; });
    const user = JSON.stringify(payload, null, 1);
    const pin = tokSys + Math.ceil(user.length / 2.5) + 40;
    const rawOut = Math.ceil(batch.reduce((s, r) => s + estOut(r), 0) * 1.8 * boost) + 300;
    const capOut = Number(model.maxOutputTokens) || 3200;
    const maxTok = Math.min(Math.max(rawOut, 1500), capOut);
    return { ids, user, pin, maxTok, reserve: pin + maxTok };
  }

  function packBatch(queue, model, reserveCap) {
    const batch = [];
    while (queue.length) {
      const next = queue[0];
      const test = [...batch, next];
      const boost = 1 + 0.4 * Math.max(0, ...test.map((r) => r.tries));
      const p = planBatch(test, model, boost);
      if (batch.length && p.reserve > reserveCap) break;
      batch.push(queue.shift());
      if (p.reserve > reserveCap) break;
    }
    return batch;
  }

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function sleepUntil(ts, label) {
    while (!stopFlag && Date.now() < ts) {
      liveMsg = `⏳ ${label} (${Math.ceil((ts - Date.now()) / 1000)}s)`;
      await sleep(250);
    }
    liveMsg = '';
  }

  async function waitBudget(needTokens, model) {
    const tpmCap = Math.max(1000, Number(model.tpm) || 6000);
    const rpmCap = Math.max(1, Number(model.rpm) || 20);
    const minDelay = Math.max(0, Number(model.minDelayMs) || 0);
    const need = Math.min(needTokens, tpmCap);

    // Giãn cách tối thiểu giữa 2 request (Mistral 1 RPS, OpenRouter...)
    const sinceLast = Date.now() - lastReqTs;
    if (lastReqTs > 0 && sinceLast < minDelay) {
      await sleepUntil(lastReqTs + minDelay, 'giãn cách request');
    }

    while (!stopFlag) {
      const now = Date.now();
      ledger = ledger.filter((e) => e.t > now - 60000);
      const usedTok = ledger.reduce((s, e) => s + e.tokens, 0);
      const usedReq = ledger.length;
      if (usedTok + need <= tpmCap && usedReq + 1 <= rpmCap) return;

      let wake = now + 2000;
      if (usedReq + 1 > rpmCap && ledger.length) {
        wake = Math.max(wake, ledger[0].t + 60500);
      }
      if (usedTok + need > tpmCap) {
        let acc = usedTok;
        for (const e of ledger.slice().sort((a, b) => a.t - b.t)) {
          acc -= e.tokens;
          wake = Math.max(wake, e.t + 60500);
          if (acc + need <= tpmCap) break;
        }
      }
      addLog(`Chạm budget (${usedTok}/${tpmCap} TPM, ${usedReq}/${rpmCap} RPM) — chờ tới ${fmtClock(wake)}`, 'warn');
      await sleepUntil(wake, 'chờ nạp quota');
    }
  }

  async function callWorkerChat(plan, model) {
    const workerUrl = $('workerUrlInput').value.trim().replace(/\/$/, '');
    const token = $('workerTokenInput').value.trim();
    const overrideKey = getProviderOverrideKey(model.provider);
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['X-Token'] = token;
    if (overrideKey) headers['X-Provider-Key'] = overrideKey;

    activeCtrl = new AbortController();
    const timer = setTimeout(() => activeCtrl.abort(), 95000);
    try {
      const r = await fetch(workerUrl + '/chat', {
        method: 'POST',
        signal: activeCtrl.signal,
        headers,
        body: JSON.stringify({
          provider: model.provider,
          model: model.model,
          system: SYS_PROMPT,
          user: plan.user,
          max_tokens: plan.maxTok,
          extra: model.extra || {}
        })
      });
      const j = await r.json().catch(() => null);
      if (!j) return { ok: false, status: r.status, error: `Worker không trả JSON (HTTP ${r.status})` };
      return j;
    } finally {
      clearTimeout(timer);
      activeCtrl = null;
    }
  }

  function parseModelJson(content) {
    let s = String(content || '').trim().replace(/^```(?:json)?\s*|\s*```$/g, '');
    if (!s) return null;
    let j;
    try { j = JSON.parse(s); }
    catch {
      const a = s.indexOf('{'), b = s.lastIndexOf('}');
      if (a < 0 || b <= a) return null;
      try { j = JSON.parse(s.slice(a, b + 1)); } catch { return null; }
    }
    const out = {};
    const put = (id, v) => {
      if (v && typeof v === 'object' && (v.en || v.zh)) {
        out[String(id)] = { en: String(v.en || '').trim(), zh: String(v.zh || '').trim() };
      }
    };
    if (Array.isArray(j)) { j.forEach((x) => x && put(x.id, x)); return out; }
    if (j && typeof j === 'object') {
      const inner = Object.keys(j).length <= 2 && Object.values(j).some((v) => v && typeof v === 'object' && !('en' in v) && !('zh' in v))
        ? Object.values(j).find((v) => v && typeof v === 'object') : j;
      if (Array.isArray(inner)) inner.forEach((x) => x && put(x.id, x));
      else for (const k in inner) put(k, inner[k]);
    }
    return out;
  }

  async function runTranslate(targetRows = null) {
    if (running) return;
    const workerUrl = $('workerUrlInput').value.trim().replace(/\/$/, '');
    if (!workerUrl) { toast('Chưa nhập URL Worker Bridge!'); switchScreen('models'); return; }

    const model = getActiveModel();
    if (!model) { toast('Chưa có preset model!'); return; }

    const todo = Array.isArray(targetRows)
      ? targetRows
      : rows.filter((r) => !r.skip && !isRowValid(r));

    if (!todo.length) {
      toast('Không có chuỗi nào cần dịch.');
      addLog('Tất cả chuỗi mục tiêu đều đã hợp lệ.', 'ok');
      return;
    }

    const daily = getDailyUsage()[model.provider] || { reqs: 0, tokens: 0 };
    const estTotal = todo.reduce((s, r) => s + estIn(r) + estOut(r), 0);
    if (daily.reqs >= model.rpd || daily.tokens + estTotal > model.tpd) {
      if (!confirm(`Hôm nay ${model.provider} đã dùng ${daily.reqs}/${model.rpd} req (${fmtCompact(daily.tokens)}/${fmtCompact(model.tpd)} token). Vẫn tiếp tục?`)) return;
    }

    running = true;
    stopFlag = false;
    runStart = Date.now();
    $('btnRunTop').disabled = true;
    $('btnStopTop').disabled = false;
    $('railRunStatus').textContent = 'Đang dịch...';

    addLog(`▶ BẮT ĐẦU [${model.provider}/${model.model}]: ${todo.length} chuỗi | Budget ${model.tpm} TPM, ${model.rpm} RPM`, 'ok');

    const queue = todo.slice();
    let batchNo = 0, netErr = 0, r429 = 0, doneCount = 0;
    let curReserve = Math.min(Number(model.batchReserve) || 2400, Number(model.tpm) || 6000);

    while (queue.length && !stopFlag) {
      const batch = packBatch(queue, model, curReserve);
      batchNo++;
      const boost = 1 + 0.4 * Math.max(0, ...batch.map((r) => r.tries));
      const plan = planBatch(batch, model, boost);

      await waitBudget(plan.reserve, model);
      if (stopFlag) { queue.unshift(...batch); break; }

      const entry = { t: Date.now(), tokens: plan.reserve };
      ledger.push(entry);
      lastReqTs = Date.now();
      addLog(`→ Gửi Batch #${batchNo} (${batch.length} chuỗi, ~${plan.pin} in / max ${plan.maxTok} out)...`, 'info');

      let res;
      try {
        res = await callWorkerChat(plan, model);
      } catch (e) {
        queue.unshift(...batch);
        netErr++;
        addLog(`✖ Lỗi mạng: ${e.name === 'AbortError' ? 'Timeout 95s hoặc đã hủy' : e.message}`, 'err');
        if (stopFlag || netErr >= 4) break;
        await sleepUntil(Date.now() + 5000, 'thử lại lỗi mạng');
        continue;
      }

      if (res.status === 429 || /rate.?limit|quota|429|resource_exhausted/i.test(res.error || '')) {
        queue.unshift(...batch);
        r429++;
        entry.tokens = Math.max(entry.tokens, Math.floor((model.tpm || 6000) * 0.8));
        curReserve = Math.max(1000, Math.floor(curReserve * 0.72));
        const waitSec = Math.max(10, Math.ceil(res.retryAfter || 22)) + 2;
        addLog(`✖ Chạm trần 429 (${model.provider}) -> thu batch còn ${curReserve} tok, chờ ${waitSec}s (${r429}/8)`, 'warn');
        if (r429 >= 8) { addLog('Dừng vì 429 liên tục — hãy chuyển sang hãng/model dự phòng khác!', 'err'); break; }
        await sleepUntil(Date.now() + waitSec * 1000, 'chờ hết 429');
        continue;
      }

      if (!res.ok) {
        if (res.status >= 500 || res.status === 0) {
          queue.unshift(...batch);
          netErr++;
          addLog(`✖ Lỗi server ${res.status}: ${String(res.error || '').slice(0, 180)}`, 'err');
          if (netErr >= 4) break;
          await sleepUntil(Date.now() + 5000, 'thử lại server');
          continue;
        }
        queue.unshift(...batch);
        addLog(`✖ DỪNG (HTTP ${res.status}): ${String(res.error || '').slice(0, 260)}`, 'err');
        break;
      }

      netErr = 0;
      const used = res.usage && res.usage.total_tokens ? Number(res.usage.total_tokens) : plan.reserve;
      entry.tokens = used;
      addDailyUsage(model.provider, used, 1);

      const parsed = parseModelJson(res.content);
      if (!parsed || !Object.keys(parsed).length) {
        addLog(`✖ JSON trả về không hợp lệ (finish=${res.finish_reason || '?'}): ${String(res.content || '').slice(0, 140)}`, 'err');
        batch.forEach((r) => { r.tries++; });
        queue.unshift(...batch.filter((r) => r.tries < 3));
        continue;
      }

      let ok = 0, bad = 0;
      for (const id in plan.ids) {
        const r = plan.ids[id];
        const t = parsed[id];
        if (t && t.en && t.zh && tokSame(r.vi, t.en) && tokSame(r.vi, t.zh)) {
          r.en = t.en; r.zh = t.zh; r.reuse = false;
          ok++; doneCount++;
          paintRowDom(r);
        } else {
          r.tries++; bad++;
          if (t && t.en && t.zh) { r.en = t.en; r.zh = t.zh; paintRowDom(r); }
          if (r.tries < 3) queue.push(r);
          else addLog(`✖ Bỏ qua tự động sau 3 lần sai placeholder: ${r.vi.slice(0, 50)}`, 'err');
        }
      }

      renderGridStats();
      const left = todo.filter((r) => !isRowValid(r) && r.tries < 3).length;
      const pct = Math.round(((todo.length - left) / todo.length) * 100);
      $('topProgressBar').style.width = pct + '%';
      addLog(`✔ Batch #${batchNo}: ${ok} đạt, ${bad} lỗi marker | Còn ${queue.length} | ${used} tok`, ok ? 'ok' : 'warn');
    }

    lastRunMs = Date.now() - runStart;
    running = false;
    $('btnRunTop').disabled = false;
    $('btnStopTop').disabled = true;
    $('railRunStatus').textContent = stopFlag ? 'Đã dừng' : 'Hoàn tất';
    renderDataGrid();
    addLog(`${stopFlag ? '■ ĐÃ DỪNG' : '■ HOÀN TẤT'} sau ${fmtTimer(lastRunMs)} | Thành công ${doneCount}/${todo.length} chuỗi.`, 'ok');
    toast(stopFlag ? 'Đã dừng quá trình dịch' : `Đã dịch xong ${doneCount} chuỗi`);
  }

  /* ===== EXPORT & GITHUB PUSH ===== */
  function dlJson(filename, obj) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' }));
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  async function copyText(str, okMsg) {
    try {
      await navigator.clipboard.writeText(str);
      toast(okMsg);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = str;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      toast(okMsg);
    }
  }

  function buildTranslationsExport() {
    const ok = rows.filter((r) => !r.skip && isRowValid(r));
    const bad = rows.filter((r) => !r.skip && !isRowValid(r));
    if (!ok.length) { toast('Chưa có bản dịch hợp lệ nào để xuất!'); return null; }
    if (bad.length && !confirm(`Còn ${bad.length} chuỗi chưa dịch hoặc lỗi marker sẽ không nằm trong file xuất. Tiếp tục?`)) return null;
    const vi = {}, en = {}, zh = {};
    ok.forEach((r) => { vi[r.key] = r.vi; en[r.key] = r.en; zh[r.key] = r.zh; });
    return { version: new Date().toISOString(), engine: 1, vi, en, zh };
  }

  function cleanModelConfigForRepo() {
    return {
      version: modelConfig.version || 1,
      activeModelId: modelConfig.activeModelId,
      workerUrl: $('workerUrlInput').value.trim().replace(/\/$/, '') || modelConfig.workerUrl,
      extraTerms: modelConfig.extraTerms || [],
      models: modelConfig.models
    };
  }

  async function pushModelsConfigToGithub() {
    const repo = ($('ghRepo').value || '').trim();
    const branch = ($('ghBranch').value || 'main').trim();
    const pat = ($('ghPat').value || '').trim();
    if (!repo || !pat) { toast('Cần nhập Repo (owner/name) và GitHub PAT!'); return; }

    const apiBase = `https://api.github.com/repos/${repo}/contents/models.config.json`;
    const headers = {
      'Authorization': 'Bearer ' + pat,
      'Accept': 'application/vnd.github+json',
      'Content-Type': 'application/json'
    };
    try {
      let sha;
      const g = await fetch(`${apiBase}?ref=${encodeURIComponent(branch)}`, { headers });
      if (g.ok) {
        const gj = await g.json();
        sha = gj.sha;
      }
      const contentStr = JSON.stringify(cleanModelConfigForRepo(), null, 2) + '\n';
      const b64 = btoa(unescape(encodeURIComponent(contentStr)));
      const p = await fetch(apiBase, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          message: `chore: update models.config.json (${modelConfig.activeModelId})`,
          content: b64,
          branch,
          ...(sha ? { sha } : {})
        })
      });
      const pj = await p.json().catch(() => ({}));
      if (!p.ok) throw new Error(pj.message || ('GitHub HTTP ' + p.status));
      addLog(`Đã commit models.config.json lên ${repo}@${branch}`, 'ok');
      toast('Đã đẩy models.config.json lên GitHub thành công!');
    } catch (e) {
      addLog(`Lỗi đẩy GitHub: ${e.message}`, 'err');
      toast('Lỗi GitHub: ' + e.message);
    }
  }

  /* ===== NAVIGATION & UI EVENTS ===== */
  const SCREEN_TITLES = {
    sources: 'Nạp nguồn & Bộ lọc KV',
    grid: 'Bảng dịch Graphite Data-Grid',
    models: 'Model Free, Hạn mức & Đồng bộ Repo',
    export: 'Xuất KV & Nhật ký chạy'
  };

  function switchScreen(name) {
    document.querySelectorAll('.rail-item').forEach((b) => {
      const on = b.dataset.screen === name;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === 'screen-' + name));
    $('screenTitle').textContent = SCREEN_TITLES[name] || '';
  }

  function renderCodeFilesList() {
    $('codeFilesCount').textContent = `${codeFiles.length} tệp`;
    $('loadedCodeList').innerHTML = codeFiles.map((f) => `
      <span class="file-pill">
        <span>${escHtml(f.name)}</span>
        <span class="muted">(${f.kind.toUpperCase()})</span>
        <button type="button" data-rm-file="${escHtml(f.id)}" title="Gỡ tệp">✕</button>
      </span>
    `).join('');
  }

  function updateKvBadges() {
    const setBadge = (id, data, label) => {
      const el = $(id);
      if (data) { el.textContent = label; el.className = 'kv-badge loaded'; }
      else { el.textContent = 'Trống'; el.className = 'kv-badge'; }
    };
    const pkgLen = Array.isArray(kvData.pkg) ? kvData.pkg.length : (kvData.pkg && Array.isArray(kvData.pkg.packages) ? kvData.pkg.packages.length : 0);
    setBadge('kvPkgBadge', kvData.pkg, `${pkgLen} gói`);
    setBadge('kvGuideBadge', kvData.guide, 'Đã nạp');
    setBadge('kvCmsBadge', kvData.cms, 'Đã nạp');
    const n = [kvData.pkg, kvData.guide, kvData.cms].filter(Boolean).length;
    $('kvStatusChip').textContent = n ? `Đã nạp ${n}/3 mục` : 'Chưa nạp';
  }

  function addCodeFileObjects(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const readers = files.map((file) => new Promise((resolve) => {
      const rd = new FileReader();
      rd.onload = () => {
        const kind = /\.m?js$/i.test(file.name) ? 'js' : 'html';
        const idx = codeFiles.findIndex((x) => x.name === file.name);
        const item = { id: file.name + '_' + Date.now(), name: file.name, kind, text: String(rd.result || ''), size: file.size };
        if (idx >= 0) codeFiles[idx] = item; else codeFiles.push(item);
        resolve();
      };
      rd.readAsText(file, 'utf-8');
    }));
    Promise.all(readers).then(() => {
      renderCodeFilesList();
      toast(`Đã nạp ${files.length} tệp code`);
    });
  }

  async function fetchLiveSiteKv() {
    const origin = ($('siteOriginInput').value || '').trim().replace(/\/$/, '');
    if (!origin) { toast('Nhập URL web vpntrinhhg3!'); return; }
    localStorage.setItem(LS.SITE_URL, origin);
    $('siteFetchStatus').textContent = 'Đang kéo /api/public/config & /api/public/translations...';
    try {
      const [cfgRes, trRes] = await Promise.all([
        fetch(origin + '/api/public/config?_t=' + Date.now()),
        fetch(origin + '/api/public/translations?_t=' + Date.now())
      ]);
      if (!cfgRes.ok) throw new Error(`HTTP ${cfgRes.status} từ /api/public/config`);
      const cfg = await cfgRes.json();
      if (Array.isArray(cfg.packages)) kvData.pkg = cfg.packages;
      if (cfg.guides) kvData.guide = cfg.guides;
      kvData.cms = {
        faqs: cfg.faqs,
        footer: cfg.footer,
        headerDrawer: cfg.headerDrawer,
        flashSale: cfg.flashSale,
        giftRules: cfg.giftRules,
        coupons: cfg.coupons,
        dock: cfg.dock
      };
      updateKvBadges();

      let trMsg = '';
      if (trRes.ok) {
        const trJson = await trRes.json();
        if (trJson && trJson.vi && Object.keys(trJson.vi).length) {
          parseOldJsonText(JSON.stringify(trJson));
          trMsg = ` + ${Object.keys(trJson.vi).length} khóa bản dịch cũ`;
        }
      }
      $('siteFetchStatus').textContent = `✔ Đã kéo thành công từ ${origin}${trMsg}`;
      addLog(`Kéo KV công khai thành công từ ${origin}${trMsg}`, 'ok');
      toast('Đã kéo KV công khai thành công');
    } catch (e) {
      $('siteFetchStatus').textContent = `✖ Lỗi: ${e.message}`;
      addLog(`Lỗi kéo KV từ ${origin}: ${e.message}`, 'err');
      toast('Không kéo được KV: ' + e.message);
    }
  }

  async function testWorkerConnection() {
    const url = $('workerUrlInput').value.trim().replace(/\/$/, '');
    if (!url) { toast('Vui lòng nhập URL Worker!'); return; }
    persistModelsConfig();
    localStorage.setItem(LS.WORKER_URL, url);
    $('workerSecretsStatus').textContent = 'Đang kiểm tra kết nối...';
    try {
      const r = await fetch(url + '/');
      const j = await r.json();
      const secrets = j.secrets || { groq: !!j.hasKey };
      const chips = Object.entries(secrets).map(([k, v]) =>
        `<span class="chip ${v ? 'chip-amber' : 'chip-slate'}">${k.toUpperCase()}: ${v ? 'OK' : 'Thiếu Secret'}</span>`
      ).join('');
      $('workerSecretsStatus').innerHTML = `<span>✔ Worker (${escHtml(j.bridge || 'v2')}) kết nối tốt · Token: ${j.needToken ? 'Có' : 'Không'}</span> ${chips}`;
      addLog(`Kiểm tra Worker OK (${url})`, 'ok');
    } catch (e) {
      $('workerSecretsStatus').textContent = `✖ Không kết nối được Worker: ${e.message}`;
      addLog(`Lỗi kết nối Worker: ${e.message}`, 'err');
    }
  }

  /* ===== BIND ALL EVENTS ===== */
  function bindEvents() {
    // Rail navigation & collapse
    document.querySelectorAll('.rail-item').forEach((btn) => {
      btn.addEventListener('click', () => switchScreen(btn.dataset.screen));
    });
    if (localStorage.getItem(LS.RAIL) === '1') $('appRail').classList.add('collapsed');
    $('btnToggleRail').addEventListener('click', () => {
      const c = $('appRail').classList.toggle('collapsed');
      localStorage.setItem(LS.RAIL, c ? '1' : '0');
    });

    // Top bar actions
    $('topModelSelect').addEventListener('change', (e) => {
      modelConfig.activeModelId = e.target.value;
      editingModelId = e.target.value;
      persistModelsConfig();
      renderModelsUi();
      toast('Đã đổi model: ' + (getActiveModel()?.label || ''));
    });
    $('btnRunTop').addEventListener('click', () => runTranslate());
    $('btnStopTop').addEventListener('click', () => {
      stopFlag = true;
      if (activeCtrl) activeCtrl.abort();
      addLog('Đang dừng theo yêu cầu...', 'warn');
    });
    $('btnCopyJsonTop').addEventListener('click', () => {
      const data = buildTranslationsExport();
      if (data) copyText(JSON.stringify(data, null, 2), 'Đã copy translations.json vào Clipboard!');
    });

    // Screen 1: Sources
    $('fileCodeInput').addEventListener('change', (e) => { if (e.target.files.length) addCodeFileObjects(e.target.files); e.target.value = ''; });
    const dz = $('codeDropzone');
    ['dragenter', 'dragover'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add('dragover'); }));
    ['dragleave', 'drop'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove('dragover'); }));
    dz.addEventListener('drop', (e) => { if (e.dataTransfer.files.length) addCodeFileObjects(e.dataTransfer.files); });
    $('loadedCodeList').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-rm-file]');
      if (!btn) return;
      codeFiles = codeFiles.filter((x) => x.id !== btn.dataset.rmFile);
      renderCodeFilesList();
    });

    $('btnScanAll').addEventListener('click', runFullScan);
    const savedSiteUrl = localStorage.getItem(LS.SITE_URL);
    if (savedSiteUrl) $('siteOriginInput').value = savedSiteUrl;
    $('btnFetchSiteKv').addEventListener('click', fetchLiveSiteKv);

    // KV file inputs & paste drawer
    [['fileKvPkg', 'pkg'], ['fileKvGuide', 'guide'], ['fileKvCms', 'cms']].forEach(([inpId, k]) => {
      $(inpId).addEventListener('change', (e) => {
        const f = e.target.files[0]; if (!f) return;
        const rd = new FileReader();
        rd.onload = () => {
          try { kvData[k] = JSON.parse(rd.result); updateKvBadges(); toast(`Đã nạp KV ${k.toUpperCase()}`); }
          catch { toast(`File KV ${k.toUpperCase()} không phải JSON hợp lệ!`); }
        };
        rd.readAsText(f, 'utf-8');
        e.target.value = '';
      });
    });
    document.querySelectorAll('[data-kv-paste]').forEach((b) => {
      b.addEventListener('click', () => {
        activeKvPasteTarget = b.dataset.kvPaste;
        $('kvPasteTitle').textContent = `Dán JSON cho ${activeKvPasteTarget.toUpperCase()}`;
        $('kvPasteArea').value = kvData[activeKvPasteTarget] ? JSON.stringify(kvData[activeKvPasteTarget], null, 2) : '';
        $('kvPasteDrawer').classList.remove('hidden');
      });
    });
    document.querySelectorAll('[data-kv-clear]').forEach((b) => {
      b.addEventListener('click', () => { kvData[b.dataset.kvClear] = null; updateKvBadges(); });
    });
    $('btnCloseKvPaste').addEventListener('click', () => $('kvPasteDrawer').classList.add('hidden'));
    $('btnApplyKvPaste').addEventListener('click', () => {
      if (!activeKvPasteTarget) return;
      try {
        kvData[activeKvPasteTarget] = JSON.parse($('kvPasteArea').value);
        updateKvBadges();
        $('kvPasteDrawer').classList.add('hidden');
        toast(`Đã áp dụng KV ${activeKvPasteTarget.toUpperCase()}`);
      } catch { toast('JSON không hợp lệ!'); }
    });

    // Old translations
    $('fileOldJson').addEventListener('change', (e) => {
      const f = e.target.files[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => parseOldJsonText(rd.result);
      rd.readAsText(f, 'utf-8');
      e.target.value = '';
    });
    $('btnApplyOldPaste').addEventListener('click', () => parseOldJsonText($('oldJsonPaste').value));
    $('btnClearOldJson').addEventListener('click', () => {
      oldMap = {};
      $('oldJsonPaste').value = '';
      $('oldJsonChip').textContent = 'Chưa nạp';
      $('oldJsonChip').className = 'chip chip-blue';
      rows.forEach((r) => { if (r.reuse) { r.en = ''; r.zh = ''; r.reuse = false; } });
      renderDataGrid();
      toast('Đã xóa bộ nhớ translations cũ');
    });

    // Extra terms
    $('btnSaveExtraTerms').addEventListener('click', () => {
      modelConfig.extraTerms = $('extraTermsInput').value.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
      persistModelsConfig();
      toast('Đã lưu từ khóa quét mở rộng');
    });

    // Screen 2: Data-Grid
    $('kindFilterTabs').addEventListener('click', (e) => {
      const b = e.target.closest('.kind-tab');
      if (!b) return;
      activeKindTab = b.dataset.kind;
      document.querySelectorAll('.kind-tab').forEach((t) => t.classList.toggle('active', t === b));
      renderDataGrid();
    });
    $('gridSearch').addEventListener('input', renderDataGrid);
    $('gridStateFilter').addEventListener('change', renderDataGrid);

    $('btnAddManual').addEventListener('click', () => {
      const txt = normWs($('manualAddInput').value);
      if (!txt) return;
      const key = keyOf(txt);
      if (byKey[key]) {
        $('gridSearch').value = txt;
        renderDataGrid();
        toast('Chuỗi này đã có trong bảng!');
        return;
      }
      const nr = { key, vi: txt, kinds: ['tay'], dyn: /\{\d+\}/.test(txt), n: 1, skip: false, en: '', zh: '', reuse: false, tries: 0 };
      rows.unshift(nr);
      byKey[key] = nr;
      $('manualAddInput').value = '';
      renderDataGrid();
      toast('Đã thêm chuỗi thủ công');
    });

    $('chkSelectAll').addEventListener('change', (e) => {
      const vis = getFilteredRows();
      if (e.target.checked) vis.forEach((r) => selectedKeys.add(r.key));
      else vis.forEach((r) => selectedKeys.delete(r.key));
      vis.forEach(paintRowDom);
      updateBulkBar(vis);
    });

    $('gridBody').addEventListener('change', (e) => {
      const chk = e.target.closest('input[data-act="sel"]');
      if (!chk) return;
      const k = chk.closest('tr').dataset.k;
      if (chk.checked) selectedKeys.add(k); else selectedKeys.delete(k);
      paintRowDom(byKey[k]);
      updateBulkBar();
    });

    $('gridBody').addEventListener('input', (e) => {
      const ta = e.target.closest('textarea[data-f]');
      if (!ta) return;
      const r = byKey[ta.closest('tr').dataset.k];
      r[ta.dataset.f] = ta.value;
      r.reuse = false;
      paintRowDom(r);
      renderGridStats();
    });

    $('gridBody').addEventListener('click', (e) => {
      const tr = e.target.closest('tr[data-k]');
      if (!tr) return;
      const r = byKey[tr.dataset.k];
      const cp = e.target.closest('button[data-copy]');
      if (cp) {
        const f = cp.dataset.copy;
        copyText(r[f] || '', `Đã copy ô ${f.toUpperCase()}`);
        return;
      }
      const act = e.target.closest('button[data-act]');
      if (!act) return;
      if (act.dataset.act === 'toggleskip') {
        r.skip = !r.skip;
        renderDataGrid();
      } else if (act.dataset.act === 'reone') {
        r.skip = false; r.tries = 0;
        runTranslate([r]);
      }
    });

    // Bulk actions
    $('btnBulkClearSel').addEventListener('click', () => { selectedKeys.clear(); renderDataGrid(); });
    $('btnBulkSkip').addEventListener('click', () => {
      selectedKeys.forEach((k) => { if (byKey[k]) byKey[k].skip = true; });
      renderDataGrid();
      toast(`Đã bỏ qua ${selectedKeys.size} dòng`);
    });
    $('btnBulkUnskip').addEventListener('click', () => {
      selectedKeys.forEach((k) => { if (byKey[k]) byKey[k].skip = false; });
      renderDataGrid();
      toast(`Đã khôi phục ${selectedKeys.size} dòng`);
    });
    $('btnBulkClearTrans').addEventListener('click', () => {
      selectedKeys.forEach((k) => {
        const r = byKey[k];
        if (r) { r.en = ''; r.zh = ''; r.reuse = false; r.tries = 0; }
      });
      renderDataGrid();
      toast('Đã xóa bản dịch các dòng chọn');
    });
    $('btnBulkRetranslate').addEventListener('click', () => {
      const list = [...selectedKeys].map((k) => byKey[k]).filter(Boolean);
      if (!list.length) return;
      list.forEach((r) => { r.skip = false; r.tries = 0; });
      runTranslate(list);
    });

    // Screen 3: Models & Worker
    $('workerUrlInput').addEventListener('change', () => {
      localStorage.setItem(LS.WORKER_URL, $('workerUrlInput').value.trim());
      persistModelsConfig();
    });
    $('workerTokenInput').addEventListener('change', () => localStorage.setItem(LS.WORKER_TOK, $('workerTokenInput').value.trim()));
    $('btnTestWorker').addEventListener('click', testWorkerConnection);

    $('modelPresetList').addEventListener('click', (e) => {
      const btn = e.target.closest('.model-item');
      if (!btn) return;
      editingModelId = btn.dataset.mid;
      modelConfig.activeModelId = editingModelId;
      persistModelsConfig();
      renderModelsUi();
    });
    $('btnNewModelPreset').addEventListener('click', () => {
      const id = 'custom-' + Date.now();
      editingModelId = id;
      fillModelForm({
        id, label: 'Custom Model', provider: 'groq', model: '',
        tier: '100% Free', rpm: 20, rpd: 500, tpm: 6000, tpd: 100000,
        batchReserve: 2400, maxOutputTokens: 3000, minDelayMs: 2000, extra: {}, notes: ''
      });
      $('editingModelBadge').textContent = 'Tạo mới';
    });
    $('btnSaveModelPreset').addEventListener('click', saveModelFromForm);
    $('btnDeleteModelPreset').addEventListener('click', () => {
      if (modelConfig.models.length <= 1) { toast('Phải giữ ít nhất 1 model!'); return; }
      modelConfig.models = modelConfig.models.filter((m) => m.id !== editingModelId);
      modelConfig.activeModelId = modelConfig.models[0].id;
      editingModelId = modelConfig.activeModelId;
      persistModelsConfig();
      renderModelsUi();
      toast('Đã xóa preset model');
    });
    $('btnResetDefaultModels').addEventListener('click', async () => {
      localStorage.removeItem(LS.CFG);
      await loadModelsConfig();
      toast('Đã khôi phục preset mặc định từ repo');
    });
    $('btnDownloadModelsCfg').addEventListener('click', () => dlJson('models.config.json', cleanModelConfigForRepo()));
    $('btnCopyModelsCfg').addEventListener('click', () => copyText(JSON.stringify(cleanModelConfigForRepo(), null, 2), 'Đã copy models.config.json!'));
    $('btnPushModelsGithub').addEventListener('click', pushModelsConfigToGithub);

    // Screen 4: Export & Logs
    $('btnExportTrans').addEventListener('click', () => {
      const d = buildTranslationsExport();
      if (d) { dlJson('translations.json', d); addLog(`Đã tải translations.json (${Object.keys(d.vi).length} chuỗi).`, 'ok'); }
    });
    $('btnCopyTrans').addEventListener('click', () => {
      const d = buildTranslationsExport();
      if (d) copyText(JSON.stringify(d, null, 2), 'Đã copy translations.json!');
    });
    $('btnExportSourceVi').addEventListener('click', () => {
      const act = rows.filter((r) => !r.skip);
      if (!act.length) { toast('Chưa có dữ liệu!'); return; }
      const strings = {};
      act.forEach((r) => { strings[r.key] = r.vi; });
      dlJson('translations_source_vi.json', { version: new Date().toISOString(), count: act.length, strings });
    });
    $('btnExportConfig2').addEventListener('click', () => dlJson('models.config.json', cleanModelConfigForRepo()));
    $('btnCopyLog').addEventListener('click', () => copyText($('logBox').innerText, 'Đã copy nhật ký!'));
    $('btnClearLog').addEventListener('click', () => { logs = []; $('logBox').innerHTML = ''; });
  }

  /* ===== TELEMETRY LOOP ===== */
  setInterval(() => {
    const m = getActiveModel() || DEFAULT_MODEL_CONFIG.models[0];
    const now = Date.now();
    ledger = ledger.filter((e) => e.t > now - 60000);
    const usedTpm = ledger.reduce((s, e) => s + e.tokens, 0);
    const usedRpm = ledger.length;
    const daily = getDailyUsage()[m.provider] || { reqs: 0, tokens: 0 };

    $('topChipClock').textContent = running ? fmtTimer(now - runStart) : (lastRunMs ? fmtTimer(lastRunMs) : '00:00');
    $('topChipRpm').innerHTML = `RPM: <b>${usedRpm}/${m.rpm}</b>`;
    $('topChipTpm').innerHTML = `TPM: <b>${fmtCompact(usedTpm)}/${fmtCompact(m.tpm)}</b>`;
    $('topChipDay').innerHTML = `Ngày: <b>${daily.reqs}/${fmtCompact(m.rpd)}</b> req`;
    $('topChipLive').textContent = liveMsg;
  }, 250);

  /* ===== INIT ===== */
  bindEvents();
  loadModelsConfig();
  renderDailyUsageStrip();
  addLog('Graphite Data-Grid v3 sẵn sàng (Light Mode).', 'info');
})();
