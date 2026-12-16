/* Sri Om Packaging Print Solutions - Shared Multi-Design Gang Sheet Engine (All 4 Studios + Visiting Card Front/Back Mirror) */
window.SriOm = window.SriOm || {};

(function (ns) {
  const { mmToPt } = ns;

  const PALETTE = [
    { bg: '#eff6ff', stroke: '#0f4c81', text: '#0f4c81', name: 'Blue' },
    { bg: '#ecfdf5', stroke: '#059669', text: '#065f46', name: 'Green' },
    { bg: '#fdf2f8', stroke: '#e11d74', text: '#9d174d', name: 'Magenta' },
    { bg: '#fef3c7', stroke: '#d97706', text: '#92400e', name: 'Amber' },
    { bg: '#f3e8ff', stroke: '#7c3aed', text: '#5b21b6', name: 'Purple' },
    { bg: '#e0f2fe', stroke: '#0284c7', text: '#075985', name: 'Cyan' }
  ];

  ns.GANG_PALETTE = PALETTE;

  /**
   * Shelf-based multi-design packer starting strictly from top-left corner (marginMm, marginMm).
   * Respects exact per-design UPS counts, gapMm (0mm edge-to-edge default), allowRotate, and zero overlap.
   */
  ns.computeGangLayout = (opts) => {
    const {
      sheet,
      designs = [],
      marginMm = 8,
      gapMm = 0,
      allowRotate = true
    } = opts;

    const areaX = marginMm;
    const areaY = marginMm;
    const areaW = Math.max(0, sheet.widthMm - marginMm * 2);
    const areaH = Math.max(0, sheet.heightMm - marginMm * 2);

    // Expand every requested instance
    const pieces = [];
    const perDesignStats = designs.map((d, idx) => ({
      index: idx + 1,
      id: d.id,
      code: `D${idx + 1}`,
      name: d.name || `Design ${idx + 1}`,
      w: Number(d.w) || 0,
      h: Number(d.h) || 0,
      requestedUps: Math.max(0, Math.round(Number(d.ups) || 0)),
      placedUps: 0,
      unplacedUps: 0,
      color: PALETTE[idx % PALETTE.length]
    }));

    designs.forEach((d, idx) => {
      const count = Math.max(0, Math.round(Number(d.ups) || 0));
      const w = Number(d.w) || 0;
      const h = Number(d.h) || 0;
      if (w <= 0 || h <= 0 || count <= 0) return;
      for (let i = 0; i < count; i++) {
        pieces.push({
          designIdx: idx,
          code: `D${idx + 1}`,
          seqInDesign: i + 1,
          origW: w,
          origH: h,
          color: PALETTE[idx % PALETTE.length],
          frontFile: d.frontFile || d.file || null,
          backFile: d.backFile || null
        });
      }
    });

    // Sort tallest (by min feasible side to pack rows tightly)
    pieces.sort((a, b) => {
      const maxA = Math.max(a.origW, a.origH);
      const maxB = Math.max(b.origW, b.origH);
      if (maxB !== maxA) return maxB - maxA;
      return (b.origW * b.origH) - (a.origW * a.origH);
    });

    // Shelf packing from top-left (areaX, areaY)
    const items = [];
    const shelves = []; // { y, height, cursorX }

    for (const p of pieces) {
      const orients = [{ w: p.origW, h: p.origH, rot: 0 }];
      if (allowRotate && Math.abs(p.origW - p.origH) > 0.2) {
        orients.push({ w: p.origH, h: p.origW, rot: 90 });
      }

      let best = null;

      // Try fitting into an existing shelf first (tightest height match)
      for (const sh of shelves) {
        for (const o of orients) {
          if (o.w <= areaX + areaW - sh.cursorX + 0.001 && o.h <= sh.height + 0.001) {
            const score = (sh.height - o.h) * 10 + (o.rot === 90 ? 0.5 : 0);
            if (!best || score < best.score) {
              best = { type: 'existing', shelf: sh, x: sh.cursorX, y: sh.y, ...o, score };
            }
          }
        }
      }

      // Otherwise try starting a new shelf below previous shelves
      if (!best) {
        const nextY = shelves.length === 0
          ? areaY
          : shelves[shelves.length - 1].y + shelves[shelves.length - 1].height + gapMm;
        const remH = (areaY + areaH) - nextY;
        let newCand = null;
        for (const o of orients) {
          if (o.w <= areaW + 0.001 && o.h <= remH + 0.001) {
            // Prefer shorter shelf height to maximize remaining rows
            if (!newCand || o.h < newCand.h) {
              newCand = { type: 'new', x: areaX, y: nextY, ...o };
            }
          }
        }
        if (newCand) best = newCand;
      }

      if (best) {
        if (best.type === 'existing') {
          best.shelf.cursorX = best.x + best.w + gapMm;
        } else {
          shelves.push({ y: best.y, height: best.h, cursorX: best.x + best.w + gapMm });
        }
        items.push({
          ...p,
          x: best.x,
          y: best.y,
          w: best.w,
          h: best.h,
          rot: best.rot
        });
        perDesignStats[p.designIdx].placedUps++;
      } else {
        perDesignStats[p.designIdx].unplacedUps++;
      }
    }

    const totalRequested = perDesignStats.reduce((a, b) => a + b.requestedUps, 0);
    const totalPlaced = items.length;
    const totalUnplaced = Math.max(0, totalRequested - totalPlaced);

    const usedArea = items.reduce((sum, it) => sum + it.w * it.h, 0);
    const sheetArea = sheet.widthMm * sheet.heightMm;
    const utilizationPct = sheetArea > 0 ? Math.min(100, (usedArea / sheetArea) * 100) : 0;
    const wastePct = Math.max(0, 100 - utilizationPct);

    return {
      sheet,
      marginMm,
      gapMm,
      areaX,
      areaY,
      areaW,
      areaH,
      items,
      perDesignStats,
      totalRequested,
      totalPlaced,
      totalUnplaced,
      utilizationPct,
      wastePct
    };
  };

  /**
   * Format per-design TSQ/TPQ slug:
   * D1 -TSQ: 100 - TPQ: 800 | D2 -TSQ: 100 - TPQ: 400
   */
  ns.formatGangQtySlug = (sheetsQty, perDesignStats) => {
    const tsq = Math.max(0, Math.round(Number(sheetsQty) || 0));
    if (!perDesignStats || !perDesignStats.length) return `TSQ: ${tsq}`;
    return perDesignStats
      .filter((s) => s.placedUps > 0)
      .map((s) => `${s.code} -TSQ: ${tsq} - TPQ: ${tsq * s.placedUps}`)
      .join(' | ');
  };

  /**
   * Build SVG for Multi-Design Gang Sheet.
   * For Visiting Card Back Side (isBack = true), mirrors X horizontally:
   *   x_back = sheetWidthMm - (x + w)
   * so EVERY card's Back lands EXACTLY behind its own Front when flipped!
   */
  ns.buildGangSvg = (layout, options = {}) => {
    const {
      mode = 'preview', // 'preview' | 'print' | 'dieline' | 'back_preview'
      jobCode = 'SGANG',
      studioLabel = 'MULTI-DESIGN SHEET',
      sheetsQty = 100,
      isBack = false
    } = options;

    const W = layout.sheet.widthMm;
    const H = layout.sheet.heightMm;
    const mirrorX = isBack || mode === 'back_preview';
    const includeArt = mode === 'preview' || mode === 'print' || mode === 'back_preview';
    const includeDie = mode === 'preview' || mode === 'dieline' || mode === 'back_preview';

    const clipPaths = [];
    const artNodes = [];
    const dieNodes = [];

    layout.items.forEach((it, idx) => {
      const drawX = mirrorX ? (W - (it.x + it.w)) : it.x;
      const drawY = it.y;
      const cx = drawX + it.w / 2;
      const cy = drawY + it.h / 2;
      const origW = it.rot === 90 ? it.h : it.w;
      const origH = it.rot === 90 ? it.w : it.h;
      const transform = it.rot === 90 ? ` transform="rotate(90 ${cx.toFixed(3)} ${cy.toFixed(3)})"` : '';
      const srcFile = mirrorX ? it.backFile : it.frontFile;
      const artUrl = srcFile ? srcFile.previewDataUrl : null;
      const clipId = `g_clip_${idx}`;

      if (includeArt) {
        clipPaths.push(`<clipPath id="${clipId}"><rect x="${drawX.toFixed(3)}" y="${drawY.toFixed(3)}" width="${it.w.toFixed(3)}" height="${it.h.toFixed(3)}"/></clipPath>`);
        if (artUrl) {
          artNodes.push(`<g clip-path="url(#${clipId})"><image href="${artUrl}" xlink:href="${artUrl}" x="${(cx - origW / 2).toFixed(3)}" y="${(cy - origH / 2).toFixed(3)}" width="${origW.toFixed(3)}" height="${origH.toFixed(3)}" preserveAspectRatio="xMidYMid meet"${transform}/></g>`);
        } else {
          const sz = Math.max(2.6, Math.min(origW, origH) * 0.14).toFixed(2);
          const sideLbl = mirrorX ? 'BACK' : 'FRONT';
          artNodes.push(`
            <g clip-path="url(#${clipId})">
              <rect x="${drawX.toFixed(3)}" y="${drawY.toFixed(3)}" width="${it.w.toFixed(3)}" height="${it.h.toFixed(3)}" fill="${it.color.bg}"/>
              <g${transform}>
                <text x="${cx.toFixed(3)}" y="${(cy - 1.5).toFixed(3)}" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="${sz}" font-weight="800" fill="${it.color.text}">${it.code} #${it.seqInDesign}</text>
                <text x="${cx.toFixed(3)}" y="${(cy + Number(sz) * 0.72).toFixed(3)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="${(Number(sz) * 0.56).toFixed(2)}" fill="#475569">${mirrorX ? sideLbl + ' · ' : ''}${Math.round(origW)}×${Math.round(origH)}${it.rot === 90 ? ' · 90°' : ''}</text>
              </g>
            </g>`);
        }
      }

      if (includeDie) {
        const stroke = mode === 'dieline' ? '#EC008C' : it.color.stroke;
        dieNodes.push(`<rect x="${drawX.toFixed(3)}" y="${drawY.toFixed(3)}" width="${it.w.toFixed(3)}" height="${it.h.toFixed(3)}" fill="none" stroke="${stroke}" stroke-width="${mode === 'dieline' ? '0.4' : '0.55'}"/>`);
      }
    });

    const defs = clipPaths.length ? `<defs>${clipPaths.join('')}</defs>` : '';
    const safeBox = (mode === 'preview' || mode === 'dieline' || mode === 'back_preview')
      ? `<rect x="${(mirrorX ? W - (layout.areaX + layout.areaW) : layout.areaX).toFixed(2)}" y="${layout.areaY.toFixed(2)}" width="${layout.areaW.toFixed(2)}" height="${layout.areaH.toFixed(2)}" fill="none" stroke="#00AEEF" stroke-width="0.45" stroke-dasharray="3.5 2.5"/>`
      : '';

    const sideTag = mirrorX ? 'BACK (MIRRORED X)' : (mode === 'dieline' ? 'DIELINE' : 'FRONT PRINT');
    const qtySlug = ns.formatGangQtySlug(sheetsQty, layout.perDesignStats);
    const slug = `${jobCode}  |  ${studioLabel}  |  ${sideTag}  |  ${layout.sheet.name}  |  ${qtySlug}  |  Sri Om Packaging Print Solutions`;
    const slugSize = ns.fitSlugFontSize(slug, W, 3.2, 1.3, 14);

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W.toFixed(1)}mm" height="${H.toFixed(1)}mm" viewBox="0 0 ${W.toFixed(2)} ${H.toFixed(2)}">
  ${defs}
  <rect x="0" y="0" width="${W.toFixed(2)}" height="${H.toFixed(2)}" fill="#FFFFFF"/>
  <rect x="0.3" y="0.3" width="${(W - 0.6).toFixed(2)}" height="${(H - 0.6).toFixed(2)}" fill="none" stroke="#cbd5e1" stroke-width="0.5"/>
  ${safeBox}
  <g id="GANG_ARTWORK">${artNodes.join('\n')}</g>
  <g id="GANG_DIELINE">${dieNodes.join('\n')}</g>
  <text x="${(W / 2).toFixed(2)}" y="${(H - 2.8).toFixed(2)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="${slugSize}" font-weight="600" fill="#334155">${slug}</text>
</svg>`;
  };

  /**
   * Lossless Native Vector PDF Export for Multi-Design Gang Sheet.
   * Embeds each unique original PDF page ONCE via embedPages() for zero quality loss!
   * Mirrors X horizontally when isBack === true for exact Visiting Card Back-to-Front alignment!
   */
  ns.exportGangPdf = async (layout, options = {}) => {
    if (!window.PDFLib) {
      throw new Error('PDF engine is loading. Please try SVG download or wait a moment.');
    }
    const {
      mode = 'print', // 'print' | 'dieline'
      jobCode = 'SGANG',
      studioLabel = 'MULTI-DESIGN SHEET',
      sheetsQty = 100,
      isBack = false
    } = options;

    const { PDFDocument, rgb, cmyk, degrees, StandardFonts } = window.PDFLib;
    const pdfDoc = await PDFDocument.create();
    const sheetWmm = layout.sheet.widthMm;
    const sheetWpt = mmToPt(sheetWmm);
    const sheetHpt = mmToPt(layout.sheet.heightMm);
    const page = pdfDoc.addPage([sheetWpt, sheetHpt]);
    const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    // Cache embedded artwork per unique file so file size stays tiny & lossless
    const artCache = new Map();
    let hasPdfVector = false;
    let hasSvgRaster = false;

    async function getArt(file) {
      if (!file) return null;
      const cacheKey = file.name + '_' + file.sizeBytes + '_' + file.type;
      if (artCache.has(cacheKey)) return artCache.get(cacheKey);
      let entry = { pdfPg: null, img: null };
      if (file.type === 'PDF' && file.pdfBytes) {
        try {
          const src = await PDFDocument.load(file.pdfBytes, { ignoreEncryption: true });
          const [ep] = await pdfDoc.embedPages([src.getPages()[0]]);
          entry.pdfPg = ep;
          hasPdfVector = true;
        } catch { /* fallback below */ }
      }
      if (!entry.pdfPg && file.previewDataUrl) {
        try {
          if (file.type === 'SVG' && file.svgText) {
            const scale = Math.min(4096 / Math.max(file.widthMm, file.heightMm, 1), 11.811);
            const pngUrl = await ns.svgToPngDataUrl(
              file.svgText,
              Math.max(600, Math.round(file.widthMm * scale)),
              Math.max(600, Math.round(file.heightMm * scale))
            );
            entry.img = await pdfDoc.embedPng(pngUrl);
            hasSvgRaster = true;
          } else if (file.previewDataUrl.startsWith('data:image/jpeg')) {
            entry.img = await pdfDoc.embedJpg(file.previewDataUrl);
          } else if (file.previewDataUrl.startsWith('data:image/png')) {
            entry.img = await pdfDoc.embedPng(file.previewDataUrl);
          }
        } catch { /* ignore */ }
      }
      artCache.set(cacheKey, entry);
      return entry;
    }

    if (mode === 'dieline') {
      const safeX = isBack ? (sheetWmm - (layout.areaX + layout.areaW)) : layout.areaX;
      page.drawRectangle({
        x: mmToPt(safeX),
        y: sheetHpt - mmToPt(layout.areaY + layout.areaH),
        width: mmToPt(layout.areaW),
        height: mmToPt(layout.areaH),
        borderColor: cmyk(1, 0, 0, 0),
        borderWidth: 0.5,
        borderDashArray: [4, 4]
      });
    }

    for (const it of layout.items) {
      const drawXmm = isBack ? (sheetWmm - (it.x + it.w)) : it.x;
      const xPt = mmToPt(drawXmm);
      const wPt = mmToPt(it.w);
      const hPt = mmToPt(it.h);
      const yPt = sheetHpt - mmToPt(it.y) - hPt;

      if (mode === 'print') {
        const srcFile = isBack ? it.backFile : it.frontFile;
        const art = await getArt(srcFile);
        if (art && art.pdfPg) {
          if (it.rot === 90) page.drawPage(art.pdfPg, { x: xPt + wPt, y: yPt, width: hPt, height: wPt, rotate: degrees(90) });
          else page.drawPage(art.pdfPg, { x: xPt, y: yPt, width: wPt, height: hPt });
        } else if (art && art.img) {
          if (it.rot === 90) page.drawImage(art.img, { x: xPt + wPt, y: yPt, width: hPt, height: wPt, rotate: degrees(90) });
          else page.drawImage(art.img, { x: xPt, y: yPt, width: wPt, height: hPt });
        } else {
          page.drawRectangle({
            x: xPt, y: yPt, width: wPt, height: hPt,
            color: rgb(0.95, 0.97, 0.99),
            borderColor: rgb(0.55, 0.62, 0.72),
            borderWidth: 0.5
          });
          page.drawText(`${it.code}#${it.seqInDesign}`, {
            x: xPt + wPt / 2 - 10,
            y: yPt + hPt / 2 - 3,
            size: 7,
            font,
            color: rgb(0.06, 0.3, 0.5)
          });
        }
      } else {
        page.drawRectangle({ x: xPt, y: yPt, width: wPt, height: hPt, borderColor: cmyk(0, 1, 0, 0), borderWidth: 0.75 });
      }
    }

    const qcMode = hasPdfVector ? 'Lossless Original PDF Vector' : (hasSvgRaster ? '300 DPI High-Res SVG' : 'Native Vector Sheet');
    const sideTag = isBack ? 'BACK (MIRRORED X)' : (mode === 'dieline' ? 'DIELINE' : 'FRONT PRINT');
    const qtySlug = ns.formatGangQtySlug(sheetsQty, layout.perDesignStats);
    const slug = `${jobCode} | ${studioLabel} | ${sideTag} | ${layout.sheet.name} | ${qtySlug} | QC: ${qcMode} | Sri Om Packaging Print Solutions`;
    const maxW = sheetWpt - mmToPt(20);
    let sz = 7;
    while (sz > 3 && font.widthOfTextAtSize(slug, sz) > maxW) sz -= 0.25;
    const sw = font.widthOfTextAtSize(slug, sz);
    page.drawText(slug, { x: Math.max(mmToPt(10), (sheetWpt - sw) / 2), y: mmToPt(3.2), size: sz, font, color: cmyk(0, 0, 0, 0.85) });

    const bytes = await pdfDoc.save();
    return { blob: new Blob([bytes], { type: 'application/pdf' }), qcMode };
  };
})(window.SriOm);
