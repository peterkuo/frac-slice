'use strict';

// Pure JS zero-dependency PDF 1.4 vector generator for A4 printable fraction cutouts.
// Page size: A4 portrait 595.28 x 841.89 pt (210 x 297 mm).
const FracPdf = (() => {
  const PAGE_W = 595.28;
  const PAGE_H = 841.89;
  const MARGIN = 34;

  // Muji-inspired mineral palette (RGB 0..1)
  const PALETTE = [
    [0.784, 0.427, 0.318], // terracotta clay (1)
    [0.294, 0.490, 0.447], // sage celadon (2)
    [0.761, 0.557, 0.212], // warm ochre (3)
    [0.431, 0.514, 0.620], // slate blue (4)
    [0.643, 0.502, 0.408], // walnut brown (5)
    [0.478, 0.569, 0.412], // moss green (6)
    [0.722, 0.475, 0.475], // dusty rose (7)
    [0.373, 0.525, 0.565], // river teal (8)
    [0.686, 0.588, 0.369], // sand gold (9)
    [0.545, 0.478, 0.592], // muted plum (10)
    [0.494, 0.580, 0.533], // eucalyptus (11)
    [0.608, 0.565, 0.510]  // warm taupe (12)
  ];

  const fmt = n => Number(n.toFixed(2)).toString();
  const esc = s => String(s)
    .replace(/[^\x20-\x7e]/g, ' ')
    .replaceAll('\\', '\\\\')
    .replaceAll('(', '\\(')
    .replaceAll(')', '\\)');

  function rgbFill(c) { return `${fmt(c[0])} ${fmt(c[1])} ${fmt(c[2])} rg\n`; }
  function rgbStroke(c) { return `${fmt(c[0])} ${fmt(c[1])} ${fmt(c[2])} RG\n`; }

  // Approximate circular arc from angle a0 to a1 (radians, |a1-a0| <= PI/2) using cubic Bezier
  function arcSegmentCmd(cx, cy, r, a0, a1) {
    const dt = a1 - a0;
    const k = (4 / 3) * Math.tan(dt / 4);
    const cos0 = Math.cos(a0), sin0 = Math.sin(a0);
    const cos1 = Math.cos(a1), sin1 = Math.sin(a1);
    const x0 = cx + r * cos0, y0 = cy + r * sin0;
    const x1 = cx + r * cos1, y1 = cy + r * sin1;
    const c1x = x0 - r * k * sin0, c1y = y0 + r * k * cos0;
    const c2x = x1 + r * k * sin1, c2y = y1 - r * k * cos1;
    return `${fmt(c1x)} ${fmt(c1y)} ${fmt(c2x)} ${fmt(c2y)} ${fmt(x1)} ${fmt(y1)} c\n`;
  }

  // Draw a full circle wedge path from aStart to aEnd (supports arbitrary sweep)
  function wedgePath(cx, cy, r, aStart, aEnd) {
    const steps = Math.max(1, Math.ceil(Math.abs(aEnd - aStart) / (Math.PI / 2)));
    const dt = (aEnd - aStart) / steps;
    let s = '';
    if (steps >= 4 && Math.abs(aEnd - aStart) >= Math.PI * 1.999) {
      s += `${fmt(cx + r * Math.cos(aStart))} ${fmt(cy + r * Math.sin(aStart))} m\n`;
    } else {
      s += `${fmt(cx)} ${fmt(cy)} m\n`;
      s += `${fmt(cx + r * Math.cos(aStart))} ${fmt(cy + r * Math.sin(aStart))} l\n`;
    }
    for (let i = 0; i < steps; i++) {
      s += arcSegmentCmd(cx, cy, r, aStart + dt * i, aStart + dt * (i + 1));
    }
    s += 'h\n';
    return s;
  }

  function centeredText(text, x, y, size, font = 'F1', color = [0.18, 0.16, 0.14]) {
    const estW = text.length * size * 0.50;
    return `BT\n${rgbFill(color)}/${font} ${fmt(size)} Tf\n1 0 0 1 ${fmt(x - estW / 2)} ${fmt(y - size * 0.34)} Tm\n(${esc(text)}) Tj\nET\n`;
  }

  function leftText(text, x, y, size, font = 'F1', color = [0.18, 0.16, 0.14]) {
    return `BT\n${rgbFill(color)}/${font} ${fmt(size)} Tf\n1 0 0 1 ${fmt(x)} ${fmt(y)} Tm\n(${esc(text)}) Tj\nET\n`;
  }

  function drawHeader(title, subtitle) {
    let s = '';
    s += leftText(title, MARGIN, PAGE_H - MARGIN - 14, 14, 'F2', [0.17, 0.16, 0.14]);
    s += leftText(subtitle, MARGIN, PAGE_H - MARGIN - 29, 8.5, 'F1', [0.43, 0.40, 0.36]);
    s += `${rgbStroke([0.78, 0.74, 0.67])}0.75 w\n[] 0 d\n${fmt(MARGIN)} ${fmt(PAGE_H - MARGIN - 38)} m ${fmt(PAGE_W - MARGIN)} ${fmt(PAGE_H - MARGIN - 38)} l S\n`;
    return s;
  }

  function drawFooter(pageNum, totalPages) {
    const y = 20;
    let s = `${rgbStroke([0.82, 0.78, 0.72])}0.5 w\n[] 0 d\n${fmt(MARGIN)} ${fmt(y + 11)} m ${fmt(PAGE_W - MARGIN)} ${fmt(y + 11)} l S\n`;
    s += leftText('Fraction Slice · A4 Cutout Kit · Free for classroom & home printing · TaiOne', MARGIN, y, 7.5, 'F1', [0.48, 0.45, 0.40]);
    const label = `${pageNum} / ${totalPages}`;
    s += leftText(label, PAGE_W - MARGIN - label.length * 4.2, y, 7.5, 'F1', [0.48, 0.45, 0.40]);
    return s;
  }

  function drawPiePage(denomsPage, colorMode, title) {
    let s = drawHeader(
      title || 'Fraction Slice — A4 Fraction Discs',
      'Cut along the dashed outer circle and radial lines. Keep 1/1 as the reference tray.'
    );
    const cols = 2;
    const rows = 3;
    const areaTop = PAGE_H - MARGIN - 54;
    const areaBottom = 46;
    const cellW = (PAGE_W - MARGIN * 2) / cols;
    const cellH = (areaTop - areaBottom) / rows;
    const r = Math.min(cellW * 0.39, cellH * 0.40);

    denomsPage.forEach((d, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = MARGIN + cellW * (col + 0.5);
      const cy = areaTop - cellH * (row + 0.5) - 4;
      const baseColor = PALETTE[(d - 1) % PALETTE.length];
      const lightTint = [
        baseColor[0] * 0.24 + 0.76,
        baseColor[1] * 0.24 + 0.76,
        baseColor[2] * 0.24 + 0.76
      ];

      // Label above disc
      const caption = d === 1 ? '1 whole (1/1)' : `1/${d}  (${d} parts)`;
      s += centeredText(caption, cx, cy + r + 14, 9.5, 'F2', [0.22, 0.20, 0.17]);

      // Outer dashed scissor guide
      s += `${rgbStroke([0.55, 0.52, 0.47])}0.65 w\n[3 3] 0 d\n`;
      s += wedgePath(cx, cy, r + 4, 0, Math.PI * 2);
      s += 'S\n[] 0 d\n';

      // Slices
      for (let i = 0; i < d; i++) {
        const a0 = Math.PI / 2 - (2 * Math.PI * i) / d;
        const a1 = Math.PI / 2 - (2 * Math.PI * (i + 1)) / d;
        s += wedgePath(cx, cy, r, a1, a0);
        if (colorMode === 'color') {
          s += `${rgbFill(lightTint)}${rgbStroke(baseColor)}0.9 w\nB\n`;
        } else {
          s += `${rgbFill([1, 1, 1])}${rgbStroke([0.2, 0.19, 0.17])}0.9 w\nB\n`;
        }

        // Fraction label inside wedge
        const mid = (a0 + a1) / 2;
        const labelR = d === 1 ? 0 : d <= 3 ? r * 0.48 : d <= 6 ? r * 0.58 : r * 0.67;
        const lx = cx + Math.cos(mid) * labelR;
        const ly = cy + Math.sin(mid) * labelR;
        const fontSize = d === 1 ? 16 : d <= 4 ? 12 : d <= 8 ? 9.5 : 7.5;
        const txtCol = colorMode === 'color' ? [0.16, 0.14, 0.12] : [0.22, 0.21, 0.19];
        s += centeredText(d === 1 ? '1' : `1/${d}`, lx, ly, fontSize, 'F2', txtCol);
      }

      // Subtle center dot
      s += `${rgbFill([0.45, 0.42, 0.37])}`;
      s += wedgePath(cx, cy, 1.8, 0, Math.PI * 2);
      s += 'f\n';
    });

    return s;
  }

  function drawBarsPage(denomsPage, colorMode, title) {
    let s = drawHeader(
      title || 'Fraction Slice — A4 Fraction Bars',
      'All strips share the exact same unit width (1 whole = 180 mm) for stacking and comparing.'
    );
    const areaTop = PAGE_H - MARGIN - 62;
    const barW = 510.24; // exactly 180 mm
    const barX = (PAGE_W - barW) / 2;
    const maxSlots = Math.max(6, denomsPage.length);
    const availH = areaTop - 52;
    const pitch = availH / maxSlots;
    const barH = Math.min(44, pitch * 0.64);

    denomsPage.forEach((d, idx) => {
      const y = areaTop - idx * pitch - barH - 8;
      const baseColor = PALETTE[(d - 1) % PALETTE.length];
      const lightTint = [
        baseColor[0] * 0.24 + 0.76,
        baseColor[1] * 0.24 + 0.76,
        baseColor[2] * 0.24 + 0.76
      ];

      // Row caption
      const caption = d === 1 ? '1 whole' : `${d} equal parts (1/${d})`;
      s += leftText(caption, barX, y + barH + 5, 8.5, 'F2', [0.30, 0.27, 0.24]);

      // Outer dashed scissor frame
      s += `${rgbStroke([0.55, 0.52, 0.47])}0.6 w\n[3 3] 0 d\n`;
      s += `${fmt(barX - 3)} ${fmt(y - 3)} ${fmt(barW + 6)} ${fmt(barH + 6)} re S\n[] 0 d\n`;

      const segW = barW / d;
      for (let i = 0; i < d; i++) {
        const sx = barX + i * segW;
        if (colorMode === 'color') {
          s += `${rgbFill(lightTint)}${rgbStroke(baseColor)}0.9 w\n`;
        } else {
          s += `${rgbFill([1, 1, 1])}${rgbStroke([0.2, 0.19, 0.17])}0.9 w\n`;
        }
        s += `${fmt(sx)} ${fmt(y)} ${fmt(segW)} ${fmt(barH)} re B\n`;

        const fontSize = d <= 6 ? 12 : d <= 9 ? 10 : 8.5;
        const label = d === 1 ? '1' : `1/${d}`;
        s += centeredText(label, sx + segW / 2, y + barH / 2, fontSize, 'F2', [0.16, 0.14, 0.12]);
      }

      // Vertical cut tick marks below bar
      if (d > 1) {
        s += `${rgbStroke([0.58, 0.54, 0.48])}0.5 w\n[] 0 d\n`;
        for (let i = 1; i < d; i++) {
          const sx = barX + i * segW;
          s += `${fmt(sx)} ${fmt(y - 5.5)} m ${fmt(sx)} ${fmt(y - 3)} l S\n`;
        }
      }
    });

    return s;
  }

  function assemblePdf(pageStreams) {
    const encoder = typeof TextEncoder !== 'undefined' ? new TextEncoder() : null;
    const toBytes = str => {
      if (encoder) return encoder.encode(str);
      const out = new Uint8Array(str.length);
      for (let i = 0; i < str.length; i++) out[i] = str.charCodeAt(i) & 0xff;
      return out;
    };

    const objects = [];
    const addObj = body => {
      objects.push(body);
      return objects.length; // 1-based object ID
    };

    // 1: Catalog (placeholder kids count updated after pages built)
    const catalogId = addObj('');
    // 2: Pages
    const pagesId = addObj('');
    // 3: Helvetica Regular
    const f1Id = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
    // 4: Helvetica Bold
    const f2Id = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');

    const pageIds = [];
    for (const stream of pageStreams) {
      const streamBytes = toBytes(stream);
      const contentId = addObj(
        `<< /Length ${streamBytes.length} >>\nstream\n${stream}endstream`
      );
      const pageId = addObj(
        `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] ` +
        `/Resources << /Font << /F1 ${f1Id} 0 R /F2 ${f2Id} 0 R >> >> ` +
        `/Contents ${contentId} 0 R >>`
      );
      pageIds.push(pageId);
    }

    objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
    objects[pagesId - 1] = `<< /Type /Pages /Count ${pageIds.length} /Kids [${pageIds.map(id => `${id} 0 R`).join(' ')}] >>`;

    const chunks = [];
    let offset = 0;
    const pushStr = s => {
      const b = toBytes(s);
      chunks.push(b);
      offset += b.length;
    };

    pushStr('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
    const offsets = [0];
    for (let i = 0; i < objects.length; i++) {
      offsets.push(offset);
      pushStr(`${i + 1} 0 obj\n${objects[i]}\nendobj\n`);
    }
    const xrefOffset = offset;
    pushStr(`xref\n0 ${objects.length + 1}\n`);
    pushStr('0000000000 65535 f \n');
    for (let i = 1; i <= objects.length; i++) {
      pushStr(String(offsets[i]).padStart(10, '0') + ' 00000 n \n');
    }
    pushStr(`trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

    const total = new Uint8Array(offset);
    let pos = 0;
    for (const c of chunks) {
      total.set(c, pos);
      pos += c.length;
    }
    return total;
  }

  function buildFractionPdfBytes(options = {}) {
    const shape = ['pie', 'bar', 'both'].includes(options.shape) ? options.shape : 'both';
    const colorMode = options.colorMode === 'bw' ? 'bw' : 'color';
    const rawDenoms = Array.isArray(options.denoms) && options.denoms.length
      ? options.denoms
      : [1, 2, 3, 4, 6, 8, 12];
    const denoms = [...new Set(rawDenoms.map(n => Math.round(Number(n))).filter(n => n >= 1 && n <= 12))]
      .sort((a, b) => a - b);
    if (!denoms.length) denoms.push(1, 2, 3, 4, 6, 8);

    const rawPages = [];
    if (shape === 'pie' || shape === 'both') {
      for (let i = 0; i < denoms.length; i += 6) {
        rawPages.push(drawPiePage(denoms.slice(i, i + 6), colorMode, options.pieTitle));
      }
    }
    if (shape === 'bar' || shape === 'both') {
      const perPage = denoms.length <= 8 ? 8 : 6;
      for (let i = 0; i < denoms.length; i += perPage) {
        rawPages.push(drawBarsPage(denoms.slice(i, i + perPage), colorMode, options.barTitle));
      }
    }

    const totalPages = rawPages.length;
    const finalized = rawPages.map((p, idx) => p + drawFooter(idx + 1, totalPages));
    return assemblePdf(finalized);
  }

  return { buildFractionPdfBytes };
})();

if (typeof module !== 'undefined') module.exports = FracPdf;
