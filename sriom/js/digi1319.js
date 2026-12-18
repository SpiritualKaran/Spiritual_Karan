/* Sri Om Prints - Digital 13x19, 13x48, 20x15 & 20x30 Studio Engine & Controller
 * Sheet 1 : 13" x 19" (330.2 x 482.6 mm)  | Print Area : 12.25" x 18.50" (311.15 x 469.90 mm)
 * Sheet 2 : 13" x 48" (330.2 x 1219.2 mm) | Print Area : 12.25" x 47.25" (311.15 x 1200.15 mm)
 * Sheet 3 : 20" x 15" (508.0 x 381.0 mm)  | Print Area : 19.25" x 14.25" (488.95 x 361.95 mm)
 * Sheet 4 : 20" x 30" (508.0 x 762.0 mm)  | Print Area : 19.25" x 29.25" (488.95 x 742.95 mm)
 */
(function (ns) {
  const {
    inToMm, mmToIn, mmToPt, inToPt, fmtINR, fmtInt,
    generateJobCode, showToast, copyText, waUrl,
    downloadText, downloadBlob, parseDesignFile,
    fitSlugFontSize, formatQtySlug, BOX_TEMPLATES
  } = ns;

  // ---------- SUPPORTED SHEET DEFINITIONS (DIGITAL & OFFSET) ----------
  function makeSheet(id, name, label, badge, pressType, wIn, hIn, pwIn, phIn, stickerRate, boxPrintRate) {
    return {
      id,
      name,
      label,
      badge,
      pressType,
      widthIn: wIn,
      heightIn: hIn,
      widthMm: inToMm(wIn),
      heightMm: inToMm(hIn),
      printWidthIn: pwIn,
      printHeightIn: phIn,
      printLabel: `${pwIn.toFixed(2)}×${phIn.toFixed(2)}`,
      areaW: inToMm(pwIn),
      areaH: inToMm(phIn),
      areaX: inToMm((wIn - pwIn) / 2),
      areaY: inToMm((hIn - phIn) / 2),
      areaScale: (wIn * hIn) / (13 * 19),
      stickerRate,
      boxPrintRate
    };
  }

  const SHEETS = {
    '13x19': makeSheet('13x19', '13" × 19" Digital Sheet', '13x19', '13×19"', 'Digital Print', 13, 19, 12.25, 18.50, 20, 18),
    '13x48': makeSheet('13x48', '13" × 48" Digital Long Sheet', '13x48', '13×48"', 'Digital Print', 13, 48, 12.25, 47.25, null, 45),
    '20x15': makeSheet('20x15', '20" × 15" Offset Sheet', '20x15', '20×15"', 'Offset Print', 20, 15, 19.25, 14.25, 15, 18),
    '20x30': makeSheet('20x30', '20" × 30" Offset Sheet', '20x30', '20×30"', 'Offset Print', 20, 30, 19.25, 29.25, 15, 36)
  };

  function getSheet(sheetId) {
    return SHEETS[sheetId || (typeof state !== 'undefined' ? state.sheetId : '13x19')] || SHEETS['13x19'];
  }

  const PALETTE = [
    { bg: '#eff6ff', stroke: '#0f4c81', text: '#0f4c81' },
    { bg: '#ecfdf5', stroke: '#059669', text: '#065f46' },
    { bg: '#fdf2f8', stroke: '#e11d74', text: '#9d174d' },
    { bg: '#fef3c7', stroke: '#d97706', text: '#92400e' },
    { bg: '#f3e8ff', stroke: '#7c3aed', text: '#5b21b6' },
    { bg: '#e0f2fe', stroke: '#0284c7', text: '#075985' }
  ];

  // ---------- TOP-LEFT ANCHORED 12.25x18.50 NESTING ENGINE ----------
  function packGrid(areaW, areaH, itemW, itemH, gap) {
    if (itemW <= 0 || itemH <= 0 || areaW + 0.01 < itemW || areaH + 0.01 < itemH) {
      return { cols: 0, rows: 0, count: 0, usedW: 0, usedH: 0 };
    }
    const cols = Math.floor((areaW + gap + 0.01) / (itemW + gap));
    const rows = Math.floor((areaH + gap + 0.01) / (itemH + gap));
    return { cols, rows, count: cols * rows };
  }

  function buildSimple(ax, ay, aw, ah, w, h, gap, rot) {
    const g = packGrid(aw, ah, w, h, gap);
    if (g.count === 0) return null;
    const items = [];
    for (let r = 0; r < g.rows; r++) {
      for (let c = 0; c < g.cols; c++) {
        items.push({ x: ax + c * (w + gap), y: ay + r * (h + gap), w, h, rot });
      }
    }
    return { items, count: items.length, mode: rot === 90 ? 'Rotated 90° Grid' : 'Standard 0° Grid', rotatedCount: rot === 90 ? items.length : 0 };
  }

  function buildMixedH(ax, ay, aw, ah, pW, pH, pRot, sW, sH, sRot, gap) {
    const pGrid = packGrid(aw, ah, pW, pH, gap);
    let best = null;
    for (let r1 = 1; r1 <= pGrid.rows; r1++) {
      const h1 = r1 * pH + (r1 - 1) * gap;
      const remH = ah - h1 - gap;
      const sGrid = packGrid(aw, remH, sW, sH, gap);
      if (sGrid.count === 0) continue;
      const total = r1 * pGrid.cols + sGrid.count;
      if (!best || total > best.count) {
        const items = [];
        for (let r = 0; r < r1; r++) {
          for (let c = 0; c < pGrid.cols; c++) items.push({ x: ax + c * (pW + gap), y: ay + r * (pH + gap), w: pW, h: pH, rot: pRot });
        }
        const y2 = ay + h1 + gap;
        for (let r = 0; r < sGrid.rows; r++) {
          for (let c = 0; c < sGrid.cols; c++) items.push({ x: ax + c * (sW + gap), y: y2 + r * (sH + gap), w: sW, h: sH, rot: sRot });
        }
        best = { items, count: total, mode: 'Smart Mixed Rows (0° + 90°)', rotatedCount: items.filter((i) => i.rot === 90).length };
      }
    }
    return best;
  }

  function buildMixedV(ax, ay, aw, ah, pW, pH, pRot, sW, sH, sRot, gap) {
    const pGrid = packGrid(aw, ah, pW, pH, gap);
    let best = null;
    for (let c1 = 1; c1 <= pGrid.cols; c1++) {
      const w1 = c1 * pW + (c1 - 1) * gap;
      const remW = aw - w1 - gap;
      const sGrid = packGrid(remW, ah, sW, sH, gap);
      if (sGrid.count === 0) continue;
      const total = c1 * pGrid.rows + sGrid.count;
      if (!best || total > best.count) {
        const items = [];
        for (let c = 0; c < c1; c++) {
          for (let r = 0; r < pGrid.rows; r++) items.push({ x: ax + c * (pW + gap), y: ay + r * (pH + gap), w: pW, h: pH, rot: pRot });
        }
        const x2 = ax + w1 + gap;
        for (let c = 0; c < sGrid.cols; c++) {
          for (let r = 0; r < sGrid.rows; r++) items.push({ x: x2 + c * (sW + gap), y: ay + r * (sH + gap), w: sW, h: sH, rot: sRot });
        }
        best = { items, count: total, mode: 'Smart Mixed Cols (0° + 90°)', rotatedCount: items.filter((i) => i.rot === 90).length };
      }
    }
    return best;
  }

  function buildMixedL(ax, ay, aw, ah, pW, pH, pRot, sW, sH, sRot, gap) {
    const pGrid = packGrid(aw, ah, pW, pH, gap);
    if (pGrid.count === 0) return null;
    const pItems = [];
    for (let r = 0; r < pGrid.rows; r++) {
      for (let c = 0; c < pGrid.cols; c++) pItems.push({ x: ax + c * (pW + gap), y: ay + r * (pH + gap), w: pW, h: pH, rot: pRot });
    }
    const rx = ax + pGrid.usedW + gap, rw = ax + aw - rx;
    const by = ay + pGrid.usedH + gap, bh = ay + ah - by;
    const aR = rw >= sW ? (buildSimple(rx, ay, rw, pGrid.usedH, sW, sH, gap, sRot)?.items || []) : [];
    const aB = bh >= sH ? (buildSimple(ax, by, aw, bh, sW, sH, gap, sRot)?.items || []) : [];
    const bR = rw >= sW ? (buildSimple(rx, ay, rw, ah, sW, sH, gap, sRot)?.items || []) : [];
    const bB = bh >= sH ? (buildSimple(ax, by, pGrid.usedW, bh, sW, sH, gap, sRot)?.items || []) : [];
    const extra = (bR.length + bB.length > aR.length + aB.length) ? [...bR, ...bB] : [...aR, ...aB];
    if (extra.length === 0) return null;
    const items = [...pItems, ...extra];
    return { items, count: items.length, mode: 'Smart L-Fill (0° + 90°)', rotatedCount: items.filter((i) => i.rot === 90).length };
  }

  function packRectBest(ax, ay, aw, ah, w, h, gap, allowRotate, sh = getSheet()) {
    const pTxt = `${sh.printLabel}"`;
    if (aw < Math.min(w, h) || ah < Math.min(w, h)) return { items: [], count: 0, mode: `Exceeds ${pTxt} print area`, rotatedCount: 0 };
    const cands = [];
    const c0 = buildSimple(ax, ay, aw, ah, w, h, gap, 0);
    if (c0) cands.push(c0);
    if (allowRotate && Math.abs(w - h) > 0.2) {
      const c90 = buildSimple(ax, ay, aw, ah, h, w, gap, 90);
      if (c90) cands.push(c90);
      const mh1 = buildMixedH(ax, ay, aw, ah, w, h, 0, h, w, 90, gap);
      if (mh1) cands.push(mh1);
      const mh2 = buildMixedH(ax, ay, aw, ah, h, w, 90, w, h, 0, gap);
      if (mh2) cands.push(mh2);
      const mv1 = buildMixedV(ax, ay, aw, ah, w, h, 0, h, w, 90, gap);
      if (mv1) cands.push(mv1);
      const mv2 = buildMixedV(ax, ay, aw, ah, h, w, 90, w, h, 0, gap);
      if (mv2) cands.push(mv2);
      const ml1 = buildMixedL(ax, ay, aw, ah, w, h, 0, h, w, 90, gap);
      if (ml1) cands.push(ml1);
      const ml2 = buildMixedL(ax, ay, aw, ah, h, w, 90, w, h, 0, gap);
      if (ml2) cands.push(ml2);
    }
    cands.sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      const am = a.mode.includes('Mixed') ? 1 : 0;
      const bm = b.mode.includes('Mixed') ? 1 : 0;
      return am !== bm ? am - bm : a.rotatedCount - b.rotatedCount;
    });
    return cands[0] || { items: [], count: 0, mode: `Exceeds ${pTxt} print area`, rotatedCount: 0 };
  }

  function computeLayout1319(w, h, gapMm = 0, allowRotate = true, shape = 'rect', radiusMm = 3, sec = null, sheetId = null) {
    const sh = getSheet(sheetId);
    const { areaX, areaY, areaW, areaH } = sh;
    const best = packRectBest(areaX, areaY, areaW, areaH, w, h, gapMm, allowRotate, sh);
    const primaryItems = best.items.map((it) => ({ ...it, design: 1, shape, radiusMm }));

    let secondaryItems = [];
    if (sec && sec.enabled && sec.w > 0 && sec.h > 0) {
      if (primaryItems.length === 0) {
        secondaryItems = packRectBest(areaX, areaY, areaW, areaH, sec.w, sec.h, gapMm, allowRotate, sh).items;
      } else {
        const maxR = Math.max(...primaryItems.map((i) => i.x + i.w));
        const maxB = Math.max(...primaryItems.map((i) => i.y + i.h));
        const rx = maxR + gapMm, rw = areaX + areaW - rx;
        const by = maxB + gapMm, bh = areaY + areaH - by;
        const aR = rw > 0 ? packRectBest(rx, areaY, rw, maxB - areaY, sec.w, sec.h, gapMm, allowRotate, sh).items : [];
        const aB = bh > 0 ? packRectBest(areaX, by, areaW, bh, sec.w, sec.h, gapMm, allowRotate, sh).items : [];
        const bR = rw > 0 ? packRectBest(rx, areaY, rw, areaH, sec.w, sec.h, gapMm, allowRotate, sh).items : [];
        const bB = bh > 0 ? packRectBest(areaX, by, maxR - areaX, bh, sec.w, sec.h, gapMm, allowRotate, sh).items : [];
        secondaryItems = (bR.length + bB.length > aR.length + aB.length) ? [...bR, ...bB] : [...aR, ...aB];
      }
      secondaryItems = secondaryItems.map((it) => ({ ...it, design: 2, shape: sec.shape || 'rect', radiusMm: sec.radiusMm || 3 }));
    }

    const items = [...primaryItems, ...secondaryItems];
    const printArea = areaW * areaH;
    const area1 = primaryItems.reduce((s, i) => s + (i.shape === 'circle' ? Math.PI * (i.w / 2) * (i.h / 2) : i.w * i.h), 0);
    const area2 = secondaryItems.reduce((s, i) => s + (i.shape === 'circle' ? Math.PI * (i.w / 2) * (i.h / 2) : i.w * i.h), 0);
    const utilizationPct = printArea > 0 ? Math.min(100, ((area1 + area2) / printArea) * 100) : 0;
    const savedAreaPct = printArea > 0 ? Math.min(100, (area2 / printArea) * 100) : 0;

    return {
      sheet: sh,
      marginX: areaX,
      marginY: areaY,
      gapMm,
      items,
      primaryItems,
      secondaryItems,
      d1Ups: primaryItems.length,
      d2Ups: secondaryItems.length,
      count: items.length,
      mode: best.mode,
      rotatedCount: items.filter((i) => i.rot === 90).length,
      utilizationPct,
      savedAreaPct,
      wastePct: Math.max(0, 100 - utilizationPct)
    };
  }

  // ---------- UNIVERSAL SVG & LOSSLESS PDF EXPORTERS FOR 13x19 ----------
  function itemClipPath(id, it, shape, radius) {
    if (shape === 'circle') {
      return `<clipPath id="${id}"><ellipse cx="${(it.x + it.w / 2).toFixed(3)}" cy="${(it.y + it.h / 2).toFixed(3)}" rx="${(it.w / 2).toFixed(3)}" ry="${(it.h / 2).toFixed(3)}"/></clipPath>`;
    }
    const r = shape === 'rounded' ? Math.min(radius || 3, it.w / 3, it.h / 3).toFixed(2) : '0';
    return `<clipPath id="${id}"><rect x="${it.x.toFixed(3)}" y="${it.y.toFixed(3)}" width="${it.w.toFixed(3)}" height="${it.h.toFixed(3)}" rx="${r}" ry="${r}"/></clipPath>`;
  }

  function buildSheetSvg1319(layout, opts = {}) {
    const {
      mode = 'preview', // 'preview' | 'print' | 'dieline' | 'foil_uv'
      jobCode = 'D13-JOB',
      studioTag = '13x19 DIGITAL',
      sheetsQty = 100,
      art1Url = null,
      art2Url = null,
      fxUrl = null,
      extraText = '',
      isBox = false
    } = opts;
    const sh = layout.sheet || getSheet();
    const W = sh.widthMm;
    const H = sh.heightMm;
    const clipPaths = [];
    const artNodes = [];
    const dieNodes = [];
    const fxNodes = [];
    let i1 = 0, i2 = 0;

    layout.items.forEach((it, idx) => {
      const isD2 = it.design === 2;
      const shape = it.shape || 'rect';
      const r = it.radiusMm || 3;
      const cx = it.x + it.w / 2;
      const cy = it.y + it.h / 2;
      const drawW = it.rot === 90 ? it.h : it.w;
      const drawH = it.rot === 90 ? it.w : it.h;
      const transform = it.rot === 90 ? ` transform="rotate(90 ${cx.toFixed(3)} ${cy.toFixed(3)})"` : '';
      const url = isD2 ? art2Url : art1Url;
      const lbl = isD2 ? `Dx2 #${++i2}` : (isBox ? `BOX #${++i1}` : `#${++i1}`);
      const cid = `d13_c_${idx}`;

      if (mode === 'preview' || mode === 'print') {
        clipPaths.push(itemClipPath(cid, it, shape, r));
        if (url) {
          const fit = (isBox && !isD2) ? 'none' : 'xMidYMid meet';
          artNodes.push(`<g clip-path="url(#${cid})"><image href="${url}" xlink:href="${url}" x="${(cx - drawW / 2).toFixed(3)}" y="${(cy - drawH / 2).toFixed(3)}" width="${drawW.toFixed(3)}" height="${drawH.toFixed(3)}" preserveAspectRatio="${fit}"${transform}/></g>`);
        } else {
          const fill = isD2 ? '#ecfdf5' : (it.rot === 90 ? '#e0f2fe' : '#f1f5f9');
          const txtCol = isD2 ? '#065f46' : '#0f4c81';
          const sz = Math.max(2.4, Math.min(drawW, drawH) * 0.13).toFixed(2);
          artNodes.push(`
            <g clip-path="url(#${cid})">
              <rect x="${it.x.toFixed(3)}" y="${it.y.toFixed(3)}" width="${it.w.toFixed(3)}" height="${it.h.toFixed(3)}" fill="${fill}"/>
              <g${transform}>
                <text x="${cx.toFixed(3)}" y="${(cy - 1.5).toFixed(3)}" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="${sz}" font-weight="800" fill="${txtCol}">${lbl}</text>
                <text x="${cx.toFixed(3)}" y="${(cy + 2.8).toFixed(3)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="${(sz * 0.62).toFixed(2)}" fill="#475569">${Math.round(drawW)}×${Math.round(drawH)}mm${it.rot === 90 ? ' · 90°' : ''}</text>
              </g>
            </g>`);
        }
      }

      if (mode === 'preview' || mode === 'dieline') {
        const stroke = (mode === 'preview' && isD2) ? '#059669' : '#EC008C';
        if (shape === 'circle') {
          dieNodes.push(`<ellipse cx="${cx.toFixed(3)}" cy="${cy.toFixed(3)}" rx="${(it.w / 2).toFixed(3)}" ry="${(it.h / 2).toFixed(3)}" fill="none" stroke="${stroke}" stroke-width="${mode === 'dieline' ? '0.35' : '0.45'}"/>`);
        } else {
          const rx = shape === 'rounded' ? Math.min(r, it.w / 3, it.h / 3).toFixed(2) : '0';
          dieNodes.push(`<rect x="${it.x.toFixed(3)}" y="${it.y.toFixed(3)}" width="${it.w.toFixed(3)}" height="${it.h.toFixed(3)}" rx="${rx}" ry="${rx}" fill="none" stroke="${stroke}" stroke-width="${mode === 'dieline' ? '0.35' : '0.45'}"/>`);
        }
      }

      if (mode === 'foil_uv' && !isD2) {
        fxNodes.push(`<rect x="${it.x.toFixed(3)}" y="${it.y.toFixed(3)}" width="${it.w.toFixed(3)}" height="${it.h.toFixed(3)}" fill="none" stroke="#94a3b8" stroke-width="0.25" stroke-dasharray="2 1.5"/>`);
        if (fxUrl) {
          clipPaths.push(itemClipPath(`fx_${cid}`, it, shape, r));
          fxNodes.push(`<g clip-path="url(#fx_${cid})"><image href="${fxUrl}" xlink:href="${fxUrl}" x="${(cx - drawW / 2).toFixed(3)}" y="${(cy - drawH / 2).toFixed(3)}" width="${drawW.toFixed(3)}" height="${drawH.toFixed(3)}" preserveAspectRatio="xMidYMid meet"${transform}/></g>`);
        } else {
          const fw = drawW * 0.56, fh = drawH * 0.28;
          fxNodes.push(`<g${transform}><rect x="${(cx - fw / 2).toFixed(3)}" y="${(cy - fh / 2).toFixed(3)}" width="${fw.toFixed(3)}" height="${fh.toFixed(3)}" rx="1.5" fill="#d4af37" fill-opacity="0.3" stroke="#d4af37" stroke-width="0.45"/><text x="${cx.toFixed(3)}" y="${(cy + 1).toFixed(3)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="2.5" font-weight="700" fill="#0f172a">FOIL / UV</text></g>`);
        }
      }
    });

    const defs = clipPaths.length ? `<defs>${clipPaths.join('')}</defs>` : '';
    const safeBox = (mode === 'preview' || mode === 'dieline')
      ? `<rect x="${sh.areaX.toFixed(2)}" y="${sh.areaY.toFixed(2)}" width="${sh.areaW.toFixed(2)}" height="${sh.areaH.toFixed(2)}" fill="none" stroke="#00AEEF" stroke-width="0.4" stroke-dasharray="3 2"/>`
      : '';
    const qtyTag = formatQtySlug(sheetsQty, layout.d1Ups, layout.d2Ups);
    const slug = `${jobCode}  |  ${sh.badge} ${sh.pressType} (Print Area ${sh.printLabel})  |  ${studioTag}  |  ${qtyTag}${extraText ? '  |  ' + extraText : ''}  |  Sri Om Prints`;
    const slugSize = fitSlugFontSize(slug, W, 2.5, 1.3, 14);

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W.toFixed(2)}mm" height="${H.toFixed(2)}mm" viewBox="0 0 ${W.toFixed(3)} ${H.toFixed(3)}">
  ${defs}
  <rect x="0" y="0" width="${W.toFixed(3)}" height="${H.toFixed(3)}" fill="#FFFFFF"/>
  <rect x="0.2" y="0.2" width="${(W - 0.4).toFixed(3)}" height="${(H - 0.4).toFixed(3)}" fill="none" stroke="#cbd5e1" stroke-width="0.3"/>
  ${safeBox}
  <g id="ARTWORK">${artNodes.join('\n')}</g>
  <g id="DIELINE">${dieNodes.join('\n')}</g>
  <g id="FOIL_UV">${fxNodes.join('\n')}</g>
  <text x="${(W / 2).toFixed(2)}" y="${(H - 2.3).toFixed(2)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="${slugSize}" font-weight="600" fill="#334155">${slug}</text>
