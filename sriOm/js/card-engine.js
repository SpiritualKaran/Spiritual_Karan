/* Sri Om Packaging Print Solutions - Visiting Card Studio Engine (Ups, Corner Cuts, Foil/UV, Pricing & Lossless PDF QC) */
window.SriOm = window.SriOm || {};

(function (ns) {
  const { inToMm, mmToPt } = ns;

  const CARD_SIZES = [
    { id: 'in_std', name: 'India Standard (90 × 54 mm)', w: 90, h: 54 },
    { id: 'us_std', name: 'US / Standard (89 × 51 mm)', w: 89, h: 51 },
    { id: 'iso', name: 'ISO / Euro (85 × 55 mm)', w: 85, h: 55 },
    { id: 'square', name: 'Square Modern (65 × 65 mm)', w: 65, h: 65 },
    { id: 'slim', name: 'Slim / Mini (85 × 40 mm)', w: 85, h: 40 },
    { id: 'custom', name: 'Custom Size (mm)', w: 90, h: 54 }
  ];

  const CARD_SHEETS = [
    { id: '13x19', name: '13" × 19" Digital', type: 'Digital', widthIn: 13, heightIn: 19, widthMm: inToMm(13), heightMm: inToMm(19), basePrint1Side: 18, basePrint2Side: 28 },
    { id: '15x20', name: '15" × 20" Offset', type: 'Offset', widthIn: 15, heightIn: 20, widthMm: inToMm(15), heightMm: inToMm(20), basePrint1Side: 14, basePrint2Side: 22 },
    { id: '18x25', name: '18" × 25" Half Crown', type: 'Offset', widthIn: 18, heightIn: 25, widthMm: inToMm(18), heightMm: inToMm(25), basePrint1Side: 18, basePrint2Side: 26 },
    { id: '20x30', name: '20" × 30" Crown', type: 'Offset', widthIn: 20, heightIn: 30, widthMm: inToMm(20), heightMm: inToMm(30), basePrint1Side: 22, basePrint2Side: 32 }
  ];

  const CARD_STOCKS = [
    { id: 'art300', name: '300 GSM Art Card', extraPerSheet: 0 },
    { id: 'art350', name: '350 GSM Matte Art Card', extraPerSheet: 4 },
    { id: 'art400', name: '400 GSM Heavy Art Card', extraPerSheet: 8 },
    { id: 'textured', name: '300 GSM Textured / Linen', extraPerSheet: 12 },
    { id: 'pearl', name: '300 GSM Metallic / Pearl', extraPerSheet: 16 },
    { id: 'kraft', name: '300 GSM Kraft Board', extraPerSheet: 6 }
  ];

  const CARD_LAM_ADDON = {
    None: 0,
    Glossy: 6,
    Matte: 8,
    Velvet: 16
  };

  const CARD_UV_ADDON = {
    None: 0,
    Single: 22,
    Both: 38
  };

  const CARD_FOIL_ADDON = {
    None: 0,
    Gold: 35,
    Silver: 35,
    'Rose Gold': 42
  };

  const CARD_CORNERS = [
    { id: 'square', name: 'Square (90°)', extraPerSheet: 0 },
    { id: 'round4', name: 'Round 4mm', extraPerSheet: 3 },
    { id: 'round6', name: 'Round 6mm', extraPerSheet: 3 },
    { id: 'leaf', name: 'Leaf (2-Opposite)', extraPerSheet: 5 },
    { id: 'chamfer', name: 'Chamfer Cut', extraPerSheet: 5 }
  ];

  ns.CARD_SIZES = CARD_SIZES;
  ns.CARD_SHEETS = CARD_SHEETS;
  ns.CARD_STOCKS = CARD_STOCKS;
  ns.CARD_CORNERS = CARD_CORNERS;

  // Build SVG path for visiting card corner cut style
  function cornerPath(x, y, w, h, cornerStyle) {
    const x2 = x + w;
    const y2 = y + h;
    if (cornerStyle === 'round4' || cornerStyle === 'round6') {
      const r = Math.min(cornerStyle === 'round6' ? 6 : 4, w / 3, h / 3);
      return `M ${(x + r).toFixed(3)},${y.toFixed(3)} L ${(x2 - r).toFixed(3)},${y.toFixed(3)} A ${r},${r} 0 0 1 ${x2.toFixed(3)},${(y + r).toFixed(3)} L ${x2.toFixed(3)},${(y2 - r).toFixed(3)} A ${r},${r} 0 0 1 ${(x2 - r).toFixed(3)},${y2.toFixed(3)} L ${(x + r).toFixed(3)},${y2.toFixed(3)} A ${r},${r} 0 0 1 ${x.toFixed(3)},${(y2 - r).toFixed(3)} L ${x.toFixed(3)},${(y + r).toFixed(3)} A ${r},${r} 0 0 1 ${(x + r).toFixed(3)},${y.toFixed(3)} Z`;
    }
    if (cornerStyle === 'leaf') {
      const r = Math.min(8, w / 3, h / 3);
      return `M ${x.toFixed(3)},${y.toFixed(3)} L ${(x2 - r).toFixed(3)},${y.toFixed(3)} A ${r},${r} 0 0 1 ${x2.toFixed(3)},${(y + r).toFixed(3)} L ${x2.toFixed(3)},${y2.toFixed(3)} L ${(x + r).toFixed(3)},${y2.toFixed(3)} A ${r},${r} 0 0 1 ${x.toFixed(3)},${(y2 - r).toFixed(3)} Z`;
    }
    if (cornerStyle === 'chamfer') {
      const c = Math.min(5, w / 4, h / 4);
      return `M ${(x + c).toFixed(3)},${y.toFixed(3)} L ${(x2 - c).toFixed(3)},${y.toFixed(3)} L ${x2.toFixed(3)},${(y + c).toFixed(3)} L ${x2.toFixed(3)},${(y2 - c).toFixed(3)} L ${(x2 - c).toFixed(3)},${y2.toFixed(3)} L ${(x + c).toFixed(3)},${y2.toFixed(3)} L ${x.toFixed(3)},${(y2 - c).toFixed(3)} L ${x.toFixed(3)},${(y + c).toFixed(3)} Z`;
    }
    return `M ${x.toFixed(3)},${y.toFixed(3)} L ${x2.toFixed(3)},${y.toFixed(3)} L ${x2.toFixed(3)},${y2.toFixed(3)} L ${x.toFixed(3)},${y2.toFixed(3)} Z`;
  }

  ns.computeCardEstimate = (params) => {
    const {
      cardW = 90,
      cardH = 54,
      sheetId = 'auto',
      sheetsQty = 100,
      sides = 2,
      stockId = 'art350',
      lamination = 'Matte',
      spotUv = 'None',
      foil = 'None',
      emboss = false,
      cornerStyle = 'square',
      marginMm = 8,
      gapMm = 0,
      allowRotate = true,
      secondDesign = null
    } = params;

    const qty = Math.max(1, Number(sheetsQty) || 1);
    const sheet = CARD_SHEETS.find((s) => s.id === sheetId) || (qty >= 500 ? CARD_SHEETS[1] : CARD_SHEETS[0]);
    const stock = CARD_STOCKS.find((s) => s.id === stockId) || CARD_STOCKS[1];
    const corner = CARD_CORNERS.find((c) => c.id === cornerStyle) || CARD_CORNERS[0];

    const layout = ns.computeStickerLayout({
      sheet: { ...sheet, label: sheet.id, display: sheet.name, ratePerSheet: 0, gstRate: 0.18 },
      labelW: cardW,
      labelH: cardH,
      marginMm,
      gapMm,
      allowRotate,
      shape: 'rect',
      secondDesign: secondDesign && secondDesign.enabled ? secondDesign : null
    });

    const d1Ups = layout.primaryCount !== undefined ? layout.primaryCount : layout.count;
    const d2Ups = layout.secondaryCount || 0;
    const totalPcs = qty * layout.count;
    const d1Pcs = qty * d1Ups;
    const d2Pcs = qty * d2Ups;

    // Sheet pricing (India market calibrated, scaled proportionally for larger sheets)
    const areaScale = (sheet.widthIn * sheet.heightIn) / (13 * 19);
    const printPerSheet = (sides === 2 ? sheet.basePrint2Side : sheet.basePrint1Side);
    const stockAdd = stock.extraPerSheet * areaScale;
    const lamAdd = (CARD_LAM_ADDON[lamination] || 0) * areaScale * (sides === 2 && lamination !== 'None' ? 1.55 : 1);
    const uvAdd = (CARD_UV_ADDON[spotUv] || 0) * areaScale;
    const foilAdd = (CARD_FOIL_ADDON[foil] || 0) * areaScale;
    const embossAdd = emboss ? 18 * areaScale : 0;
    const cornerAdd = corner.extraPerSheet;

    // Bulk offset discount for 500+ sheets
    const bulkFactor = qty >= 1000 ? 0.80 : qty >= 500 ? 0.88 : 1.0;
    const ratePerSheet = Math.round((printPerSheet + stockAdd + lamAdd + uvAdd + foilAdd + embossAdd + cornerAdd) * bulkFactor * 100) / 100;

    // One-time die setup if Foil / Spot UV / Emboss selected
    const setupCost = (foil !== 'None' ? 650 : 0) + (spotUv !== 'None' ? 500 : 0) + (emboss ? 550 : 0);

    const runTotal = qty * ratePerSheet;
    const baseTotal = runTotal + setupCost;
    const gstAmount = baseTotal * 0.18;
    const grandTotal = baseTotal + gstAmount;
    const perCardExGst = totalPcs > 0 ? baseTotal / totalPcs : 0;
    const perCardIncGst = totalPcs > 0 ? grandTotal / totalPcs : 0;

    return {
      sheet,
      stock,
      corner,
      layout,
      qty,
      sides,
      lamination,
      spotUv,
      foil,
      emboss,
      d1Ups,
      d2Ups,
      d1Pcs,
      d2Pcs,
      totalPcs,
      ratePerSheet,
      setupCost,
      runTotal,
      baseTotal,
      gstAmount,
      grandTotal,
      perCardExGst,
      perCardIncGst
    };
  };

  // Build SVG for Visiting Card Sheet (mode: 'preview' | 'print' | 'dieline' | 'foil_uv')
  ns.buildCardSheetSvg = (est, options = {}) => {
    const {
      mode = 'preview',
      jobCode = 'SVIS-JOB',
      art1DataUrl = null,
      art2DataUrl = null,
      fxDataUrl = null
    } = options;
    const { sheet, layout, corner, foil, spotUv, lamination, qty, d1Ups, d2Ups } = est;
    const W = sheet.widthMm;
    const H = sheet.heightMm;
    const clipPaths = [];
    const artNodes = [];
    const dieNodes = [];
    const fxNodes = [];
    let d1 = 0;
    let d2 = 0;

    const fxColor = foil === 'Gold' ? '#D4AF37' : foil === 'Silver' ? '#94A3B8' : foil === 'Rose Gold' ? '#E0A39A' : '#0284C7';
    const fxLabel = foil !== 'None' ? `${foil.toUpperCase()} FOIL` : spotUv !== 'None' ? `SPOT UV (${spotUv.toUpperCase()})` : 'NO SPECIAL FX';

    layout.items.forEach((it, idx) => {
      const isD2 = it.design === 2;
      const pathD = cornerPath(it.x, it.y, it.w, it.h, isD2 ? 'square' : corner.id);
      const clipId = `vc_clip_${idx}`;
      const cx = it.x + it.w / 2;
      const cy = it.y + it.h / 2;
      const drawW = it.rot === 90 ? it.h : it.w;
      const drawH = it.rot === 90 ? it.w : it.h;
      const transform = it.rot === 90 ? ` transform="rotate(90 ${cx.toFixed(3)} ${cy.toFixed(3)})"` : '';
      const itemArt = isD2 ? art2DataUrl : art1DataUrl;
      const label = isD2 ? `Dx2 #${++d2}` : `#${++d1}`;

      if (mode === 'preview' || mode === 'print') {
        clipPaths.push(`<clipPath id="${clipId}"><path d="${pathD}"/></clipPath>`);
        if (itemArt) {
          artNodes.push(`<g clip-path="url(#${clipId})"><image href="${itemArt}" xlink:href="${itemArt}" x="${(cx - drawW / 2).toFixed(3)}" y="${(cy - drawH / 2).toFixed(3)}" width="${drawW.toFixed(3)}" height="${drawH.toFixed(3)}" preserveAspectRatio="xMidYMid meet"${transform}/></g>`);
        } else {
          const bg = isD2 ? (it.rot === 90 ? '#d1fae5' : '#ecfdf5') : (it.rot === 90 ? '#e0f2fe' : '#f8fafc');
          const txt = isD2 ? '#065f46' : '#0f172a';
          const sz = Math.max(2.6, Math.min(drawW, drawH) * 0.14).toFixed(2);
          artNodes.push(`
            <g clip-path="url(#${clipId})">
              <path d="${pathD}" fill="${bg}"/>
              <g${transform}>
                <text x="${cx.toFixed(3)}" y="${(cy - 1.5).toFixed(3)}" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="${sz}" font-weight="800" fill="${txt}">${label}</text>
                <text x="${cx.toFixed(3)}" y="${(cy + 3.2).toFixed(3)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="${(sz * 0.62).toFixed(2)}" fill="#475569">${Math.round(drawW)}×${Math.round(drawH)}mm${it.rot === 90 ? ' · 90°' : ''}</text>
              </g>
            </g>`);
        }
      }

      if (mode === 'preview' || mode === 'dieline') {
        const stroke = (mode === 'preview' && isD2) ? '#059669' : '#EC008C';
        dieNodes.push(`<path d="${pathD}" fill="none" stroke="${stroke}" stroke-width="${mode === 'dieline' ? '0.35' : '0.45'}"/>`);
      }

      if (mode === 'foil_uv' && !isD2) {
        fxNodes.push(`<path d="${pathD}" fill="none" stroke="#94a3b8" stroke-width="0.25" stroke-dasharray="2 1.5"/>`);
        if (fxDataUrl) {
          const fxClipId = `vc_fx_clip_${idx}`;
          clipPaths.push(`<clipPath id="${fxClipId}"><path d="${pathD}"/></clipPath>`);
          fxNodes.push(`<g clip-path="url(#${fxClipId})"><image href="${fxDataUrl}" xlink:href="${fxDataUrl}" x="${(cx - drawW / 2).toFixed(3)}" y="${(cy - drawH / 2).toFixed(3)}" width="${drawW.toFixed(3)}" height="${drawH.toFixed(3)}" preserveAspectRatio="xMidYMid meet"${transform}/></g>`);
        } else if (foil !== 'None' || spotUv !== 'None') {
          const fw = drawW * 0.56;
          const fh = drawH * 0.28;
          fxNodes.push(`<g${transform}><rect x="${(cx - fw / 2).toFixed(3)}" y="${(cy - fh / 2).toFixed(3)}" width="${fw.toFixed(3)}" height="${fh.toFixed(3)}" rx="1.5" fill="${fxColor}" fill-opacity="0.32" stroke="${fxColor}" stroke-width="0.45"/><text x="${cx.toFixed(3)}" y="${(cy + 1.2).toFixed(3)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="2.6" font-weight="700" fill="#0f172a">${fxLabel}</text></g>`);
        }
      }
    });

    const defs = clipPaths.length ? `<defs>${clipPaths.join('')}</defs>` : '';
    const safeBox = (mode === 'preview' || mode === 'dieline')
      ? `<rect x="${layout.areaX.toFixed(3)}" y="${layout.areaY.toFixed(3)}" width="${layout.areaW.toFixed(3)}" height="${layout.areaH.toFixed(3)}" fill="none" stroke="#00AEEF" stroke-width="0.35" stroke-dasharray="2.5 2"/>`
      : '';

    const modeTag = mode === 'dieline' ? 'DIELINE' : mode === 'foil_uv' ? `MASK (${fxLabel})` : 'PRINT READY';
    const qtyTag = ns.formatQtySlug(qty, d1Ups, d2Ups);
    const slug = `${jobCode}  |  CARD ${modeTag}  |  ${sheet.name}  |  ${qtyTag}  |  ${est.stock.name}  |  ${lamination}  |  ${corner.name}  |  Sri Om Packaging Print Solutions`;
    const slugSize = ns.fitSlugFontSize(slug, W, 2.5, 1.3, 18);

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W.toFixed(2)}mm" height="${H.toFixed(2)}mm" viewBox="0 0 ${W.toFixed(3)} ${H.toFixed(3)}">
  ${defs}
  <rect x="0" y="0" width="${W.toFixed(3)}" height="${H.toFixed(3)}" fill="#FFFFFF"/>
  <rect x="0.2" y="0.2" width="${(W - 0.4).toFixed(3)}" height="${(H - 0.4).toFixed(3)}" fill="none" stroke="#cbd5e1" stroke-width="0.3"/>
  ${safeBox}
  <g id="CARD_ARTWORK">${artNodes.join('\n')}</g>
  <g id="CARD_DIELINE">${dieNodes.join('\n')}</g>
  <g id="CARD_FOIL_UV_MASK">${fxNodes.join('\n')}</g>
  <text x="${(W / 2).toFixed(2)}" y="${(H - 2.6).toFixed(2)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="${slugSize}" font-weight="600" fill="#334155">${slug}</text>
</svg>`;
  };

  // Quality-Control Native Vector PDF Export for Visiting Cards (lossless PDF pass-through!)
  ns.exportCardPdf = async (est, options = {}) => {
    if (!window.PDFLib) {
      throw new Error('PDF engine is loading. Please try SVG download or wait a moment.');
    }
    const {
      mode = 'print',
      jobCode = 'SVIS-JOB',
      design1File = null,
      design2File = null,
      fxFile = null
    } = options;
    const { PDFDocument, rgb, cmyk, degrees, StandardFonts } = window.PDFLib;
    const { sheet, layout, corner, foil, spotUv, lamination, qty, d1Ups, d2Ups } = est;
    const pdfDoc = await PDFDocument.create();
    const sheetWpt = mmToPt(sheet.widthMm);
    const sheetHpt = mmToPt(sheet.heightMm);
    const page = pdfDoc.addPage([sheetWpt, sheetHpt]);
    const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    let qcMode = 'Native Vector Sheet';
    async function loadArt(df) {
      let pdfPg = null;
      let img = null;
      if (!df) return { pdfPg, img };
      if (df.type === 'PDF' && df.pdfBytes) {
        try {
          const src = await PDFDocument.load(df.pdfBytes, { ignoreEncryption: true });
          const [ep] = await pdfDoc.embedPages([src.getPages()[0]]);
          pdfPg = ep;
          qcMode = 'Lossless Original PDF Vector';
        } catch { /* fallback below */ }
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
        } catch { /* fallback below */ }
      }
      return { pdfPg, img };
    }

    const art1 = mode === 'print' ? await loadArt(design1File) : { pdfPg: null, img: null };
    const art2 = (mode === 'print' && d2Ups > 0) ? await loadArt(design2File) : { pdfPg: null, img: null };
    const fxArt = mode === 'foil_uv' ? await loadArt(fxFile) : { pdfPg: null, img: null };

    if (mode === 'dieline') {
      page.drawRectangle({
        x: mmToPt(layout.areaX),
        y: sheetHpt - mmToPt(layout.areaY + layout.areaH),
        width: mmToPt(layout.areaW),
        height: mmToPt(layout.areaH),
        borderColor: cmyk(1, 0, 0, 0),
        borderWidth: 0.5,
        borderDashArray: [4, 4]
      });
    }

    let i1 = 0, i2 = 0;
    layout.items.forEach((it) => {
      const isD2 = it.design === 2;
      const art = isD2 ? art2 : art1;
      const lbl = isD2 ? `Dx2#${++i2}` : `#${++i1}`;
      const xPt = mmToPt(it.x);
      const wPt = mmToPt(it.w);
      const hPt = mmToPt(it.h);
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
            color: isD2 ? rgb(0.92, 0.99, 0.96) : rgb(0.96, 0.97, 0.99),
            borderColor: isD2 ? rgb(0.02, 0.59, 0.41) : rgb(0.6, 0.68, 0.78),
            borderWidth: 0.5
          });
          page.drawText(lbl, { x: xPt + wPt / 2 - 8, y: yPt + hPt / 2 - 3, size: 7.5, font, color: isD2 ? rgb(0.02, 0.37, 0.27) : rgb(0.06, 0.3, 0.5) });
        }
      } else if (mode === 'dieline') {
        page.drawRectangle({ x: xPt, y: yPt, width: wPt, height: hPt, borderColor: cmyk(0, 1, 0, 0), borderWidth: 0.75 });
      } else if (mode === 'foil_uv' && !isD2) {
        if (fxArt.pdfPg) {
          if (it.rot === 90) page.drawPage(fxArt.pdfPg, { x: xPt + wPt, y: yPt, width: hPt, height: wPt, rotate: degrees(90) });
          else page.drawPage(fxArt.pdfPg, { x: xPt, y: yPt, width: wPt, height: hPt });
        } else if (fxArt.img) {
          if (it.rot === 90) page.drawImage(fxArt.img, { x: xPt + wPt, y: yPt, width: hPt, height: wPt, rotate: degrees(90) });
          else page.drawImage(fxArt.img, { x: xPt, y: yPt, width: wPt, height: hPt });
        } else if (foil !== 'None' || spotUv !== 'None') {
          const fw = wPt * 0.56, fh = hPt * 0.28;
          const fxCol = foil !== 'None' ? cmyk(0, 0.25, 0.85, 0.1) : cmyk(1, 0, 0, 0);
          page.drawRectangle({ x: xPt + (wPt - fw) / 2, y: yPt + (hPt - fh) / 2, width: fw, height: fh, color: fxCol, opacity: 0.35, borderColor: fxCol, borderWidth: 0.8 });
        }
        page.drawRectangle({ x: xPt, y: yPt, width: wPt, height: hPt, borderColor: cmyk(0, 0, 0, 0.35), borderWidth: 0.4, borderDashArray: [3, 2] });
      }
    });

    const modeTag = mode === 'dieline' ? 'DIELINE' : mode === 'foil_uv' ? 'FOIL/UV MASK' : 'PRINT READY';
    const qtyTag = ns.formatQtySlug(qty, d1Ups, d2Ups);
    const slug = `${jobCode} | CARD ${modeTag} | ${sheet.name} | ${qtyTag} | ${est.stock.name} | ${lamination} | ${corner.name} | QC: ${qcMode} | Sri Om Packaging Print Solutions`;
    const maxW = sheetWpt - mmToPt(20);
    let sz = 6.5;
    while (sz > 3 && font.widthOfTextAtSize(slug, sz) > maxW) sz -= 0.25;
    const sw = font.widthOfTextAtSize(slug, sz);
    page.drawText(slug, { x: Math.max(mmToPt(10), (sheetWpt - sw) / 2), y: mmToPt(3.2), size: sz, font, color: cmyk(0, 0, 0, 0.85) });

    const bytes = await pdfDoc.save();
    return { blob: new Blob([bytes], { type: 'application/pdf' }), qcMode };
  };
})(window.SriOm);
