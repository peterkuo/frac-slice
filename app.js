'use strict';

(() => {
  const STORE_KEY = 'frac-slice:state:v1';
  const MAX_UNITS = 3;
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const DENOMS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

  // ---------- Safe browser storage helpers ----------
  function readStore() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && parsed.schemaVersion === 1 ? parsed : null;
    } catch {
      return null;
    }
  }

  function writeStore(data) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({ ...data, schemaVersion: 1 }));
    } catch {}
  }

  function removeStoreLang(stateObj) {
    stateObj.lang = '';
    saveState();
  }

  // ---------- Math helpers ----------
  function gcd(a, b) {
    let x = Math.abs(Math.round(a));
    let y = Math.abs(Math.round(b));
    while (y) {
      const t = x % y;
      x = y;
      y = t;
    }
    return x || 1;
  }

  function lcm(a, b) {
    return Math.abs(a * b) / gcd(a, b);
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function parseFracParam(str) {
    if (typeof str !== 'string') return null;
    const m = /^(\d{1,2})\/(\d{1,2})$/.exec(str.trim());
    if (!m) return null;
    const n = Number(m[1]);
    const d = Number(m[2]);
    if (!Number.isInteger(d) || d < 1 || d > 12) return null;
    if (!Number.isInteger(n) || n < 0 || n > d * MAX_UNITS) return null;
    return { num: n, den: d };
  }

  function fmtStr(template, vars = {}) {
    return String(template || '').replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : ''));
  }

  function fmtDecimal(n, d) {
    if (d <= 0) return '0';
    const v = n / d;
    if (Number.isInteger(v)) return String(v);
    return String(Number(v.toFixed(3)));
  }

  function fracText(n, d) {
    return `${n}/${d}`;
  }

  function mixedText(n, d) {
    if (n === 0) return '0';
    const w = Math.floor(n / d);
    const r = n % d;
    if (r === 0) return String(w);
    if (w === 0) return `${r}/${d}`;
    return `${w} ${r}/${d}`;
  }

  // ---------- Default state ----------
  const DEFAULT_STATE = {
    lang: '',
    mode: 'pie',       // 'pie' | 'bar' | 'practice'
    dual: true,
    overlay: false,
    packedA: false,
    packedB: false,
    a: { num: 1, den: 2 },
    b: { num: 2, den: 4 },
    sound: true,
    decimal: true,
    equivOpen: false,
    practiceLevel: 1,
    practiceSolved: 0,
    pdfShape: 'both',
    pdfColor: 'color',
    pdfDenoms: [1, 2, 3, 4, 6, 8, 12]
  };

  function hydrateState() {
    const saved = readStore();
    const s = {
      ...DEFAULT_STATE,
      a: { ...DEFAULT_STATE.a },
      b: { ...DEFAULT_STATE.b },
      pdfDenoms: [...DEFAULT_STATE.pdfDenoms]
    };
    if (saved) {
      if (typeof saved.lang === 'string' && Object.hasOwn(messages, saved.lang)) s.lang = saved.lang;
      if (['pie', 'bar', 'practice'].includes(saved.mode)) s.mode = saved.mode;
      if (typeof saved.dual === 'boolean') s.dual = saved.dual;
      if (typeof saved.sound === 'boolean') s.sound = saved.sound;
      if (typeof saved.decimal === 'boolean') s.decimal = saved.decimal;
      if (saved.a && Number.isInteger(saved.a.den) && saved.a.den >= 1 && saved.a.den <= 12) {
        s.a = { den: saved.a.den, num: clamp(Number(saved.a.num) || 0, 0, saved.a.den * MAX_UNITS) };
      }
      if (saved.b && Number.isInteger(saved.b.den) && saved.b.den >= 1 && saved.b.den <= 12) {
        s.b = { den: saved.b.den, num: clamp(Number(saved.b.num) || 0, 0, saved.b.den * MAX_UNITS) };
      }
      if (typeof saved.packedA === 'boolean') s.packedA = saved.packedA;
      if (typeof saved.packedB === 'boolean') s.packedB = saved.packedB;
      if ([1, 2, 3].includes(saved.practiceLevel)) s.practiceLevel = saved.practiceLevel;
      if (Number.isInteger(saved.practiceSolved) && saved.practiceSolved >= 0) s.practiceSolved = saved.practiceSolved;
      if (['pie', 'bar', 'both'].includes(saved.pdfShape)) s.pdfShape = saved.pdfShape;
      if (['color', 'bw'].includes(saved.pdfColor)) s.pdfColor = saved.pdfColor;
      if (Array.isArray(saved.pdfDenoms) && saved.pdfDenoms.length) {
        const clean = [...new Set(saved.pdfDenoms.filter(d => Number.isInteger(d) && d >= 1 && d <= 12))];
        if (clean.length) s.pdfDenoms = clean.sort((x, y) => x - y);
      }
    }

    // URL fragment parameters override initial view without clobbering saved lang
    try {
      const hash = location.hash.replace(/^#/, '');
      if (hash) {
        const params = new URLSearchParams(hash);
        const m = params.get('mode');
        if (['pie', 'bar', 'practice'].includes(m)) s.mode = m;
        const pa = parseFracParam(params.get('a'));
        if (pa) s.a = pa;
        const pb = parseFracParam(params.get('b'));
        if (pb) s.b = pb;
        if (params.get('ov') === '1') s.overlay = true;
        if (params.get('cmp') === '0') s.dual = false;
        if (params.get('cmp') === '1') s.dual = true;
        if (params.get('pa') === '1') s.packedA = true;
        else if (params.get('pa') === '0') s.packedA = false;
        if (params.get('pb') === '1') s.packedB = true;
        else if (params.get('pb') === '0') s.packedB = false;
      }
    } catch {}

    return s;
  }

  let state = hydrateState();
  let lastBoardMode = state.mode === 'bar' ? 'bar' : 'pie';
  let undoSnapshot = null;
  let toastTimer = null;

  // Practice session state
  let practiceQ = null;
  let practicePickedIdx = -1;
  let practiceMatched = false;

  // Drag overlay state
  let dragging = null;

  // ---------- Element refs ----------
  const el = id => document.getElementById(id);

  const refs = {
    brandTitle: el('brandTitle'),
    version: el('version'),
    shareBtn: el('shareBtn'),
    language: el('language'),
    help: el('help'),
    tabPie: el('tabPie'),
    tabBar: el('tabBar'),
    tabPractice: el('tabPractice'),
    trayCountToggle: el('trayCountToggle'),
    boardView: el('boardView'),
    practiceView: el('practiceView'),
    stage: el('stage'),
    trayACard: el('trayACard'),
    trayBCard: el('trayBCard'),
    dragHandleB: el('dragHandleB'),
    canvasA: el('canvasA'),
    canvasB: el('canvasB'),
    dragGhost: el('dragGhost'),
    readoutA: el('readoutA'),
    readoutB: el('readoutB'),
    decimalA: el('decimalA'),
    decimalB: el('decimalB'),
    denValA: el('denValA'),
    chipsA: el('chipsA'),
    numDownA: el('numDownA'),
    numUpA: el('numUpA'),
    packNoteA: el('packNoteA'),
    denValB: el('denValB'),
    chipsB: el('chipsB'),
    numDownB: el('numDownB'),
    numUpB: el('numUpB'),
    packNoteB: el('packNoteB'),
    compareBanner: el('compareBanner'),
    compareExpr: el('compareExpr'),
    compareVerdict: el('compareVerdict'),
    dragHintText: el('dragHintText'),
    overlayBtn: el('overlayBtn'),
    overlayBtnLabel: el('overlayBtnLabel'),
    equivBtn: el('equivBtn'),
    packBtn: el('packBtn'),
    packBtnLabel: el('packBtnLabel'),
    pdfOpenBtn: el('pdfOpenBtn'),
    equivPanel: el('equivPanel'),
    equivCloseBtn: el('equivCloseBtn'),
    equivSummary: el('equivSummary'),
    equivCommonVisual: el('equivCommonVisual'),
    equivList: el('equivList'),
    lv1Btn: el('lv1Btn'),
    lv2Btn: el('lv2Btn'),
    lv3Btn: el('lv3Btn'),
    practiceScore: el('practiceScore'),
    practiceTargetVisual: el('practiceTargetVisual'),
    practiceTargetLabel: el('practiceTargetLabel'),
    practiceChoices: el('practiceChoices'),
    practiceFeedbackVisual: el('practiceFeedbackVisual'),
    practiceFeedbackText: el('practiceFeedbackText'),
    practiceNextBtn: el('practiceNextBtn'),
    practiceResetBtn: el('practiceResetBtn'),
    toast: el('toast'),
    toastText: el('toastText'),
    toastUndoBtn: el('toastUndoBtn'),
    errorBanner: el('errorBanner'),
    errorText: el('errorText'),
    errorReloadBtn: el('errorReloadBtn'),
    pdfDialog: el('pdfDialog'),
    pdfClose: el('pdfClose'),
    pdfShapeBothBtn: el('pdfShapeBothBtn'),
    pdfShapePieBtn: el('pdfShapePieBtn'),
    pdfShapeBarBtn: el('pdfShapeBarBtn'),
    pdfColorInkBtn: el('pdfColorInkBtn'),
    pdfColorBwBtn: el('pdfColorBwBtn'),
    pdfDenomGrid: el('pdfDenomGrid'),
    pdfDownloadBtn: el('pdfDownloadBtn'),
    pdfPrintBtn: el('pdfPrintBtn'),
    pdfStatus: el('pdfStatus'),
    printSheet: el('printSheet'),
    helpDialog: el('helpDialog'),
    soundToggle: el('soundToggle'),
    decimalToggle: el('decimalToggle'),
    resetTraysBtn: el('resetTraysBtn'),
    feedback: el('feedback')
  };

  function saveState() {
    writeStore(state);
    syncHash();
  }

  function syncHash() {
    try {
      const p = new URLSearchParams();
      p.set('mode', state.mode);
      p.set('a', `${state.a.num}/${state.a.den}`);
      p.set('b', `${state.b.num}/${state.b.den}`);
      if (state.overlay) p.set('ov', '1');
      if (!state.dual) p.set('cmp', '0');
      if (state.packedA) p.set('pa', '1');
      if (state.packedB) p.set('pb', '1');
      const nextHash = '#' + p.toString();
      if (location.hash !== nextHash) {
        history.replaceState(history.state, '', location.pathname + location.search + nextHash);
      }
    } catch {}
  }

  function currentLang() {
    return document.documentElement.lang || 'en';
  }

  function t(key, vars) {
    const lang = currentLang();
    const dict = messages[lang] || messages.en;
    const raw = dict[key] ?? messages.en[key] ?? key;
    return vars ? fmtStr(raw, vars) : raw;
  }

  function resolveInitialLang() {
    try {
      const q = new URLSearchParams(location.search).get('lang');
      if (q && Object.hasOwn(messages, q)) return q;
      const m = matchLanguage(q);
      if (m) return m;
    } catch {}
    if (state.lang && Object.hasOwn(messages, state.lang)) return state.lang;
    return detectLanguage(navigator.languages, navigator.language);
  }

  // ---------- Safe rich-text builder (**bold** only) ----------
  function fillRichText(node, text) {
    node.replaceChildren();
    const parts = String(text || '').split(/(\*\*[^*]+\*\*)/g);
    for (const part of parts) {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        const strong = document.createElement('strong');
        strong.textContent = part.slice(2, -2);
        node.append(strong);
      } else if (part) {
        node.append(document.createTextNode(part));
      }
    }
  }

  function hideToast() {
    clearTimeout(toastTimer);
    try {
      if (typeof refs.toast.hidePopover === 'function' && refs.toast.matches(':popover-open')) {
        refs.toast.hidePopover();
      }
    } catch {}
    refs.toast.hidden = true;
  }

  function showToast(msg, withUndo = false) {
    clearTimeout(toastTimer);
    refs.toastText.textContent = msg;
    refs.toastUndoBtn.hidden = !withUndo;
    refs.toast.hidden = false;
    try {
      if (typeof refs.toast.showPopover === 'function') {
        if (refs.toast.matches(':popover-open')) refs.toast.hidePopover();
        refs.toast.showPopover();
      }
    } catch {}
    toastTimer = setTimeout(hideToast, withUndo ? 4200 : 1850);
  }

  function createSvgEl(tag, attrs = {}) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      node.setAttribute(k, String(v));
    }
    return node;
  }

  // ---------- Fraction readout DOM ----------
  function buildVFrac(num, den, sizeClass = '') {
    const wrap = document.createElement('span');
    wrap.className = 'vfrac' + (sizeClass ? ' ' + sizeClass : '');
    const nEl = document.createElement('span');
    nEl.className = 'num';
    nEl.textContent = String(num);
    const bar = document.createElement('span');
    bar.className = 'bar';
    const dEl = document.createElement('span');
    dEl.className = 'den';
    dEl.textContent = String(den);
    wrap.append(nEl, bar, dEl);
    return wrap;
  }

  function renderReadout(container, frac, packed) {
    container.replaceChildren();
    if (packed && frac.num >= frac.den) {
      const w = Math.floor(frac.num / frac.den);
      const r = frac.num % frac.den;
      const wSpan = document.createElement('span');
      wSpan.className = 'whole-num';
      wSpan.textContent = String(w);
      container.append(wSpan);
      if (r > 0) container.append(buildVFrac(r, frac.den, 'lg'));
    } else {
      container.append(buildVFrac(frac.num, frac.den, 'lg'));
    }
  }

  // ---------- SVG geometry generators ----------
  function polarToCartesian(cx, cy, r, angleDeg) {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  }

  function sectorPath(cx, cy, r, startDeg, endDeg) {
    const s = polarToCartesian(cx, cy, r, endDeg);
    const e = polarToCartesian(cx, cy, r, startDeg);
    const largeArc = endDeg - startDeg <= 180 ? 0 : 1;
    return `M ${cx} ${cy} L ${s.x.toFixed(2)} ${s.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 0 ${e.x.toFixed(2)} ${e.y.toFixed(2)} Z`;
  }

  function createPieUnitSvg(den, filledCount, opts = {}) {
    const {
      color = '#c86d51',
      stroke = '#974830',
      labelColor = '#fffdf8',
      overlayFrac = null,
      commonDen = null,
      interactive = false,
      unitIndex = 0,
      trayKey = 'a',
      sizeClass = '',
      isPackedWhole = false,
      showLabel = true
    } = opts;

    const svg = createSvgEl('svg', {
      viewBox: '0 0 220 220',
      class: 'pie-svg' + (sizeClass ? ' ' + sizeClass : '') + (isPackedWhole ? ' packed-whole-box' : ''),
      role: interactive ? 'group' : 'img',
      'aria-label': `${filledCount}/${den}`
    });

    const cx = 110, cy = 110, outerR = 100, innerR = 88;

    // Wooden outer rim
    svg.append(createSvgEl('circle', {
      cx, cy, r: outerR,
      fill: isPackedWhole ? '#d8c29f' : '#c4a882',
      stroke: isPackedWhole ? '#9e7428' : '#8c6f4e',
      'stroke-width': isPackedWhole ? 3 : 2
    }));

    // Recessed empty slot bed
    svg.append(createSvgEl('circle', {
      cx, cy, r: innerR,
      fill: '#ebe4d6',
      stroke: '#8c6f4e',
      'stroke-width': 1.2
    }));

    // Wedges
    for (let i = 0; i < den; i++) {
      const a0 = (360 * i) / den;
      const a1 = (360 * (i + 1)) / den;
      const isFilled = i < filledCount;
      const targetNum = unitIndex * den + (isFilled ? i : i + 1);

      const node = den === 1
        ? createSvgEl('circle', {
            cx, cy, r: innerR - 0.5,
            fill: isFilled ? color : '#ebe4d6',
            stroke: isFilled ? stroke : '#cfc6b6',
            'stroke-width': isFilled ? 1.8 : 1.1
          })
        : createSvgEl('path', {
            d: sectorPath(cx, cy, innerR - 0.5, a0, a1),
            fill: isFilled ? color : '#ebe4d6',
            stroke: isFilled ? stroke : '#cfc6b6',
            'stroke-width': isFilled ? 1.6 : 1.0,
            'stroke-linejoin': 'round'
          });

      if (interactive) {
        node.setAttribute('class', 'slice-btn');
        node.setAttribute('tabindex', '0');
        node.setAttribute('role', 'button');
        node.setAttribute('aria-label', `${trayKey.toUpperCase()} ${targetNum}/${den}`);
        const act = () => setTrayNum(trayKey, isFilled && i === filledCount - 1 ? unitIndex * den + i : unitIndex * den + i + 1);
        node.addEventListener('click', act);
        node.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            act();
          }
        });
      }
      svg.append(node);

      // Subtle inner wood bevel highlight on filled piece
      if (isFilled && showLabel && den <= 12) {
        const mid = (a0 + a1) / 2;
        const lr = den === 1 ? 0 : den <= 3 ? 42 : den <= 6 ? 53 : 60;
        const pt = polarToCartesian(cx, cy, lr, mid);
        const label = createSvgEl('text', {
          x: pt.x.toFixed(1),
          y: (pt.y + 4).toFixed(1),
          'text-anchor': 'middle',
          fill: labelColor,
          'font-size': den === 1 ? '22' : den <= 4 ? '14' : den <= 8 ? '11.5' : '9.5',
          'font-weight': '700',
          'pointer-events': 'none'
        });
        label.textContent = isPackedWhole && den > 1 ? `1/${den}` : den === 1 ? '1' : `1/${den}`;
        svg.append(label);
      }
    }

    // Optional common-denominator faint dashed grid lines
    if (commonDen && commonDen > den && commonDen <= 36) {
      for (let i = 0; i < commonDen; i++) {
        const a = (360 * i) / commonDen;
        const p = polarToCartesian(cx, cy, innerR, a);
        svg.append(createSvgEl('line', {
          x1: cx, y1: cy, x2: p.x.toFixed(1), y2: p.y.toFixed(1),
          stroke: 'rgba(44, 42, 37, 0.42)',
          'stroke-width': 1,
          'stroke-dasharray': '3 3',
          'pointer-events': 'none'
        }));
      }
    }

    // Optional semi-transparent B overlay onto tray A
    if (overlayFrac && overlayFrac.num > 0) {
      const ovFilled = clamp(overlayFrac.num - unitIndex * overlayFrac.den, 0, overlayFrac.den);
      for (let i = 0; i < ovFilled; i++) {
        const a0 = (360 * i) / overlayFrac.den;
        const a1 = (360 * (i + 1)) / overlayFrac.den;
        const ovNode = overlayFrac.den === 1
          ? createSvgEl('circle', {
              cx, cy, r: innerR - 2,
              fill: 'rgba(75, 125, 114, 0.44)',
              stroke: '#24473f',
              'stroke-width': 2.2,
              'pointer-events': 'none'
            })
          : createSvgEl('path', {
              d: sectorPath(cx, cy, innerR - 2, a0, a1),
              fill: 'rgba(75, 125, 114, 0.44)',
              stroke: '#24473f',
              'stroke-width': 2,
              'pointer-events': 'none'
            });
        svg.append(ovNode);
      }
    }

    // Center peg
    svg.append(createSvgEl('circle', {
      cx, cy, r: 5,
      fill: isPackedWhole ? '#9e7428' : '#8c6f4e',
      'pointer-events': 'none'
    }));
    svg.append(createSvgEl('circle', {
      cx, cy, r: 2.2,
      fill: '#f6f3ec',
      'pointer-events': 'none'
    }));

    // Packed whole badge
    if (isPackedWhole) {
      svg.append(createSvgEl('circle', {
        cx: 186, cy: 34, r: 20,
        fill: '#b8842c',
        stroke: '#fffdf8',
        'stroke-width': 2.5,
        'pointer-events': 'none'
      }));
      const txt = createSvgEl('text', {
        x: 186, y: 40,
        'text-anchor': 'middle',
        fill: '#fffdf8',
        'font-size': '18',
        'font-weight': '700',
        'pointer-events': 'none'
      });
      txt.textContent = '1';
      svg.append(txt);
    }

    return svg;
  }

  function createBarUnitSvg(den, filledCount, opts = {}) {
    const {
      color = '#c86d51',
      stroke = '#974830',
      labelColor = '#fffdf8',
      overlayFrac = null,
      commonDen = null,
      interactive = false,
      unitIndex = 0,
      trayKey = 'a',
      isPackedWhole = false,
      height = 54
    } = opts;

    const W = 320;
    const H = height;
    const pad = 4;
    const innerW = W - pad * 2;
    const innerH = H - pad * 2;
    const segW = innerW / den;

    const svg = createSvgEl('svg', {
      viewBox: `0 0 ${W} ${H}`,
      class: 'bar-svg' + (isPackedWhole ? ' packed-whole-box' : ''),
      role: interactive ? 'group' : 'img',
      'aria-label': `${filledCount}/${den}`
    });

    // Outer wooden tray trough
    svg.append(createSvgEl('rect', {
      x: 1, y: 1, width: W - 2, height: H - 2, rx: 9,
      fill: isPackedWhole ? '#d8c29f' : '#c4a882',
      stroke: isPackedWhole ? '#9e7428' : '#8c6f4e',
      'stroke-width': isPackedWhole ? 2.4 : 1.6
    }));
    svg.append(createSvgEl('rect', {
      x: pad, y: pad, width: innerW, height: innerH, rx: 6,
      fill: '#ebe4d6'
    }));

    for (let i = 0; i < den; i++) {
      const x = pad + i * segW;
      const isFilled = i < filledCount;
      const rect = createSvgEl('rect', {
        x: x + 0.75, y: pad + 0.75,
        width: Math.max(1, segW - 1.5), height: innerH - 1.5,
        rx: 4,
        fill: isFilled ? color : '#ebe4d6',
        stroke: isFilled ? stroke : '#cfc6b6',
        'stroke-width': isFilled ? 1.5 : 1
      });
      if (interactive) {
        rect.setAttribute('class', 'slice-btn');
        rect.setAttribute('tabindex', '0');
        rect.setAttribute('role', 'button');
        const targetNum = isFilled && i === filledCount - 1 ? unitIndex * den + i : unitIndex * den + i + 1;
        rect.setAttribute('aria-label', `${trayKey.toUpperCase()} ${targetNum}/${den}`);
        const act = () => setTrayNum(trayKey, targetNum);
        rect.addEventListener('click', act);
        rect.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            act();
          }
        });
      }
      svg.append(rect);

      if (isFilled && innerH >= 28) {
        const label = createSvgEl('text', {
          x: (x + segW / 2).toFixed(1),
          y: (pad + innerH / 2 + 4).toFixed(1),
          'text-anchor': 'middle',
          fill: labelColor,
          'font-size': den <= 6 ? '13' : den <= 9 ? '11' : '9.5',
          'font-weight': '700',
          'pointer-events': 'none'
        });
        label.textContent = den === 1 ? '1' : `1/${den}`;
        svg.append(label);
      }
    }

    // Optional common denominator dashed ticks
    if (commonDen && commonDen > den && commonDen <= 36) {
      for (let i = 1; i < commonDen; i++) {
        const x = pad + (innerW * i) / commonDen;
        svg.append(createSvgEl('line', {
          x1: x.toFixed(1), y1: pad, x2: x.toFixed(1), y2: pad + innerH,
          stroke: 'rgba(44, 42, 37, 0.44)',
          'stroke-width': 1,
          'stroke-dasharray': '3 2',
          'pointer-events': 'none'
        }));
      }
    }

    // Optional semi-transparent B overlay onto bar A
    if (overlayFrac && overlayFrac.num > 0) {
      const ovFilled = clamp(overlayFrac.num - unitIndex * overlayFrac.den, 0, overlayFrac.den);
      const ovW = (innerW * ovFilled) / overlayFrac.den;
      if (ovW > 0) {
        svg.append(createSvgEl('rect', {
          x: pad + 1, y: pad + 4,
          width: Math.max(2, ovW - 2), height: innerH - 8,
          rx: 5,
          fill: 'rgba(75, 125, 114, 0.44)',
          stroke: '#24473f',
          'stroke-width': 2.2,
          'pointer-events': 'none'
        }));
      }
    }

    return svg;
  }

  // ---------- Tray rendering ----------
  function renderTrayCanvas(key) {
    const isA = key === 'a';
    const frac = state[key];
    const packed = isA ? state.packedA : state.packedB;
    const container = isA ? refs.canvasA : refs.canvasB;
    const color = isA ? '#c86d51' : '#4b7d72';
    const stroke = isA ? '#974830' : '#2f574e';
    const showOverlay = isA && state.dual && state.overlay;
    const commonDen = state.equivOpen && state.dual ? lcm(state.a.den, state.b.den) : null;

    const unitCount = Math.max(1, Math.ceil(Math.max(frac.num, 1) / frac.den), showOverlay ? Math.ceil(Math.max(state.b.num, 1) / state.b.den) : 1);

    container.replaceChildren();

    if (state.mode === 'bar') {
      const wrap = document.createElement('div');
      wrap.className = 'tray-units-bar';
      const hasAnyPacked = packed && frac.num >= frac.den;
      for (let u = 0; u < unitCount; u++) {
        const filled = clamp(frac.num - u * frac.den, 0, frac.den);
        const isWhole = packed && filled === frac.den && frac.num >= frac.den;
        const row = document.createElement('div');
        row.className = 'bar-unit-wrap';
        if (hasAnyPacked) {
          const badge = document.createElement('span');
          badge.className = isWhole ? 'box-badge' : 'box-badge ghost';
          badge.textContent = '1';
          if (!isWhole) badge.setAttribute('aria-hidden', 'true');
          row.append(badge);
        }
        row.append(createBarUnitSvg(frac.den, filled, {
          color, stroke,
          overlayFrac: showOverlay ? state.b : null,
          commonDen,
          interactive: true,
          unitIndex: u,
          trayKey: key,
          isPackedWhole: isWhole,
          height: unitCount >= 3 ? 46 : 56
        }));
        wrap.append(row);
      }
      container.append(wrap);
    } else {
      const wrap = document.createElement('div');
      wrap.className = 'tray-units-pie';
      const sizeClass = unitCount === 1 ? '' : unitCount === 2 ? 'compact' : 'tiny';
      for (let u = 0; u < unitCount; u++) {
        const filled = clamp(frac.num - u * frac.den, 0, frac.den);
        const isWhole = packed && filled === frac.den && frac.num >= frac.den;
        wrap.append(createPieUnitSvg(frac.den, filled, {
          color, stroke,
          overlayFrac: showOverlay ? state.b : null,
          commonDen,
          interactive: true,
          unitIndex: u,
          trayKey: key,
          sizeClass,
          isPackedWhole: isWhole
        }));
      }
      container.append(wrap);
    }

    // Pack note under tray
    const noteEl = isA ? refs.packNoteA : refs.packNoteB;
    if (packed && frac.num >= frac.den) {
      const w = Math.floor(frac.num / frac.den);
      const r = frac.num % frac.den;
      const line1 = r === 0
        ? t('packWholeEq', { n: frac.num, d: frac.den, w })
        : t('packMixedEq', { n: frac.num, d: frac.den, w, r });
      const line2 = r === 0 ? '' : '  ·  ' + t('packDivNote', { n: frac.num, d: frac.den, w, r });
      noteEl.textContent = line1 + line2;
      noteEl.hidden = false;
    } else {
      noteEl.hidden = true;
      noteEl.textContent = '';
    }
  }

  function buildChips(container, trayKey) {
    container.replaceChildren();
    const curDen = state[trayKey].den;
    for (const d of DENOMS) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip' + (d === curDen ? (trayKey === 'a' ? ' active-a' : ' active-b') : '');
      btn.textContent = String(d);
      btn.setAttribute('aria-pressed', d === curDen ? 'true' : 'false');
      btn.setAttribute('aria-label', `${d} ${t('slicesLabel')}`);
      btn.addEventListener('click', () => setTrayDen(trayKey, d));
      container.append(btn);
    }
  }

  function renderCompareAndActions() {
    const a = state.a, b = state.b;
    const lhs = a.num * b.den;
    const rhs = b.num * a.den;
    const isEqual = state.dual && lhs === rhs;
    const sym = lhs === rhs ? '=' : lhs > rhs ? '>' : '<';
    const verdictKey = lhs === rhs ? 'compareEqual' : lhs > rhs ? 'compareGreater' : 'compareLess';

    refs.compareBanner.hidden = !state.dual;
    refs.compareBanner.classList.toggle('equal', isEqual);
    refs.compareExpr.textContent = `${fracText(a.num, a.den)}  ${sym}  ${fracText(b.num, b.den)}`;
    refs.compareVerdict.textContent = t(verdictKey);
    refs.dragHintText.hidden = state.overlay;

    refs.trayACard.classList.toggle('matched', isEqual);
    refs.trayBCard.classList.toggle('matched', isEqual);

    refs.overlayBtn.hidden = !state.dual;
    refs.overlayBtnLabel.textContent = t(state.overlay ? 'separateTrays' : 'overlayCompare');
    refs.overlayBtn.classList.toggle('act-primary', !state.overlay);

    const anyImproper = a.num >= a.den || (state.dual && b.num >= b.den);
    const anyPacked = state.packedA || (state.dual && state.packedB);
    refs.packBtnLabel.textContent = t(anyPacked ? 'unpackImproper' : 'packMixed');
    refs.packBtn.classList.toggle('act-highlight', anyImproper && !anyPacked);
  }

  function renderEquivPanel() {
    refs.equivPanel.hidden = !state.equivOpen;
    if (!state.equivOpen) return;

    const a = state.a, b = state.b;
    const g = gcd(a.num, a.den);
    const baseN = a.num === 0 ? 0 : a.num / g;
    const baseD = a.den / g;

    if (a.num === 0) {
      refs.equivSummary.textContent = t('equivNone');
    } else if (state.dual) {
      const cd = lcm(a.den, b.den);
      const aScaled = a.num * (cd / a.den);
      const bScaled = b.num * (cd / b.den);
      refs.equivSummary.textContent = t('equivCommon', {
        d: cd,
        a: `${a.num}/${a.den} = ${aScaled}/${cd}`,
        b: `${b.num}/${b.den} = ${bScaled}/${cd}`
      });
    } else {
      refs.equivSummary.textContent = `${a.num}/${a.den} = ${baseN}/${baseD}`;
    }

    // Common denominator visual bars (render full multi-unit rows without truncating improper fractions)
    refs.equivCommonVisual.replaceChildren();
    if (a.num > 0 || (state.dual && b.num > 0)) {
      const cd = state.dual ? lcm(a.den, b.den) : a.den;
      const units = Math.max(1, Math.ceil(a.num / a.den), state.dual ? Math.ceil(b.num / b.den) : 1);

      const buildCommonRow = (frac, color, stroke) => {
        const row = document.createElement('div');
        row.className = 'common-row';
        const lbl = document.createElement('span');
        lbl.className = 'common-row-label';
        lbl.textContent = `${frac.num * (cd / frac.den)}/${cd}`;
        const bars = document.createElement('div');
        bars.className = 'common-bars';
        bars.style.gridTemplateColumns = `repeat(${units}, minmax(0, 1fr))`;
        for (let u = 0; u < units; u++) {
          const filled = clamp(frac.num - u * frac.den, 0, frac.den);
          bars.append(createBarUnitSvg(frac.den, filled, {
            color, stroke, commonDen: cd, height: 34
          }));
        }
        row.append(lbl, bars);
        return row;
      };

      refs.equivCommonVisual.append(buildCommonRow(a, '#c86d51', '#974830'));
      if (state.dual) {
        refs.equivCommonVisual.append(buildCommonRow(b, '#4b7d72', '#2f574e'));
      }
      if (units > 1) {
        const cap = document.createElement('p');
        cap.className = 'sub-note muted';
        cap.textContent = `(${t('trayA')}: ${mixedText(a.num, a.den)}${state.dual ? ` · ${t('trayB')}: ${mixedText(b.num, b.den)}` : ''})`;
        refs.equivCommonVisual.append(cap);
      }
    }

    // Equivalent list within denominators 1..12
    refs.equivList.replaceChildren();
    if (a.num > 0) {
      for (let k = 1; baseD * k <= 12; k++) {
        const en = baseN * k;
        const ed = baseD * k;
        if (en > ed * MAX_UNITS) continue;
        const card = document.createElement('button');
        card.type = 'button';
        const isCurrentB = state.dual && state.b.num === en && state.b.den === ed;
        card.className = 'equiv-card' + (isCurrentB ? ' active' : '');
        card.append(buildVFrac(en, ed, 'sm'));
        card.addEventListener('click', () => {
          state.dual = true;
          state.b = { num: en, den: ed };
          state.overlay = true;
          state.packedB = false;
          FracAudio.playMatch();
          saveState();
          renderBoard();
          const rectA = refs.trayACard.getBoundingClientRect();
          if (rectA.top < 0 || rectA.top > window.innerHeight * 0.55) {
            refs.trayACard.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        });
        refs.equivList.append(card);
      }
    }
  }

  function renderBoard() {
    refs.stage.classList.toggle('single', !state.dual);
    refs.trayCountToggle.textContent = t(state.dual ? 'singleTray' : 'dualTray');
    refs.trayCountToggle.classList.toggle('active', !state.dual);

    refs.denValA.textContent = String(state.a.den);
    refs.denValB.textContent = String(state.b.den);
    renderReadout(refs.readoutA, state.a, state.packedA);
    renderReadout(refs.readoutB, state.b, state.packedB);
    refs.decimalA.textContent = state.decimal ? `= ${fmtDecimal(state.a.num, state.a.den)}` : '';
    refs.decimalB.textContent = state.decimal ? `= ${fmtDecimal(state.b.num, state.b.den)}` : '';

    buildChips(refs.chipsA, 'a');
    buildChips(refs.chipsB, 'b');
    renderTrayCanvas('a');
    renderTrayCanvas('b');
    renderCompareAndActions();
    renderEquivPanel();
  }

  // ---------- Tray mutators ----------
  function setTrayDen(key, nextDen) {
    const d = clamp(nextDen, 1, 12);
    if (d === state[key].den) return;
    const prevRatio = state[key].num / state[key].den;
    const nextNum = clamp(Math.round(prevRatio * d), 0, d * MAX_UNITS);
    state[key] = { num: nextNum, den: d };
    if (key === 'a') state.packedA = false;
    else state.packedB = false;
    FracAudio.playSlice(d);
    saveState();
    renderBoard();
  }

  function setTrayNum(key, nextNum) {
    const d = state[key].den;
    const clamped = clamp(nextNum, 0, d * MAX_UNITS);
    const prev = state[key].num;
    if (clamped === prev) return;
    state[key].num = clamped;
    if (clamped < d) {
      if (key === 'a') state.packedA = false;
      else state.packedB = false;
    }
    if (clamped > prev) FracAudio.playSnap(d);
    else FracAudio.playRemove();

    // Gentle chime when dual trays become equal
    if (state.dual && state.a.num > 0 && state.a.num * state.b.den === state.b.num * state.a.den) {
      setTimeout(() => FracAudio.playMatch(), 90);
    }
    saveState();
    renderBoard();
  }

  function togglePack() {
    const canPackA = state.a.num >= state.a.den;
    const canPackB = state.dual && state.b.num >= state.b.den;
    if (!canPackA && !canPackB) {
      const zero = state.a.num === 0 && (!state.dual || state.b.num === 0);
      showToast(t(zero ? 'packZeroNote' : 'packProperNote'));
      return;
    }
    const currentlyPacked = state.packedA || (state.dual && state.packedB);
    if (currentlyPacked) {
      state.packedA = false;
      state.packedB = false;
      FracAudio.playUnpack();
    } else {
      state.packedA = canPackA;
      state.packedB = canPackB;
      FracAudio.playPack();
    }
    saveState();
    renderBoard();
  }

  // ---------- Pointer drag-and-drop overlay (Tray B onto Tray A) ----------
  function startDrag(e) {
    if (!state.dual || e.button > 0) return;
    // Allow direct click on wedges/bars without initiating drag until pointer moves
    const startX = e.clientX;
    const startY = e.clientY;
    let moved = false;

    const move = ev => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!moved && Math.hypot(dx, dy) < 10) return;
      if (!moved) {
        moved = true;
        dragging = { active: true };
        refs.trayBCard.classList.add('is-dragging-source');
        refs.dragGhost.replaceChildren();
        const ghostSvg = state.mode === 'bar'
          ? createBarUnitSvg(state.b.den, Math.min(state.b.den, state.b.num), {
              color: '#4b7d72', stroke: '#2f574e', height: 52
            })
          : createPieUnitSvg(state.b.den, Math.min(state.b.den, state.b.num), {
              color: '#4b7d72', stroke: '#2f574e', showLabel: false
            });
        refs.dragGhost.append(ghostSvg);
        refs.dragGhost.hidden = false;
      }
      refs.dragGhost.style.left = ev.clientX + 'px';
      refs.dragGhost.style.top = ev.clientY + 'px';

      const rectA = refs.trayACard.getBoundingClientRect();
      const near =
        ev.clientX >= rectA.left - 32 &&
        ev.clientX <= rectA.right + 32 &&
        ev.clientY >= rectA.top - 32 &&
        ev.clientY <= rectA.bottom + 32;
      refs.trayACard.classList.toggle('drop-target', near);
    };

    const end = ev => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      refs.trayBCard.classList.remove('is-dragging-source');
      refs.trayACard.classList.remove('drop-target');
      refs.dragGhost.hidden = true;
      if (moved) {
        const rectA = refs.trayACard.getBoundingClientRect();
        const overA =
          ev.clientX >= rectA.left - 32 &&
          ev.clientX <= rectA.right + 32 &&
          ev.clientY >= rectA.top - 32 &&
          ev.clientY <= rectA.bottom + 32;
        if (overA) {
          state.overlay = true;
          FracAudio.playDock();
          saveState();
          renderBoard();
        }
      }
      dragging = null;
    };

    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  }

  // ---------- Practice Mode (gentle, zero-pressure equivalent matching) ----------
  function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function generateQuestion() {
    const lv = state.practiceLevel;
    const pool = lv === 1
      ? [
          { n: 1, d: 2 }, { n: 1, d: 3 }, { n: 2, d: 3 },
          { n: 1, d: 4 }, { n: 3, d: 4 }, { n: 2, d: 6 }
        ]
      : lv === 2
        ? [
            { n: 1, d: 2 }, { n: 1, d: 3 }, { n: 2, d: 3 },
            { n: 1, d: 4 }, { n: 3, d: 4 }, { n: 2, d: 5 },
            { n: 3, d: 5 }, { n: 1, d: 6 }, { n: 5, d: 6 }
          ]
        : [
            { n: 3, d: 2 }, { n: 5, d: 4 }, { n: 4, d: 3 },
            { n: 7, d: 4 }, { n: 5, d: 2 }, { n: 5, d: 3 }
          ];

    const seed = pool[randomInt(0, pool.length - 1)];
    const g = gcd(seed.n, seed.d);
    const bn = seed.n / g;
    const bd = seed.d / g;
    const maxD = lv === 1 ? 6 : 12;

    const equivs = [];
    for (let k = 1; bd * k <= maxD; k++) {
      equivs.push({ n: bn * k, d: bd * k });
    }
    const target = equivs[0];
    const matchPool = equivs.slice(1);
    const correct = matchPool.length
      ? matchPool[randomInt(0, matchPool.length - 1)]
      : { n: target.n * 2, d: target.d * 2 };

    const targetVal = target.n / target.d;
    const distractors = [];
    const used = new Set([`${correct.n}/${correct.d}`, `${target.n}/${target.d}`]);
    let tries = 0;
    while (distractors.length < 3 && tries < 80) {
      tries++;
      const d = randomInt(2, maxD);
      const maxN = lv === 3 ? d * 2 : d - 1;
      const n = randomInt(1, Math.max(1, maxN));
      const key = `${n}/${d}`;
      if (used.has(key)) continue;
      if (Math.abs(n / d - targetVal) < 0.001) continue;
      used.add(key);
      distractors.push({ n, d });
    }

    const choices = [correct, ...distractors].map(c => ({
      ...c,
      isCorrect: c.n * target.d === target.n * c.d
    }));
    // Fisher-Yates shuffle
    for (let i = choices.length - 1; i > 0; i--) {
      const j = randomInt(0, i);
      [choices[i], choices[j]] = [choices[j], choices[i]];
    }

    practiceQ = { target, choices, isMixed: lv === 3, model: lastBoardMode };
    practicePickedIdx = -1;
    practiceMatched = false;
    renderPractice();
  }

  function createMultiUnitBarRow(num, den, maxU, opts) {
    const row = document.createElement('div');
    row.className = 'practice-bar-row';
    row.style.gridTemplateColumns = `repeat(${maxU}, minmax(0, 1fr))`;
    for (let u = 0; u < maxU; u++) {
      const filled = clamp(num - u * den, 0, den);
      row.append(createBarUnitSvg(den, filled, opts));
    }
    return row;
  }

  function appendPracticeVisual(container, frac, model, opts) {
    const units = Math.max(1, Math.ceil(frac.n / frac.d));
    const isPie = model !== 'bar';
    container.classList.toggle('multi-pie', isPie && units > 1);
    for (let u = 0; u < units; u++) {
      const filled = clamp(frac.n - u * frac.d, 0, frac.d);
      if (isPie) {
        container.append(createPieUnitSvg(frac.d, filled, {
          color: opts.color,
          stroke: opts.stroke,
          showLabel: false
        }));
      } else {
        container.append(createBarUnitSvg(frac.d, filled, {
          color: opts.color,
          stroke: opts.stroke,
          height: opts.barHeight
        }));
      }
    }
  }

  function renderPractice() {
    if (!practiceQ) return;
    refs.lv1Btn.classList.toggle('active', state.practiceLevel === 1);
    refs.lv2Btn.classList.toggle('active', state.practiceLevel === 2);
    refs.lv3Btn.classList.toggle('active', state.practiceLevel === 3);
    refs.practiceScore.textContent = t('practiceCount', { n: state.practiceSolved });

    const { target, choices, isMixed, model } = practiceQ;
    refs.practiceTargetVisual.replaceChildren();
    refs.practiceTargetLabel.replaceChildren();

    appendPracticeVisual(refs.practiceTargetVisual, target, model, {
      color: '#c86d51', stroke: '#974830', barHeight: 34
    });

    if (target.n > target.d && isMixed) {
      const lbl = document.createElement('span');
      lbl.textContent = mixedText(target.n, target.d);
      refs.practiceTargetLabel.append(lbl);
    } else {
      refs.practiceTargetLabel.append(buildVFrac(target.n, target.d, 'lg'));
    }

    refs.practiceChoices.replaceChildren();
    choices.forEach((choice, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      let cls = 'choice-card';
      if (practicePickedIdx === idx) {
        cls += choice.isCorrect ? ' correct' : ' nudge';
      } else if (practiceMatched && choice.isCorrect) {
        cls += ' correct';
      }
      btn.className = cls;

      const svgBox = document.createElement('div');
      svgBox.className = 'choice-svg';
      appendPracticeVisual(svgBox, choice, model, {
        color: '#4b7d72', stroke: '#2f574e', barHeight: 28
      });
      btn.append(svgBox, buildVFrac(choice.n, choice.d, 'sm'));
      btn.addEventListener('click', () => {
        practicePickedIdx = idx;
        if (choice.isCorrect) {
          if (!practiceMatched) {
            state.practiceSolved += 1;
            saveState();
          }
          practiceMatched = true;
          FracAudio.playMatch();
          refs.practiceFeedbackText.textContent = t('practiceMatch', {
            a: isMixed ? mixedText(target.n, target.d) : fracText(target.n, target.d),
            b: fracText(choice.n, choice.d)
          });
        } else {
          FracAudio.playNudge();
          const key = choice.n * target.d < target.n * choice.d ? 'practiceSmaller' : 'practiceLarger';
          refs.practiceFeedbackText.textContent = t(key, {
            a: fracText(target.n, target.d),
            b: fracText(choice.n, choice.d)
          });
        }
        // Show calm side-by-side comparison bars with true unit denominators
        refs.practiceFeedbackVisual.replaceChildren();
        const maxU = Math.max(Math.ceil(target.n / target.d), Math.ceil(choice.n / choice.d), 1);
        refs.practiceFeedbackVisual.append(
          createMultiUnitBarRow(target.n, target.d, maxU, { color: '#c86d51', stroke: '#974830', height: 28 }),
          createMultiUnitBarRow(choice.n, choice.d, maxU, { color: '#4b7d72', stroke: '#2f574e', height: 28 })
        );
        renderPractice();
      });
      refs.practiceChoices.append(btn);
    });

    if (practicePickedIdx === -1) {
      refs.practiceFeedbackVisual.replaceChildren();
      refs.practiceFeedbackText.textContent = t('practiceHint');
    }
  }

  // ---------- PDF dialog & direct print preview ----------
  function renderPdfDialog() {
    refs.pdfShapeBothBtn.classList.toggle('active', state.pdfShape === 'both');
    refs.pdfShapePieBtn.classList.toggle('active', state.pdfShape === 'pie');
    refs.pdfShapeBarBtn.classList.toggle('active', state.pdfShape === 'bar');
    refs.pdfColorInkBtn.classList.toggle('active', state.pdfColor === 'color');
    refs.pdfColorBwBtn.classList.toggle('active', state.pdfColor === 'bw');

    refs.pdfDenomGrid.replaceChildren();
    for (const d of DENOMS) {
      const checked = state.pdfDenoms.includes(d);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'denom-check' + (checked ? ' selected' : '');
      btn.setAttribute('aria-pressed', checked ? 'true' : 'false');
      btn.textContent = d === 1 ? '1' : `1/${d}`;
      btn.addEventListener('click', () => {
        if (checked) {
          state.pdfDenoms = state.pdfDenoms.filter(x => x !== d);
        } else {
          state.pdfDenoms = [...state.pdfDenoms, d].sort((a, b) => a - b);
        }
        saveState();
        renderPdfDialog();
      });
      refs.pdfDenomGrid.append(btn);
    }
  }

  function downloadPdf() {
    if (!state.pdfDenoms.length) {
      refs.pdfStatus.textContent = t('pdfPickOne');
      return;
    }
    const bytes = FracPdf.buildFractionPdfBytes({
      shape: state.pdfShape,
      denoms: state.pdfDenoms,
      colorMode: state.pdfColor
    });
    const blob = new Blob([bytes], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('href', url);
    a.download = `frac-slice-a4-${state.pdfShape}-${state.pdfColor}.pdf`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    refs.pdfStatus.textContent = t('pdfDone');
    showToast(t('pdfDone'));
  }

  function openPrintPreview() {
    if (!state.pdfDenoms.length) {
      refs.pdfStatus.textContent = t('pdfPickOne');
      return;
    }
    refs.printSheet.replaceChildren();
    const isColor = state.pdfColor === 'color';
    if (state.pdfShape === 'pie' || state.pdfShape === 'both') {
      const page = document.createElement('div');
      page.className = 'print-page';
      const h = document.createElement('h2');
      h.textContent = `${t('appTitle')} — A4 (${t('modePie')})`;
      const grid = document.createElement('div');
      grid.className = 'print-grid-pie';
      for (const d of state.pdfDenoms) {
        const item = document.createElement('div');
        item.className = 'print-item';
        const svg = createPieUnitSvg(d, d, {
          color: isColor ? '#f0d8cf' : '#ffffff',
          stroke: isColor ? '#974830' : '#222222',
          labelColor: '#2c2a25',
          showLabel: true
        });
        svg.style.width = '180px';
        const cap = document.createElement('div');
        cap.textContent = d === 1 ? '1/1' : `1/${d} (${d})`;
        item.append(svg, cap);
        grid.append(item);
      }
      page.append(h, grid);
      refs.printSheet.append(page);
    }
    if (state.pdfShape === 'bar' || state.pdfShape === 'both') {
      const page = document.createElement('div');
      page.className = 'print-page';
      const h = document.createElement('h2');
      h.textContent = `${t('appTitle')} — A4 (${t('modeBar')})`;
      const grid = document.createElement('div');
      grid.className = 'print-grid-bar';
      for (const d of state.pdfDenoms) {
        const item = document.createElement('div');
        item.className = 'print-item print-bar-item';
        const cap = document.createElement('div');
        cap.textContent = d === 1 ? '1/1' : `1/${d}`;
        const svg = createBarUnitSvg(d, d, {
          color: isColor ? '#d9e8e4' : '#ffffff',
          stroke: isColor ? '#2f574e' : '#222222',
          labelColor: '#2c2a25',
          height: 46
        });
        item.append(cap, svg);
        grid.append(item);
      }
      page.append(h, grid);
      refs.printSheet.append(page);
    }
    try { window.print(); } catch {}
  }

  // ---------- Mode & Language switching ----------
  function renderMode() {
    const isPractice = state.mode === 'practice';
    refs.tabPie.classList.toggle('active', state.mode === 'pie');
    refs.tabBar.classList.toggle('active', state.mode === 'bar');
    refs.tabPractice.classList.toggle('active', state.mode === 'practice');
    refs.tabPie.setAttribute('aria-selected', state.mode === 'pie' ? 'true' : 'false');
    refs.tabBar.setAttribute('aria-selected', state.mode === 'bar' ? 'true' : 'false');
    refs.tabPractice.setAttribute('aria-selected', state.mode === 'practice' ? 'true' : 'false');

    refs.boardView.hidden = isPractice;
    refs.practiceView.hidden = !isPractice;
    refs.trayCountToggle.hidden = isPractice;

    if (isPractice) {
      if (!practiceQ) generateQuestion();
      else renderPractice();
    } else {
      renderBoard();
    }
  }

  function buildLanguageSelect(lang) {
    refs.language.replaceChildren();
    const autoOpt = document.createElement('option');
    autoOpt.value = 'auto';
    autoOpt.textContent = t('auto');
    refs.language.append(autoOpt);
    for (const [code, dict] of Object.entries(messages)) {
      const opt = document.createElement('option');
      opt.value = code;
      opt.textContent = dict.name;
      refs.language.append(opt);
    }
    refs.language.value = state.lang ? state.lang : 'auto';
    refs.language.setAttribute('aria-label', messages[lang].language);
  }

  function applyLanguage(lang) {
    const valid = Object.hasOwn(messages, lang) ? lang : 'en';
    document.documentElement.lang = valid;
    document.documentElement.dir = valid === 'ar' ? 'rtl' : 'ltr';
    document.title = messages[valid].appTitle;
    refs.version.textContent = `${RELEASE} · ${messages[valid].betaLabel} by TaiOne`;

    for (const node of document.querySelectorAll('[data-text]')) {
      const key = node.dataset.text;
      if (key && messages[valid][key]) node.textContent = messages[valid][key];
    }
    for (const node of document.querySelectorAll('[data-rich]')) {
      const key = node.dataset.rich;
      if (key && messages[valid][key]) fillRichText(node, messages[valid][key]);
    }

    // Update feedback link lang param without leaking any personal state
    if (refs.feedback) {
      refs.feedback.setAttribute('href', `https://peterkuo.github.io/webApps/feedback/?app=frac-slice&v=${encodeURIComponent(RELEASE)}&lang=${encodeURIComponent(valid)}`);
    }

    // Keep accessible labels synced
    refs.shareBtn.setAttribute('aria-label', messages[valid].share);
    refs.shareBtn.setAttribute('title', messages[valid].share);
    refs.help.setAttribute('aria-label', messages[valid].help);
    refs.numDownA.setAttribute('aria-label', messages[valid].minusPiece);
    refs.numUpA.setAttribute('aria-label', messages[valid].plusPiece);
    refs.numDownB.setAttribute('aria-label', messages[valid].minusPiece);
    refs.numUpB.setAttribute('aria-label', messages[valid].plusPiece);

    buildLanguageSelect(valid);
    renderMode();
    if (refs.pdfDialog.open) renderPdfDialog();
  }

  // ---------- Share link (R053: interactive/parameterized tool -> main bar) ----------
  async function shareCurrentState() {
    syncHash();
    const base = /^https?:$/.test(location.protocol)
      ? location.origin + location.pathname
      : 'https://peterkuo.github.io/frac-slice/';
    const langQuery = state.lang ? `?lang=${encodeURIComponent(state.lang)}` : '';
    const url = `${base}${langQuery}${location.hash}`;
    const title = t('appTitle');
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
        showToast(t('shareCopied'));
        return;
      }
    } catch {}
    showToast(t('shareFailed'));
  }

  // ---------- Wire all interactive controls ----------
  function bindEvents() {
    refs.language.addEventListener('change', () => {
      const val = refs.language.value;
      if (val === 'auto') {
        removeStoreLang(state);
        applyLanguage(detectLanguage(navigator.languages, navigator.language));
      } else if (Object.hasOwn(messages, val)) {
        state.lang = val;
        saveState();
        applyLanguage(val);
      }
    });

    refs.shareBtn.addEventListener('click', shareCurrentState);
    refs.help.addEventListener('click', () => {
      refs.soundToggle.checked = state.sound;
      refs.decimalToggle.checked = state.decimal;
      refs.helpDialog.showModal();
    });

    refs.tabPie.addEventListener('click', () => { state.mode = 'pie'; lastBoardMode = 'pie'; saveState(); renderMode(); });
    refs.tabBar.addEventListener('click', () => { state.mode = 'bar'; lastBoardMode = 'bar'; saveState(); renderMode(); });
    refs.tabPractice.addEventListener('click', () => { state.mode = 'practice'; saveState(); renderMode(); });

    refs.trayCountToggle.addEventListener('click', () => {
      state.dual = !state.dual;
      if (!state.dual) state.overlay = false;
      FracAudio.playSlice(state.dual ? 6 : 3);
      saveState();
      renderBoard();
    });

    refs.numDownA.addEventListener('click', () => setTrayNum('a', state.a.num - 1));
    refs.numUpA.addEventListener('click', () => setTrayNum('a', state.a.num + 1));
    refs.numDownB.addEventListener('click', () => setTrayNum('b', state.b.num - 1));
    refs.numUpB.addEventListener('click', () => setTrayNum('b', state.b.num + 1));

    refs.overlayBtn.addEventListener('click', () => {
      state.overlay = !state.overlay;
      if (state.overlay) FracAudio.playDock();
      else FracAudio.playRemove();
      saveState();
      renderBoard();
    });

    refs.equivBtn.addEventListener('click', () => {
      state.equivOpen = !state.equivOpen;
      FracAudio.playSlice(8);
      renderBoard();
    });
    refs.equivCloseBtn.addEventListener('click', () => {
      state.equivOpen = false;
      renderBoard();
    });

    refs.packBtn.addEventListener('click', togglePack);

    // Drag overlay handle only (keeps Tray B canvas free for smooth mobile scrolling)
    refs.dragHandleB.addEventListener('pointerdown', startDrag);

    // PDF modal
    refs.pdfOpenBtn.addEventListener('click', () => {
      refs.pdfStatus.textContent = '';
      renderPdfDialog();
      refs.pdfDialog.showModal();
    });
    refs.pdfClose.addEventListener('click', () => refs.pdfDialog.close());
    refs.pdfShapeBothBtn.addEventListener('click', () => { state.pdfShape = 'both'; saveState(); renderPdfDialog(); });
    refs.pdfShapePieBtn.addEventListener('click', () => { state.pdfShape = 'pie'; saveState(); renderPdfDialog(); });
    refs.pdfShapeBarBtn.addEventListener('click', () => { state.pdfShape = 'bar'; saveState(); renderPdfDialog(); });
    refs.pdfColorInkBtn.addEventListener('click', () => { state.pdfColor = 'color'; saveState(); renderPdfDialog(); });
    refs.pdfColorBwBtn.addEventListener('click', () => { state.pdfColor = 'bw'; saveState(); renderPdfDialog(); });
    refs.pdfDownloadBtn.addEventListener('click', downloadPdf);
    refs.pdfPrintBtn.addEventListener('click', openPrintPreview);

    // Practice controls
    refs.lv1Btn.addEventListener('click', () => { state.practiceLevel = 1; saveState(); generateQuestion(); });
    refs.lv2Btn.addEventListener('click', () => { state.practiceLevel = 2; saveState(); generateQuestion(); });
    refs.lv3Btn.addEventListener('click', () => { state.practiceLevel = 3; saveState(); generateQuestion(); });
    refs.practiceNextBtn.addEventListener('click', generateQuestion);
    refs.practiceResetBtn.addEventListener('click', () => {
      if (state.practiceSolved === 0) return;
      undoSnapshot = { type: 'practice', practiceSolved: state.practiceSolved };
      state.practiceSolved = 0;
      saveState();
      renderPractice();
      showToast(t('practiceCount', { n: 0 }), true);
    });

    // Preferences in Help
    refs.soundToggle.addEventListener('change', () => {
      state.sound = refs.soundToggle.checked;
      FracAudio.setEnabled(state.sound);
      if (state.sound) FracAudio.playSnap(4);
      saveState();
    });
    refs.decimalToggle.addEventListener('change', () => {
      state.decimal = refs.decimalToggle.checked;
      saveState();
      renderBoard();
    });
    refs.resetTraysBtn.addEventListener('click', () => {
      undoSnapshot = {
        type: 'trays',
        a: { ...state.a },
        b: { ...state.b },
        dual: state.dual,
        overlay: state.overlay,
        packedA: state.packedA,
        packedB: state.packedB
      };
      state.a = { num: 1, den: 2 };
      state.b = { num: 2, den: 4 };
      state.dual = true;
      state.overlay = false;
      state.packedA = false;
      state.packedB = false;
      saveState();
      renderBoard();
      refs.helpDialog.close();
      showToast(t('resetDone'), true);
    });

    refs.toastUndoBtn.addEventListener('click', () => {
      if (!undoSnapshot) return;
      if (undoSnapshot.type === 'practice') {
        state.practiceSolved = undoSnapshot.practiceSolved;
        undoSnapshot = null;
        hideToast();
        saveState();
        renderPractice();
        return;
      }
      state.a = undoSnapshot.a;
      state.b = undoSnapshot.b;
      state.dual = undoSnapshot.dual;
      state.overlay = undoSnapshot.overlay;
      state.packedA = undoSnapshot.packedA;
      state.packedB = undoSnapshot.packedB;
      undoSnapshot = null;
      hideToast();
      saveState();
      renderBoard();
    });

    refs.errorReloadBtn.addEventListener('click', () => history.go(0));

    // Keyboard shortcuts (? opens Help, Esc closes dialogs)
    document.addEventListener('keydown', e => {
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (e.key === '?' && !refs.helpDialog.open && !refs.pdfDialog.open) {
        e.preventDefault();
        refs.help.click();
      }
    });

    // Global safety escape hatch
    window.addEventListener('error', err => {
      if (err && err.message) {
        refs.errorText.textContent = err.message.slice(0, 120);
        refs.errorBanner.hidden = false;
      }
    });
    window.addEventListener('unhandledrejection', () => {
      refs.errorBanner.hidden = false;
    });

    // Expose update guard for site.js (safe to apply update when not dragging)
    window.fracSliceCanApplyUpdate = () => !dragging;
  }

  // ---------- Init ----------
  FracAudio.setEnabled(state.sound);
  bindEvents();
  applyLanguage(resolveInitialLang());
  syncHash();
})();
