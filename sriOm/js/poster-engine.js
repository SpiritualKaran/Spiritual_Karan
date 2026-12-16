/* Sri Om Packaging Print Solutions - Promotion Poster Print Studio Engine (Normal & Sticker Print, Dx2, Lossless QC PDF) */
window.SriOm = window.SriOm || {};

(function (ns) {
  const { inToMm, mmToPt } = ns;

  const POSTER_SIZES = [
    { id: 'a4', name: 'A4 (210 × 297 mm)', w: 210, h: 297 },
    { id: 'a3', name: 'A3 (297 × 420 mm)', w: 297, h: 420 },
    { id: 'a2', name: 'A2 (420 × 594 mm)', w: 420, h: 594 },
    { id: 'a1', name: 'A1 (594 × 841 mm)', w: 594, h: 841 },
    { id: '12x18', name: '12" × 18" (305 × 457 mm)', w: 304.8, h: 457.2 },
    { id: '13x19', name: '13" × 19" (330 × 483 mm)', w: 330.2, h: 482.6 },
    { id: '18x24', name: '18" × 24" (457 × 610 mm)', w: 457.2, h: 609.6 },
    { id: '24x36', name: '24" × 36" (610 × 914 mm)', w: 609.6, h: 914.4 },
    { id: 'custom', name: 'Custom Size (mm)', w: 300, h: 450 }
  ];

  const POSTER_SHEETS = [
    { id: '13x19', name: '13" × 19" Digital', type: 'Digital', widthIn: 13, heightIn: 19, widthMm: inToMm(13), heightMm: inToMm(19), normalBase: 16, stickerBase: 27 },
    { id: '18x25', name: '18" × 25" Half Crown', type: 'Offset', widthIn: 18, heightIn: 25, widthMm: inToMm(18), heightMm: inToMm(25), normalBase: 18, stickerBase: 36 },
    { id: '20x30', name: '20" × 30" Crown', type: 'Offset', widthIn: 20, heightIn: 30, widthMm: inToMm(20), heightMm: inToMm(30), normalBase: 22, stickerBase: 44 },
    { id: '23x36', name: '23" × 36" Full / Demy', type: 'Offset', widthIn: 23, heightIn: 36, widthMm: inToMm(23), heightMm: inToMm(36), normalBase: 28, stickerBase: 58 },
    { id: '25x36', name: '25" × 36" Double Crown', type: 'Offset', widthIn: 25, heightIn: 36, widthMm: inToMm(25), heightMm: inToMm(36), normalBase: 32, stickerBase: 64 },
    { id: '36x48', name: '36" × 48" Large Plotter', type: 'Large Format', widthIn: 36, heightIn: 48, widthMm: inToMm(36), heightMm: inToMm(48), normalBase: 135, stickerBase: 210 }
  ];

  const NORMAL_STOCKS = [
    { id: 'art130', name: '130 GSM Art Paper', extraPerSheet: 0 },
    { id: 'art170', name: '170 GSM Art Paper', extraPerSheet: 3 },
    { id: 'art250', name: '250 GSM Art Card', extraPerSheet: 8 },
    { id: 'art300', name: '300 GSM Heavy Poster', extraPerSheet: 12 },
    { id: 'kraft', name: '170 GSM Kraft Poster', extraPerSheet: 5 }
  ];

  const STICKER_STOCKS = [
    { id: 'stk_paper', name: 'Paper Sticker (Gloss/Matte)', extraPerSheet: 0 },
    { id: 'stk_vinyl', name: 'Vinyl PVC Sticker (Waterproof)', extraPerSheet: 18 },
    { id: 'stk_clear', name: 'Clear Transparent Sticker', extraPerSheet: 22 },
    { id: 'stk_foil', name: 'Gold / Silver Foil Sticker', extraPerSheet: 28 }
  ];

  const LAM_RATES_PER_SQ_IN = {
    None: 0,
    Glossy: 6 / (13 * 19),
    Matte: 8 / (13 * 19),
    Velvet: 16 / (13 * 19)
  };

  ns.POSTER_SIZES = POSTER_SIZES;
  ns.POSTER_SHEETS = POSTER_SHEETS;
  ns.NORMAL_STOCKS = NORMAL_STOCKS;
  ns.STICKER_STOCKS = STICKER_STOCKS;

  ns.computePosterEstimate = (params) => {
    const {
      printType = 'normal', // 'normal' | 'sticker'
      posterW = 297,
      posterH = 420,
      sheetId = 'auto',
      sheetsQty = 100,
      stockId = 'art170',
      lamination = 'Matte',
      cutType = 'Full Cut',
      eyelets = false,
      spotUv = false,
      marginMm = 8,
      gapMm = 0,
      allowRotate = true,
      shape = 'rect',
      secondDesign = null
    } = params;

    const qty = Math.max(1, Number(sheetsQty) || 1);
    const stocks = printType === 'sticker' ? STICKER_STOCKS : NORMAL_STOCKS;
    const stock = stocks.find((s) => s.id === stockId) || stocks[0];

    // Auto-select smallest sheet that fits poster (preferring Offset for 500+, Large Format for big posters)
    let sheet = POSTER_SHEETS.find((s) => s.id === sheetId);
    if (!sheet) {
      const candidates = POSTER_SHEETS.map((s) => {
        const lay = ns.computeStickerLayout({
          sheet: { ...s, label: s.id, display: s.name, ratePerSheet: 0, gstRate: 0.18 },
          labelW: posterW,
          labelH: posterH,
          marginMm,
          gapMm,
          allowRotate,
          shape
        });
        return { sheet: s, lay };
      }).filter((c) => c.lay.count > 0);
      candidates.sort((a, b) => {
        if (b.lay.utilizationPct !== a.lay.utilizationPct) return b.lay.utilizationPct - a.lay.utilizationPct;
        return b.lay.count - a.lay.count;
      });
      sheet = candidates[0] ? candidates[0].sheet : POSTER_SHEETS[5]; // fallback 36x48 plotter
    }

    const layout = ns.computeStickerLayout({
      sheet: { ...sheet, label: sheet.id, display: sheet.name, ratePerSheet: 0, gstRate: 0.18 },
      labelW: posterW,
      labelH: posterH,
      marginMm,
      gapMm,
      allowRotate,
      shape,
      secondDesign: secondDesign && secondDesign.enabled ? secondDesign : null
    });

    const d1Ups = layout.primaryCount !== undefined ? layout.primaryCount : layout.count;
    const d2Ups = layout.secondaryCount || 0;
    const totalPcs = qty * layout.count;
    const d1Pcs = qty * d1Ups;
    const d2Pcs = qty * d2Ups;

    const sqIn = sheet.widthIn * sheet.heightIn;
    const areaScale = sqIn / (13 * 19);
    const baseSheet = printType === 'sticker' ? sheet.stickerBase : sheet.normalBase;
    const stockAdd = stock.extraPerSheet * areaScale;
    const lamAdd = (LAM_RATES_PER_SQ_IN[lamination] || 0) * sqIn;
    const uvAdd = spotUv ? 12 * areaScale : 0;
    const cutAdd = (printType === 'sticker' && cutType === 'Half Cut') ? 3 * areaScale : 0;
    const eyeletAdd = eyelets ? 16 * d1Ups : 0;

    // Bulk discount for larger sheet runs
    const bulkFactor = qty >= 1000 ? 0.80 : qty >= 500 ? 0.88 : qty >= 250 ? 0.94 : 1.0;
    const ratePerSheet = Math.round((baseSheet + stockAdd + lamAdd + uvAdd + cutAdd + eyeletAdd) * bulkFactor * 100) / 100;

    const baseTotal = qty * ratePerSheet;
    const gstAmount = baseTotal * 0.18;
    const grandTotal = baseTotal + gstAmount;
    const perPosterExGst = totalPcs > 0 ? baseTotal / totalPcs : 0;
    const perPosterIncGst = totalPcs > 0 ? grandTotal / totalPcs : 0;

    return {
      printType,
      sheet,
      stock,
      layout,
      qty,
      lamination,
      cutType,
      eyelets,
      spotUv,
      d1Ups,
      d2Ups,
      d1Pcs,
      d2Pcs,
      totalPcs,
      ratePerSheet,
      baseTotal,
      gstAmount,
      grandTotal,
      perPosterExGst,
      perPosterIncGst
    };
  };

  ns.buildPosterSheetSvg = (est, options = {}) => {
    const {
      mode = 'preview',
      jobCode = 'SPOS-JOB',
      art1DataUrl = null,
      art2DataUrl = null
    } = options;
    const { sheet, layout, printType, stock, lamination, cutType, qty, d1Ups, d2Ups } = est;
    const W = sheet.widthMm;
    const H = sheet.heightMm;
    const clipPaths = [];
    const artNodes = [];
    const dieNodes = [];
    let i1 = 0, i2 = 0;

    layout.items.forEach((it, idx) => {
      const isD2 = it.design === 2;
      const itemShape = it.shape || layout.shape || 'rect';
      const itemArt = isD2 ? art2DataUrl : art1DataUrl;
      const lbl = isD2 ? `Dx2 #${++i2}` : `P1 #${++i1}`;
      const cx = it.x + it.w / 2;
      const cy = it.y + it.h / 2;
      const drawW = it.rot === 90 ? it.h : it.w;
      const drawH = it.rot === 90 ? it.w : it.h;
      const transform = it.rot === 90 ? ` transform="rotate(90 ${cx.toFixed(3)} ${cy.toFixed(3)})"` : '';
      const clipId = `ps_clip_${idx}`;

      if (mode === 'preview' || mode === 'print') {
        if (itemShape === 'circle') {
          clipPaths.push(`<clipPath id="${clipId}"><ellipse cx="${cx.toFixed(3)}" cy="${cy.toFixed(3)}" rx="${(it.w / 2).toFixed(3)}" ry="${(it.h / 2).toFixed(3)}"/></clipPath>`);
        } else {
          const r = itemShape === 'rounded' ? Math.min(4, it.w / 6, it.h / 6).toFixed(2) : '0';
          clipPaths.push(`<clipPath id="${clipId}"><rect x="${it.x.toFixed(3)}" y="${it.y.toFixed(3)}" width="${it.w.toFixed(3)}" height="${it.h.toFixed(3)}" rx="${r}" ry="${r}"/></clipPath>`);
        }
        if (itemArt) {
          artNodes.push(`<g clip-path="url(#${clipId})"><image href="${itemArt}" xlink:href="${itemArt}" x="${(cx - drawW / 2).toFixed(3)}" y="${(cy - drawH / 2).toFixed(3)}" width="${drawW.toFixed(3)}" height="${drawH.toFixed(3)}" preserveAspectRatio="xMidYMid meet"${transform}/></g>`);
        } else {
          const fill = isD2 ? '#ecfdf5' : (it.rot === 90 ? '#fef3c7' : '#eff6ff');
          const txt = isD2 ? '#065f46' : '#0f4c81';
          const sz = Math.max(4, Math.min(drawW, drawH) * 0.1).toFixed(2);
          artNodes.push(`
            <g clip-path="url(#${clipId})">
              <rect x="${it.x.toFixed(3)}" y="${it.y.toFixed(3)}" width="${it.w.toFixed(3)}" height="${it.h.toFixed(3)}" fill="${fill}"/>
              <g${transform}>
                <text x="${cx.toFixed(3)}" y="${(cy - sz * 0.25).toFixed(3)}" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="${sz}" font-weight="800" fill="${txt}">${lbl}</text>
                <text x="${cx.toFixed(3)}" y="${(cy + sz * 0.85).toFixed(3)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="${(sz * 0.45).toFixed(2)}" fill="#475569">${Math.round(drawW)}×${Math.round(drawH)}mm${it.rot === 90 ? ' · 90°' : ''}</text>
              </g>
            </g>`);
        }
      }

      if (mode === 'preview' || mode === 'dieline') {
        const stroke = (mode === 'preview' && isD2) ? '#059669' : '#EC008C';
        if (itemShape === 'circle') {
          dieNodes.push(`<ellipse cx="${cx.toFixed(3)}" cy="${cy.toFixed(3)}" rx="${(it.w / 2).toFixed(3)}" ry="${(it.h / 2).toFixed(3)}" fill="none" stroke="${stroke}" stroke-width="${mode === 'dieline' ? '0.6' : '0.8'}"/>`);
        } else {
          const r = itemShape === 'rounded' ? Math.min(4, it.w / 6, it.h / 6).toFixed(2) : '0';
          dieNodes.push(`<rect x="${it.x.toFixed(3)}" y="${it.y.toFixed(3)}" width="${it.w.toFixed(3)}" height="${it.h.toFixed(3)}" rx="${r}" ry="${r}" fill="none" stroke="${stroke}" stroke-width="${mode === 'dieline' ? '0.6' : '0.8'}"/>`);
        }
      }
    });

    const defs = clipPaths.length ? `<defs>${clipPaths.join('')}</defs>` : '';
    const safeBox = (mode === 'preview' || mode === 'dieline')
      ? `<rect x="${layout.areaX.toFixed(2)}" y="${layout.areaY.toFixed(2)}" width="${layout.areaW.toFixed(2)}" height="${layout.areaH.toFixed(2)}" fill="none" stroke="#00AEEF" stroke-width="0.6" stroke-dasharray="4 3"/>`
      : '';

    const typeLbl = printType === 'sticker' ? `STICKER (${cutType})` : 'NORMAL POSTER';
    const qtyTag = ns.formatQtySlug(qty, d1Ups, d2Ups);
    const slug = `${jobCode}  |  ${typeLbl}  |  ${sheet.name}  |  ${qtyTag}  |  ${stock.name}  |  ${lamination}  |  Sri Om Packaging Print Solutions`;
    const slugSize = ns.fitSlugFontSize(slug, W, 5.5, 1.4, 16);

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W.toFixed(1)}mm" height="${H.toFixed(1)}mm" viewBox="0 0 ${W.toFixed(2)} ${H.toFixed(2)}">
  ${defs}
  <rect x="0" y="0" width="${W.toFixed(2)}" height="${H.toFixed(2)}" fill="#FFFFFF"/>
  <rect x="0.4" y="0.4" width="${(W - 0.8).toFixed(2)}" height="${(H - 0.8).toFixed(2)}" fill="none" stroke="#cbd5e1" stroke-width="0.6"/>
  ${safeBox}
  <g id="POSTER_ARTWORK">${artNodes.join('\n')}</g>
  <g id="POSTER_DIELINE">${dieNodes.join('\n')}</g>
  <text x="${(W / 2).toFixed(2)}" y="${(H - 3.2).toFixed(2)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="${slugSize}" font-weight="600" fill="#334155">${slug}</text>
</svg>`;
  };

  // Lossless Native Vector PDF Export for Promotion Posters (QC system!)
  ns.exportPosterPdf = async (est, options = {}) => {
    if (!window.PDFLib) {
      throw new Error('PDF engine is loading. Please try SVG download or wait a moment.');
    }
    const { mode = 'print', jobCode = 'SPOS-JOB', design1File = null, design2File = null } = options;
    const { PDFDocument, rgb, cmyk, degrees, StandardFonts } = window.PDFLib;
    const { sheet, layout, printType, stock, lamination, cutType, qty, d1Ups, d2Ups } = est;
    const pdfDoc = await PDFDocument.create();
    const sheetWpt = mmToPt(sheet.widthMm);
    const sheetHpt = mmToPt(sheet.heightMm);
    const page = pdfDoc.addPage([sheetWpt, sheetHpt]);
    const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    let qcMode = 'Native Vector Sheet';
    async function loadArt(df) {
      let pdfPg = null, img = null;
      if (!df) return { pdfPg, img };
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
        } catch { /* fallback */ }
      }
      return { pdfPg, img };
    }

    const art1 = mode === 'print' ? await loadArt(design1File) : { pdfPg: null, img: null };
    const art2 = (mode === 'print' && d2Ups > 0) ? await loadArt(design2File) : { pdfPg: null, img: null };

    if (mode === 'dieline') {
      page.drawRectangle({
        x: mmToPt(layout.areaX), y: sheetHpt - mmToPt(layout.areaY + layout.areaH),
        width: mmToPt(layout.areaW), height: mmToPt(layout.areaH),
        borderColor: cmyk(1, 0, 0, 0), borderWidth: 0.6, borderDashArray: [5, 4]
      });
    }

    let i1 = 0, i2 = 0;
    layout.items.forEach((it) => {
      const isD2 = it.design === 2;
      const art = isD2 ? art2 : art1;
      const lbl = isD2 ? `Dx2#${++i2}` : `P1#${++i1}`;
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
          page.drawRectangle({
            x: xPt, y: yPt, width: wPt, height: hPt,
            color: isD2 ? rgb(0.92, 0.99, 0.96) : rgb(0.94, 0.96, 1),
            borderColor: isD2 ? rgb(0.02, 0.59, 0.41) : rgb(0.6, 0.68, 0.78),
            borderWidth: 0.6
          });
          page.drawText(lbl, { x: xPt + wPt / 2 - 12, y: yPt + hPt / 2 - 4, size: 9, font, color: isD2 ? rgb(0.02, 0.37, 0.27) : rgb(0.06, 0.3, 0.5) });
        }
      } else if (mode === 'dieline') {
        page.drawRectangle({ x: xPt, y: yPt, width: wPt, height: hPt, borderColor: cmyk(0, 1, 0, 0), borderWidth: 0.8 });
      }
    });

    const typeLbl = printType === 'sticker' ? `STICKER (${cutType})` : 'NORMAL POSTER';
    const qtyTag = ns.formatQtySlug(qty, d1Ups, d2Ups);
    const slug = `${jobCode} | ${typeLbl} | ${sheet.name} | ${qtyTag} | ${stock.name} | ${lamination} | QC: ${qcMode} | Sri Om Packaging Print Solutions`;
    const maxW = sheetWpt - mmToPt(20);
    let sz = 8;
    while (sz > 3.5 && font.widthOfTextAtSize(slug, sz) > maxW) sz -= 0.25;
    const sw = font.widthOfTextAtSize(slug, sz);
    page.drawText(slug, { x: Math.max(mmToPt(10), (sheetWpt - sw) / 2), y: mmToPt(3.2), size: sz, font, color: cmyk(0, 0, 0, 0.85) });

    const bytes = await pdfDoc.save();
    return { blob: new Blob([bytes], { type: 'application/pdf' }), qcMode };
  };
})(window.SriOm);
