/* Sri Om Packaging Print Solutions - Duplex Box Pricing, Ups & Export Engine */
window.SriOm = window.SriOm || {};

(function (ns) {
  const { mmToPt } = ns;

  const BOARD_TYPES = {
    grey: { id: 'grey', name: 'Grey-Back Duplex', ratePerKg: 48 },
    white: { id: 'white', name: 'White-Back Duplex', ratePerKg: 58 },
    ivory: { id: 'ivory', name: 'Virgin Ivory / FBB Card', ratePerKg: 78 }
  };

  // Relative lamination cost per standard 23x36 sheet (828 sq in)
  const LAM_RATE_PER_SQ_IN = {
    Glossy: 1.50 / (23 * 36),
    Matte: 1.95 / (23 * 36),
    Velvet: 3.40 / (23 * 36)
  };

  ns.BOARD_TYPES = BOARD_TYPES;

  // Compute full Duplex Box pricing + press sheet ups
  ns.computeBoxEstimate = (params) => {
    const {
      template,
      L,
      W,
      H,
      sheetsQty,
      gsm = 300,
      boardType = 'white',
      lamination = 'Matte',
      sheetId = 'auto',
      secondDesign = null
    } = params;

    const flat = template.getFlatSize(L, W, H);
    const qty = Math.max(1, Number(sheetsQty) || 1000);

    // Choose best sheet automatically if 'auto'
    let sheet = ns.BOX_SHEETS.find((s) => s.id === sheetId);
    if (!sheet) {
      // Digital 13x19 for very small runs (< 500) if blank fits, else evaluate all offset sheets for best ups
      const candidates = ns.BOX_SHEETS
        .filter((s) => (qty < 500 ? true : s.type === 'Offset'))
        .map((s) => {
          const lay = ns.computeStickerLayout({
            sheet: { ...s, label: s.id, display: s.name, ratePerSheet: s.printRatePerSheet, gstRate: 0.18 },
            labelW: flat.w,
            labelH: flat.h,
            marginMm: 10,
            gapMm: 4,
            allowRotate: true,
            shape: 'rect'
          });
          return { sheet: s, layout: lay };
        })
        .filter((c) => c.layout.count > 0);

      // Prefer highest utilization & ups
      candidates.sort((a, b) => {
        if (b.layout.utilizationPct !== a.layout.utilizationPct) {
          return b.layout.utilizationPct - a.layout.utilizationPct;
        }
        return b.layout.count - a.layout.count;
      });
      sheet = candidates[0] ? candidates[0].sheet : ns.BOX_SHEETS[3]; // default 23x36
    }

    const layout = ns.computeStickerLayout({
      sheet: { ...sheet, label: sheet.id, display: sheet.name, ratePerSheet: sheet.printRatePerSheet, gstRate: 0.18 },
      labelW: flat.w,
      labelH: flat.h,
      marginMm: 10,
      gapMm: 4,
      allowRotate: true,
      shape: 'rect',
      secondDesign: secondDesign && secondDesign.enabled ? secondDesign : null
    });

    const ups = Math.max(0, layout.primaryCount !== undefined ? layout.primaryCount : layout.count);
    const d2Ups = Math.max(0, layout.secondaryCount || 0);
    const totalBoxes = qty * ups;
    const totalD2 = qty * d2Ups;
    const wastageFactor = sheet.type === 'Digital' ? 1.03 : 1.05; // 3% digital / 5% offset make-ready
    const billedSheets = Math.ceil(qty * wastageFactor);

    // Indian Duplex Board Weight Formula: (L_in * W_in * GSM * sheets) / 1,550,000
    const weightKg = (sheet.widthIn * sheet.heightIn * gsm * billedSheets) / 1550000;
    const board = BOARD_TYPES[boardType] || BOARD_TYPES.white;
    const boardCost = weightKg * board.ratePerKg;

    // Printing cost (CTP plates once + running impressions)
    const plateCost = sheet.type === 'Offset' ? sheet.plateCost : 0;
    const printRunCost = billedSheets * sheet.printRatePerSheet;
    const printCost = plateCost + printRunCost;

    // Lamination cost scaled by sheet area
    const sqIn = sheet.widthIn * sheet.heightIn;
    const lamRate = (LAM_RATE_PER_SQ_IN[lamination] || LAM_RATE_PER_SQ_IN.Matte) * sqIn;
    const lamCost = billedSheets * lamRate;

    // Die-making (one-time) + running punching
    const dieMakingCost = template.dieCost || 1200;
    const diePunchRate = sheet.type === 'Digital' ? 2.5 : 1.4;
    const diePunchCost = billedSheets * diePunchRate;

    // Pasting / gluing
    const pastingCost = totalBoxes * (template.pasteRate || 1.0);

    const subTotal = boardCost + printCost + lamCost + dieMakingCost + diePunchCost + pastingCost;
    const gstAmount = subTotal * 0.18;
    const grandTotal = subTotal + gstAmount;
    const perBoxExGst = totalBoxes > 0 ? subTotal / totalBoxes : 0;
    const perBoxIncGst = totalBoxes > 0 ? grandTotal / totalBoxes : 0;

    return {
      template,
      flat,
      sheet,
      layout,
      qty,
      billedSheets,
      ups,
      d2Ups,
      totalBoxes,
      totalD2,
      gsm,
      board,
      lamination,
      weightKg,
      boardCost,
      plateCost,
      printRunCost,
      printCost,
      lamCost,
      dieMakingCost,
      diePunchCost,
      pastingCost,
      subTotal,
      gstAmount,
      grandTotal,
      perBoxExGst,
      perBoxIncGst
    };
  };

  // Build crisp 2D Dieline SVG string for the Box Studio
  ns.buildBoxDielineSvg = (template, L, W, H, options = {}) => {
    const {
      jobCode = 'SOPS-BOX',
      artDataUrl = null,
      artMode = 'full', // 'full' (maps across all panels & flaps) | 'tile' (repeats on body panels)
      artW = 0,
      artH = 0,
      lamination = 'Matte',
      gsm = 300
    } = options;
    const res = template.render(L, W, H, artDataUrl, artMode);
    const flat = template.getFlatSize(L, W, H);
    const slug = `${jobCode}  |  ${template.name}  |  ${L}×${W}×${H}mm  |  Flat: ${Math.round(flat.w)}×${Math.round(flat.h)}mm  |  ${gsm} GSM  |  ${lamination}  |  Sri Om Packaging Print Solutions`;
    const slugSize = ns.fitSlugFontSize(slug, res.viewW, 6.2, 1.8, 10);

    // Detect if uploaded file is the full exported page (with 18mm margin + 16mm slug)
    // vs. artwork cropped directly to the dieline cut bounds (standard CorelDRAW / Illustrator export)
    const isFullExportedPage = artW > 0 && artH > 0 &&
      Math.abs(artW - res.viewW) < 4 && Math.abs(artH - (res.viewH + 16)) < 4;

    const pad = 18;
    const artX = isFullExportedPage ? 0 : pad;
    const artY = isFullExportedPage ? 0 : pad;
    const artBoxW = isFullExportedPage ? res.viewW : Math.max(10, res.viewW - pad * 2);
    const artBoxH = isFullExportedPage ? (res.viewH + 16) : Math.max(10, res.viewH - pad * 2);

    // When full-layout artwork is uploaded, map it cleanly across the entire flat dieline behind all panels & flaps
    const hasFullArt = Boolean(artDataUrl && artMode === 'full');
    const dielineInner = hasFullArt
      ? res.inner.replace(/fill="#(fff|ffffff|f8fafc|fdf2f8|eff6ff|fef3c7)"/gi, 'fill="#ffffff" fill-opacity="0.14"')
      : res.inner;
    const fullArtBg = hasFullArt
      ? `<image href="${artDataUrl}" xlink:href="${artDataUrl}" x="${artX.toFixed(1)}" y="${artY.toFixed(1)}" width="${artBoxW.toFixed(1)}" height="${artBoxH.toFixed(1)}" preserveAspectRatio="none"/>`
      : '';

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${res.viewW.toFixed(1)}mm" height="${(res.viewH + 16).toFixed(1)}mm" viewBox="0 0 ${res.viewW.toFixed(1)} ${(res.viewH + 16).toFixed(1)}">
  <defs>
    <pattern id="glueHatch" width="5" height="5" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
      <line x1="0" y1="0" x2="0" y2="5" stroke="#94a3b8" stroke-width="1"/>
    </pattern>
  </defs>
  <rect x="0" y="0" width="${res.viewW.toFixed(1)}" height="${(res.viewH + 16).toFixed(1)}" fill="#FFFFFF"/>
  ${fullArtBg}
  <g id="BOX_DIELINE">
    ${dielineInner}
  </g>
  <line x1="12" y1="${(res.viewH + 1).toFixed(1)}" x2="${(res.viewW - 12).toFixed(1)}" y2="${(res.viewH + 1).toFixed(1)}" stroke="#e2e8f0" stroke-width="0.6"/>
  <text x="${(res.viewW / 2).toFixed(1)}" y="${(res.viewH + 10).toFixed(1)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="${slugSize}" font-weight="600" fill="#334155">${slug}</text>
</svg>`;
  };

  // Build Crease-Line-Only SVG (exact same viewBox & registration as Dieline!)
  ns.buildBoxCreaseSvg = (template, L, W, H, options = {}) => {
    const {
      jobCode = 'SOPS-BOX',
      lamination = 'Matte',
      gsm = 300
    } = options;
    const res = template.render(L, W, H, null);
    const flat = template.getFlatSize(L, W, H);

    // Extract strictly individual Cyan (#00AEEF) crease/fold tags and strip fills
    const tags = res.inner.match(/<(line|rect|path|polygon|ellipse)\b[^>]*>/gi) || [];
    const creaseLines = tags
      .filter((tag) => /stroke="#00AEEF"/i.test(tag))
      .map((tag) => tag.replace(/fill="[^"]*"/g, 'fill="none"'))
      .join('\n    ');

    const slug = `${jobCode}  |  CREASE LINE ONLY  |  ${template.name}  |  ${L}×${W}×${H}mm  |  Flat: ${Math.round(flat.w)}×${Math.round(flat.h)}mm  |  ${gsm} GSM  |  ${lamination}  |  Sri Om Packaging Print Solutions`;
    const slugSize = ns.fitSlugFontSize(slug, res.viewW, 6.2, 1.8, 10);

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${res.viewW.toFixed(1)}mm" height="${(res.viewH + 16).toFixed(1)}mm" viewBox="0 0 ${res.viewW.toFixed(1)} ${(res.viewH + 16).toFixed(1)}">
  <rect x="0" y="0" width="${res.viewW.toFixed(1)}" height="${(res.viewH + 16).toFixed(1)}" fill="#FFFFFF"/>
  <rect x="1" y="1" width="${(res.viewW - 2).toFixed(1)}" height="${(res.viewH - 2).toFixed(1)}" fill="none" stroke="#E2E8F0" stroke-width="0.4"/>
  <g id="CREASE_FOLD_LAYER">
    ${creaseLines || `<text x="${(res.viewW / 2).toFixed(1)}" y="${(res.viewH / 2).toFixed(1)}" text-anchor="middle" font-size="9" fill="#64748b">No internal crease lines for this template</text>`}
  </g>
  <line x1="12" y1="${(res.viewH + 1).toFixed(1)}" x2="${(res.viewW - 12).toFixed(1)}" y2="${(res.viewH + 1).toFixed(1)}" stroke="#e2e8f0" stroke-width="0.6"/>
  <text x="${(res.viewW / 2).toFixed(1)}" y="${(res.viewH + 10).toFixed(1)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="${slugSize}" font-weight="600" fill="#0284c7">${slug}</text>
</svg>`;
  };

  // Build imposed Press Sheet SVG showing Box #1 (with uploaded box artwork!) + optional 2nd Design filler
  ns.buildBoxSheetSvg = (est, jobCode, art2DataUrl = null, art1DataUrl = null) => {
    const { sheet, layout, template, flat } = est;
    const W = sheet.widthMm;
    const H = sheet.heightMm;
    const clipPaths = [];
    let b1 = 0;
    let d2 = 0;

    const slots = layout.items.map((it, idx) => {
      const isD2 = it.design === 2;
      const cx = it.x + it.w / 2;
      const cy = it.y + it.h / 2;
      if (isD2) {
        d2++;
        const dw = layout.secondDesign ? Math.round(layout.secondDesign.w) : Math.round(it.w);
        const dh = layout.secondDesign ? Math.round(layout.secondDesign.h) : Math.round(it.h);
        if (art2DataUrl) {
          const clipId = `box_d2_clip_${idx}`;
          const drawW = it.rot === 90 ? it.h : it.w;
          const drawH = it.rot === 90 ? it.w : it.h;
          const transform = it.rot === 90 ? ` transform="rotate(90 ${cx.toFixed(3)} ${cy.toFixed(3)})"` : '';
          clipPaths.push(`<clipPath id="${clipId}"><rect x="${it.x.toFixed(2)}" y="${it.y.toFixed(2)}" width="${it.w.toFixed(2)}" height="${it.h.toFixed(2)}"/></clipPath>`);
          return `
            <g>
              <g clip-path="url(#${clipId})">
                <image href="${art2DataUrl}" xlink:href="${art2DataUrl}" x="${(cx - drawW / 2).toFixed(3)}" y="${(cy - drawH / 2).toFixed(3)}" width="${drawW.toFixed(3)}" height="${drawH.toFixed(3)}" preserveAspectRatio="xMidYMid meet"${transform}/>
              </g>
              <rect x="${it.x.toFixed(2)}" y="${it.y.toFixed(2)}" width="${it.w.toFixed(2)}" height="${it.h.toFixed(2)}" fill="none" stroke="#059669" stroke-width="0.8"/>
            </g>`;
        }
        return `
          <g>
            <rect x="${it.x.toFixed(2)}" y="${it.y.toFixed(2)}" width="${it.w.toFixed(2)}" height="${it.h.toFixed(2)}" fill="${it.rot === 90 ? '#d1fae5' : '#ecfdf5'}" stroke="#059669" stroke-width="0.8"/>
            <text x="${cx.toFixed(2)}" y="${(cy - 2.5).toFixed(2)}" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="8.5" font-weight="800" fill="#065f46">D2 #${d2}</text>
            <text x="${cx.toFixed(2)}" y="${(cy + 6.5).toFixed(2)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="6.5" fill="#047857">${dw}×${dh}mm${it.rot === 90 ? ' · 90°' : ''}</text>
          </g>`;
      }
      b1++;
      if (art1DataUrl) {
        const clipId = `box_b1_clip_${idx}`;
        const isRot90 = it.rot === 90 || it.rot === 270;
        const drawW = isRot90 ? it.h : it.w;
        const drawH = isRot90 ? it.w : it.h;
        const transform = it.rot ? ` transform="rotate(${it.rot} ${cx.toFixed(3)} ${cy.toFixed(3)})"` : '';
        clipPaths.push(`<clipPath id="${clipId}"><rect x="${it.x.toFixed(2)}" y="${it.y.toFixed(2)}" width="${it.w.toFixed(2)}" height="${it.h.toFixed(2)}"/></clipPath>`);
        return `
          <g>
            <g clip-path="url(#${clipId})">
              <image href="${art1DataUrl}" xlink:href="${art1DataUrl}" x="${(cx - drawW / 2).toFixed(3)}" y="${(cy - drawH / 2).toFixed(3)}" width="${drawW.toFixed(3)}" height="${drawH.toFixed(3)}" preserveAspectRatio="xMidYMid meet"${transform}/>
            </g>
            <rect x="${it.x.toFixed(2)}" y="${it.y.toFixed(2)}" width="${it.w.toFixed(2)}" height="${it.h.toFixed(2)}" fill="none" stroke="#EC008C" stroke-width="0.6" stroke-opacity="0.55"/>
          </g>`;
      }
      return `
        <g>
          <rect x="${it.x.toFixed(2)}" y="${it.y.toFixed(2)}" width="${it.w.toFixed(2)}" height="${it.h.toFixed(2)}" fill="${it.rot === 90 ? '#fdf2f8' : '#eff6ff'}" stroke="#EC008C" stroke-width="0.8"/>
          <rect x="${(it.x + 3).toFixed(2)}" y="${(it.y + 3).toFixed(2)}" width="${Math.max(2, it.w - 6).toFixed(2)}" height="${Math.max(2, it.h - 6).toFixed(2)}" fill="none" stroke="#00AEEF" stroke-width="0.5" stroke-dasharray="3 2"/>
          <text x="${cx.toFixed(2)}" y="${(cy - 3).toFixed(2)}" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="9.5" font-weight="800" fill="#0f4c81">BOX #${b1}</text>
          <text x="${cx.toFixed(2)}" y="${(cy + 7).toFixed(2)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="7" fill="#475569">${Math.round(flat.w)}×${Math.round(flat.h)}mm${it.rot === 90 ? ' · 90°' : ''}</text>
        </g>`;
    }).join('\n');

    const defs = clipPaths.length ? `<defs>${clipPaths.join('')}</defs>` : '';
    const qtyTag = ns.formatQtySlug(est.qty, est.ups, est.d2Ups || 0);
    const slug = `${jobCode}  |  BOX SHEET  |  ${template.name}  |  ${sheet.name}  |  ${qtyTag}  |  Sri Om Packaging Print Solutions`;
    const slugSize = ns.fitSlugFontSize(slug, W, 6.2, 1.8, 12);

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W.toFixed(1)}mm" height="${H.toFixed(1)}mm" viewBox="0 0 ${W.toFixed(1)} ${H.toFixed(1)}">
  ${defs}
  <rect x="0" y="0" width="${W.toFixed(1)}" height="${H.toFixed(1)}" fill="#FFFFFF"/>
  <rect x="0.5" y="0.5" width="${(W - 1).toFixed(1)}" height="${(H - 1).toFixed(1)}" fill="none" stroke="#cbd5e1" stroke-width="1"/>
  <rect x="${layout.areaX}" y="${layout.areaY}" width="${layout.areaW.toFixed(1)}" height="${layout.areaH.toFixed(1)}" fill="none" stroke="#00AEEF" stroke-width="0.8" stroke-dasharray="5 4"/>
  ${slots}
  <text x="${(W / 2).toFixed(1)}" y="${(H - 3.5).toFixed(1)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="${slugSize}" font-weight="600" fill="#334155">${slug}</text>
</svg>`;
  };

  // Quality-Control Native Vector PDF Press Sheet Exporter:
  // Draws all cuts, safe margins, labels & slugs natively as vectors (CMYK) and embeds
  // ORIGINAL uploaded PDF pages losslessly via embedPages() with zero downscaling!
  ns.exportBoxSheetPdf = async (est, jobCode, design2File = null, design1File = null) => {
    if (!window.PDFLib) {
      throw new Error('PDF engine is loading. Please try SVG download or wait a moment.');
    }
    const { PDFDocument, rgb, cmyk, degrees, StandardFonts } = window.PDFLib;
    const { sheet, layout, template, flat } = est;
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
          const srcPdf = await PDFDocument.load(df.pdfBytes, { ignoreEncryption: true });
          const [ep] = await pdfDoc.embedPages([srcPdf.getPages()[0]]);
          pdfPg = ep;
          qcMode = 'Lossless Original PDF Vector';
        } catch { /* fallback below */ }
      }
      if (!pdfPg && df.previewDataUrl) {
        try {
          if (df.type === 'SVG' && df.svgText) {
            const scale = Math.min(4096 / Math.max(df.widthMm, df.heightMm, 1), 11.811);
            const pngUrl = await ns.svgToPngDataUrl(
              df.svgText,
              Math.max(600, Math.round(df.widthMm * scale)),
              Math.max(600, Math.round(df.heightMm * scale))
            );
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

    const b1Art = await loadArt(design1File);
    const d2Art = (design2File && est.d2Ups > 0) ? await loadArt(design2File) : { pdfPg: null, img: null };
    const d2PdfPage = d2Art.pdfPg;
    const d2Img = d2Art.img;

    // Sheet outer border (vector)
    page.drawRectangle({
      x: 0.5,
      y: 0.5,
      width: sheetWpt - 1,
      height: sheetHpt - 1,
      borderColor: cmyk(0, 0, 0, 0.25),
      borderWidth: 0.75
    });

    // Safe margin dashed cyan guide (vector)
    page.drawRectangle({
      x: mmToPt(layout.areaX),
      y: sheetHpt - mmToPt(layout.areaY + layout.areaH),
      width: mmToPt(layout.areaW),
      height: mmToPt(layout.areaH),
      borderColor: cmyk(1, 0, 0, 0),
      borderWidth: 0.6,
      borderDashArray: [5, 4]
    });

    let b1 = 0;
    let d2 = 0;
    layout.items.forEach((it) => {
      const xPt = mmToPt(it.x);
      const wPt = mmToPt(it.w);
      const hPt = mmToPt(it.h);
      const yPt = sheetHpt - mmToPt(it.y) - hPt;

      if (it.design === 2) {
        d2++;
        if (d2PdfPage) {
          if (it.rot === 90) {
            page.drawPage(d2PdfPage, { x: xPt + wPt, y: yPt, width: hPt, height: wPt, rotate: degrees(90) });
          } else {
            page.drawPage(d2PdfPage, { x: xPt, y: yPt, width: wPt, height: hPt });
          }
        } else if (d2Img) {
          if (it.rot === 90) {
            page.drawImage(d2Img, { x: xPt + wPt, y: yPt, width: hPt, height: wPt, rotate: degrees(90) });
          } else {
            page.drawImage(d2Img, { x: xPt, y: yPt, width: wPt, height: hPt });
          }
        } else {
          page.drawRectangle({
            x: xPt,
            y: yPt,
            width: wPt,
            height: hPt,
            color: it.rot === 90 ? rgb(0.82, 0.98, 0.9) : rgb(0.92, 0.99, 0.96),
            borderColor: rgb(0.02, 0.59, 0.41),
            borderWidth: 0.8
          });
          page.drawText(`Dx2 #${d2}`, { x: xPt + wPt / 2 - 14, y: yPt + hPt / 2 + 2, size: 8, font, color: rgb(0.02, 0.37, 0.27) });
        }
        // Crisp green hairline border around Dx2 slot
        page.drawRectangle({ x: xPt, y: yPt, width: wPt, height: hPt, borderColor: rgb(0.02, 0.59, 0.41), borderWidth: 0.6 });
      } else {
        b1++;
        if (b1Art.pdfPg) {
          if (it.rot === 90) page.drawPage(b1Art.pdfPg, { x: xPt + wPt, y: yPt, width: hPt, height: wPt, rotate: degrees(90) });
          else if (it.rot === 180) page.drawPage(b1Art.pdfPg, { x: xPt + wPt, y: yPt + hPt, width: wPt, height: hPt, rotate: degrees(180) });
          else if (it.rot === 270) page.drawPage(b1Art.pdfPg, { x: xPt, y: yPt + hPt, width: hPt, height: wPt, rotate: degrees(270) });
          else page.drawPage(b1Art.pdfPg, { x: xPt, y: yPt, width: wPt, height: hPt });
          page.drawRectangle({ x: xPt, y: yPt, width: wPt, height: hPt, borderColor: cmyk(0, 1, 0, 0), borderWidth: 0.6 });
        } else if (b1Art.img) {
          if (it.rot === 90) page.drawImage(b1Art.img, { x: xPt + wPt, y: yPt, width: hPt, height: wPt, rotate: degrees(90) });
          else if (it.rot === 180) page.drawImage(b1Art.img, { x: xPt + wPt, y: yPt + hPt, width: wPt, height: hPt, rotate: degrees(180) });
          else if (it.rot === 270) page.drawImage(b1Art.img, { x: xPt, y: yPt + hPt, width: hPt, height: wPt, rotate: degrees(270) });
          else page.drawImage(b1Art.img, { x: xPt, y: yPt, width: wPt, height: hPt });
          page.drawRectangle({ x: xPt, y: yPt, width: wPt, height: hPt, borderColor: cmyk(0, 1, 0, 0), borderWidth: 0.6 });
        } else {
          page.drawRectangle({
            x: xPt,
            y: yPt,
            width: wPt,
            height: hPt,
            color: it.rot === 90 ? rgb(0.99, 0.95, 0.97) : rgb(0.94, 0.96, 1),
            borderColor: cmyk(0, 1, 0, 0),
            borderWidth: 0.8
          });
          page.drawRectangle({
            x: xPt + mmToPt(3),
            y: yPt + mmToPt(3),
            width: Math.max(4, wPt - mmToPt(6)),
            height: Math.max(4, hPt - mmToPt(6)),
            borderColor: cmyk(1, 0, 0, 0),
            borderWidth: 0.5,
            borderDashArray: [3, 2]
          });
          page.drawText(`BOX #${b1}`, { x: xPt + wPt / 2 - 16, y: yPt + hPt / 2 + 2, size: 9, font, color: rgb(0.06, 0.3, 0.5) });
          page.drawText(`${Math.round(flat.w)}x${Math.round(flat.h)}mm${it.rot === 90 ? ' · 90°' : ''}`, { x: xPt + wPt / 2 - 22, y: yPt + hPt / 2 - 10, size: 6.5, font, color: rgb(0.28, 0.33, 0.41) });
        }
      }
    });

    // Footer slug auto-scaled with exact PDF font metrics
    const qtyTag = ns.formatQtySlug(est.qty, est.ups, est.d2Ups || 0);
    const slug = `${jobCode} | BOX SHEET | ${template.name} | ${sheet.name} | ${qtyTag} | QC: ${qcMode} | Sri Om Packaging Print Solutions`;
    const maxSlugW = sheetWpt - mmToPt(24);
    let slugPt = 9;
    while (slugPt > 4 && font.widthOfTextAtSize(slug, slugPt) > maxSlugW) {
      slugPt -= 0.25;
    }
    const slugW = font.widthOfTextAtSize(slug, slugPt);
    page.drawText(slug, {
      x: Math.max(mmToPt(12), (sheetWpt - slugW) / 2),
      y: mmToPt(3.2),
      size: slugPt,
      font,
      color: cmyk(0, 0, 0, 0.85)
    });

    const bytes = await pdfDoc.save();
    return { blob: new Blob([bytes], { type: 'application/pdf' }), qcMode };
  };

  // Export Box SVG -> PDF via pdf-lib (high-res ~300 DPI for Dieline & Crease single blanks)
  ns.exportBoxPdf = async (svgString, widthMm, heightMm) => {
    if (!window.PDFLib) {
      throw new Error('PDF engine is loading. Please try SVG download or wait a moment.');
    }
    const { PDFDocument } = window.PDFLib;
    const pdfDoc = await PDFDocument.create();
    const page = pdfDoc.addPage([mmToPt(widthMm), mmToPt(heightMm)]);
    const targetW = Math.min(4096, Math.max(2400, Math.round(widthMm * 11.811)));
    const targetH = Math.min(4096, Math.round(targetW * (heightMm / widthMm)));
    const pngUrl = await ns.svgToPngDataUrl(svgString, targetW, targetH);
    const img = await pdfDoc.embedPng(pngUrl);
    page.drawImage(img, { x: 0, y: 0, width: page.getWidth(), height: page.getHeight() });
    const bytes = await pdfDoc.save();
    return new Blob([bytes], { type: 'application/pdf' });
  };
})(window.SriOm);
