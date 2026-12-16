/* Sri Om Packaging Print Solutions - Sticker Label Auto-Ups, Dieline & Export Engine */
window.SriOm = window.SriOm || {};

(function (ns) {
  const { inToMm, inToPt, mmToPt } = ns;

  const SHEETS = {
    digital: {
      id: 'digital',
      name: 'Digital Print',
      label: '13x19',
      display: '13" × 19"',
      widthIn: 13,
      heightIn: 19,
      widthMm: inToMm(13),   // 330.2 mm
      heightMm: inToMm(19),  // 482.6 mm
      ratePerSheet: 27,      // ₹27 without GST
      gstRate: 0.18
    },
    offset: {
      id: 'offset',
      name: 'Offset Print',
      label: '15x20',
      display: '15" × 20"',
      widthIn: 15,
      heightIn: 20,
      widthMm: inToMm(15),   // 381.0 mm
      heightMm: inToMm(20),  // 508.0 mm
      ratePerSheet: 23,      // ₹23 without GST
      gstRate: 0.18
    }
  };

  ns.STICKER_SHEETS = SHEETS;

  // Auto-select print method based on sheet quantity
  ns.getStickerSheetConfig = (sheetsQty) => {
    const qty = Math.max(1, Number(sheetsQty) || 0);
    return qty >= 4000 ? SHEETS.offset : SHEETS.digital;
  };

  // Compute grid packing inside an area
  function packGrid(areaW, areaH, itemW, itemH, gap) {
    if (itemW <= 0 || itemH <= 0 || areaW < itemW || areaH < itemH) {
      return { cols: 0, rows: 0, count: 0, usedW: 0, usedH: 0 };
    }
    const cols = Math.floor((areaW + gap) / (itemW + gap));
    const rows = Math.floor((areaH + gap) / (itemH + gap));
    const usedW = cols * itemW + Math.max(0, cols - 1) * gap;
    const usedH = rows * itemH + Math.max(0, rows - 1) * gap;
    return { cols, rows, count: cols * rows, usedW, usedH };
  }

  // Generate items list anchored strictly at top-left corner (areaX, areaY)
  function buildSimple(areaX, areaY, areaW, areaH, w, h, gap, rot) {
    const g = packGrid(areaW, areaH, w, h, gap);
    if (g.count === 0) return null;
    const offX = areaX;
    const offY = areaY;
    const items = [];
    for (let r = 0; r < g.rows; r++) {
      for (let c = 0; c < g.cols; c++) {
        items.push({
          x: offX + c * (w + gap),
          y: offY + r * (h + gap),
          w,
          h,
          rot
        });
      }
    }
    return {
      items,
      count: items.length,
      mode: rot === 90 ? 'Rotated 90° Grid' : 'Standard 0° Grid',
      rotatedCount: rot === 90 ? items.length : 0,
      cols: g.cols,
      rows: g.rows
    };
  }

  // Mixed horizontal strips anchored top-left: k rows of primary + remaining rows of secondary
  function buildMixedH(areaX, areaY, areaW, areaH, pW, pH, pRot, sW, sH, sRot, gap) {
    const pGrid = packGrid(areaW, areaH, pW, pH, gap);
    let best = null;
    for (let r1 = 1; r1 <= pGrid.rows; r1++) {
      const h1 = r1 * pH + (r1 - 1) * gap;
      const remH = areaH - h1 - gap;
      const sGrid = packGrid(areaW, remH, sW, sH, gap);
      if (sGrid.count === 0) continue;
      const total = r1 * pGrid.cols + sGrid.count;
      if (!best || total > best.count) {
        const startY = areaY;
        const startX1 = areaX;
        const startX2 = areaX;
        const items = [];
        for (let r = 0; r < r1; r++) {
          for (let c = 0; c < pGrid.cols; c++) {
            items.push({ x: startX1 + c * (pW + gap), y: startY + r * (pH + gap), w: pW, h: pH, rot: pRot });
          }
        }
        const y2Start = startY + h1 + gap;
        for (let r = 0; r < sGrid.rows; r++) {
          for (let c = 0; c < sGrid.cols; c++) {
            items.push({ x: startX2 + c * (sW + gap), y: y2Start + r * (sH + gap), w: sW, h: sH, rot: sRot });
          }
        }
        const rotatedCount = items.filter((it) => it.rot === 90).length;
        best = {
          items,
          count: total,
          mode: 'Smart Mixed Rows (0° + 90°)',
          rotatedCount,
          cols: pGrid.cols,
          rows: r1 + sGrid.rows
        };
      }
    }
    return best;
  }

  // Mixed vertical columns anchored top-left
  function buildMixedV(areaX, areaY, areaW, areaH, pW, pH, pRot, sW, sH, sRot, gap) {
    const pGrid = packGrid(areaW, areaH, pW, pH, gap);
    let best = null;
    for (let c1 = 1; c1 <= pGrid.cols; c1++) {
      const w1 = c1 * pW + (c1 - 1) * gap;
      const remW = areaW - w1 - gap;
      const sGrid = packGrid(remW, areaH, sW, sH, gap);
      if (sGrid.count === 0) continue;
      const total = c1 * pGrid.rows + sGrid.count;
      if (!best || total > best.count) {
        const startX = areaX;
        const startY1 = areaY;
        const startY2 = areaY;
        const items = [];
        for (let c = 0; c < c1; c++) {
          for (let r = 0; r < pGrid.rows; r++) {
            items.push({ x: startX + c * (pW + gap), y: startY1 + r * (pH + gap), w: pW, h: pH, rot: pRot });
          }
        }
        const x2Start = startX + w1 + gap;
        for (let c = 0; c < sGrid.cols; c++) {
          for (let r = 0; r < sGrid.rows; r++) {
            items.push({ x: x2Start + c * (sW + gap), y: startY2 + r * (sH + gap), w: sW, h: sH, rot: sRot });
          }
        }
        const rotatedCount = items.filter((it) => it.rot === 90).length;
        best = {
          items,
          count: total,
          mode: 'Smart Mixed Cols (0° + 90°)',
          rotatedCount,
          cols: c1 + sGrid.cols,
          rows: pGrid.rows
        };
      }
    }
    return best;
  }

  // Pack a single free rectangle with the best orientation (0°, 90°, or mixed)
  function packRectBest(rx, ry, rw, rh, w, h, gap, allowRotate) {
    if (rw < Math.min(w, h) || rh < Math.min(w, h)) return [];
    const cands = [];
    const c0 = buildSimple(rx, ry, rw, rh, w, h, gap, 0);
    if (c0) cands.push(c0);
    if (allowRotate && Math.abs(w - h) > 0.2) {
      const c90 = buildSimple(rx, ry, rw, rh, h, w, gap, 90);
      if (c90) cands.push(c90);
      const mH1 = buildMixedH(rx, ry, rw, rh, w, h, 0, h, w, 90, gap);
      if (mH1) cands.push(mH1);
      const mH2 = buildMixedH(rx, ry, rw, rh, h, w, 90, w, h, 0, gap);
      if (mH2) cands.push(mH2);
      const mV1 = buildMixedV(rx, ry, rw, rh, w, h, 0, h, w, 90, gap);
      if (mV1) cands.push(mV1);
      const mV2 = buildMixedV(rx, ry, rw, rh, h, w, 90, w, h, 0, gap);
      if (mV2) cands.push(mV2);
    }
    cands.sort((a, b) => b.count - a.count);
    return cands[0] ? cands[0].items : [];
  }

  // Fill remaining blank space (right strip + bottom strip) with a 2nd design (different size)
  function packSecondDesign(primaryItems, areaX, areaY, areaW, areaH, sec, gap, allowRotate) {
    if (!sec || !sec.enabled || sec.w <= 0 || sec.h <= 0) return [];
    if (primaryItems.length === 0) {
      return packRectBest(areaX, areaY, areaW, areaH, sec.w, sec.h, gap, allowRotate)
        .map((it) => ({ ...it, design: 2 }));
    }

    const maxRight = Math.max(...primaryItems.map((it) => it.x + it.w));
    const maxBottom = Math.max(...primaryItems.map((it) => it.y + it.h));
    const rightX = maxRight + gap;
    const rightW = areaX + areaW - rightX;
    const botY = maxBottom + gap;
    const botH = areaY + areaH - botY;

    // Split A: Horizontal guillotine (Right-Top + Bottom-Full)
    const aRight = rightW > 0 ? packRectBest(rightX, areaY, rightW, maxBottom - areaY, sec.w, sec.h, gap, allowRotate) : [];
    const aBot = botH > 0 ? packRectBest(areaX, botY, areaW, botH, sec.w, sec.h, gap, allowRotate) : [];
    const splitA = [...aRight, ...aBot];

    // Split B: Vertical guillotine (Right-Full + Bottom-Left)
    const bRight = rightW > 0 ? packRectBest(rightX, areaY, rightW, areaH, sec.w, sec.h, gap, allowRotate) : [];
    const bBot = botH > 0 ? packRectBest(areaX, botY, maxRight - areaX, botH, sec.w, sec.h, gap, allowRotate) : [];
    const splitB = [...bRight, ...bBot];

    const chosen = splitB.length > splitA.length ? splitB : splitA;
    return chosen.map((it) => ({ ...it, design: 2 }));
  }

  /**
   * Auto-adjust ups on sheet with rotation & mixed strip optimization
   */
  ns.computeStickerLayout = (opts) => {
    const {
      sheet,
      labelW,
      labelH,
      marginMm = 8,
      gapMm = 0,
      allowRotate = true,
      shape = 'rect',
      cornerRadiusMm = 3,
      secondDesign = null
    } = opts;

    const areaX = marginMm;
    const areaY = marginMm;
    const areaW = Math.max(0, sheet.widthMm - marginMm * 2);
    const areaH = Math.max(0, sheet.heightMm - marginMm * 2);

    const candidates = [];
    const c0 = buildSimple(areaX, areaY, areaW, areaH, labelW, labelH, gapMm, 0);
    if (c0) candidates.push(c0);

    if (allowRotate && Math.abs(labelW - labelH) > 0.2) {
      const c90 = buildSimple(areaX, areaY, areaW, areaH, labelH, labelW, gapMm, 90);
      if (c90) candidates.push(c90);

      const mH1 = buildMixedH(areaX, areaY, areaW, areaH, labelW, labelH, 0, labelH, labelW, 90, gapMm);
      if (mH1) candidates.push(mH1);
      const mH2 = buildMixedH(areaX, areaY, areaW, areaH, labelH, labelW, 90, labelW, labelH, 0, gapMm);
      if (mH2) candidates.push(mH2);

      const mV1 = buildMixedV(areaX, areaY, areaW, areaH, labelW, labelH, 0, labelH, labelW, 90, gapMm);
      if (mV1) candidates.push(mV1);
      const mV2 = buildMixedV(areaX, areaY, areaW, areaH, labelH, labelW, 90, labelW, labelH, 0, gapMm);
      if (mV2) candidates.push(mV2);
    }

    candidates.sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      // Prefer uniform grid on tie
      const aMixed = a.mode.includes('Mixed') ? 1 : 0;
      const bMixed = b.mode.includes('Mixed') ? 1 : 0;
      if (aMixed !== bMixed) return aMixed - bMixed;
      return a.rotatedCount - b.rotatedCount;
    });

    const best = candidates[0] || {
      items: [],
      count: 0,
      mode: 'Label exceeds printable sheet area',
      rotatedCount: 0,
      cols: 0,
      rows: 0
    };

    const primaryItems = best.items.map((it) => ({
      ...it,
      design: 1,
      shape,
      cornerRadiusMm
    }));

    const secItemsRaw = packSecondDesign(primaryItems, areaX, areaY, areaW, areaH, secondDesign, gapMm, allowRotate);
    const secShape = (secondDesign && secondDesign.shape) || shape;
    const secRadius = (secondDesign && secondDesign.cornerRadiusMm !== undefined) ? secondDesign.cornerRadiusMm : cornerRadiusMm;
    const secondaryItems = secItemsRaw.map((it) => ({
      ...it,
      design: 2,
      shape: secShape,
      cornerRadiusMm: secRadius
    }));

    const allItems = [...primaryItems, ...secondaryItems];

    const singleArea1 = shape === 'circle'
      ? Math.PI * (labelW / 2) * (labelH / 2)
      : labelW * labelH;
    const singleArea2 = (secondDesign && secondDesign.enabled)
      ? (secShape === 'circle' ? Math.PI * (secondDesign.w / 2) * (secondDesign.h / 2) : secondDesign.w * secondDesign.h)
      : 0;

    const sheetArea = sheet.widthMm * sheet.heightMm;
    const primaryArea = primaryItems.length * singleArea1;
    const secondaryArea = secondaryItems.length * singleArea2;
    const usedArea = primaryArea + secondaryArea;
    const utilizationPct = sheetArea > 0 ? Math.min(100, (usedArea / sheetArea) * 100) : 0;
    const savedAreaPct = sheetArea > 0 ? Math.min(100, (secondaryArea / sheetArea) * 100) : 0;
    const wastePct = Math.max(0, 100 - utilizationPct);

    return {
      sheet,
      marginMm,
      gapMm,
      labelW,
      labelH,
      shape,
      cornerRadiusMm,
      secondDesign,
      areaX,
      areaY,
      areaW,
      areaH,
      ...best,
      items: allItems,
      primaryItems,
      secondaryItems,
      primaryCount: primaryItems.length,
      secondaryCount: secondaryItems.length,
      count: allItems.length,
      rotatedCount: allItems.filter((it) => it.rot === 90).length,
      utilizationPct,
      savedAreaPct,
      wastePct
    };
  };

  /**
   * Build matching pricing quotation
   */
  ns.computeStickerQuote = (sheetsQty, layout) => {
    const qty = Math.max(1, Number(sheetsQty) || 0);
    const sheet = layout.sheet;
    const totalPcs = qty * layout.count;
    const primaryPcs = qty * (layout.primaryCount !== undefined ? layout.primaryCount : layout.count);
    const secondaryPcs = qty * (layout.secondaryCount || 0);
    const baseTotal = qty * sheet.ratePerSheet;
    const gstAmount = baseTotal * sheet.gstRate;
    const grandTotal = baseTotal + gstAmount;
    const perLabelExGst = totalPcs > 0 ? baseTotal / totalPcs : 0;
    const perLabelIncGst = totalPcs > 0 ? grandTotal / totalPcs : 0;

    return {
      sheetsQty: qty,
      upsPerSheet: layout.count,
      primaryUps: layout.primaryCount !== undefined ? layout.primaryCount : layout.count,
      secondaryUps: layout.secondaryCount || 0,
      primaryPcs,
      secondaryPcs,
      totalPcs,
      ratePerSheet: sheet.ratePerSheet,
      baseTotal,
      gstAmount,
      grandTotal,
      perLabelExGst,
      perLabelIncGst
    };
  };

  /**
   * Matching Print & Dieline filenames with code + date
   */
  ns.getStickerFilenames = (jobCode, layout, ext = 'pdf') => {
    const sheetLbl = layout.sheet.label;
    const ups = layout.count;
    const comboTag = layout.secondaryCount > 0 ? `-D1_${layout.primaryCount}_D2_${layout.secondaryCount}` : '';
    return {
      printName: `${jobCode}-PRINT-${sheetLbl}-${ups}UPS${comboTag}.${ext}`,
      dielineName: `${jobCode}-DIELINE-${sheetLbl}-${ups}UPS${comboTag}.${ext}`
    };
  };

  // Registration target mark helper for SVG
  function svgRegMark(cx, cy, r = 2.8) {
    return `
      <g class="reg-mark" stroke="#1e293b" stroke-width="0.25" fill="none">
        <circle cx="${cx}" cy="${cy}" r="${r}"/>
        <line x1="${cx - r * 1.4}" y1="${cy}" x2="${cx + r * 1.4}" y2="${cy}"/>
        <line x1="${cx}" y1="${cy - r * 1.4}" x2="${cx}" y2="${cy + r * 1.4}"/>
        <circle cx="${cx}" cy="${cy}" r="${r * 0.45}" fill="#1e293b" stroke="none"/>
      </g>`;
  }

  // Dieline shape element helper for SVG
  function svgDieShape(it, shape, cornerRadiusMm, stroke = '#EC008C', strokeWidth = 0.35, fill = 'none') {
    const x = it.x.toFixed(3);
    const y = it.y.toFixed(3);
    const w = it.w.toFixed(3);
    const h = it.h.toFixed(3);
    if (shape === 'circle') {
      const cx = (it.x + it.w / 2).toFixed(3);
      const cy = (it.y + it.h / 2).toFixed(3);
      const rx = (it.w / 2).toFixed(3);
      const ry = (it.h / 2).toFixed(3);
      return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}"/>`;
    }
    const r = shape === 'rounded' ? Math.min(cornerRadiusMm, it.w / 3, it.h / 3).toFixed(3) : '0';
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ry="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}"/>`;
  }

  /**
   * Generate SVG string for Sticker Sheet (mode: 'preview' | 'print' | 'dieline')
   */
  ns.buildStickerSheetSvg = (layout, options = {}) => {
    const {
      mode = 'preview',
      jobCode = 'SOPS-JOB',
      artDataUrl = null,
      art2DataUrl = null,
      cutType = 'Half Cut',
      lamination = 'Matte',
      showSafeMargin = true,
      showMarks = true,
      labelTitle = 'LABEL',
      label2Title = 'Dx2',
      sheetsQty = 0
    } = options;

    const W = layout.sheet.widthMm;
    const H = layout.sheet.heightMm;
    const includeArt = mode === 'preview' || mode === 'print';
    const includeDie = mode === 'preview' || mode === 'dieline';
    const includeSafe = mode === 'dieline' || (mode === 'preview' && showSafeMargin);

    let defs = '';
    const clipPaths = [];
    const artNodes = [];
    const dieNodes = [];
    const tickNodes = [];
    let d1Counter = 0;
    let d2Counter = 0;

    layout.items.forEach((it, idx) => {
      const isD2 = it.design === 2;
      const itemShape = it.shape || layout.shape;
      const itemRadius = it.cornerRadiusMm !== undefined ? it.cornerRadiusMm : layout.cornerRadiusMm;
      const itemArt = isD2 ? art2DataUrl : artDataUrl;
      const num = isD2 ? ++d2Counter : ++d1Counter;
      const tag = isD2 ? `D2 #${num}` : `#${num}`;
      const titleTxt = isD2 ? label2Title : labelTitle;

      const clipId = `clip_${idx}`;
      if (includeArt) {
        if (itemShape === 'circle') {
          clipPaths.push(`<clipPath id="${clipId}"><ellipse cx="${(it.x + it.w / 2).toFixed(3)}" cy="${(it.y + it.h / 2).toFixed(3)}" rx="${(it.w / 2).toFixed(3)}" ry="${(it.h / 2).toFixed(3)}"/></clipPath>`);
        } else {
          const r = itemShape === 'rounded' ? Math.min(itemRadius, it.w / 3, it.h / 3).toFixed(3) : '0';
          clipPaths.push(`<clipPath id="${clipId}"><rect x="${it.x.toFixed(3)}" y="${it.y.toFixed(3)}" width="${it.w.toFixed(3)}" height="${it.h.toFixed(3)}" rx="${r}" ry="${r}"/></clipPath>`);
        }

        const cx = it.x + it.w / 2;
        const cy = it.y + it.h / 2;
        const drawW = it.rot === 90 ? it.h : it.w;
        const drawH = it.rot === 90 ? it.w : it.h;
        const transform = it.rot === 90 ? ` transform="rotate(90 ${cx.toFixed(3)} ${cy.toFixed(3)})"` : '';

        if (itemArt) {
          artNodes.push(`<g clip-path="url(#${clipId})"><image href="${itemArt}" xlink:href="${itemArt}" x="${(cx - drawW / 2).toFixed(3)}" y="${(cy - drawH / 2).toFixed(3)}" width="${drawW.toFixed(3)}" height="${drawH.toFixed(3)}" preserveAspectRatio="xMidYMid meet"${transform}/></g>`);
        } else {
          // Placeholder crisp artwork showing design (D1 vs D2), rotation & label number
          const fill = isD2 ? (it.rot === 90 ? '#d1fae5' : '#ecfdf5') : (it.rot === 90 ? '#e0f2fe' : '#f1f5f9');
          const stroke = isD2 ? '#059669' : (it.rot === 90 ? '#0284c7' : '#94a3b8');
          const textColor = isD2 ? '#065f46' : '#0f4c81';
          artNodes.push(`
            <g clip-path="url(#${clipId})">
              <rect x="${it.x.toFixed(3)}" y="${it.y.toFixed(3)}" width="${it.w.toFixed(3)}" height="${it.h.toFixed(3)}" fill="${fill}" stroke="${stroke}" stroke-width="0.25"/>
              <g${transform}>
                <text x="${cx.toFixed(3)}" y="${(cy - 1.8).toFixed(3)}" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="${Math.max(2.5, Math.min(drawW, drawH) * 0.14).toFixed(2)}" font-weight="800" fill="${textColor}">${tag}</text>
                <text x="${cx.toFixed(3)}" y="${(cy + 2.5).toFixed(3)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="${Math.max(1.8, Math.min(drawW, drawH) * 0.095).toFixed(2)}" fill="#475569">${titleTxt}${it.rot === 90 ? ' · 90°' : ''}</text>
              </g>
            </g>`);
        }
      }

      if (includeDie) {
        const dieColor = (mode === 'preview' && isD2) ? '#059669' : '#EC008C';
        dieNodes.push(svgDieShape(it, itemShape, itemRadius, dieColor, mode === 'dieline' ? 0.35 : 0.45, 'none'));
      }

      // Corner hairline crop ticks only when there is an explicit gap between labels
      if (mode === 'print' && showMarks && layout.gapMm >= 2) {
        const t = 1.2;
        tickNodes.push(
          `<line x1="${it.x.toFixed(3)}" y1="${(it.y - 0.5).toFixed(3)}" x2="${it.x.toFixed(3)}" y2="${(it.y - 0.5 - t).toFixed(3)}" stroke="#0f172a" stroke-width="0.15"/>`
        );
      }
    });

    if (clipPaths.length) {
      defs = `<defs>${clipPaths.join('')}</defs>`;
    }

    const regMarks = showMarks
      ? [
          svgRegMark(4.5, 4.5, 2.2),
          svgRegMark(W - 4.5, 4.5, 2.2),
          svgRegMark(4.5, H - 4.5, 2.2),
          svgRegMark(W - 4.5, H - 4.5, 2.2)
        ].join('')
      : '';

    // CMYK color control bar at bottom-left for print readiness
    const cmykStrip = mode === 'print'
      ? `<g transform="translate(14, ${(H - 5.2).toFixed(2)})">
          <rect x="0" y="0" width="5" height="2.4" fill="#00AEEF"/>
          <rect x="5.5" y="0" width="5" height="2.4" fill="#EC008C"/>
          <rect x="11" y="0" width="5" height="2.4" fill="#FFF200" stroke="#cbd5e1" stroke-width="0.1"/>
          <rect x="16.5" y="0" width="5" height="2.4" fill="#1E293B"/>
        </g>`
      : '';

    const safeBox = includeSafe
      ? `<rect x="${layout.areaX.toFixed(3)}" y="${layout.areaY.toFixed(3)}" width="${layout.areaW.toFixed(3)}" height="${layout.areaH.toFixed(3)}" fill="none" stroke="#00AEEF" stroke-width="0.35" stroke-dasharray="2.5 2"/>`
      : '';

    const d1Ups = layout.primaryCount !== undefined ? layout.primaryCount : layout.count;
    const d2Ups = layout.secondaryCount || 0;
    const qtyTag = sheetsQty > 0 ? ns.formatQtySlug(sheetsQty, d1Ups, d2Ups) : (d2Ups > 0 ? `D1:${d1Ups} + Dx2:${d2Ups}` : `${layout.count} UPS`);
    const slugText = `${jobCode}  |  ${mode === 'dieline' ? 'DIELINE' : 'PRINT READY'}  |  ${layout.sheet.display}  |  ${qtyTag}  |  ${cutType}  |  ${lamination}  |  Sri Om Packaging Print Solutions`;
    const slugSize = ns.fitSlugFontSize(slugText, W, 2.5, 1.3, 24);

    return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W.toFixed(2)}mm" height="${H.toFixed(2)}mm" viewBox="0 0 ${W.toFixed(3)} ${H.toFixed(3)}">
  ${defs}
  <rect x="0" y="0" width="${W.toFixed(3)}" height="${H.toFixed(3)}" fill="#FFFFFF"/>
  <rect x="0.2" y="0.2" width="${(W - 0.4).toFixed(3)}" height="${(H - 0.4).toFixed(3)}" fill="none" stroke="#CBD5E1" stroke-width="0.3"/>
  ${safeBox}
  <g id="ARTWORK_LAYER">${artNodes.join('\n')}</g>
  <g id="DIELINE_CUT_LAYER">${dieNodes.join('\n')}</g>
  <g id="CROP_MARKS">${tickNodes.join('\n')}</g>
  ${regMarks}
  ${cmykStrip}
  <text x="${(W / 2).toFixed(2)}" y="${(H - 2.6).toFixed(2)}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="${slugSize}" font-weight="600" fill="#334155">${slugText}</text>