</svg>`;
  }

  async function exportSheetPdf1319(layout, opts = {}) {
    if (!window.PDFLib) throw new Error('PDF engine is loading. Please try SVG or wait a moment.');
    const {
      mode = 'print',
      jobCode = 'D13-JOB',
      studioTag = '13x19 DIGITAL',
      sheetsQty = 100,
      file1 = null,
      file2 = null,
      fxFile = null,
      extraText = '',
      isBox = false
    } = opts;

    const sh = layout.sheet || getSheet();
    const { PDFDocument, rgb, cmyk, degrees, StandardFonts } = window.PDFLib;
    const pdfDoc = await PDFDocument.create();
    const sheetWpt = inToPt(sh.widthIn);
    const sheetHpt = inToPt(sh.heightIn);
    const page = pdfDoc.addPage([sheetWpt, sheetHpt]);
    const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    let qcMode = 'Native Vector Sheet';
    async function loadArt(df) {
      if (!df) return { pdfPg: null, img: null };
      let pdfPg = null, img = null;
      if (df.type === 'PDF' && df.pdfBytes) {
        try {
          const src = await PDFDocument.load(df.pdfBytes, { ignoreEncryption: true });
          const [ep] = await pdfDoc.embedPages([src.getPages()[0]]);
          pdfPg = ep;
          qcMode = 'Lossless Original PDF Vector';
        } catch { /* fallback */ }
      }
      if (!pdfPg && df.previewDataUrl) {
        try {
          if (df.type === 'SVG' && df.svgText) {
            const scale = Math.min(4096 / Math.max(df.widthMm, df.heightMm, 1), 11.811);
            const pngUrl = await ns.svgToPngDataUrl(df.svgText, Math.max(600, Math.round(df.widthMm * scale)), Math.max(600, Math.round(df.heightMm * scale)));
            img = await pdfDoc.embedPng(pngUrl);
            if (qcMode === 'Native Vector Sheet') qcMode = '300 DPI High-Res SVG';
          } else if (df.previewDataUrl.startsWith('data:image/jpeg')) {
            img = await pdfDoc.embedJpg(df.previewDataUrl);
            if (qcMode === 'Native Vector Sheet') qcMode = 'Original JPG Bytes';
          } else if (df.previewDataUrl.startsWith('data:image/png')) {
            img = await pdfDoc.embedPng(df.previewDataUrl);
            if (qcMode === 'Native Vector Sheet') qcMode = 'Original PNG Bytes';
          }
        } catch { /* ignore */ }
      }
      return { pdfPg, img };
    }

    const a1 = mode === 'print' ? await loadArt(file1) : { pdfPg: null, img: null };
    const a2 = (mode === 'print' && layout.d2Ups > 0) ? await loadArt(file2) : { pdfPg: null, img: null };
    const fx = mode === 'foil_uv' ? await loadArt(fxFile) : { pdfPg: null, img: null };

    if (mode === 'dieline') {
      page.drawRectangle({
        x: mmToPt(sh.areaX),
        y: sheetHpt - mmToPt(sh.areaY + sh.areaH),
        width: mmToPt(sh.areaW),
        height: mmToPt(sh.areaH),
        borderColor: cmyk(1, 0, 0, 0),
        borderWidth: 0.5,
        borderDashArray: [4, 4]
      });
    }

    let i1 = 0, i2 = 0;
    layout.items.forEach((it) => {
      const isD2 = it.design === 2;
      const art = isD2 ? a2 : a1;
      const lbl = isD2 ? `Dx2#${++i2}` : (isBox ? `BOX#${++i1}` : `#${++i1}`);
      const xPt = mmToPt(it.x), wPt = mmToPt(it.w), hPt = mmToPt(it.h);
      const yPt = sheetHpt - mmToPt(it.y) - hPt;

      if (mode === 'print') {
        if (art.pdfPg) {
          if (it.rot === 90) page.drawPage(art.pdfPg, { x: xPt + wPt, y: yPt, width: hPt, height: wPt, rotate: degrees(90) });
          else page.drawPage(art.pdfPg, { x: xPt, y: yPt, width: wPt, height: hPt });
        } else if (art.img) {
          if (it.rot === 90) page.drawImage(art.img, { x: xPt + wPt, y: yPt, width: hPt, height: wPt, rotate: degrees(90) });
          else page.drawImage(art.img, { x: xPt, y: yPt, width: wPt, height: hPt });
        } else {
          page.drawRectangle({ x: xPt, y: yPt, width: wPt, height: hPt, color: isD2 ? rgb(0.92, 0.99, 0.96) : rgb(0.95, 0.97, 0.99), borderColor: rgb(0.6, 0.68, 0.78), borderWidth: 0.5 });
          page.drawText(lbl, { x: xPt + wPt / 2 - 10, y: yPt + hPt / 2 - 3, size: 8, font, color: rgb(0.06, 0.3, 0.5) });
        }
        if (isBox && !isD2 && (art.pdfPg || art.img)) {
          page.drawRectangle({ x: xPt, y: yPt, width: wPt, height: hPt, borderColor: cmyk(0, 1, 0, 0), borderWidth: 0.6 });
        }
      } else if (mode === 'dieline') {
        if (it.shape === 'circle') {
          page.drawEllipse({ x: xPt + wPt / 2, y: yPt + hPt / 2, xScale: wPt / 2, yScale: hPt / 2, borderColor: cmyk(0, 1, 0, 0), borderWidth: 0.75 });
        } else {
          page.drawRectangle({ x: xPt, y: yPt, width: wPt, height: hPt, borderColor: cmyk(0, 1, 0, 0), borderWidth: 0.75 });
        }
      } else if (mode === 'foil_uv' && !isD2) {
        if (fx.pdfPg) {
          if (it.rot === 90) page.drawPage(fx.pdfPg, { x: xPt + wPt, y: yPt, width: hPt, height: wPt, rotate: degrees(90) });
          else page.drawPage(fx.pdfPg, { x: xPt, y: yPt, width: wPt, height: hPt });
        } else if (fx.img) {
          if (it.rot === 90) page.drawImage(fx.img, { x: xPt + wPt, y: yPt, width: hPt, height: wPt, rotate: degrees(90) });
          else page.drawImage(fx.img, { x: xPt, y: yPt, width: wPt, height: hPt });
        } else {
          const fw = wPt * 0.56, fh = hPt * 0.28;
          page.drawRectangle({ x: xPt + (wPt - fw) / 2, y: yPt + (hPt - fh) / 2, width: fw, height: fh, color: cmyk(0, 0.25, 0.85, 0.1), opacity: 0.35, borderColor: cmyk(0, 0.25, 0.85, 0.1), borderWidth: 0.8 });
        }
        page.drawRectangle({ x: xPt, y: yPt, width: wPt, height: hPt, borderColor: cmyk(0, 0, 0, 0.35), borderWidth: 0.4, borderDashArray: [3, 2] });
      }
    });

    const qtyTag = formatQtySlug(sheetsQty, layout.d1Ups, layout.d2Ups);
    const slug = `${jobCode} | ${sh.label} ${sh.pressType} (${sh.printLabel}) | ${studioTag} | ${qtyTag}${extraText ? ' | ' + extraText : ''} | QC: ${qcMode} | Sri Om Prints`;
    const maxW = sheetWpt - mmToPt(18);
    let sz = 6.5;
    while (sz > 3 && font.widthOfTextAtSize(slug, sz) > maxW) sz -= 0.25;
    const sw = font.widthOfTextAtSize(slug, sz);
    page.drawText(slug, { x: Math.max(mmToPt(9), (sheetWpt - sw) / 2), y: mmToPt(2.6), size: sz, font, color: cmyk(0, 0, 0, 0.85) });

    const bytes = await pdfDoc.save();
    return { blob: new Blob([bytes], { type: 'application/pdf' }), qcMode };
  }

  // ---------- 2D GUILLOTINE GANG PACKER (ALL SHEET SIZES) ----------
  function runGuillotineGang(pieces, areaX, areaY, areaW, areaH, gapMm, allowRotate, mode) {
    const freeRects = [{ x: areaX, y: areaY, w: areaW, h: areaH }];
    const items = [];
    const placedByDesign = {};
    const totalByDesign = {};
    pieces.forEach((p) => { totalByDesign[p.designIdx] = (totalByDesign[p.designIdx] || 0) + 1; });

    for (const p of pieces) {
      const orients = [{ w: p.origW, h: p.origH, rot: 0 }];
      if (allowRotate && Math.abs(p.origW - p.origH) > 0.2) orients.push({ w: p.origH, h: p.origW, rot: 90 });
      const rem = totalByDesign[p.designIdx] - (placedByDesign[p.designIdx] || 0);

      let best = null;
      for (let rIdx = 0; rIdx < freeRects.length; rIdx++) {
        const fr = freeRects[rIdx];
        for (const o of orients) {
          if (o.w <= fr.w + 0.01 && o.h <= fr.h + 0.01) {
            const cols = Math.floor((fr.w + gapMm + 0.01) / (o.w + gapMm));
            const rows = Math.floor((fr.h + gapMm + 0.01) / (o.h + gapMm));
            const canFit = Math.min(rem, cols * rows);
            const leftW = Math.max(0, fr.w - o.w);
            const leftH = Math.max(0, fr.h - o.h);
            let score;
            if (mode === 'top_left') {
              score = fr.y * 10000 + fr.x * 10 - canFit * 50 + (o.rot === 90 ? 1 : 0);
            } else if (mode === 'best_short') {
              score = Math.min(leftW, leftH) * 1000 + Math.max(leftW, leftH) * 10 - canFit * 5 + (o.rot === 90 ? 1 : 0);
            } else {
              // grid_cap: maximize same-design grid capacity in this rect, then top-left
              score = -canFit * 100000 + fr.y * 100 + fr.x + (o.rot === 90 ? 0.5 : 0);
            }
            if (!best || score < best.score) {
              best = { rIdx, fr, o, score };
            }
          }
        }
      }

      if (!best) continue;
      const { rIdx, fr, o } = best;
      items.push({ ...p, x: fr.x, y: fr.y, w: o.w, h: o.h, rot: o.rot });
      placedByDesign[p.designIdx] = (placedByDesign[p.designIdx] || 0) + 1;

      freeRects.splice(rIdx, 1);
      const rw = fr.w - o.w - gapMm;
      const bh = fr.h - o.h - gapMm;
      // Pick split (horizontal vs vertical) that leaves the largest contiguous free rectangle
      const hMax = Math.max(rw > 0 ? rw * o.h : 0, bh > 0 ? fr.w * bh : 0);
      const vMax = Math.max(rw > 0 ? rw * fr.h : 0, bh > 0 ? o.w * bh : 0);
      if (hMax >= vMax) {
        if (rw > 0.5) freeRects.push({ x: fr.x + o.w + gapMm, y: fr.y, w: rw, h: o.h });
        if (bh > 0.5) freeRects.push({ x: fr.x, y: fr.y + o.h + gapMm, w: fr.w, h: bh });
      } else {
        if (rw > 0.5) freeRects.push({ x: fr.x + o.w + gapMm, y: fr.y, w: rw, h: fr.h });
        if (bh > 0.5) freeRects.push({ x: fr.x, y: fr.y + o.h + gapMm, w: o.w, h: bh });
      }
    }
    const rotCount = items.filter((i) => i.rot === 90).length;
    return { items, rotCount };
  }

  function computeGang1319(designs, gapMm = 0, allowRotate = true, sheetId = null) {
    const sh = getSheet(sheetId);
    const { areaX, areaY, areaW, areaH } = sh;
    const pieces = [];
    const stats = designs.map((d, idx) => ({
      index: idx + 1, id: d.id, code: `D${idx + 1}`,
      w: Number(d.w) || 0, h: Number(d.h) || 0,
      requestedUps: Math.max(0, Math.round(Number(d.ups) || 0)),
      placedUps: 0, unplacedUps: 0, color: PALETTE[idx % PALETTE.length]
    }));
    designs.forEach((d, idx) => {
      const n = Math.max(0, Math.round(Number(d.ups) || 0));
      const w = Number(d.w) || 0, h = Number(d.h) || 0;
      if (w <= 0 || h <= 0 || n <= 0) return;
      for (let i = 0; i < n; i++) {
        pieces.push({ designIdx: idx, code: `D${idx + 1}`, seq: i + 1, origW: w, origH: h, color: PALETTE[idx % PALETTE.length], frontFile: d.frontFile || null, backFile: d.backFile || null });
      }
    });
    const byMaxSide = [...pieces].sort((a, b) => Math.max(b.origW, b.origH) - Math.max(a.origW, a.origH) || (b.origW * b.origH - a.origW * a.origH));
    const byArea = [...pieces].sort((a, b) => (b.origW * b.origH - a.origW * a.origH) || (Math.max(b.origW, b.origH) - Math.max(a.origW, a.origH)));

    const cands = [
      runGuillotineGang(byMaxSide, areaX, areaY, areaW, areaH, gapMm, allowRotate, 'grid_cap'),
      runGuillotineGang(byMaxSide, areaX, areaY, areaW, areaH, gapMm, allowRotate, 'top_left'),
      runGuillotineGang(byArea, areaX, areaY, areaW, areaH, gapMm, allowRotate, 'best_short'),
      runGuillotineGang(byArea, areaX, areaY, areaW, areaH, gapMm, allowRotate, 'grid_cap')
    ];
    cands.sort((a, b) => (b.items.length - a.items.length) || (a.rotCount - b.rotCount));
    const items = cands[0] ? cands[0].items : [];

    items.forEach((it) => { stats[it.designIdx].placedUps++; });
    stats.forEach((st) => { st.unplacedUps = Math.max(0, st.requestedUps - st.placedUps); });

    const totalRequested = stats.reduce((a, b) => a + b.requestedUps, 0);
    const totalPlaced = items.length;
    const used = items.reduce((s, i) => s + i.w * i.h, 0);
    const util = Math.min(100, (used / (areaW * areaH)) * 100);
    return { sheet: sh, items, stats, totalRequested, totalPlaced, totalUnplaced: Math.max(0, totalRequested - totalPlaced), utilizationPct: util, wastePct: Math.max(0, 100 - util) };
  }

  function buildGangSvg1319(layout, opts = {}) {
    const { mode = 'preview', jobCode = 'D13-GANG', sheetsQty = 100, isBack = false } = opts;
    const sh = layout.sheet || getSheet();
    const W = sh.widthMm, H = sh.heightMm;
    const mirrorX = isBack || mode === 'back_preview';
    const includeArt = mode === 'preview' || mode === 'print' || mode === 'back_preview';
    const includeDie = mode === 'preview' || mode === 'dieline' || mode === 'back_preview';
    const clipPaths = [], artNodes = [], dieNodes = [];

    layout.items.forEach((it, idx) => {
      const dx = mirrorX ? (W - (it.x + it.w)) : it.x;
      const dy = it.y;
      const cx = dx + it.w / 2, cy = dy + it.h / 2;
      const ow = it.rot === 90 ? it.h : it.w, oh = it.rot === 90 ? it.w : it.h;
      const tf = it.rot === 90 ? ` transform="rotate(90 ${cx.toFixed(3)} ${cy.toFixed(3)})"` : '';
      const src = mirrorX ? it.backFile : it.frontFile;
      const cid = `dg_${idx}`;
      if (includeArt) {
        clipPaths.push(`<clipPath id="${cid}"><rect x="${dx.toFixed(3)}" y="${dy.toFixed(3)}" width="${it.w.toFixed(3)}" height="${it.h.toFixed(3)}"/></clipPath>`);
        if (src && src.previewDataUrl) {
          artNodes.push(`<g clip-path="url(#${cid})"><image href="${src.previewDataUrl}" xlink:href="${src.previewDataUrl}" x="${(cx - ow / 2).toFixed(3)}" y="${(cy - oh / 2).toFixed(3)}" width="${ow.toFixed(3)}" height="${oh.toFixed(3)}" preserveAspectRatio="xMidYMid meet"${tf}/></g>`);
        } else {
          const sz = Math.max(2.4, Math.min(ow, oh) * 0.13).toFixed(2);
          artNodes.push(`<g clip-path="url(#${cid})"><rect x="${dx.toFixed(3)}" y="${dy.toFixed(3)}" width="${it.w.toFixed(3)}" height="${it.h.toFixed(3)}" fill="${it.color.bg}"/><g${tf}><text x="${cx.toFixed(3)}" y="${(cy - 1.5).toFixed(3)}" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="${sz}" font-weight="800" fill="${it.color.text}">${it.code} #${it.seq}</text><text x="${cx.toFixed(3)}" y="${(cy + 2.8).toFixed(3)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="${(sz * 0.6).toFixed(2)}" fill="#475569">${mirrorX ? 'BACK · ' : ''}${Math.round(ow)}×${Math.round(oh)}${it.rot === 90 ? ' · 90°' : ''}</text></g></g>`);
        }
      }
      if (includeDie) {
        dieNodes.push(`<rect x="${dx.toFixed(3)}" y="${dy.toFixed(3)}" width="${it.w.toFixed(3)}" height="${it.h.toFixed(3)}" fill="none" stroke="${mode === 'dieline' ? '#EC008C' : it.color.stroke}" stroke-width="${mode === 'dieline' ? '0.35' : '0.45'}"/>`);
      }
    });
    const sx = mirrorX ? (W - (sh.areaX + sh.areaW)) : sh.areaX;
    const safeBox = (mode === 'preview' || mode === 'dieline' || mode === 'back_preview')
      ? `<rect x="${sx.toFixed(2)}" y="${sh.areaY.toFixed(2)}" width="${sh.areaW.toFixed(2)}" height="${sh.areaH.toFixed(2)}" fill="none" stroke="#00AEEF" stroke-width="0.4" stroke-dasharray="3 2"/>` : '';
    const qtyStr = layout.stats.filter((s) => s.placedUps > 0).map((s) => `${s.code} -TSQ: ${sheetsQty} - TPQ: ${sheetsQty * s.placedUps}`).join(' | ');
    const slug = `${jobCode}  |  ${sh.badge} (${sh.printLabel})  |  ${mirrorX ? 'BACK (MIRRORED X)' : 'FRONT'}  |  ${qtyStr}  |  Sri Om Prints`;
    const sz = fitSlugFontSize(slug, W, 2.5, 1.3, 14);
    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W.toFixed(2)}mm" height="${H.toFixed(2)}mm" viewBox="0 0 ${W.toFixed(3)} ${H.toFixed(3)}">
  ${clipPaths.length ? `<defs>${clipPaths.join('')}</defs>` : ''}
  <rect x="0" y="0" width="${W.toFixed(3)}" height="${H.toFixed(3)}" fill="#FFFFFF"/>
  ${safeBox}
  <g>${artNodes.join('\n')}</g>
  <g>${dieNodes.join('\n')}</g>
  <text x="${(W / 2).toFixed(2)}" y="${(H - 2.3).toFixed(2)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="${sz}" font-weight="600" fill="#334155">${slug}</text>
</svg>`;
  }

  async function exportGangPdf1319(layout, opts = {}) {
    if (!window.PDFLib) throw new Error('PDF engine is loading. Please try SVG or wait a moment.');
    const { mode = 'print', jobCode = 'D13-GANG', sheetsQty = 100, isBack = false } = opts;
    const sh = layout.sheet || getSheet();
    const { PDFDocument, rgb, cmyk, degrees, StandardFonts } = window.PDFLib;
    const pdfDoc = await PDFDocument.create();
    const sheetWpt = inToPt(sh.widthIn), sheetHpt = inToPt(sh.heightIn);
    const page = pdfDoc.addPage([sheetWpt, sheetHpt]);
    const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const cache = new Map();
    let qcMode = 'Native Vector Sheet';

    async function getArt(df) {
      if (!df) return null;
      const k = df.name + '_' + df.sizeBytes;
      if (cache.has(k)) return cache.get(k);
      const entry = { pdfPg: null, img: null };
      if (df.type === 'PDF' && df.pdfBytes) {
        try {
          const src = await PDFDocument.load(df.pdfBytes, { ignoreEncryption: true });
          const [ep] = await pdfDoc.embedPages([src.getPages()[0]]);
          entry.pdfPg = ep;
          qcMode = 'Lossless Original PDF Vector';
        } catch { /* fallback */ }
      }
      if (!entry.pdfPg && df.previewDataUrl) {
        try {
          if (df.type === 'SVG' && df.svgText) {
            const sc = Math.min(4096 / Math.max(df.widthMm, df.heightMm, 1), 11.811);
            const pngUrl = await ns.svgToPngDataUrl(df.svgText, Math.max(600, Math.round(df.widthMm * sc)), Math.max(600, Math.round(df.heightMm * sc)));
            entry.img = await pdfDoc.embedPng(pngUrl);
            if (qcMode === 'Native Vector Sheet') qcMode = '300 DPI High-Res SVG';
          } else if (df.previewDataUrl.startsWith('data:image/jpeg')) {
            entry.img = await pdfDoc.embedJpg(df.previewDataUrl);
          } else if (df.previewDataUrl.startsWith('data:image/png')) {
            entry.img = await pdfDoc.embedPng(df.previewDataUrl);
          }
        } catch { /* ignore */ }
      }
      cache.set(k, entry);
      return entry;
    }

    if (mode === 'dieline') {
      const sx = isBack ? (sh.widthMm - (sh.areaX + sh.areaW)) : sh.areaX;
      page.drawRectangle({ x: mmToPt(sx), y: sheetHpt - mmToPt(sh.areaY + sh.areaH), width: mmToPt(sh.areaW), height: mmToPt(sh.areaH), borderColor: cmyk(1, 0, 0, 0), borderWidth: 0.5, borderDashArray: [4, 4] });
    }

    for (const it of layout.items) {
      const dx = isBack ? (sh.widthMm - (it.x + it.w)) : it.x;
      const xPt = mmToPt(dx), wPt = mmToPt(it.w), hPt = mmToPt(it.h), yPt = sheetHpt - mmToPt(it.y) - hPt;
      if (mode === 'print') {
        const art = await getArt(isBack ? it.backFile : it.frontFile);
        if (art && art.pdfPg) {
          if (it.rot === 90) page.drawPage(art.pdfPg, { x: xPt + wPt, y: yPt, width: hPt, height: wPt, rotate: degrees(90) });
          else page.drawPage(art.pdfPg, { x: xPt, y: yPt, width: wPt, height: hPt });
        } else if (art && art.img) {
          if (it.rot === 90) page.drawImage(art.img, { x: xPt + wPt, y: yPt, width: hPt, height: wPt, rotate: degrees(90) });
          else page.drawImage(art.img, { x: xPt, y: yPt, width: wPt, height: hPt });
        } else {
          page.drawRectangle({ x: xPt, y: yPt, width: wPt, height: hPt, color: rgb(0.95, 0.97, 0.99), borderColor: rgb(0.6, 0.68, 0.78), borderWidth: 0.5 });
          page.drawText(`${it.code}#${it.seq}`, { x: xPt + wPt / 2 - 10, y: yPt + hPt / 2 - 3, size: 7.5, font, color: rgb(0.06, 0.3, 0.5) });
        }
      } else {
        page.drawRectangle({ x: xPt, y: yPt, width: wPt, height: hPt, borderColor: cmyk(0, 1, 0, 0), borderWidth: 0.75 });
      }
    }

    const qtyStr = layout.stats.filter((s) => s.placedUps > 0).map((s) => `${s.code} -TSQ: ${sheetsQty} - TPQ: ${sheetsQty * s.placedUps}`).join(' | ');
    const slug = `${jobCode} | ${sh.label} (${sh.printLabel}) | ${isBack ? 'BACK (MIRRORED X)' : 'FRONT'} | ${qtyStr} | QC: ${qcMode} | Sri Om Prints`;
    const maxW = sheetWpt - mmToPt(18);
    let sz = 6.5;
    while (sz > 3 && font.widthOfTextAtSize(slug, sz) > maxW) sz -= 0.25;
    const sw = font.widthOfTextAtSize(slug, sz);
    page.drawText(slug, { x: Math.max(mmToPt(9), (sheetWpt - sw) / 2), y: mmToPt(2.6), size: sz, font, color: cmyk(0, 0, 0, 0.85) });
    return { blob: new Blob([await pdfDoc.save()], { type: 'application/pdf' }), qcMode };
  }

  // ---------- APPLICATION STATE ----------
  const state = {
    view: 'landing',
    sheetId: '13x19',
    stk: {
      jobCode: generateJobCode('D13S'), w: 70, h: 50, shape: 'rect', radiusMm: 3, gapMm: 0, rotate: true,
      qty: 100, cut: 'Half Cut', lam: 'Glossy', mode: 'preview', file1: null,
      d2: { enabled: false, w: 50, h: 35, shape: 'rect', file: null }
    },
    box: {
      jobCode: generateJobCode('D13B'), cat: 'All', tplId: 'rte', L: 85, W: 45, H: 130,
      qty: 100, lam: 'Matte', gsm: 300, mode: 'dieline', artFile: null, artMode: 'full',
      rotX: -20, rotY: -32, d2: { enabled: false, w: 120, h: 90, file: null }
    },
    vc: {
      jobCode: generateJobCode('D13V'), preset: 'in_std', w: 90, h: 54, qty: 100, sides: 2,
      stock: 'art350', lam: 'Matte', uv: 'None', foil: 'None', emboss: false, corner: 'square',
      gapMm: 0, rotate: true, mode: 'preview', file1: null, backFile: null, fxFile: null
    },
    ps: {
      jobCode: generateJobCode('D13P'), type: 'normal', preset: 'a4', w: 210, h: 297, qty: 100,
      stock: 'art170', lam: 'Glossy', cut: 'Half Cut', shape: 'rect', uv: false, eyelets: false,
      gapMm: 0, rotate: true, mode: 'preview', file1: null,
      d2: { enabled: false, w: 100, h: 140, file: null }
    },
    gang: {
      jobCode: generateJobCode('D13M'), duplex: false, qty: 100, gapMm: 0, rotate: true, mode: 'preview',
      designs: [
        { id: 1, w: 90, h: 54, ups: 8, frontFile: null, backFile: null },
        { id: 2, w: 70, h: 50, ups: 6, frontFile: null, backFile: null }
      ],
      nextId: 3
    }
  };

  function syncSheetUI() {
    const sh = getSheet();
    document.querySelectorAll('#global-sheet-toggle button').forEach((b) => {
      b.classList.toggle('active', b.dataset.sheet === sh.id);
    });
    document.querySelectorAll('.js-sheet-badge').forEach((el) => { el.textContent = sh.badge; });
    document.querySelectorAll('.js-press-type').forEach((el) => { el.textContent = sh.pressType; });
    document.querySelectorAll('.js-sheet-dim').forEach((el) => { el.textContent = `${sh.widthIn}" × ${sh.heightIn}"`; });
    document.querySelectorAll('.js-sheet-width-mm').forEach((el) => { el.textContent = sh.widthMm.toFixed(1); });
    const gangSel = document.getElementById('gang-sheet');
    if (gangSel) gangSel.value = sh.id;
    document.querySelectorAll('.js-print-dim').forEach((el) => { el.textContent = `${sh.printLabel}"`; });
    document.querySelectorAll('.js-print-mm').forEach((el) => { el.textContent = `${sh.areaW.toFixed(2)} × ${sh.areaH.toFixed(2)} mm`; });
    document.querySelectorAll('.js-stk-rate').forEach((el) => { el.textContent = sh.stickerRate !== null ? `₹${sh.stickerRate.toFixed(2)}` : 'Quote on Request'; });
    document.querySelectorAll('.js-stk-rate-sub').forEach((el) => { el.textContent = sh.stickerRate !== null ? 'Glossy + Half/Full Cut (+18% GST)' : 'Price not set for 13×48'; });
    const psW = document.getElementById('ps-w');
    if (psW) psW.max = String(Math.floor(sh.areaW));
    const psH = document.getElementById('ps-h');
    if (psH) psH.max = String(Math.floor(sh.areaH));
    const psMaxOpt = document.querySelector('#ps-size-preset option[value="max"]');
    if (psMaxOpt) psMaxOpt.textContent = `Max Print Area (${Math.floor(sh.areaW)}×${Math.floor(sh.areaH)} mm)`;
  }

  function setActiveSheet(sheetId) {
    if (!SHEETS[sheetId]) return;
    state.sheetId = sheetId;
    syncSheetUI();
    renderSticker();
    renderBox();
    renderCard();
    renderPoster();
    renderGang();
    showToast(`Switched sheet to ${SHEETS[sheetId].badge} (Print ${SHEETS[sheetId].printLabel}")`);
  }

  function switchView(v) {
    state.view = v;
    document.querySelectorAll('.view').forEach((el) => el.classList.remove('active'));
    const target = document.getElementById(`view-${v}`);
    if (target) target.classList.add('active');
    document.querySelectorAll('.nav-tab').forEach((b) => b.classList.toggle('active', b.dataset.view === v));
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (v === 'sticker') renderSticker();
    if (v === 'box') renderBox();
    if (v === 'card') renderCard();
    if (v === 'poster') renderPoster();
    if (v === 'gang') renderGang();
  }

  // ---------- 1. STICKER STUDIO (13x19 ₹20, 20x15 ₹15, 20x30 ₹15, 13x48 Quote) ----------
  function renderSticker() {
    const s = state.stk;
    const sh = getSheet();
    const lay = computeLayout1319(s.w, s.h, s.gapMm, s.rotate, s.shape, s.radiusMm, s.d2.enabled ? s.d2 : null, sh.id);
    state._stkLay = lay;
    const totalPcs = s.qty * lay.count;
    const hasPrice = sh.stickerRate !== null;
    const base = hasPrice ? s.qty * sh.stickerRate : 0;
    const gst = base * 0.18;
    const grand = base + gst;
    const perLbl = (hasPrice && totalPcs > 0) ? grand / totalPcs : 0;

    document.getElementById('stk-job-code').textContent = s.jobCode;
    document.querySelectorAll('#stk-qty-pills .pill-btn').forEach((b) => b.classList.toggle('active', Number(b.dataset.qty) === Number(s.qty)));
    document.querySelectorAll('#stk-cut-pills .pill-btn').forEach((b) => b.classList.toggle('active', b.dataset.val === s.cut));
    document.querySelectorAll('#stk-lam-pills .pill-btn').forEach((b) => b.classList.toggle('active', b.dataset.val === s.lam));
    document.querySelectorAll('#stk-shape-pills .pill-btn').forEach((b) => b.classList.toggle('active', b.dataset.val === s.shape));
    document.querySelectorAll('#stk-canvas-tabs button').forEach((b) => b.classList.toggle('active', b.dataset.mode === s.mode));
    document.getElementById('stk-edge-touch').checked = s.gapMm === 0;

    const meta = document.getElementById('stk-file-meta');
    if (s.file1) {
      meta.style.display = 'flex';
      document.getElementById('stk-file-type').textContent = s.file1.type;
      document.getElementById('stk-file-name').textContent = s.file1.name;
      document.getElementById('stk-file-dim').textContent = `${s.file1.widthMm} × ${s.file1.heightMm} mm`;
    } else meta.style.display = 'none';

    document.getElementById('stk-d2-body').style.display = s.d2.enabled ? 'block' : 'none';
    document.getElementById('stk-d2-file-name').textContent = s.d2.file ? s.d2.file.name : 'No file uploaded';
    document.getElementById('stk-d2-summary').textContent = `${lay.d2Ups} ups added · ${lay.savedAreaPct.toFixed(1)}% saved`;

    document.getElementById('stk-canvas-stage').innerHTML = buildSheetSvg1319(lay, {
      mode: s.mode, jobCode: s.jobCode, studioTag: 'STICKER', sheetsQty: s.qty,
      art1Url: s.file1 ? s.file1.previewDataUrl : null,
      art2Url: s.d2.file ? s.d2.file.previewDataUrl : null,
      extraText: `${s.cut} | ${s.lam}`
    });

    document.getElementById('stk-m-ups').textContent = `${lay.count} UPS`;
    document.getElementById('stk-m-mode').textContent = lay.d2Ups > 0 ? `D1:${lay.d1Ups} + Dx2:${lay.d2Ups}` : lay.mode;
    document.getElementById('stk-m-util').textContent = `${lay.utilizationPct.toFixed(1)}%`;
    document.getElementById('stk-m-waste').textContent = `Waste: ${lay.wastePct.toFixed(1)}%`;
    document.getElementById('stk-q-pcs').textContent = fmtInt(totalPcs);
    document.getElementById('stk-q-per').textContent = hasPrice ? fmtINR(perLbl, 2) : 'Quote';
    document.getElementById('stk-q-base').textContent = hasPrice ? fmtINR(base) : 'Quote on Request';
    document.getElementById('stk-q-gst').textContent = hasPrice ? fmtINR(gst) : '—';
    document.getElementById('stk-q-total').textContent = hasPrice ? fmtINR(grand) : 'Quote on Request';

    const tag = lay.d2Ups > 0 ? `D1_${lay.d1Ups}_Dx2_${lay.d2Ups}` : `${lay.d1Ups}UPS`;
    document.getElementById('stk-fn-print').textContent = `${s.jobCode}-PRINT-${sh.label}-${tag}.pdf`;
    document.getElementById('stk-fn-die').textContent = `${s.jobCode}-DIELINE-${sh.label}-${tag}.pdf`;
    const priceLine = hasPrice ? `Total: ${fmtINR(grand)} (${fmtINR(perLbl)}/pc)` : 'Rate: Quote on Request (13×48 Digital)';
    document.getElementById('stk-wa-quote').href = waUrl(`*${sh.label} ${sh.pressType} Sticker Quote*\nCode: ${s.jobCode}\nSize: ${s.w}×${s.h}mm (${lay.count} UPS)\nSheets: ${s.qty} (TPQ: ${totalPcs})\n${s.cut} | ${s.lam}\n${priceLine}\n— Sri Om Prints`);
  }

  // ---------- 2. BOX STUDIO (13x19 / 13x48) ----------
  function renderBox() {
    const b = state.box;
    const sh = getSheet();
    const tpl = BOX_TEMPLATES.find((t) => t.id === b.tplId) || BOX_TEMPLATES[0];
    const flat = tpl.getFlatSize(b.L, b.W, b.H);
    const lay = computeLayout1319(flat.w, flat.h, 0, true, 'rect', 0, b.d2.enabled ? b.d2 : null, sh.id);
    state._boxLay = lay;
    state._boxTpl = tpl;

    const billed = Math.ceil(b.qty * 1.03);
    const weightKg = (sh.widthIn * sh.heightIn * b.gsm * billed) / 1550000;
    const boardCost = weightKg * 58;
    const printCost = billed * sh.boxPrintRate;
    const lamCost = billed * (b.lam === 'Velvet' ? 16 : b.lam === 'Matte' ? 8 : 6) * sh.areaScale;
    const dieCost = (tpl.dieCost || 950) + billed * 2.2;
    const totalBoxes = b.qty * lay.d1Ups;
    const pasteCost = totalBoxes * (tpl.pasteRate || 1.0);
    const sub = boardCost + printCost + lamCost + dieCost + pasteCost;
    const gst = sub * 0.18;
    const grand = sub + gst;
    const perBox = totalBoxes > 0 ? grand / totalBoxes : 0;

    document.getElementById('box-job-code').textContent = b.jobCode;
    document.querySelectorAll('#box-qty-pills .pill-btn').forEach((btn) => btn.classList.toggle('active', Number(btn.dataset.qty) === Number(b.qty)));
    document.querySelectorAll('#box-lam-pills .pill-btn').forEach((btn) => btn.classList.toggle('active', btn.dataset.val === b.lam));
    document.querySelectorAll('#box-canvas-tabs button').forEach((btn) => btn.classList.toggle('active', btn.dataset.mode === b.mode));
    document.querySelectorAll('#box-cat-tabs .cat-tab').forEach((btn) => btn.classList.toggle('active', btn.dataset.cat === b.cat));

    const list = b.cat === 'All' ? BOX_TEMPLATES : BOX_TEMPLATES.filter((t) => t.category === b.cat);
    const grid = document.getElementById('box-tpl-grid');
    grid.innerHTML = list.map((t) => `<button type="button" class="tpl-card ${t.id === b.tplId ? 'active' : ''}" data-tpl="${t.id}"><div class="tpl-thumb">${t.thumb}</div><div class="tpl-name">${t.name}</div><div class="tpl-tag">${t.tag}</div></button>`).join('');
    grid.querySelectorAll('.tpl-card').forEach((c) => c.addEventListener('click', () => {
      const t = BOX_TEMPLATES.find((x) => x.id === c.dataset.tpl);
      if (!t) return;
      b.tplId = t.id; b.L = t.defaultDims.L; b.W = t.defaultDims.W; b.H = t.defaultDims.H; b.gsm = t.recGsm;
      document.getElementById('box-l').value = b.L; document.getElementById('box-w').value = b.W; document.getElementById('box-h').value = b.H;
      document.getElementById('box-gsm').value = String(b.gsm);
      renderBox();
    }));

    document.getElementById('box-d2-body').style.display = b.d2.enabled ? 'block' : 'none';
    document.getElementById('box-d2-file-name').textContent = b.d2.file ? b.d2.file.name : 'No file uploaded';
    document.getElementById('box-d2-summary').textContent = `${lay.d2Ups} ups added · ${lay.savedAreaPct.toFixed(1)}% saved`;

    const stage = document.getElementById('box-canvas-stage');
    const artUrl = b.artFile ? b.artFile.previewDataUrl : null;
    if (b.mode === 'sheet') {
      stage.innerHTML = buildSheetSvg1319(lay, {
        mode: 'preview', jobCode: b.jobCode, studioTag: `BOX (${tpl.name})`, sheetsQty: b.qty,
        art1Url: artUrl, art2Url: b.d2.file ? b.d2.file.previewDataUrl : null, isBox: true
      });
    } else if (b.mode === 'crease') {
      stage.innerHTML = ns.buildBoxCreaseSvg(tpl, b.L, b.W, b.H, { jobCode: b.jobCode, lamination: b.lam, gsm: b.gsm });
    } else if (b.mode === '3d') {
      const maxD = Math.max(b.L, b.W, b.H, 1), sc = 165 / maxD;
      const dw = Math.max(36, b.L * sc), dh = Math.max(36, b.H * sc), dd = Math.max(24, b.W * sc);
      const artTag = artUrl ? `<img class="face-art" src="${artUrl}" alt="Art"/>` : `<div><strong>${tpl.name.split(' ')[0]}</strong><div style="font-size:0.65rem">${b.L}×${b.W}×${b.H}</div></div>`;
      stage.innerHTML = `<div class="box-3d-wrap"><div class="box-3d-scene" id="box-3d-drag"><div class="box-3d-cube" id="box-3d-cube" style="width:${dw}px;height:${dh}px;transform:rotateX(${b.rotX}deg) rotateY(${b.rotY}deg);"><div class="box-face front" style="width:${dw}px;height:${dh}px;transform:translateZ(${dd / 2}px);">${artTag}</div><div class="box-face back" style="width:${dw}px;height:${dh}px;transform:rotateY(180deg) translateZ(${dd / 2}px);">BACK</div><div class="box-face right" style="width:${dd}px;height:${dh}px;left:${(dw - dd) / 2}px;transform:rotateY(90deg) translateZ(${dw / 2}px);">SIDE</div><div class="box-face left" style="width:${dd}px;height:${dh}px;left:${(dw - dd) / 2}px;transform:rotateY(-90deg) translateZ(${dw / 2}px);">SIDE</div><div class="box-face top" style="width:${dw}px;height:${dd}px;top:${(dh - dd) / 2}px;transform:rotateX(90deg) translateZ(${dh / 2}px);">${b.lam}</div><div class="box-face bottom" style="width:${dw}px;height:${dd}px;top:${(dh - dd) / 2}px;transform:rotateX(-90deg) translateZ(${dh / 2}px);">BASE</div></div></div><div class="box-3d-hint">Drag to rotate · ${tpl.name}</div></div>`;
      attach3D();
    } else {
      stage.innerHTML = ns.buildBoxDielineSvg(tpl, b.L, b.W, b.H, {
        jobCode: b.jobCode, artDataUrl: artUrl, artMode: b.artMode,
        artW: b.artFile ? b.artFile.widthMm : 0, artH: b.artFile ? b.artFile.heightMm : 0,
        lamination: b.lam, gsm: b.gsm
      });
    }

    document.getElementById('box-m-flat').textContent = `${Math.round(flat.w)}×${Math.round(flat.h)} mm`;
    document.getElementById('box-m-ups').textContent = lay.d2Ups > 0 ? `B1:${lay.d1Ups} + Dx2:${lay.d2Ups}` : `${lay.d1Ups} UPS`;
    document.getElementById('box-m-util').textContent = `${lay.utilizationPct.toFixed(1)}%`;
    document.getElementById('box-m-weight').textContent = `${weightKg.toFixed(1)} kg`;
    document.getElementById('box-q-pcs').textContent = fmtInt(totalBoxes);
    document.getElementById('box-q-per').textContent = fmtINR(perBox, 2);
    document.getElementById('box-q-sub').textContent = fmtINR(sub);
    document.getElementById('box-q-gst').textContent = fmtINR(gst);
    document.getElementById('box-q-total').textContent = fmtINR(grand);
    document.getElementById('box-fn-sheet').textContent = `${b.jobCode}-BOX-SHEET-${sh.label}-${lay.d1Ups}UPS.pdf`;
    document.getElementById('box-fn-die').textContent = `${b.jobCode}-BOX-DIELINE-${tpl.id.toUpperCase()}.pdf`;
    document.getElementById('box-fn-crease').textContent = `${b.jobCode}-BOX-CREASE-${tpl.id.toUpperCase()}.pdf`;
    document.getElementById('box-wa-quote').href = waUrl(`*${sh.label} Box Quote*\nCode: ${b.jobCode}\nBox: ${tpl.name} (${b.L}×${b.W}×${b.H}mm)\nUps: ${lay.d1Ups} on ${sh.badge} | Sheets: ${b.qty} (${totalBoxes} boxes)\nTotal: ${fmtINR(grand)} (${fmtINR(perBox)}/box)\n— Sri Om Prints`);
  }

  function attach3D() {
    const d = document.getElementById('box-3d-drag'), c = document.getElementById('box-3d-cube');
    if (!d || !c) return;
    let drag = false, sx = 0, sy = 0;
    const mv = (e) => { if (!drag) return; const p = e.touches ? e.touches[0] : e; state.box.rotY += (p.clientX - sx) * 0.6; state.box.rotX -= (p.clientY - sy) * 0.6; sx = p.clientX; sy = p.clientY; c.style.transform = `rotateX(${state.box.rotX}deg) rotateY(${state.box.rotY}deg)`; };
    const up = () => { drag = false; window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up); };
    d.addEventListener('mousedown', (e) => { drag = true; sx = e.clientX; sy = e.clientY; window.addEventListener('mousemove', mv); window.addEventListener('mouseup', up); });
  }

  // ---------- 3. VISITING CARD STUDIO (13x19 / 13x48) ----------
  function renderCard() {
    const c = state.vc;
    const sh = getSheet();
    const isBoth = c.sides === 2;
    if (!isBoth && c.mode === 'back_preview') c.mode = 'preview';
    const rMm = c.corner === 'round6' ? 6 : c.corner === 'round4' ? 4 : 0;
    const shape = rMm > 0 ? 'rounded' : 'rect';
    const lay = computeLayout1319(c.w, c.h, c.gapMm, c.rotate, shape, rMm, null, sh.id);
    state._vcLay = lay;

    const printBase = (isBoth ? 28 : 18) * sh.areaScale;
    const stockAdd = ({ art300: 0, art350: 4, art400: 8, textured: 12, pearl: 16, kraft: 6 }[c.stock] || 0) * sh.areaScale;
    const lamAdd = ({ None: 0, Glossy: 6, Matte: 8, Velvet: 16 }[c.lam] || 0) * (isBoth && c.lam !== 'None' ? 1.55 : 1) * sh.areaScale;
    const uvAdd = ({ None: 0, Single: 22, Both: 38 }[c.uv] || 0) * sh.areaScale;
    const foilAdd = ({ None: 0, Gold: 35, Silver: 35, 'Rose Gold': 42 }[c.foil] || 0) * sh.areaScale;
    const embAdd = (c.emboss ? 18 : 0) * sh.areaScale;
    const corAdd = (c.corner === 'square' ? 0 : 4) * sh.areaScale;
    const rate = printBase + stockAdd + lamAdd + uvAdd + foilAdd + embAdd + corAdd;
    const setup = (c.foil !== 'None' ? 650 : 0) + (c.uv !== 'None' ? 500 : 0) + (c.emboss ? 550 : 0);
    const base = c.qty * rate + setup;
    const gst = base * 0.18;
    const grand = base + gst;
    const tpq = c.qty * lay.d1Ups;
    const perCard = tpq > 0 ? grand / tpq : 0;

    document.getElementById('vc-job-code').textContent = c.jobCode;
    document.getElementById('vc-back-card').style.display = isBoth ? 'block' : 'none';
    document.getElementById('vc-tab-back').style.display = isBoth ? 'inline-block' : 'none';
    document.getElementById('vc-back-dl-row').style.display = isBoth ? 'grid' : 'none';
    document.getElementById('vc-fn-back-row').style.display = isBoth ? 'block' : 'none';
    document.querySelectorAll('#vc-qty-pills .pill-btn').forEach((b) => b.classList.toggle('active', Number(b.dataset.qty) === Number(c.qty)));
    document.querySelectorAll('#vc-canvas-tabs button').forEach((b) => b.classList.toggle('active', b.dataset.mode === c.mode));

    const isBackV = c.mode === 'back_preview';
    const art = isBackV ? c.backFile : c.file1;
    document.getElementById('vc-canvas-stage').innerHTML = buildSheetSvg1319(lay, {
      mode: isBackV ? 'preview' : c.mode, jobCode: c.jobCode, studioTag: 'VISITING CARD', sheetsQty: c.qty,
      art1Url: art ? art.previewDataUrl : null, fxUrl: c.fxFile ? c.fxFile.previewDataUrl : null,
      extraText: `${c.lam} | ${c.corner}`
    });

    document.getElementById('vc-m-ups').textContent = `${lay.d1Ups} UPS`;
    document.getElementById('vc-m-util').textContent = `${lay.utilizationPct.toFixed(1)}%`;
    document.getElementById('vc-m-per').textContent = fmtINR(perCard, 2);
    document.getElementById('vc-q-pcs').textContent = fmtInt(tpq);
    document.getElementById('vc-q-per').textContent = fmtINR(perCard, 2);
    document.getElementById('vc-q-base').textContent = fmtINR(base);
    document.getElementById('vc-q-gst').textContent = fmtINR(gst);
    document.getElementById('vc-q-total').textContent = fmtINR(grand);
    document.getElementById('vc-fn-front').textContent = `${c.jobCode}-CARD-FRONT-${sh.label}-${lay.d1Ups}UPS.pdf`;
    document.getElementById('vc-fn-back').textContent = `${c.jobCode}-CARD-BACK-${sh.label}-${lay.d1Ups}UPS.pdf`;
    document.getElementById('vc-fn-die').textContent = `${c.jobCode}-CARD-DIELINE-${sh.label}-${lay.d1Ups}UPS.pdf`;
    document.getElementById('vc-fn-fx').textContent = `${c.jobCode}-CARD-FOILUV-${sh.label}-${lay.d1Ups}UPS.pdf`;
    document.getElementById('vc-wa-quote').href = waUrl(`*${sh.label} Visiting Card Quote*\nCode: ${c.jobCode}\nSize: ${c.w}×${c.h}mm (${lay.d1Ups} UPS)\nSheets: ${c.qty} (${tpq} cards)\nTotal: ${fmtINR(grand)} (${fmtINR(perCard)}/card)\n— Sri Om Prints`);
  }

  // ---------- 4. POSTER STUDIO (13x19 / 13x48, NORMAL & STICKER) ----------
  function renderPoster() {
    const p = state.ps;
    const sh = getSheet();
    const stocks = p.type === 'sticker'
      ? [{ id: 'stk_paper', name: 'Paper Sticker', add: 0 }, { id: 'stk_vinyl', name: 'Vinyl PVC Sticker', add: 18 }, { id: 'stk_clear', name: 'Clear Sticker', add: 22 }, { id: 'stk_foil', name: 'Foil Sticker', add: 28 }]
      : [{ id: 'art130', name: '130 GSM Art Paper', add: 0 }, { id: 'art170', name: '170 GSM Art Paper', add: 3 }, { id: 'art250', name: '250 GSM Art Card', add: 8 }, { id: 'art300', name: '300 GSM Heavy Poster', add: 12 }];
    const sel = document.getElementById('ps-stock');
    if (!stocks.some((s) => s.id === p.stock)) p.stock = stocks[0].id;
    sel.innerHTML = stocks.map((s) => `<option value="${s.id}" ${s.id === p.stock ? 'selected' : ''}>${s.name}</option>`).join('');
    const stkObj = stocks.find((s) => s.id === p.stock) || stocks[0];

    const lay = computeLayout1319(p.w, p.h, p.gapMm, p.rotate, p.shape, 4, p.d2.enabled ? p.d2 : null, sh.id);
    state._psLay = lay;
    const isSticker = p.type === 'sticker';
    const hasPrice = !isSticker || sh.stickerRate !== null;
    const baseSh = isSticker ? (sh.stickerRate || 0) : Math.round(16 * sh.areaScale);
    const lamAdd = (isSticker && p.lam === 'Glossy') ? 0 : (({ None: 0, Glossy: 6, Matte: 8, Velvet: 16 }[p.lam] || 0) * sh.areaScale);
    const rate = baseSh + (stkObj.add * sh.areaScale) + lamAdd + (p.uv ? 12 * sh.areaScale : 0) + (p.eyelets ? 16 * lay.d1Ups : 0);
    const base = hasPrice ? p.qty * rate : 0;
    const gst = base * 0.18;
    const grand = base + gst;
    const tpq = p.qty * lay.count;
    const perP = (hasPrice && tpq > 0) ? grand / tpq : 0;

    document.getElementById('ps-job-code').textContent = p.jobCode;
    document.querySelectorAll('#ps-type-pills .pill-btn').forEach((b) => b.classList.toggle('active', b.dataset.val === p.type));
    document.getElementById('ps-cut-group').style.display = p.type === 'sticker' ? 'block' : 'none';
    document.querySelectorAll('#ps-cut-pills .pill-btn').forEach((b) => b.classList.toggle('active', b.dataset.val === p.cut));
    document.querySelectorAll('#ps-qty-pills .pill-btn').forEach((b) => b.classList.toggle('active', Number(b.dataset.qty) === Number(p.qty)));
    document.querySelectorAll('#ps-canvas-tabs button').forEach((b) => b.classList.toggle('active', b.dataset.mode === p.mode));

    document.getElementById('ps-d2-body').style.display = p.d2.enabled ? 'block' : 'none';
    document.getElementById('ps-d2-summary').textContent = `${lay.d2Ups} ups added · ${lay.savedAreaPct.toFixed(1)}% saved`;
    document.getElementById('ps-canvas-stage').innerHTML = buildSheetSvg1319(lay, {
      mode: p.mode, jobCode: p.jobCode, studioTag: p.type === 'sticker' ? 'STICKER POSTER' : 'NORMAL POSTER', sheetsQty: p.qty,
      art1Url: p.file1 ? p.file1.previewDataUrl : null, art2Url: p.d2.file ? p.d2.file.previewDataUrl : null
    });

    document.getElementById('ps-m-ups').textContent = `${lay.count} UPS`;
    document.getElementById('ps-m-util').textContent = `${lay.utilizationPct.toFixed(1)}%`;
    document.getElementById('ps-m-per').textContent = hasPrice ? fmtINR(perP, 2) : 'Quote';
    document.getElementById('ps-q-pcs').textContent = fmtInt(tpq);
    document.getElementById('ps-q-per').textContent = hasPrice ? fmtINR(perP, 2) : 'Quote';
    document.getElementById('ps-q-base').textContent = hasPrice ? fmtINR(base) : 'Quote on Request';
    document.getElementById('ps-q-gst').textContent = hasPrice ? fmtINR(gst) : '—';
    document.getElementById('ps-q-total').textContent = hasPrice ? fmtINR(grand) : 'Quote on Request';
    document.getElementById('ps-fn-print').textContent = `${p.jobCode}-POSTER-PRINT-${sh.label}-${lay.d1Ups}UPS.pdf`;
    document.getElementById('ps-fn-die').textContent = `${p.jobCode}-POSTER-DIELINE-${sh.label}-${lay.d1Ups}UPS.pdf`;
    const psPrice = hasPrice ? `Total: ${fmtINR(grand)}` : 'Rate: Quote on Request (13×48 Digital)';
    document.getElementById('ps-wa-quote').href = waUrl(`*${sh.label} ${sh.pressType} Poster Quote*\nCode: ${p.jobCode}\nType: ${p.type.toUpperCase()} (${p.w}×${p.h}mm)\nUps: ${lay.count} | Sheets: ${p.qty} (TPQ: ${tpq})\n${psPrice}\n— Sri Om Prints`);
  }

  // ---------- 5. MULTI DESIGN STUDIO (13x19 / 13x48) ----------
  function renderGang(rebuild = true) {
    const g = state.gang;
    const sh = getSheet();
    const lay = computeGang1319(g.designs, g.gapMm, g.rotate, sh.id);
    state._gangLay = lay;
    if (!g.duplex && g.mode === 'back_preview') g.mode = 'preview';

    document.getElementById('gang-job-code').textContent = g.jobCode;
    document.getElementById('gang-tab-back').style.display = g.duplex ? 'inline-block' : 'none';
    document.getElementById('gang-back-dl-row').style.display = g.duplex ? 'grid' : 'none';
    document.getElementById('gang-duplex-note').style.display = g.duplex ? 'block' : 'none';
    document.getElementById('gang-fn-back-row').style.display = g.duplex ? 'block' : 'none';
    document.querySelectorAll('#gang-canvas-tabs button').forEach((b) => b.classList.toggle('active', b.dataset.mode === g.mode));

    if (rebuild) {
      const wrap = document.getElementById('gang-design-list');
      wrap.innerHTML = g.designs.map((d, idx) => {
        const col = PALETTE[idx % PALETTE.length];
        const st = lay.stats[idx] || { placedUps: 0, unplacedUps: 0 };
        return `<div class="gang-item">
          <div class="gang-item-head">
            <span class="gang-badge" style="background:${col.bg};color:${col.text};border:1px solid ${col.stroke};">D${idx + 1}</span>
            <span style="font-size:0.74rem;font-family:var(--font-mono);color:${st.unplacedUps > 0 ? '#b45309' : '#059669'};font-weight:700;">${st.placedUps}/${d.ups} ups · TPQ ${fmtInt(g.qty * st.placedUps)}</span>
            <button type="button" class="icon-btn g-del" data-id="${d.id}">×</button>
          </div>
          <div class="gang-fields">
            <div class="input-unit"><input class="input g-w" data-id="${d.id}" type="number" min="5" value="${d.w}"/><span>W</span></div>
            <div class="input-unit"><input class="input g-h" data-id="${d.id}" type="number" min="5" value="${d.h}"/><span>H</span></div>
            <div class="input-unit"><input class="input g-u" data-id="${d.id}" type="number" min="1" value="${d.ups}"/><span>UPS</span></div>
          </div>
          <div class="gang-file-row">
            <label class="btn btn-outline btn-sm" style="cursor:pointer;padding:4px 9px;font-size:0.73rem;">${g.duplex ? 'Front File' : 'Upload File'}<input class="g-f1" data-id="${d.id}" type="file" accept=".pdf,.svg,.png,.jpg,.jpeg" hidden/></label>
            <span style="font-size:0.72rem;color:var(--muted);max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${d.frontFile ? d.frontFile.name : 'No file'}</span>
            ${g.duplex ? `<label class="btn btn-outline btn-sm" style="cursor:pointer;padding:4px 9px;font-size:0.73rem;border-color:#0f766e;color:#0f766e;">Back File<input class="g-f2" data-id="${d.id}" type="file" accept=".pdf,.svg,.png,.jpg,.jpeg" hidden/></label><span style="font-size:0.72rem;color:var(--muted);max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${d.backFile ? d.backFile.name : 'No back'}</span>` : ''}
          </div>
        </div>`;
      }).join('');
      wrap.querySelectorAll('.g-del').forEach((b) => b.addEventListener('click', () => { if (g.designs.length > 1) { g.designs = g.designs.filter((x) => x.id !== Number(b.dataset.id)); renderGang(); } }));
      wrap.querySelectorAll('.g-w').forEach((i) => i.addEventListener('input', () => { const d = g.designs.find((x) => x.id === Number(i.dataset.id)); if (d) { d.w = Math.max(5, Number(i.value) || 5); renderGang(false); } }));
      wrap.querySelectorAll('.g-h').forEach((i) => i.addEventListener('input', () => { const d = g.designs.find((x) => x.id === Number(i.dataset.id)); if (d) { d.h = Math.max(5, Number(i.value) || 5); renderGang(false); } }));
      wrap.querySelectorAll('.g-u').forEach((i) => i.addEventListener('input', () => { const d = g.designs.find((x) => x.id === Number(i.dataset.id)); if (d) { d.ups = Math.max(1, Math.round(Number(i.value) || 1)); renderGang(false); } }));
      wrap.querySelectorAll('.g-f1').forEach((i) => i.addEventListener('change', async () => { if (!i.files[0]) return; const d = g.designs.find((x) => x.id === Number(i.dataset.id)); if (!d) return; const p = await parseDesignFile(i.files[0]); d.frontFile = p; d.w = Math.round(p.widthMm * 10) / 10; d.h = Math.round(p.heightMm * 10) / 10; renderGang(); }));
      wrap.querySelectorAll('.g-f2').forEach((i) => i.addEventListener('change', async () => { if (!i.files[0]) return; const d = g.designs.find((x) => x.id === Number(i.dataset.id)); if (!d) return; d.backFile = await parseDesignFile(i.files[0]); renderGang(); }));
    }

    const warn = document.getElementById('gang-warn');
    if (lay.totalUnplaced > 0) { warn.style.display = 'block'; warn.textContent = `⚠ ${lay.totalUnplaced} UPS exceed ${sh.printLabel}" print area.`; }
    else warn.style.display = 'none';

    document.getElementById('gang-canvas-stage').innerHTML = buildGangSvg1319(lay, { mode: g.mode, jobCode: g.jobCode, sheetsQty: g.qty, isBack: g.mode === 'back_preview' });
    document.getElementById('gang-m-designs').textContent = `${g.designs.length} Designs`;
    document.getElementById('gang-m-ups').textContent = `${lay.totalPlaced}/${lay.totalRequested} UPS`;
    document.getElementById('gang-m-util').textContent = `${lay.utilizationPct.toFixed(1)}%`;
    document.getElementById('gang-m-waste').textContent = `Waste: ${lay.wastePct.toFixed(1)}%`;
    document.getElementById('gang-fn-front').textContent = `${g.jobCode}-GANG-FRONT-${sh.label}-${lay.totalPlaced}UPS.pdf`;
    document.getElementById('gang-fn-back').textContent = `${g.jobCode}-GANG-BACK-${sh.label}-${lay.totalPlaced}UPS.pdf`;
    document.getElementById('gang-fn-die').textContent = `${g.jobCode}-GANG-DIELINE-${sh.label}-${lay.totalPlaced}UPS.pdf`;
  }

  // ---------- DAILY ACCESS KEY GATE & PRICE SHEET EXPORT ----------
  function getTodayKey() {
    const n = new Date();
    return String(n.getDate()).padStart(2, '0') + String(n.getMonth() + 1).padStart(2, '0') + n.getFullYear();
  }

  function buildPriceSheetCsv() {
    const rows = [
      ['Sri Om Prints — Official Price Sheet (Excel & Google Sheets Compatible)', '', '', '', '', '', ''],
      ['Generated Date', getTodayKey(), 'GST Rate', '18% Extra', '', '', ''],
      [],
      ['Studio', 'Sheet Size', 'Press Type', 'Print Area (in)', 'Item / Option', 'Without GST (INR)', 'With 18% GST (INR)'],
    ];
    Object.values(SHEETS).forEach((sh) => {
      const stkNoGst = sh.stickerRate !== null ? sh.stickerRate.toFixed(2) : 'Quote on Request';
      const stkWithGst = sh.stickerRate !== null ? (sh.stickerRate * 1.18).toFixed(2) : 'Quote on Request';
      rows.push(['Sticker Label Studio', `${sh.widthIn}x${sh.heightIn}`, sh.pressType, sh.printLabel, 'Sticker Sheet (Incl. Glossy Print, Half/Full Cut)', stkNoGst, stkWithGst]);
      rows.push(['Poster Studio', `${sh.widthIn}x${sh.heightIn}`, sh.pressType, sh.printLabel, 'Sticker Poster Base (Incl. Glossy, Half/Full Cut)', stkNoGst, stkWithGst]);
      const normNoGst = Math.round(16 * sh.areaScale);
      rows.push(['Poster Studio', `${sh.widthIn}x${sh.heightIn}`, sh.pressType, sh.printLabel, 'Normal Poster Base (130 GSM Art Paper)', normNoGst.toFixed(2), (normNoGst * 1.18).toFixed(2)]);
      rows.push(['Box Studio', `${sh.widthIn}x${sh.heightIn}`, sh.pressType, sh.printLabel, 'Box Print Rate / Sheet (+Board/Lam/Die/Paste)', sh.boxPrintRate.toFixed(2), (sh.boxPrintRate * 1.18).toFixed(2)]);
      const vc1 = 18 * sh.areaScale, vc2 = 28 * sh.areaScale;
      rows.push(['Visiting Card Studio', `${sh.widthIn}x${sh.heightIn}`, sh.pressType, sh.printLabel, '1-Side Base Print / Sheet (300 GSM)', vc1.toFixed(2), (vc1 * 1.18).toFixed(2)]);
      rows.push(['Visiting Card Studio', `${sh.widthIn}x${sh.heightIn}`, sh.pressType, sh.printLabel, 'Both-Side Base Print / Sheet (300 GSM)', vc2.toFixed(2), (vc2 * 1.18).toFixed(2)]);
    });
    rows.push([]);
    rows.push(['Add-Ons & Setup Charges', 'Notes', '', '', '', 'Without GST (INR)', 'With 18% GST (INR)']);
    rows.push(['Visiting Card Setup', 'One-time Die / Plate', '', '', 'Foil Setup', '650.00', (650 * 1.18).toFixed(2)]);
    rows.push(['Visiting Card Setup', 'One-time Screen / Plate', '', '', 'Spot UV Setup', '500.00', (500 * 1.18).toFixed(2)]);
    rows.push(['Visiting Card Setup', 'One-time Block', '', '', 'Embossing Setup', '550.00', (550 * 1.18).toFixed(2)]);
    rows.push(['Box Studio Board', 'Per kg (+3% wastage)', '', '', 'Duplex / Art Card Board', '58.00 / kg', (58 * 1.18).toFixed(2) + ' / kg']);
    return '\uFEFF' + rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  }

  function initGate() {
    const KEY = 'sriom_access_date_key';
    const check = () => {
      const g = document.getElementById('access-gate');
      if (!g) return;
      if (localStorage.getItem(KEY) === getTodayKey()) g.classList.add('hidden');
      else { localStorage.removeItem(KEY); g.classList.remove('hidden'); }
    };
    document.getElementById('access-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = document.getElementById('access-key-input');
      if ((inp.value || '').trim() === getTodayKey()) { localStorage.setItem(KEY, getTodayKey()); inp.value = ''; document.getElementById('access-error').textContent = ''; check(); showToast('Access granted!'); }
      else { document.getElementById('access-error').textContent = 'Invalid access key.'; inp.select(); }
    });
    document.getElementById('btn-lock-app').addEventListener('click', () => { localStorage.removeItem(KEY); check(); });
    setInterval(check, 60000);
    check();
  }

  // ---------- WIRE ALL EVENTS ----------
  function bindAll() {
    const pModal = document.getElementById('price-key-modal');
    const pInp = document.getElementById('price-key-input');
    const pErr = document.getElementById('price-key-error');
    document.getElementById('btn-dl-price-sheet').addEventListener('click', () => {
      pErr.textContent = '';
      pInp.value = '';
      pModal.classList.remove('hidden');
      setTimeout(() => pInp.focus(), 40);
    });
    document.getElementById('price-key-cancel').addEventListener('click', () => pModal.classList.add('hidden'));
    document.getElementById('price-key-form').addEventListener('submit', (e) => {
      e.preventDefault();
      if ((pInp.value || '').trim() === getTodayKey()) {
        pModal.classList.add('hidden');
        pInp.value = '';
        pErr.textContent = '';
        downloadText(buildPriceSheetCsv(), `Sri-Om-Prints-Price-Sheet-${getTodayKey()}.csv`, 'text/csv;charset=utf-8');
        showToast('Price sheet downloaded (Excel / Google Sheets)!');
      } else {
        pErr.textContent = 'Invalid access key.';
        pInp.select();
      }
    });

    document.querySelectorAll('#global-sheet-toggle button').forEach((b) => b.addEventListener('click', () => setActiveSheet(b.dataset.sheet)));
    document.querySelectorAll('[data-view]').forEach((el) => el.addEventListener('click', (e) => { e.preventDefault(); switchView(el.dataset.view); }));
    document.querySelectorAll('[data-open-gang]').forEach((b) => b.addEventListener('click', () => { state.gang.duplex = b.dataset.openGang === 'card'; switchView('gang'); }));

    // Sticker events
    document.getElementById('stk-copy-code').addEventListener('click', () => copyText(state.stk.jobCode));
    document.getElementById('stk-regen-code').addEventListener('click', () => { state.stk.jobCode = generateJobCode('D13S'); renderSticker(); });
    document.getElementById('stk-file-input').addEventListener('change', async (e) => { if (!e.target.files[0]) return; const p = await parseDesignFile(e.target.files[0]); state.stk.file1 = p; state.stk.w = Math.round(p.widthMm * 10) / 10; state.stk.h = Math.round(p.heightMm * 10) / 10; document.getElementById('stk-w').value = state.stk.w; document.getElementById('stk-h').value = state.stk.h; renderSticker(); });
    document.getElementById('stk-load-sample').addEventListener('click', () => {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="70mm" height="50mm" viewBox="0 0 70 50"><rect width="70" height="50" fill="#0f4c81"/><text x="35" y="24" text-anchor="middle" font-size="7" font-weight="800" fill="#fff">SRI OM PRINTS</text><text x="35" y="33" text-anchor="middle" font-size="4" fill="#bae6fd">13x19 DIGITAL SAMPLE</text></svg>`;
      state.stk.file1 = { name: 'sample-13x19.svg', type: 'SVG', widthMm: 70, heightMm: 50, previewDataUrl: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg), svgText: svg };
      state.stk.w = 70; state.stk.h = 50; document.getElementById('stk-w').value = 70; document.getElementById('stk-h').value = 50; renderSticker();
    });
    document.getElementById('stk-w').addEventListener('input', (e) => { state.stk.w = Math.max(5, Number(e.target.value) || 5); renderSticker(); });
    document.getElementById('stk-h').addEventListener('input', (e) => { state.stk.h = Math.max(5, Number(e.target.value) || 5); renderSticker(); });
    document.getElementById('stk-gap').addEventListener('input', (e) => { state.stk.gapMm = Math.max(0, Number(e.target.value) || 0); renderSticker(); });
    document.getElementById('stk-edge-touch').addEventListener('change', (e) => { state.stk.gapMm = e.target.checked ? 0 : 2; document.getElementById('stk-gap').value = state.stk.gapMm; renderSticker(); });
    document.getElementById('stk-rotate').addEventListener('change', (e) => { state.stk.rotate = e.target.checked; renderSticker(); });
    document.querySelectorAll('#stk-qty-pills .pill-btn').forEach((b) => b.addEventListener('click', () => { state.stk.qty = Number(b.dataset.qty); document.getElementById('stk-qty-input').value = state.stk.qty; renderSticker(); }));
    document.getElementById('stk-qty-input').addEventListener('input', (e) => { state.stk.qty = Math.max(1, Number(e.target.value) || 1); renderSticker(); });
    document.querySelectorAll('#stk-cut-pills .pill-btn').forEach((b) => b.addEventListener('click', () => { state.stk.cut = b.dataset.val; renderSticker(); }));
    document.querySelectorAll('#stk-lam-pills .pill-btn').forEach((b) => b.addEventListener('click', () => { state.stk.lam = b.dataset.val; renderSticker(); }));
    document.querySelectorAll('#stk-shape-pills .pill-btn').forEach((b) => b.addEventListener('click', () => { state.stk.shape = b.dataset.val; renderSticker(); }));
    document.querySelectorAll('#stk-canvas-tabs button').forEach((b) => b.addEventListener('click', () => { state.stk.mode = b.dataset.mode; renderSticker(); }));
    document.getElementById('stk-d2-enable').addEventListener('change', (e) => { state.stk.d2.enabled = e.target.checked; renderSticker(); });
    document.getElementById('stk-d2-w').addEventListener('input', (e) => { state.stk.d2.w = Math.max(5, Number(e.target.value) || 5); renderSticker(); });
    document.getElementById('stk-d2-h').addEventListener('input', (e) => { state.stk.d2.h = Math.max(5, Number(e.target.value) || 5); renderSticker(); });
    document.getElementById('stk-d2-file').addEventListener('change', async (e) => { if (!e.target.files[0]) return; const p = await parseDesignFile(e.target.files[0]); state.stk.d2.file = p; state.stk.d2.w = Math.round(p.widthMm); state.stk.d2.h = Math.round(p.heightMm); document.getElementById('stk-d2-w').value = state.stk.d2.w; document.getElementById('stk-d2-h').value = state.stk.d2.h; renderSticker(); });
    document.getElementById('stk-dl-print-pdf').addEventListener('click', async () => { const { blob, qcMode } = await exportSheetPdf1319(state._stkLay, { mode: 'print', jobCode: state.stk.jobCode, studioTag: 'STICKER', sheetsQty: state.stk.qty, file1: state.stk.file1, file2: state.stk.d2.enabled ? state.stk.d2.file : null }); downloadBlob(blob, document.getElementById('stk-fn-print').textContent); showToast(`QC: ${qcMode}`); });
    document.getElementById('stk-dl-die-pdf').addEventListener('click', async () => { const { blob } = await exportSheetPdf1319(state._stkLay, { mode: 'dieline', jobCode: state.stk.jobCode, studioTag: 'STICKER DIELINE', sheetsQty: state.stk.qty }); downloadBlob(blob, document.getElementById('stk-fn-die').textContent); });
    document.getElementById('stk-dl-print-svg').addEventListener('click', () => downloadText(buildSheetSvg1319(state._stkLay, { mode: 'print', jobCode: state.stk.jobCode, studioTag: 'STICKER', sheetsQty: state.stk.qty, art1Url: state.stk.file1?.previewDataUrl, art2Url: state.stk.d2.file?.previewDataUrl }), document.getElementById('stk-fn-print').textContent.replace('.pdf', '.svg')));
    document.getElementById('stk-dl-die-svg').addEventListener('click', () => downloadText(buildSheetSvg1319(state._stkLay, { mode: 'dieline', jobCode: state.stk.jobCode, studioTag: 'STICKER DIELINE', sheetsQty: state.stk.qty }), document.getElementById('stk-fn-die').textContent.replace('.pdf', '.svg')));

    // Box events
    document.getElementById('box-copy-code').addEventListener('click', () => copyText(state.box.jobCode));
    document.getElementById('box-regen-code').addEventListener('click', () => { state.box.jobCode = generateJobCode('D13B'); renderBox(); });
    document.querySelectorAll('#box-cat-tabs .cat-tab').forEach((b) => b.addEventListener('click', () => { state.box.cat = b.dataset.cat; renderBox(); }));
    document.querySelectorAll('#box-qty-pills .pill-btn').forEach((b) => b.addEventListener('click', () => { state.box.qty = Number(b.dataset.qty); document.getElementById('box-qty-input').value = state.box.qty; renderBox(); }));
    document.getElementById('box-qty-input').addEventListener('input', (e) => { state.box.qty = Math.max(1, Number(e.target.value) || 1); renderBox(); });
    document.querySelectorAll('#box-lam-pills .pill-btn').forEach((b) => b.addEventListener('click', () => { state.box.lam = b.dataset.val; renderBox(); }));
    document.getElementById('box-gsm').addEventListener('change', (e) => { state.box.gsm = Number(e.target.value); renderBox(); });
    document.getElementById('box-l').addEventListener('input', (e) => { state.box.L = Math.max(20, Number(e.target.value) || 20); renderBox(); });
    document.getElementById('box-w').addEventListener('input', (e) => { state.box.W = Math.max(15, Number(e.target.value) || 15); renderBox(); });
    document.getElementById('box-h').addEventListener('input', (e) => { state.box.H = Math.max(15, Number(e.target.value) || 15); renderBox(); });
    document.getElementById('box-art-mode').addEventListener('change', (e) => { state.box.artMode = e.target.value; renderBox(); });
    document.getElementById('box-art-input').addEventListener('change', async (e) => { if (!e.target.files[0]) return; state.box.artFile = await parseDesignFile(e.target.files[0]); renderBox(); showToast('Box artwork loaded!'); });
    document.querySelectorAll('#box-canvas-tabs button').forEach((b) => b.addEventListener('click', () => { state.box.mode = b.dataset.mode; renderBox(); }));
    document.getElementById('box-d2-enable').addEventListener('change', (e) => { state.box.d2.enabled = e.target.checked; renderBox(); });
    document.getElementById('box-d2-w').addEventListener('input', (e) => { state.box.d2.w = Math.max(10, Number(e.target.value) || 10); renderBox(); });
    document.getElementById('box-d2-h').addEventListener('input', (e) => { state.box.d2.h = Math.max(10, Number(e.target.value) || 10); renderBox(); });
    document.getElementById('box-d2-file').addEventListener('change', async (e) => { if (!e.target.files[0]) return; const p = await parseDesignFile(e.target.files[0]); state.box.d2.file = p; state.box.d2.w = Math.round(p.widthMm); state.box.d2.h = Math.round(p.heightMm); document.getElementById('box-d2-w').value = state.box.d2.w; document.getElementById('box-d2-h').value = state.box.d2.h; renderBox(); });
    document.getElementById('box-dl-sheet-pdf').addEventListener('click', async () => { const { blob, qcMode } = await exportSheetPdf1319(state._boxLay, { mode: 'print', jobCode: state.box.jobCode, studioTag: `BOX (${state._boxTpl.name})`, sheetsQty: state.box.qty, file1: state.box.artFile, file2: state.box.d2.enabled ? state.box.d2.file : null, isBox: true }); downloadBlob(blob, document.getElementById('box-fn-sheet').textContent); showToast(`QC: ${qcMode}`); });
    document.getElementById('box-dl-sheet-svg').addEventListener('click', () => downloadText(buildSheetSvg1319(state._boxLay, { mode: 'preview', jobCode: state.box.jobCode, studioTag: `BOX (${state._boxTpl.name})`, sheetsQty: state.box.qty, art1Url: state.box.artFile?.previewDataUrl, art2Url: state.box.d2.file?.previewDataUrl, isBox: true }), document.getElementById('box-fn-sheet').textContent.replace('.pdf', '.svg')));
    document.getElementById('box-dl-die-svg').addEventListener('click', () => downloadText(ns.buildBoxDielineSvg(state._boxTpl, state.box.L, state.box.W, state.box.H, { jobCode: state.box.jobCode, artDataUrl: state.box.artFile?.previewDataUrl, artMode: state.box.artMode, artW: state.box.artFile?.widthMm || 0, artH: state.box.artFile?.heightMm || 0, lamination: state.box.lam, gsm: state.box.gsm }), document.getElementById('box-fn-die').textContent.replace('.pdf', '.svg')));
    document.getElementById('box-dl-die-pdf').addEventListener('click', async () => { const t = state._boxTpl, r = t.render(state.box.L, state.box.W, state.box.H, null); const s = ns.buildBoxDielineSvg(t, state.box.L, state.box.W, state.box.H, { jobCode: state.box.jobCode, artDataUrl: state.box.artFile?.previewDataUrl, artMode: state.box.artMode, artW: state.box.artFile?.widthMm || 0, artH: state.box.artFile?.heightMm || 0, lamination: state.box.lam, gsm: state.box.gsm }); downloadBlob(await ns.exportBoxPdf(s, r.viewW, r.viewH + 16), document.getElementById('box-fn-die').textContent); });
    document.getElementById('box-dl-crease-svg').addEventListener('click', () => downloadText(ns.buildBoxCreaseSvg(state._boxTpl, state.box.L, state.box.W, state.box.H, { jobCode: state.box.jobCode, lamination: state.box.lam, gsm: state.box.gsm }), document.getElementById('box-fn-crease').textContent.replace('.pdf', '.svg')));
    document.getElementById('box-dl-crease-pdf').addEventListener('click', async () => { const t = state._boxTpl, r = t.render(state.box.L, state.box.W, state.box.H, null); const s = ns.buildBoxCreaseSvg(t, state.box.L, state.box.W, state.box.H, { jobCode: state.box.jobCode, lamination: state.box.lam, gsm: state.box.gsm }); downloadBlob(await ns.exportBoxPdf(s, r.viewW, r.viewH + 16), document.getElementById('box-fn-crease').textContent); });

    // Card events
    document.getElementById('vc-copy-code').addEventListener('click', () => copyText(state.vc.jobCode));
    document.getElementById('vc-regen-code').addEventListener('click', () => { state.vc.jobCode = generateJobCode('D13V'); renderCard(); });
    document.getElementById('vc-file-input').addEventListener('change', async (e) => { if (!e.target.files[0]) return; const p = await parseDesignFile(e.target.files[0]); state.vc.file1 = p; state.vc.w = Math.round(p.widthMm * 10) / 10; state.vc.h = Math.round(p.heightMm * 10) / 10; document.getElementById('vc-w').value = state.vc.w; document.getElementById('vc-h').value = state.vc.h; renderCard(); });
    document.getElementById('vc-back-input').addEventListener('change', async (e) => { if (!e.target.files[0]) return; state.vc.backFile = await parseDesignFile(e.target.files[0]); state.vc.mode = 'back_preview'; renderCard(); });
    document.getElementById('vc-fx-input').addEventListener('change', async (e) => { if (!e.target.files[0]) return; state.vc.fxFile = await parseDesignFile(e.target.files[0]); state.vc.mode = 'foil_uv'; renderCard(); });
    document.getElementById('vc-clear-fx').addEventListener('click', () => { state.vc.fxFile = null; renderCard(); });
    document.getElementById('vc-size-preset').addEventListener('change', (e) => { const map = { in_std: [90, 54], us_std: [89, 51], iso: [85, 55], square: [65, 65], slim: [85, 40] }; if (map[e.target.value]) { [state.vc.w, state.vc.h] = map[e.target.value]; document.getElementById('vc-w').value = state.vc.w; document.getElementById('vc-h').value = state.vc.h; } renderCard(); });
    document.getElementById('vc-w').addEventListener('input', (e) => { state.vc.w = Math.max(25, Number(e.target.value) || 25); renderCard(); });
    document.getElementById('vc-h').addEventListener('input', (e) => { state.vc.h = Math.max(25, Number(e.target.value) || 25); renderCard(); });
    document.querySelectorAll('#vc-qty-pills .pill-btn').forEach((b) => b.addEventListener('click', () => { state.vc.qty = Number(b.dataset.qty); document.getElementById('vc-qty-input').value = state.vc.qty; renderCard(); }));
    document.getElementById('vc-qty-input').addEventListener('input', (e) => { state.vc.qty = Math.max(1, Number(e.target.value) || 1); renderCard(); });
    document.getElementById('vc-sides').addEventListener('change', (e) => { state.vc.sides = Number(e.target.value); renderCard(); });
    document.getElementById('vc-stock').addEventListener('change', (e) => { state.vc.stock = e.target.value; renderCard(); });
    document.getElementById('vc-lam').addEventListener('change', (e) => { state.vc.lam = e.target.value; renderCard(); });
    document.getElementById('vc-uv').addEventListener('change', (e) => { state.vc.uv = e.target.value; renderCard(); });
    document.getElementById('vc-foil').addEventListener('change', (e) => { state.vc.foil = e.target.value; renderCard(); });
    document.getElementById('vc-corner').addEventListener('change', (e) => { state.vc.corner = e.target.value; renderCard(); });
    document.getElementById('vc-emboss').addEventListener('change', (e) => { state.vc.emboss = e.target.checked; renderCard(); });
    document.getElementById('vc-edge-touch').addEventListener('change', (e) => { state.vc.gapMm = e.target.checked ? 0 : 2; renderCard(); });
    document.getElementById('vc-rotate').addEventListener('change', (e) => { state.vc.rotate = e.target.checked; renderCard(); });
    document.querySelectorAll('#vc-canvas-tabs button').forEach((b) => b.addEventListener('click', () => { state.vc.mode = b.dataset.mode; renderCard(); }));
    document.getElementById('vc-dl-print-pdf').addEventListener('click', async () => { const { blob, qcMode } = await exportSheetPdf1319(state._vcLay, { mode: 'print', jobCode: state.vc.jobCode, studioTag: 'CARD FRONT', sheetsQty: state.vc.qty, file1: state.vc.file1 }); downloadBlob(blob, document.getElementById('vc-fn-front').textContent); showToast(`QC: ${qcMode}`); });
    document.getElementById('vc-dl-back-pdf').addEventListener('click', async () => { const { blob, qcMode } = await exportSheetPdf1319(state._vcLay, { mode: 'print', jobCode: state.vc.jobCode, studioTag: 'CARD BACK', sheetsQty: state.vc.qty, file1: state.vc.backFile }); downloadBlob(blob, document.getElementById('vc-fn-back').textContent); showToast(`QC: ${qcMode}`); });
    document.getElementById('vc-dl-die-pdf').addEventListener('click', async () => { const { blob } = await exportSheetPdf1319(state._vcLay, { mode: 'dieline', jobCode: state.vc.jobCode, studioTag: 'CARD DIELINE', sheetsQty: state.vc.qty }); downloadBlob(blob, document.getElementById('vc-fn-die').textContent); });
    document.getElementById('vc-dl-fx-pdf').addEventListener('click', async () => { const { blob } = await exportSheetPdf1319(state._vcLay, { mode: 'foil_uv', jobCode: state.vc.jobCode, studioTag: 'CARD FOIL/UV', sheetsQty: state.vc.qty, fxFile: state.vc.fxFile }); downloadBlob(blob, document.getElementById('vc-fn-fx').textContent); });
    document.getElementById('vc-dl-print-svg').addEventListener('click', () => downloadText(buildSheetSvg1319(state._vcLay, { mode: 'print', jobCode: state.vc.jobCode, studioTag: 'CARD FRONT', sheetsQty: state.vc.qty, art1Url: state.vc.file1?.previewDataUrl }), document.getElementById('vc-fn-front').textContent.replace('.pdf', '.svg')));
    document.getElementById('vc-dl-back-svg').addEventListener('click', () => downloadText(buildSheetSvg1319(state._vcLay, { mode: 'print', jobCode: state.vc.jobCode, studioTag: 'CARD BACK', sheetsQty: state.vc.qty, art1Url: state.vc.backFile?.previewDataUrl }), document.getElementById('vc-fn-back').textContent.replace('.pdf', '.svg')));
    document.getElementById('vc-dl-die-svg').addEventListener('click', () => downloadText(buildSheetSvg1319(state._vcLay, { mode: 'dieline', jobCode: state.vc.jobCode, studioTag: 'CARD DIELINE', sheetsQty: state.vc.qty }), document.getElementById('vc-fn-die').textContent.replace('.pdf', '.svg')));
    document.getElementById('vc-dl-fx-svg').addEventListener('click', () => downloadText(buildSheetSvg1319(state._vcLay, { mode: 'foil_uv', jobCode: state.vc.jobCode, studioTag: 'CARD FOIL/UV', sheetsQty: state.vc.qty, fxUrl: state.vc.fxFile?.previewDataUrl }), document.getElementById('vc-fn-fx').textContent.replace('.pdf', '.svg')));

    // Poster events
    document.getElementById('ps-copy-code').addEventListener('click', () => copyText(state.ps.jobCode));
    document.getElementById('ps-regen-code').addEventListener('click', () => { state.ps.jobCode = generateJobCode('D13P'); renderPoster(); });
    document.getElementById('ps-file-input').addEventListener('change', async (e) => { if (!e.target.files[0]) return; const p = await parseDesignFile(e.target.files[0]); state.ps.file1 = p; state.ps.w = Math.round(p.widthMm); state.ps.h = Math.round(p.heightMm); document.getElementById('ps-w').value = state.ps.w; document.getElementById('ps-h').value = state.ps.h; renderPoster(); });
    document.querySelectorAll('#ps-type-pills .pill-btn').forEach((b) => b.addEventListener('click', () => { state.ps.type = b.dataset.val; renderPoster(); }));
    document.querySelectorAll('#ps-cut-pills .pill-btn').forEach((b) => b.addEventListener('click', () => { state.ps.cut = b.dataset.val; renderPoster(); }));
    document.getElementById('ps-size-preset').addEventListener('change', (e) => { const sh = getSheet(); const map = { a4: [210, 297], a5: [148, 210], a6: [105, 148], '12x18': [305, 457], max: [Math.floor(sh.areaW), Math.floor(sh.areaH)] }; if (map[e.target.value]) { [state.ps.w, state.ps.h] = map[e.target.value]; document.getElementById('ps-w').value = state.ps.w; document.getElementById('ps-h').value = state.ps.h; } renderPoster(); });
    document.getElementById('ps-w').addEventListener('input', (e) => { state.ps.w = Math.max(20, Number(e.target.value) || 20); renderPoster(); });
    document.getElementById('ps-h').addEventListener('input', (e) => { state.ps.h = Math.max(20, Number(e.target.value) || 20); renderPoster(); });
    document.querySelectorAll('#ps-qty-pills .pill-btn').forEach((b) => b.addEventListener('click', () => { state.ps.qty = Number(b.dataset.qty); document.getElementById('ps-qty-input').value = state.ps.qty; renderPoster(); }));
    document.getElementById('ps-qty-input').addEventListener('input', (e) => { state.ps.qty = Math.max(1, Number(e.target.value) || 1); renderPoster(); });
    document.getElementById('ps-stock').addEventListener('change', (e) => { state.ps.stock = e.target.value; renderPoster(); });
    document.getElementById('ps-lam').addEventListener('change', (e) => { state.ps.lam = e.target.value; renderPoster(); });
    document.getElementById('ps-shape').addEventListener('change', (e) => { state.ps.shape = e.target.value; renderPoster(); });
    document.getElementById('ps-uv').addEventListener('change', (e) => { state.ps.uv = e.target.checked; renderPoster(); });
    document.getElementById('ps-eyelets').addEventListener('change', (e) => { state.ps.eyelets = e.target.checked; renderPoster(); });
    document.getElementById('ps-edge-touch').addEventListener('change', (e) => { state.ps.gapMm = e.target.checked ? 0 : 2; renderPoster(); });
    document.getElementById('ps-rotate').addEventListener('change', (e) => { state.ps.rotate = e.target.checked; renderPoster(); });
    document.querySelectorAll('#ps-canvas-tabs button').forEach((b) => b.addEventListener('click', () => { state.ps.mode = b.dataset.mode; renderPoster(); }));
    document.getElementById('ps-d2-enable').addEventListener('change', (e) => { state.ps.d2.enabled = e.target.checked; renderPoster(); });
    document.getElementById('ps-d2-w').addEventListener('input', (e) => { state.ps.d2.w = Math.max(15, Number(e.target.value) || 15); renderPoster(); });
    document.getElementById('ps-d2-h').addEventListener('input', (e) => { state.ps.d2.h = Math.max(15, Number(e.target.value) || 15); renderPoster(); });
    document.getElementById('ps-d2-file').addEventListener('change', async (e) => { if (!e.target.files[0]) return; const p = await parseDesignFile(e.target.files[0]); state.ps.d2.file = p; state.ps.d2.w = Math.round(p.widthMm); state.ps.d2.h = Math.round(p.heightMm); document.getElementById('ps-d2-w').value = state.ps.d2.w; document.getElementById('ps-d2-h').value = state.ps.d2.h; renderPoster(); });
    document.getElementById('ps-dl-print-pdf').addEventListener('click', async () => { const { blob, qcMode } = await exportSheetPdf1319(state._psLay, { mode: 'print', jobCode: state.ps.jobCode, studioTag: 'POSTER', sheetsQty: state.ps.qty, file1: state.ps.file1, file2: state.ps.d2.enabled ? state.ps.d2.file : null }); downloadBlob(blob, document.getElementById('ps-fn-print').textContent); showToast(`QC: ${qcMode}`); });
    document.getElementById('ps-dl-die-pdf').addEventListener('click', async () => { const { blob } = await exportSheetPdf1319(state._psLay, { mode: 'dieline', jobCode: state.ps.jobCode, studioTag: 'POSTER DIELINE', sheetsQty: state.ps.qty }); downloadBlob(blob, document.getElementById('ps-fn-die').textContent); });
    document.getElementById('ps-dl-print-svg').addEventListener('click', () => downloadText(buildSheetSvg1319(state._psLay, { mode: 'print', jobCode: state.ps.jobCode, studioTag: 'POSTER', sheetsQty: state.ps.qty, art1Url: state.ps.file1?.previewDataUrl, art2Url: state.ps.d2.file?.previewDataUrl }), document.getElementById('ps-fn-print').textContent.replace('.pdf', '.svg')));
    document.getElementById('ps-dl-die-svg').addEventListener('click', () => downloadText(buildSheetSvg1319(state._psLay, { mode: 'dieline', jobCode: state.ps.jobCode, studioTag: 'POSTER DIELINE', sheetsQty: state.ps.qty }), document.getElementById('ps-fn-die').textContent.replace('.pdf', '.svg')));

    // Gang events
    document.getElementById('gang-sheet').addEventListener('change', (e) => setActiveSheet(e.target.value));
    document.getElementById('gang-copy-code').addEventListener('click', () => copyText(state.gang.jobCode));
    document.getElementById('gang-regen-code').addEventListener('click', () => { state.gang.jobCode = generateJobCode('D13M'); renderGang(); });
    document.getElementById('gang-duplex').addEventListener('change', (e) => { state.gang.duplex = e.target.checked; renderGang(); });
    document.getElementById('gang-qty').addEventListener('input', (e) => { state.gang.qty = Math.max(1, Number(e.target.value) || 1); renderGang(); });
    document.getElementById('gang-gap').addEventListener('input', (e) => { state.gang.gapMm = Math.max(0, Number(e.target.value) || 0); renderGang(); });
    document.getElementById('gang-edge-touch').addEventListener('change', (e) => { state.gang.gapMm = e.target.checked ? 0 : 2; document.getElementById('gang-gap').value = state.gang.gapMm; renderGang(); });
    document.getElementById('gang-rotate').addEventListener('change', (e) => { state.gang.rotate = e.target.checked; renderGang(); });
    document.getElementById('gang-add-design').addEventListener('click', () => { state.gang.designs.push({ id: state.gang.nextId++, w: 70, h: 50, ups: 4, frontFile: null, backFile: null }); renderGang(); });
    document.querySelectorAll('#gang-canvas-tabs button').forEach((b) => b.addEventListener('click', () => { state.gang.mode = b.dataset.mode; renderGang(false); }));
    document.getElementById('gang-dl-front-pdf').addEventListener('click', async () => { const { blob, qcMode } = await exportGangPdf1319(state._gangLay, { mode: 'print', jobCode: state.gang.jobCode, sheetsQty: state.gang.qty, isBack: false }); downloadBlob(blob, document.getElementById('gang-fn-front').textContent); showToast(`QC: ${qcMode}`); });
    document.getElementById('gang-dl-back-pdf').addEventListener('click', async () => { const { blob, qcMode } = await exportGangPdf1319(state._gangLay, { mode: 'print', jobCode: state.gang.jobCode, sheetsQty: state.gang.qty, isBack: true }); downloadBlob(blob, document.getElementById('gang-fn-back').textContent); showToast(`QC: ${qcMode}`); });
    document.getElementById('gang-dl-die-pdf').addEventListener('click', async () => { const { blob } = await exportGangPdf1319(state._gangLay, { mode: 'dieline', jobCode: state.gang.jobCode, sheetsQty: state.gang.qty, isBack: false }); downloadBlob(blob, document.getElementById('gang-fn-die').textContent); });
    document.getElementById('gang-dl-front-svg').addEventListener('click', () => downloadText(buildGangSvg1319(state._gangLay, { mode: 'print', jobCode: state.gang.jobCode, sheetsQty: state.gang.qty, isBack: false }), document.getElementById('gang-fn-front').textContent.replace('.pdf', '.svg')));
    document.getElementById('gang-dl-back-svg').addEventListener('click', () => downloadText(buildGangSvg1319(state._gangLay, { mode: 'back_preview', jobCode: state.gang.jobCode, sheetsQty: state.gang.qty, isBack: true }), document.getElementById('gang-fn-back').textContent.replace('.pdf', '.svg')));
    document.getElementById('gang-dl-die-svg').addEventListener('click', () => downloadText(buildGangSvg1319(state._gangLay, { mode: 'dieline', jobCode: state.gang.jobCode, sheetsQty: state.gang.qty, isBack: false }), document.getElementById('gang-fn-die').textContent.replace('.pdf', '.svg')));
  }

  ns.DIGI1319 = { SHEETS, getSheet, setActiveSheet, buildPriceSheetCsv, computeLayout1319, computeGang1319, buildSheetSvg1319, buildGangSvg1319 };

  document.addEventListener('DOMContentLoaded', () => {
    if (window.pdfjsLib) window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    initGate();
    bindAll();
    syncSheetUI();
    renderSticker();
    renderBox();
    renderCard();
    renderPoster();
    renderGang();
  });
})(window.SriOm);