</svg>`;
  };

  /**
   * Export real print-ready PDF using pdf-lib (exact sheet inches/points)
   */
  ns.exportStickerPdf = async (layout, options = {}) => {
    if (!window.PDFLib) {
      throw new Error('PDF engine is loading. Please try SVG download or wait a moment.');
    }
    const {
      mode = 'print',
      jobCode = 'SOPS-JOB',
      designFile = null,
      design2File = null,
      cutType = 'Half Cut',
      lamination = 'Matte',
      sheetsQty = 0
    } = options;

    const { PDFDocument, rgb, cmyk, degrees, StandardFonts } = window.PDFLib;
    const pdfDoc = await PDFDocument.create();
    const sheetWpt = inToPt(layout.sheet.widthIn);
    const sheetHpt = inToPt(layout.sheet.heightIn);
    const page = pdfDoc.addPage([sheetWpt, sheetHpt]);
    const font = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

    async function loadArtwork(df) {
      let pdfPg = null;
      let img = null;
      if (!df) return { pdfPg, img };
      if (df.type === 'PDF' && df.pdfBytes) {
        try {
          const srcPdf = await PDFDocument.load(df.pdfBytes, { ignoreEncryption: true });
          const [ep] = await pdfDoc.embedPages([srcPdf.getPages()[0]]);
          pdfPg = ep;
        } catch { /* fallback below */ }
      }
      if (!pdfPg && df.previewDataUrl) {
        try {
          if (df.type === 'SVG' && df.svgText) {
            const scale = Math.min(4096 / Math.max(df.widthMm, df.heightMm, 1), 11.811); // 300 DPI lossless raster
            const pngUrl = await ns.svgToPngDataUrl(
              df.svgText,
              Math.max(600, Math.round(df.widthMm * scale)),
              Math.max(600, Math.round(df.heightMm * scale))
            );
            img = await pdfDoc.embedPng(pngUrl);
          } else if (df.previewDataUrl.startsWith('data:image/jpeg')) {
            img = await pdfDoc.embedJpg(df.previewDataUrl);
          } else if (df.previewDataUrl.startsWith('data:image/png')) {
            img = await pdfDoc.embedPng(df.previewDataUrl);
          }
        } catch { /* fallback below */ }
      }
      return { pdfPg, img };
    }

    const art1 = mode === 'print' ? await loadArtwork(designFile) : { pdfPg: null, img: null };
    const art2 = (mode === 'print' && layout.secondaryCount > 0) ? await loadArtwork(design2File) : { pdfPg: null, img: null };

    // Draw safe margin dashed border for dieline
    if (mode === 'dieline') {
      page.drawRectangle({
        x: mmToPt(layout.areaX),
        y: mmToPt(layout.areaY),
        width: mmToPt(layout.areaW),
        height: mmToPt(layout.areaH),
        borderColor: cmyk(1, 0, 0, 0),
        borderWidth: 0.5,
        borderDashArray: [4, 4]
      });
    }

    let d1Idx = 0;
    let d2Idx = 0;
    // Draw each label slot (PDF origin is bottom-left!)
    layout.items.forEach((it) => {
      const isD2 = it.design === 2;
      const itemShape = it.shape || layout.shape;
      const art = isD2 ? art2 : art1;
      const labelNum = isD2 ? `D2#${++d2Idx}` : `#${++d1Idx}`;

      const xPt = mmToPt(it.x);
      const wPt = mmToPt(it.w);
      const hPt = mmToPt(it.h);
      const yTopPt = mmToPt(it.y);
      const yPt = sheetHpt - yTopPt - hPt;

      if (mode === 'print') {
        if (art.pdfPg) {
          if (it.rot === 90) {
            page.drawPage(art.pdfPg, { x: xPt + wPt, y: yPt, width: hPt, height: wPt, rotate: degrees(90) });
          } else {
            page.drawPage(art.pdfPg, { x: xPt, y: yPt, width: wPt, height: hPt });
          }
        } else if (art.img) {
          if (it.rot === 90) {
            page.drawImage(art.img, { x: xPt + wPt, y: yPt, width: hPt, height: wPt, rotate: degrees(90) });
          } else {
            page.drawImage(art.img, { x: xPt, y: yPt, width: wPt, height: hPt });
          }
        } else {
          page.drawRectangle({
            x: xPt,
            y: yPt,
            width: wPt,
            height: hPt,
            color: isD2 ? rgb(0.92, 0.99, 0.95) : (it.rot === 90 ? rgb(0.88, 0.95, 0.99) : rgb(0.95, 0.97, 0.99)),
            borderColor: isD2 ? rgb(0.02, 0.59, 0.41) : rgb(0.6, 0.68, 0.78),
            borderWidth: 0.5
          });
          page.drawText(labelNum, {
            x: xPt + wPt / 2 - 8,
            y: yPt + hPt / 2 - 4,
            size: 7.5,
            font,
            color: isD2 ? rgb(0.02, 0.37, 0.27) : rgb(0.06, 0.3, 0.5)
          });
        }
      }

      if (mode === 'dieline') {
        const magenta = cmyk(0, 1, 0, 0);
        if (itemShape === 'circle') {
          page.drawEllipse({
            x: xPt + wPt / 2,
            y: yPt + hPt / 2,
            xScale: wPt / 2,
            yScale: hPt / 2,
            borderColor: magenta,
            borderWidth: 0.75
          });
        } else {
          page.drawRectangle({
            x: xPt,
            y: yPt,
            width: wPt,
            height: hPt,
            borderColor: magenta,
            borderWidth: 0.75
          });
        }
      }
    });

    // Corner Registration marks
    const regCoords = [
      [mmToPt(4.5), mmToPt(4.5)],
      [sheetWpt - mmToPt(4.5), mmToPt(4.5)],
      [mmToPt(4.5), sheetHpt - mmToPt(4.5)],
      [sheetWpt - mmToPt(4.5), sheetHpt - mmToPt(4.5)]
    ];
    regCoords.forEach(([cx, cy]) => {
      const r = mmToPt(2.1);
      page.drawCircle({ x: cx, y: cy, size: r, borderColor: cmyk(0, 0, 0, 1), borderWidth: 0.5 });
      page.drawLine({ start: { x: cx - r * 1.4, y: cy }, end: { x: cx + r * 1.4, y: cy }, thickness: 0.4, color: cmyk(0, 0, 0, 1) });
      page.drawLine({ start: { x: cx, y: cy - r * 1.4 }, end: { x: cx, y: cy + r * 1.4 }, thickness: 0.4, color: cmyk(0, 0, 0, 1) });
    });

    // Footer job code slug (auto-scaled to fit cleanly inside sheet width)
    const d1UpsPdf = layout.primaryCount !== undefined ? layout.primaryCount : layout.count;
    const d2UpsPdf = layout.secondaryCount || 0;
    const qtyTagPdf = sheetsQty > 0 ? ns.formatQtySlug(sheetsQty, d1UpsPdf, d2UpsPdf) : (d2UpsPdf > 0 ? `D1:${d1UpsPdf} + Dx2:${d2UpsPdf}` : `${layout.count} UPS`);
    const slug = `${jobCode} | ${mode === 'dieline' ? 'DIELINE' : 'PRINT READY'} | ${layout.sheet.display} | ${qtyTagPdf} | ${cutType} | ${lamination} | Sri Om Packaging Print Solutions`;
    const maxSlugW = sheetWpt - mmToPt(24);
    let slugFontPt = 6.5;
    while (slugFontPt > 3.2 && font.widthOfTextAtSize(slug, slugFontPt) > maxSlugW) {
      slugFontPt -= 0.25;
    }
    const actualSlugW = font.widthOfTextAtSize(slug, slugFontPt);
    page.drawText(slug, {
      x: Math.max(mmToPt(12), (sheetWpt - actualSlugW) / 2),
      y: mmToPt(3.2),
      size: slugFontPt,
      font,
      color: cmyk(0, 0, 0, 0.85)
    });

    const pdfBytes = await pdfDoc.save();
    return new Blob([pdfBytes], { type: 'application/pdf' });
  };
})(window.SriOm);
