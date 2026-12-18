/* Sri Om Prints - Main UI Controller */
(function (ns) {
  const {
    fmtINR, fmtInt, mmToIn, generateJobCode, showToast, copyText, waUrl,
    downloadText, downloadBlob, parseDesignFile,
    getStickerSheetConfig, computeStickerLayout, computeStickerQuote,
    getStickerFilenames, buildStickerSheetSvg, exportStickerPdf,
    BOX_TEMPLATES, BOX_SHEETS, computeBoxEstimate, buildBoxDielineSvg,
    buildBoxCreaseSvg, buildBoxSheetSvg, exportBoxPdf, exportBoxSheetPdf,
    CARD_SIZES, computeCardEstimate, buildCardSheetSvg, exportCardPdf,
    POSTER_SIZES, NORMAL_STOCKS, STICKER_STOCKS, computePosterEstimate,
    buildPosterSheetSvg, exportPosterPdf
  } = ns;

  // ---------- APPLICATION STATE ----------
  const state = {
    view: 'landing',
    sticker: {
      jobCode: generateJobCode('SOPS'),
      designFile: null,
      labelW: 70,
      labelH: 50,
      shape: 'rect',
      cornerRadiusMm: 4,
      marginMm: 8,
      gapMm: 0,
      allowRotate: true,
      sheetId: 'digital',
      sheetsQty: 500,
      cutType: 'Half Cut',
      lamination: 'Matte',
      canvasMode: 'preview', // 'preview' | 'print' | 'dieline' | 'single'
      secondDesign: {
        enabled: false,
        w: 50,
        h: 35,
        shape: 'rect',
        cornerRadiusMm: 3,
        file: null
      }
    },
    box: {
      jobCode: generateJobCode('SBOX'),
      category: 'All',
      templateId: 'rte',
      L: 85,
      W: 45,
      H: 130,
      sheetsQty: 1000,
      lamination: 'Matte',
      gsm: 300,
      boardType: 'white',
      sheetId: '13x19',
      canvasMode: 'dieline', // 'dieline' | 'crease' | '3d' | 'sheet'
      artDataUrl: null,
      artName: null,
      artFile: null,
      artW: 0,
      artH: 0,
      artMode: 'full', // 'full' | 'tile'
      rotX: -20,
      rotY: -32,
      secondDesign: {
        enabled: false,
        w: 120,
        h: 90,
        shape: 'rect',
        file: null
      }
    },
    card: {
      jobCode: generateJobCode('SVIS'),
      sizePreset: 'in_std',
      cardW: 90,
      cardH: 54,
      sheetId: '13x19',
      sheetsQty: 100,
      sides: 2,
      stockId: 'art350',
      lamination: 'Matte',
      spotUv: 'None',
      foil: 'None',
      emboss: false,
      cornerStyle: 'square',
      gapMm: 0,
      allowRotate: true,
      canvasMode: 'preview',
      designFile: null,
      backFile: null,
      fxFile: null
    },
    poster: {
      jobCode: generateJobCode('SPOS'),
      printType: 'normal', // 'normal' | 'sticker'
      sizePreset: 'a3',
      posterW: 297,
      posterH: 420,
      sheetId: '13x19',
      sheetsQty: 100,
      stockId: 'art170',
      lamination: 'Matte',
      cutType: 'Full Cut',
      shape: 'rect',
      spotUv: false,
      eyelets: false,
      gapMm: 0,
      allowRotate: true,
      canvasMode: 'preview',
      designFile: null,
      secondDesign: {
        enabled: false,
        w: 148,
        h: 210,
        shape: 'rect',
        file: null
      }
    }
  };

  // Helper to create a crisp sample CMYK SVG label
  function createSampleLabelSvg() {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="70mm" height="50mm" viewBox="0 0 70 50">
      <defs>
        <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#0f4c81"/>
          <stop offset="100%" stop-color="#0284c7"/>
        </linearGradient>
      </defs>
      <rect width="70" height="50" fill="url(#g1)"/>
      <rect x="2.5" y="2.5" width="65" height="45" rx="3" fill="none" stroke="#facc15" stroke-width="0.9"/>
      <circle cx="14" cy="25" r="7" fill="#ec008c"/>
      <text x="14" y="27.2" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="6.2" font-weight="800" fill="#ffffff">SO</text>
      <text x="41" y="19" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="6.8" font-weight="800" fill="#ffffff">SRI OM</text>
      <text x="41" y="26" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="4.2" font-weight="600" fill="#bae6fd">PACKAGING SOLUTIONS</text>
      <line x1="25" y1="30" x2="57" y2="30" stroke="#facc15" stroke-width="0.6"/>
      <text x="41" y="37" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="3.6" fill="#f8fafc">CMYK · 300 DPI · SAMPLE</text>
      <text x="35" y="44" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="2.8" fill="#e2e8f0">By Myloggo Graphics</text>
    </svg>`;
  }

  // ---------- NAVIGATION ----------
  function switchView(view) {
    state.view = view;
    document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
    const target = document.getElementById(`view-${view}`);
    if (target) target.classList.add('active');
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === view);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (view === 'sticker') renderSticker();
    if (view === 'box') renderBox();
    if (view === 'card') renderCard();
    if (view === 'poster') renderPoster();
  }

  // ---------- STICKER LABEL STUDIO ----------
  function getStickerDerived() {
    const s = state.sticker;
    const sheet = getStickerSheetConfig(s.sheetId);
    const layout = computeStickerLayout({
      sheet,
      labelW: s.labelW,
      labelH: s.labelH,
      marginMm: s.marginMm,
      gapMm: s.gapMm,
      allowRotate: s.allowRotate,
      shape: s.shape,
      cornerRadiusMm: s.cornerRadiusMm,
      secondDesign: s.secondDesign.enabled ? s.secondDesign : null
    });
    const quote = computeStickerQuote(s.sheetsQty, layout);
    const filesPdf = getStickerFilenames(s.jobCode, layout, 'pdf');
    const filesSvg = getStickerFilenames(s.jobCode, layout, 'svg');
    return { sheet, layout, quote, filesPdf, filesSvg };
  }

  function renderSticker() {
    const s = state.sticker;
    const { sheet, layout, quote, filesPdf, filesSvg } = getStickerDerived();

    // Job code
    document.getElementById('stk-job-code').textContent = s.jobCode;

    // Print Mode Banner & Manual Sheet Sync
    const banner = document.getElementById('stk-mode-banner');
    banner.classList.toggle('offset', sheet.id === 'offset');
    document.getElementById('stk-mode-title').textContent = `${sheet.name} — ${sheet.display} Sheet`;
    document.getElementById('stk-mode-desc').textContent = `Manually selected · ₹${sheet.ratePerSheet}/sheet + 18% GST`;
    document.getElementById('stk-mode-rate').textContent = `₹${sheet.ratePerSheet}/sh`;
    const stkSheetEl = document.getElementById('stk-sheet');
    if (stkSheetEl) stkSheetEl.value = s.sheetId;

    // Sync active qty pills
    document.getElementById('stk-sheet').addEventListener('change', (e) => {
      state.sticker.sheetId = e.target.value;
      renderSticker();
    });

    document.querySelectorAll('#stk-qty-pills .pill-btn').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.qty) === Number(s.sheetsQty));
    });
    document.querySelectorAll('#stk-cut-pills .pill-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.val === s.cutType);
    });
    document.querySelectorAll('#stk-lam-pills .pill-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.val === s.lamination);
    });
    document.querySelectorAll('#stk-shape-pills .pill-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.val === s.shape);
    });
    document.querySelectorAll('#stk-canvas-tabs button').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === s.canvasMode);
    });

    // File metadata bar
    const metaBar = document.getElementById('stk-file-meta');
    if (s.designFile) {
      metaBar.style.display = 'flex';
      document.getElementById('stk-file-name').textContent = s.designFile.name;
      document.getElementById('stk-file-type').textContent = s.designFile.type;
      document.getElementById('stk-file-dim').textContent = `${s.designFile.widthMm} × ${s.designFile.heightMm} mm (${mmToIn(s.designFile.widthMm).toFixed(2)}" × ${mmToIn(s.designFile.heightMm).toFixed(2)}")`;
      const colorChip = document.getElementById('stk-file-color');
      colorChip.textContent = s.designFile.colorMode;
      colorChip.className = 'chip ' + (s.designFile.cmykDetected ? 'green' : 'amber');
    } else {
      metaBar.style.display = 'none';
    }

    // Metrics strip
    document.getElementById('stk-m-ups').textContent = layout.secondaryCount > 0
      ? `${layout.count} UPS`
      : `${layout.count} UPS`;
    document.getElementById('stk-m-mode').textContent = layout.secondaryCount > 0
      ? `D1: ${layout.primaryCount} + D2: ${layout.secondaryCount}`
      : layout.mode;
    document.getElementById('stk-m-util').textContent = `${layout.utilizationPct.toFixed(1)}%`;
    document.getElementById('stk-m-waste').textContent = layout.secondaryCount > 0
      ? `Waste: ${layout.wastePct.toFixed(1)}% (Saved ${layout.savedAreaPct.toFixed(1)}%)`
      : `Waste: ${layout.wastePct.toFixed(1)}%`;

    // Sync Design #2 UI
    const d2Body = document.getElementById('stk-d2-body');
    if (d2Body) {
      d2Body.style.display = s.secondDesign.enabled ? 'block' : 'none';
      document.getElementById('stk-d2-enable').checked = s.secondDesign.enabled;
      document.getElementById('stk-d2-file-name').textContent = s.secondDesign.file ? s.secondDesign.file.name : 'No file uploaded';
      document.getElementById('stk-d2-summary').textContent = `${layout.secondaryCount} ups added · ${layout.savedAreaPct.toFixed(1)}% sheet saved`;
      document.querySelectorAll('#stk-d2-shape-pills .pill-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.val === s.secondDesign.shape);
      });
    }
    document.getElementById('stk-m-sheet').textContent = sheet.display;
    document.getElementById('stk-m-safe').textContent = s.gapMm === 0
      ? `Margin ${s.marginMm}mm · Edge-to-Edge`
      : `Margin ${s.marginMm}mm · Gap ${s.gapMm}mm`;
    const edgeChk = document.getElementById('stk-edge-touch');
    if (edgeChk) edgeChk.checked = s.gapMm === 0;
    document.getElementById('stk-m-rot').textContent = `${layout.rotatedCount} pcs`;
    document.getElementById('stk-m-rot-sub').textContent = s.allowRotate ? 'Auto-rotation active' : 'Rotation locked';

    // Canvas Preview
    const stage = document.getElementById('stk-canvas-stage');
    if (s.canvasMode === 'single') {
      if (s.designFile && s.designFile.previewDataUrl) {
        stage.innerHTML = `<div style="text-align:center">
          <img src="${s.designFile.previewDataUrl}" alt="Label Preview" style="max-width:340px;max-height:380px;background:#fff;padding:8px;border:2px dashed #ec008c;border-radius:10px;box-shadow:0 14px 32px rgba(15,23,42,.18);" />
          <div style="margin-top:12px;font-family:var(--font-mono);font-size:0.82rem;color:#334155;">${s.labelW} × ${s.labelH} mm · ${mmToIn(s.labelW).toFixed(2)}" × ${mmToIn(s.labelH).toFixed(2)}" · ${s.cutType} · ${s.lamination}</div>
        </div>`;
      } else {
        stage.innerHTML = `<div style="text-align:center;color:#475569;padding:40px;">
          <div style="font-size:1.1rem;font-weight:700;margin-bottom:6px;">No design uploaded yet</div>
          <div style="font-size:0.85rem;">Upload your PDF / SVG CMYK label file or click <strong>Load Sample Label</strong> to preview.</div>
        </div>`;
      }
    } else {
      const svgStr = buildStickerSheetSvg(layout, {
        mode: s.canvasMode,
        jobCode: s.jobCode,
        artDataUrl: s.designFile ? s.designFile.previewDataUrl : null,
        art2DataUrl: s.secondDesign.file ? s.secondDesign.file.previewDataUrl : null,
        cutType: s.cutType,
        lamination: s.lamination,
        showSafeMargin: true,
        showMarks: true,
        labelTitle: `${s.labelW}×${s.labelH}`,
        label2Title: `${s.secondDesign.w}×${s.secondDesign.h}`,
        sheetsQty: s.sheetsQty
      });
      stage.innerHTML = svgStr;
    }

    // Quotation Card
    document.getElementById('stk-q-pcs').textContent = layout.secondaryCount > 0
      ? `${fmtInt(quote.totalPcs)} (${fmtInt(quote.primaryPcs)}+${fmtInt(quote.secondaryPcs)})`
      : fmtInt(quote.totalPcs);
    document.getElementById('stk-q-per-label').textContent = fmtINR(quote.perLabelIncGst, 2);
    document.getElementById('stk-q-per-ex').textContent = `${fmtINR(quote.perLabelExGst, 2)} ex. GST`;
    document.getElementById('stk-q-sheets').textContent = `${fmtInt(quote.sheetsQty)} × ₹${quote.ratePerSheet}`;
    document.getElementById('stk-q-ups').textContent = layout.secondaryCount > 0
      ? `D1:${quote.primaryUps} + D2:${quote.secondaryUps} (${quote.upsPerSheet}/sh)`
      : `${quote.upsPerSheet} ups / sheet`;
    document.getElementById('stk-q-base').textContent = fmtINR(quote.baseTotal);
    document.getElementById('stk-q-gst').textContent = fmtINR(quote.gstAmount);
    document.getElementById('stk-q-total').textContent = fmtINR(quote.grandTotal);

    // Filename match preview
    document.getElementById('stk-fn-print').textContent = filesPdf.printName;
    document.getElementById('stk-fn-die').textContent = filesPdf.dielineName;

    // WhatsApp Quote Button
    const waMsg = [
      `*Sticker Label Quote Request*`,
      `Job Code: ${s.jobCode}`,
      `Print Mode: ${sheet.name} (${sheet.display})`,
      `Label Size: ${s.labelW}×${s.labelH} mm (${s.shape})`,
      `Order Qty: ${fmtInt(quote.sheetsQty)} Sheets (${quote.upsPerSheet} UPS)`,
      `Total Labels: ${fmtInt(quote.totalPcs)} pcs`,
      `Cut: ${s.cutType} | Lamination: ${s.lamination}`,
      `Rate: ₹${quote.ratePerSheet}/sheet + 18% GST`,
      `Est. Total (incl. GST): ${fmtINR(quote.grandTotal)} (${fmtINR(quote.perLabelIncGst)}/label)`,
      `— Sri Om Prints`
    ].join('\n');
    document.getElementById('stk-wa-quote').href = waUrl(waMsg);

    // Store svg filename map for buttons
    state._stkFiles = { filesPdf, filesSvg };
  }

  async function handleStickerFile(file) {
    if (!file) return;
    try {
      showToast(`Reading ${file.name}...`);
      const parsed = await parseDesignFile(file);
      state.sticker.designFile = parsed;
      state.sticker.labelW = Math.max(5, Math.min(360, Math.round(parsed.widthMm * 10) / 10));
      state.sticker.labelH = Math.max(5, Math.min(480, Math.round(parsed.heightMm * 10) / 10));
      document.getElementById('stk-w').value = state.sticker.labelW;
      document.getElementById('stk-h').value = state.sticker.labelH;
      state.sticker.canvasMode = 'preview';
      renderSticker();
      showToast(`Loaded ${parsed.type}: ${parsed.widthMm}×${parsed.heightMm} mm`);
    } catch (err) {
      showToast(err.message || 'Failed to read file.');
    }
  }

  function loadSampleLabel() {
    const svg = createSampleLabelSvg();
    const dataUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    state.sticker.designFile = {
      name: 'sri-om-sample-label-cmyk.svg',
      ext: 'svg',
      type: 'SVG',
      widthMm: 70,
      heightMm: 50,
      colorMode: 'CMYK Vector',
      cmykDetected: true,
      previewDataUrl: dataUrl,
      svgText: svg,
      pdfBytes: null
    };
    state.sticker.labelW = 70;
    state.sticker.labelH = 50;
    document.getElementById('stk-w').value = 70;
    document.getElementById('stk-h').value = 50;
    renderSticker();
    showToast('Sample CMYK label loaded (70 × 50 mm)');
  }

  // ---------- BOX STUDIO ----------
  function getActiveTemplate() {
    return BOX_TEMPLATES.find((t) => t.id === state.box.templateId) || BOX_TEMPLATES[0];
  }

  function renderBoxTemplateGallery() {
    const b = state.box;
    const list = b.category === 'All'
      ? BOX_TEMPLATES
      : BOX_TEMPLATES.filter((t) => t.category === b.category);

    document.querySelectorAll('#box-cat-tabs .cat-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.cat === b.category);
    });

    const grid = document.getElementById('box-tpl-grid');
    grid.innerHTML = list.map((t) => `
      <button type="button" class="tpl-card ${t.id === b.templateId ? 'active' : ''}" data-tpl="${t.id}">
        <div class="tpl-thumb">${t.thumb}</div>
        <div class="tpl-name">${t.name}</div>
        <div class="tpl-tag">${t.tag}</div>
      </button>
    `).join('');

    grid.querySelectorAll('.tpl-card').forEach((card) => {
      card.addEventListener('click', () => {
        const tpl = BOX_TEMPLATES.find((x) => x.id === card.dataset.tpl);
        if (!tpl) return;
        state.box.templateId = tpl.id;
        state.box.L = tpl.defaultDims.L;
        state.box.W = tpl.defaultDims.W;
        state.box.H = tpl.defaultDims.H;
        state.box.gsm = tpl.recGsm;
        document.getElementById('box-l').value = tpl.defaultDims.L;
        document.getElementById('box-w').value = tpl.defaultDims.W;
        document.getElementById('box-h').value = tpl.defaultDims.H;
        document.getElementById('box-gsm').value = String(tpl.recGsm);
        renderBox();
      });
    });
  }

  function renderBox3D(tpl, L, W, H, artDataUrl, artMode = 'full') {
    // Normalize dimensions so 3D box always fits cleanly on stage
    const maxDim = Math.max(L, W, H, 1);
    const scale = 165 / maxDim;
    const dw = Math.max(36, L * scale);
    const dh = Math.max(36, H * scale);
    const dd = Math.max(24, W * scale);

    const res = tpl.render(L, W, H, null);
    const svgW = res.viewW;
    const svgH = res.viewH + 16;

    // Exact UV face coordinates in the 2D flat dieline for 1:1 3D panel mapping
    const pad = 18;
    const glue = 15;
    const tuck = Math.min(24, Math.max(14, W * 0.4));
    const isTray = ['open-tray', 'double-tray', 'mailer', 'lid-base-gift'].includes(tpl.id);
    const isGable = ['gable', 'cake-handle'].includes(tpl.id);
    const isTote = ['tote-handle', 'bottle-carrier'].includes(tpl.id);
    const headerH = isGable ? Math.max(38, W * 0.7) : (W + tuck);
    const p1 = pad + glue;
    const p2 = p1 + L;
    const p3 = p2 + W;
    const p4 = p3 + L;
    const yTop = pad + headerH;
    const yBot = yTop + H;

    const isFullExportedPage = state.box.artW > 0 && state.box.artH > 0 &&
      Math.abs(state.box.artW - svgW) < 4 && Math.abs(state.box.artH - svgH) < 4;
    const artX = isFullExportedPage ? 0 : pad;
    const artY = isFullExportedPage ? 0 : pad;
    const artBoxW = isFullExportedPage ? svgW : Math.max(10, svgW - pad * 2);
    const artBoxH = isFullExportedPage ? svgH : Math.max(10, (res.viewH - pad * 2));

    function faceContent(fx, fy, fw, fh, fallbackHtml) {
      if (!artDataUrl) return fallbackHtml;
      if (artMode === 'tile') {
        return `<img class="face-art" src="${artDataUrl}" alt="Face"/>`;
      }
      return `<svg viewBox="${fx.toFixed(2)} ${fy.toFixed(2)} ${Math.max(1, fw).toFixed(2)} ${Math.max(1, fh).toFixed(2)}" width="100%" height="100%" preserveAspectRatio="none" style="display:block;"><image href="${artDataUrl}" xlink:href="${artDataUrl}" x="${artX.toFixed(1)}" y="${artY.toFixed(1)}" width="${artBoxW.toFixed(1)}" height="${artBoxH.toFixed(1)}" preserveAspectRatio="none"/></svg>`;
    }

    let frontHtml, backHtml, rightHtml, leftHtml, topHtml, bottomHtml;
    if (isTray) {
      const f = (tpl.id === 'double-tray' || tpl.id === 'mailer') ? H * 1.85 : H;
      const cx = 20 + f, cy = 20 + f;
      frontHtml = faceContent(cx, cy + W, L, H, 'FRONT');
      backHtml = faceContent(cx, cy - H, L, H, 'BACK');
      rightHtml = faceContent(cx + L, cy, H, W, 'SIDE');
      leftHtml = faceContent(cx - H, cy, H, W, 'SIDE');
      topHtml = faceContent(cx, cy, L, W, state.box.lamination);
      bottomHtml = faceContent(cx, cy, L, W, 'BASE');
    } else if (isGable || isTote) {
      frontHtml = faceContent(p1, yTop, L, H, `<div><strong>${tpl.name.split(' ')[0]}</strong></div>`);
      backHtml = faceContent(p3, yTop, L, H, 'BACK');
      rightHtml = faceContent(p2, yTop, W, H, 'SIDE');
      leftHtml = faceContent(p4, yTop, W, H, 'SIDE');
      topHtml = faceContent(p1, pad, L, headerH, state.box.lamination);
      bottomHtml = faceContent(p1, yBot, L, Math.max(W * 0.85, 22), 'BASE');
    } else {
      // Standard Tuck / Seal / Snap-Lock / Window cartons
      const isRev = ['rte', 'window-display', 'snaplock'].includes(tpl.id);
      const botTuckX = isRev ? p3 : p1;
      frontHtml = faceContent(p1, yTop, L, H, `<div><strong>${tpl.name.split(' ')[0]}</strong><div style="font-size:0.65rem;color:#475569;margin-top:3px;">${L}×${W}×${H} mm</div></div>`);
      backHtml = faceContent(p3, yTop, L, H, 'BACK');
      rightHtml = faceContent(p2, yTop, W, H, 'SIDE');
      leftHtml = faceContent(p4, yTop, W, H, 'SIDE');
      topHtml = faceContent(p1, pad + tuck, L, W, state.box.lamination);
      bottomHtml = faceContent(botTuckX, yBot, L, W, 'BASE');
    }

    return `
      <div class="box-3d-wrap">
        <div class="box-3d-scene" id="box-3d-drag">
          <div class="box-3d-cube" id="box-3d-cube" style="width:${dw}px;height:${dh}px;transform:rotateX(${state.box.rotX}deg) rotateY(${state.box.rotY}deg);">
            <div class="box-face front" style="width:${dw}px;height:${dh}px;transform:translateZ(${dd / 2}px);">${frontHtml}</div>
            <div class="box-face back" style="width:${dw}px;height:${dh}px;transform:rotateY(180deg) translateZ(${dd / 2}px);">${backHtml}</div>
            <div class="box-face right" style="width:${dd}px;height:${dh}px;left:${(dw - dd) / 2}px;transform:rotateY(90deg) translateZ(${dw / 2}px);">${rightHtml}</div>
            <div class="box-face left" style="width:${dd}px;height:${dh}px;left:${(dw - dd) / 2}px;transform:rotateY(-90deg) translateZ(${dw / 2}px);">${leftHtml}</div>
            <div class="box-face top" style="width:${dw}px;height:${dd}px;top:${(dh - dd) / 2}px;transform:rotateX(90deg) translateZ(${dh / 2}px);">${topHtml}</div>
            <div class="box-face bottom" style="width:${dw}px;height:${dd}px;top:${(dh - dd) / 2}px;transform:rotateX(-90deg) translateZ(${dh / 2}px);">${bottomHtml}</div>
          </div>
        </div>
        <div class="box-3d-hint">Drag to rotate 3D box preview · ${tpl.name} (${L} × ${W} × ${H} mm)</div>
      </div>`;
  }

  function attach3DDrag() {
    const drag = document.getElementById('box-3d-drag');
    const cube = document.getElementById('box-3d-cube');
    if (!drag || !cube) return;
    let dragging = false;
    let sx = 0, sy = 0;
    const onMove = (e) => {
      if (!dragging) return;
      const pt = e.touches ? e.touches[0] : e;
      state.box.rotY += (pt.clientX - sx) * 0.6;
      state.box.rotX -= (pt.clientY - sy) * 0.6;
      sx = pt.clientX;
      sy = pt.clientY;
      cube.style.transform = `rotateX(${state.box.rotX}deg) rotateY(${state.box.rotY}deg)`;
    };
    const onUp = () => {
      dragging = false;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend', onUp);
    };
    const onDown = (e) => {
      dragging = true;
      const pt = e.touches ? e.touches[0] : e;
      sx = pt.clientX;
      sy = pt.clientY;
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
      window.addEventListener('touchmove', onMove, { passive: true });
      window.addEventListener('touchend', onUp);
    };
    drag.addEventListener('mousedown', onDown);
    drag.addEventListener('touchstart', onDown, { passive: true });
  }

  function renderBox() {
    const b = state.box;
    const tpl = getActiveTemplate();
    const est = computeBoxEstimate({
      template: tpl,
      L: b.L,
      W: b.W,
      H: b.H,
      sheetsQty: b.sheetsQty,
      gsm: b.gsm,
      boardType: b.boardType,
      lamination: b.lamination,
      sheetId: b.sheetId,
      secondDesign: b.secondDesign.enabled ? b.secondDesign : null
    });

    document.getElementById('box-job-code').textContent = b.jobCode;
    renderBoxTemplateGallery();

    // Sync active buttons
    document.querySelectorAll('#box-qty-pills .pill-btn').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.qty) === Number(b.sheetsQty));
    });
    document.querySelectorAll('#box-lam-pills .pill-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.val === b.lamination);
    });
    document.querySelectorAll('#box-canvas-tabs button').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === b.canvasMode);
    });

    // Stage
    const stage = document.getElementById('box-canvas-stage');
    const art2Url = b.secondDesign.file ? b.secondDesign.file.previewDataUrl : null;
    if (b.canvasMode === '3d') {
      stage.innerHTML = renderBox3D(tpl, b.L, b.W, b.H, b.artDataUrl, b.artMode);
      attach3DDrag();
    } else if (b.canvasMode === 'sheet') {
      stage.innerHTML = buildBoxSheetSvg(est, b.jobCode, art2Url, b.artDataUrl);
    } else if (b.canvasMode === 'crease') {
      stage.innerHTML = buildBoxCreaseSvg(tpl, b.L, b.W, b.H, {
        jobCode: b.jobCode,
        lamination: b.lamination,
        gsm: b.gsm
      });
    } else {
      stage.innerHTML = buildBoxDielineSvg(tpl, b.L, b.W, b.H, {
        jobCode: b.jobCode,
        artDataUrl: b.artDataUrl,
        artMode: b.artMode,
        artW: b.artW,
        artH: b.artH,
        lamination: b.lamination,
        gsm: b.gsm
      });
    }

    // Metrics strip
    document.getElementById('box-m-flat').textContent = `${Math.round(est.flat.w)}×${Math.round(est.flat.h)} mm`;
    document.getElementById('box-m-flat-sub').textContent = `${mmToIn(est.flat.w).toFixed(1)}" × ${mmToIn(est.flat.h).toFixed(1)}" blank`;
    document.getElementById('box-m-sheet').textContent = est.sheet.id.replace('x', '×') + '"';
    document.getElementById('box-m-sheet-sub').textContent = `${est.sheet.type} Press`;
    document.getElementById('box-m-ups').textContent = est.d2Ups > 0 ? `B1:${est.ups} + D2:${est.d2Ups}` : `${est.ups} UPS`;
    document.getElementById('box-m-util').textContent = est.d2Ups > 0
      ? `${est.layout.utilizationPct.toFixed(1)}% (Saved ${est.layout.savedAreaPct.toFixed(1)}%)`
      : `${est.layout.utilizationPct.toFixed(1)}% sheet used`;

    // Sync Box Design #2 UI
    const bd2Body = document.getElementById('box-d2-body');
    if (bd2Body) {
      bd2Body.style.display = b.secondDesign.enabled ? 'block' : 'none';
      document.getElementById('box-d2-enable').checked = b.secondDesign.enabled;
      document.getElementById('box-d2-file-name').textContent = b.secondDesign.file ? b.secondDesign.file.name : 'No file uploaded';
      document.getElementById('box-d2-summary').textContent = `${est.d2Ups} ups added · ${est.layout.savedAreaPct.toFixed(1)}% saved`;
    }
    document.getElementById('box-m-weight').textContent = `${est.weightKg.toFixed(1)} kg`;
    document.getElementById('box-m-gsm').textContent = `${est.gsm} GSM · ${est.billedSheets} sh incl. waste`;

    // Quote breakdown
    document.getElementById('box-q-pcs').textContent = fmtInt(est.totalBoxes);
    document.getElementById('box-q-per').textContent = fmtINR(est.perBoxIncGst, 2);
    document.getElementById('box-q-per-ex').textContent = `${fmtINR(est.perBoxExGst, 2)} ex. GST`;
    document.getElementById('box-q-board').textContent = fmtINR(est.boardCost);
    document.getElementById('box-q-print').textContent = fmtINR(est.printCost);
    document.getElementById('box-q-lam').textContent = fmtINR(est.lamCost);
    document.getElementById('box-q-die').textContent = fmtINR(est.dieMakingCost + est.diePunchCost);
    document.getElementById('box-q-paste').textContent = fmtINR(est.pastingCost);
    document.getElementById('box-q-sub').textContent = fmtINR(est.subTotal);
    document.getElementById('box-q-gst').textContent = fmtINR(est.gstAmount);
    document.getElementById('box-q-total').textContent = fmtINR(est.grandTotal);

    // Matching filenames
    const dieFn = `${b.jobCode}-BOX-DIELINE-${tpl.id.toUpperCase()}-${b.L}x${b.W}x${b.H}.pdf`;
    const creaseFn = `${b.jobCode}-BOX-CREASE-${tpl.id.toUpperCase()}-${b.L}x${b.W}x${b.H}.pdf`;
    const comboTag = est.d2Ups > 0 ? `-B1_${est.ups}_D2_${est.d2Ups}` : `-${est.ups}UPS`;
    const sheetFn = `${b.jobCode}-BOX-SHEET-${est.sheet.id}${comboTag}.pdf`;
    document.getElementById('box-fn-die').textContent = dieFn;
    document.getElementById('box-fn-crease').textContent = creaseFn;
    document.getElementById('box-fn-sheet').textContent = sheetFn;

    const waMsg = [
      `*Duplex Box Quote Request*`,
      `Job Code: ${b.jobCode}`,
      `Box Style: ${tpl.name}`,
      `Size (L×W×H): ${b.L} × ${b.W} × ${b.H} mm`,
      `Sheet: ${est.sheet.name} (${est.ups} UPS)`,
      `Order Qty: ${fmtInt(b.sheetsQty)} Sheets (${fmtInt(est.totalBoxes)} Boxes)`,
      `Board: ${est.gsm} GSM ${est.board.name} (${est.weightKg.toFixed(1)} kg)`,
      `Lamination: ${b.lamination}`,
      `Est. Total (incl. 18% GST): ${fmtINR(est.grandTotal)} (${fmtINR(est.perBoxIncGst)}/box)`,
      `— Sri Om Prints`
    ].join('\n');
    document.getElementById('box-wa-quote').href = waUrl(waMsg);

    state._boxEst = est;
  }

  // ---------- INIT & EVENTS ----------
  function bindEvents() {
    // Nav tabs & landing cards
    document.querySelectorAll('[data-view]').forEach((el) => {
      el.addEventListener('click', (e) => {
        const v = el.dataset.view;
        if (v) {
          e.preventDefault();
          switchView(v);
        }
      });
    });

    // Job code copy / regenerate
    document.getElementById('stk-copy-code').addEventListener('click', () => copyText(state.sticker.jobCode, 'Sticker job code copied!'));
    document.getElementById('stk-regen-code').addEventListener('click', () => {
      state.sticker.jobCode = generateJobCode('SOPS');
      renderSticker();
      showToast('New matched job code generated!');
    });
    document.getElementById('box-copy-code').addEventListener('click', () => copyText(state.box.jobCode, 'Box job code copied!'));
    document.getElementById('box-regen-code').addEventListener('click', () => {
      state.box.jobCode = generateJobCode('SBOX');
      renderBox();
      showToast('New matched box job code generated!');
    });

    // Sticker upload
    const stkInput = document.getElementById('stk-file-input');
    const stkDrop = document.getElementById('stk-dropzone');
    stkInput.addEventListener('change', (e) => handleStickerFile(e.target.files[0]));
    ['dragover', 'dragenter'].forEach((ev) => stkDrop.addEventListener(ev, (e) => { e.preventDefault(); stkDrop.classList.add('dragover'); }));
    ['dragleave', 'drop'].forEach((ev) => stkDrop.addEventListener(ev, (e) => { e.preventDefault(); stkDrop.classList.remove('dragover'); }));
    stkDrop.addEventListener('drop', (e) => handleStickerFile(e.dataTransfer.files[0]));
    document.getElementById('stk-load-sample').addEventListener('click', loadSampleLabel);

    // Sticker dimensions & options
    document.getElementById('stk-w').addEventListener('input', (e) => {
      state.sticker.labelW = Math.max(5, Number(e.target.value) || 5);
      renderSticker();
    });
    document.getElementById('stk-h').addEventListener('input', (e) => {
      state.sticker.labelH = Math.max(5, Number(e.target.value) || 5);
      renderSticker();
    });
    document.getElementById('stk-margin').addEventListener('input', (e) => {
      state.sticker.marginMm = Math.max(2, Math.min(25, Number(e.target.value) || 2));
      renderSticker();
    });
    document.getElementById('stk-gap').addEventListener('input', (e) => {
      state.sticker.gapMm = Math.max(0, Math.min(15, Number(e.target.value) || 0));
      renderSticker();
    });
    document.getElementById('stk-edge-touch').addEventListener('change', (e) => {
      state.sticker.gapMm = e.target.checked ? 0 : 2;
      document.getElementById('stk-gap').value = state.sticker.gapMm;
      renderSticker();
    });
    document.getElementById('stk-radius').addEventListener('input', (e) => {
      state.sticker.cornerRadiusMm = Math.max(0, Math.min(20, Number(e.target.value) || 0));
      renderSticker();
    });
    document.getElementById('stk-rotate').addEventListener('change', (e) => {
      state.sticker.allowRotate = e.target.checked;
      renderSticker();
    });

    // 2nd Design (Fill Blank Space) controls
    document.getElementById('stk-d2-enable').addEventListener('change', (e) => {
      state.sticker.secondDesign.enabled = e.target.checked;
      renderSticker();
      if (e.target.checked) showToast('2nd Design blank-space filler enabled!');
    });
    document.getElementById('stk-d2-w').addEventListener('input', (e) => {
      state.sticker.secondDesign.w = Math.max(5, Math.min(360, Number(e.target.value) || 5));
      renderSticker();
    });
    document.getElementById('stk-d2-h').addEventListener('input', (e) => {
      state.sticker.secondDesign.h = Math.max(5, Math.min(480, Number(e.target.value) || 5));
      renderSticker();
    });
    document.querySelectorAll('#stk-d2-shape-pills .pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.sticker.secondDesign.shape = btn.dataset.val;
        renderSticker();
      });
    });
    document.getElementById('stk-d2-file').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        showToast(`Reading 2nd design: ${file.name}...`);
        const parsed = await parseDesignFile(file);
        state.sticker.secondDesign.file = parsed;
        state.sticker.secondDesign.w = Math.max(5, Math.min(360, Math.round(parsed.widthMm * 10) / 10));
        state.sticker.secondDesign.h = Math.max(5, Math.min(480, Math.round(parsed.heightMm * 10) / 10));
        document.getElementById('stk-d2-w').value = state.sticker.secondDesign.w;
        document.getElementById('stk-d2-h').value = state.sticker.secondDesign.h;
        renderSticker();
        showToast(`2nd design loaded: ${parsed.widthMm}×${parsed.heightMm} mm`);
      } catch (err) {
        showToast(err.message || 'Failed to read 2nd design file.');
      }
    });
    document.getElementById('stk-d2-sample').addEventListener('click', () => {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="50mm" height="35mm" viewBox="0 0 50 35">
        <rect width="50" height="35" fill="#065f46"/>
        <rect x="2" y="2" width="46" height="31" rx="2" fill="none" stroke="#6ee7b7" stroke-width="0.8"/>
        <text x="25" y="15" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="6" font-weight="800" fill="#ffffff">DESIGN #2</text>
        <text x="25" y="22" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="3.4" fill="#a7f3d0">50×35mm FILLER</text>
        <text x="25" y="28" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="2.6" fill="#d1fae5">Sri Om Packaging</text>
      </svg>`;
      state.sticker.secondDesign.file = {
        name: 'design-2-sample-cmyk.svg',
        ext: 'svg',
        type: 'SVG',
        widthMm: 50,
        heightMm: 35,
        colorMode: 'CMYK Vector',
        cmykDetected: true,
        previewDataUrl: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg),
        svgText: svg,
        pdfBytes: null
      };
      state.sticker.secondDesign.w = 50;
      state.sticker.secondDesign.h = 35;
      document.getElementById('stk-d2-w').value = 50;
      document.getElementById('stk-d2-h').value = 35;
      renderSticker();
      showToast('Sample 2nd design loaded (50 × 35 mm)');
    });

    document.getElementById('stk-sheet').addEventListener('change', (e) => {
      state.sticker.sheetId = e.target.value;
      renderSticker();
    });

    document.querySelectorAll('#stk-qty-pills .pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.sticker.sheetsQty = Number(btn.dataset.qty);
        document.getElementById('stk-qty-input').value = state.sticker.sheetsQty;
        renderSticker();
      });
    });
    document.getElementById('stk-qty-input').addEventListener('input', (e) => {
      state.sticker.sheetsQty = Math.max(1, Number(e.target.value) || 1);
      renderSticker();
    });
    document.querySelectorAll('#stk-cut-pills .pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => { state.sticker.cutType = btn.dataset.val; renderSticker(); });
    });
    document.querySelectorAll('#stk-lam-pills .pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => { state.sticker.lamination = btn.dataset.val; renderSticker(); });
    });
    document.querySelectorAll('#stk-shape-pills .pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => { state.sticker.shape = btn.dataset.val; renderSticker(); });
    });
    document.querySelectorAll('#stk-canvas-tabs button').forEach((btn) => {
      btn.addEventListener('click', () => { state.sticker.canvasMode = btn.dataset.mode; renderSticker(); });
    });

    // Sticker Downloads (Print-ready & Dieline with exact matching code + date)
    document.getElementById('stk-dl-print-pdf').addEventListener('click', async () => {
      const { layout, filesPdf } = getStickerDerived();
      try {
        showToast('Generating Print-Ready PDF...');
        const blob = await exportStickerPdf(layout, {
          mode: 'print',
          jobCode: state.sticker.jobCode,
          designFile: state.sticker.designFile,
          design2File: state.sticker.secondDesign.enabled ? state.sticker.secondDesign.file : null,
          cutType: state.sticker.cutType,
          lamination: state.sticker.lamination,
          sheetsQty: state.sticker.sheetsQty
        });
        downloadBlob(blob, filesPdf.printName);
        showToast(`Downloaded ${filesPdf.printName}`);
      } catch (err) {
        showToast(err.message);
      }
    });
    document.getElementById('stk-dl-die-pdf').addEventListener('click', async () => {
      const { layout, filesPdf } = getStickerDerived();
      try {
        showToast('Generating Dieline PDF...');
        const blob = await exportStickerPdf(layout, {
          mode: 'dieline',
          jobCode: state.sticker.jobCode,
          cutType: state.sticker.cutType,
          lamination: state.sticker.lamination,
          sheetsQty: state.sticker.sheetsQty
        });
        downloadBlob(blob, filesPdf.dielineName);
        showToast(`Downloaded ${filesPdf.dielineName}`);
      } catch (err) {
        showToast(err.message);
      }
    });
    document.getElementById('stk-dl-print-svg').addEventListener('click', () => {
      const { layout, filesSvg } = getStickerDerived();
      const svg = buildStickerSheetSvg(layout, {
        mode: 'print',
        jobCode: state.sticker.jobCode,
        artDataUrl: state.sticker.designFile ? state.sticker.designFile.previewDataUrl : null,
        art2DataUrl: state.sticker.secondDesign.file ? state.sticker.secondDesign.file.previewDataUrl : null,
        cutType: state.sticker.cutType,
        lamination: state.sticker.lamination,
        showSafeMargin: false,
        showMarks: true,
        labelTitle: `${state.sticker.labelW}×${state.sticker.labelH}`,
        label2Title: `${state.sticker.secondDesign.w}×${state.sticker.secondDesign.h}`,
        sheetsQty: state.sticker.sheetsQty
      });
      downloadText(svg, filesSvg.printName);
      showToast(`Downloaded ${filesSvg.printName}`);
    });
    document.getElementById('stk-dl-die-svg').addEventListener('click', () => {
      const { layout, filesSvg } = getStickerDerived();
      const svg = buildStickerSheetSvg(layout, {
        mode: 'dieline',
        jobCode: state.sticker.jobCode,
        cutType: state.sticker.cutType,
        lamination: state.sticker.lamination,
        showSafeMargin: true,
        showMarks: true,
        sheetsQty: state.sticker.sheetsQty
      });
      downloadText(svg, filesSvg.dielineName);
      showToast(`Downloaded ${filesSvg.dielineName}`);
    });

    // Box Studio events
    document.querySelectorAll('#box-cat-tabs .cat-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.box.category = btn.dataset.cat;
        renderBoxTemplateGallery();
      });
    });
    document.querySelectorAll('#box-qty-pills .pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.box.sheetsQty = Number(btn.dataset.qty);
        document.getElementById('box-qty-input').value = state.box.sheetsQty;
        renderBox();
      });
    });
    document.getElementById('box-qty-input').addEventListener('input', (e) => {
      state.box.sheetsQty = Math.max(1, Number(e.target.value) || 1);
      renderBox();
    });
    document.querySelectorAll('#box-lam-pills .pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => { state.box.lamination = btn.dataset.val; renderBox(); });
    });
    document.getElementById('box-gsm').addEventListener('change', (e) => { state.box.gsm = Number(e.target.value); renderBox(); });
    document.getElementById('box-board').addEventListener('change', (e) => { state.box.boardType = e.target.value; renderBox(); });
    document.getElementById('box-sheet').addEventListener('change', (e) => { state.box.sheetId = e.target.value; renderBox(); });
    document.getElementById('box-l').addEventListener('input', (e) => { state.box.L = Math.max(25, Number(e.target.value) || 25); renderBox(); });
    document.getElementById('box-w').addEventListener('input', (e) => { state.box.W = Math.max(15, Number(e.target.value) || 15); renderBox(); });
    document.getElementById('box-h').addEventListener('input', (e) => { state.box.H = Math.max(15, Number(e.target.value) || 15); renderBox(); });
    document.querySelectorAll('#box-canvas-tabs button').forEach((btn) => {
      btn.addEventListener('click', () => { state.box.canvasMode = btn.dataset.mode; renderBox(); });
    });

    // Box Artwork upload & mapping mode
    document.getElementById('box-art-mode').addEventListener('change', (e) => {
      state.box.artMode = e.target.value;
      renderBox();
    });
    document.getElementById('box-art-input').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const parsed = await parseDesignFile(file);
        state.box.artDataUrl = parsed.previewDataUrl;
        state.box.artName = parsed.name;
        state.box.artFile = parsed;
        state.box.artW = parsed.widthMm || 0;
        state.box.artH = parsed.heightMm || 0;
        renderBox();
        showToast(`Artwork mapped across all panels: ${file.name}`);
      } catch (err) {
        showToast(err.message);
      }
    });

    // Box 2nd Design (Fill Blank Area) controls
    document.getElementById('box-d2-enable').addEventListener('change', (e) => {
      state.box.secondDesign.enabled = e.target.checked;
      renderBox();
      if (e.target.checked) showToast('Box 2nd design blank-area filler enabled!');
    });
    document.getElementById('box-d2-w').addEventListener('input', (e) => {
      state.box.secondDesign.w = Math.max(10, Math.min(600, Number(e.target.value) || 10));
      renderBox();
    });
    document.getElementById('box-d2-h').addEventListener('input', (e) => {
      state.box.secondDesign.h = Math.max(10, Math.min(900, Number(e.target.value) || 10));
      renderBox();
    });
    document.getElementById('box-d2-file').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        showToast(`Reading 2nd design: ${file.name}...`);
        const parsed = await parseDesignFile(file);
        state.box.secondDesign.file = parsed;
        state.box.secondDesign.w = Math.max(10, Math.round(parsed.widthMm));
        state.box.secondDesign.h = Math.max(10, Math.round(parsed.heightMm));
        document.getElementById('box-d2-w').value = state.box.secondDesign.w;
        document.getElementById('box-d2-h').value = state.box.secondDesign.h;
        renderBox();
        showToast(`Box 2nd design loaded: ${parsed.widthMm}×${parsed.heightMm} mm`);
      } catch (err) {
        showToast(err.message);
      }
    });
    document.getElementById('box-d2-clear').addEventListener('click', () => {
      state.box.secondDesign.file = null;
      renderBox();
      showToast('Cleared 2nd design artwork');
    });

    // Box Downloads
    document.getElementById('box-dl-die-svg').addEventListener('click', () => {
      const tpl = getActiveTemplate();
      const svg = buildBoxDielineSvg(tpl, state.box.L, state.box.W, state.box.H, {
        jobCode: state.box.jobCode,
        artDataUrl: state.box.artDataUrl,
        artMode: state.box.artMode,
        artW: state.box.artW,
        artH: state.box.artH,
        lamination: state.box.lamination,
        gsm: state.box.gsm
      });
      const fn = `${state.box.jobCode}-BOX-DIELINE-${tpl.id.toUpperCase()}-${state.box.L}x${state.box.W}x${state.box.H}.svg`;
      downloadText(svg, fn);
      showToast(`Downloaded ${fn}`);
    });
    document.getElementById('box-dl-crease-svg').addEventListener('click', () => {
      const tpl = getActiveTemplate();
      const svg = buildBoxCreaseSvg(tpl, state.box.L, state.box.W, state.box.H, {
        jobCode: state.box.jobCode,
        lamination: state.box.lamination,
        gsm: state.box.gsm
      });
      const fn = `${state.box.jobCode}-BOX-CREASE-${tpl.id.toUpperCase()}-${state.box.L}x${state.box.W}x${state.box.H}.svg`;
      downloadText(svg, fn);
      showToast(`Downloaded ${fn}`);
    });
    document.getElementById('box-dl-crease-pdf').addEventListener('click', async () => {
      const tpl = getActiveTemplate();
      const res = tpl.render(state.box.L, state.box.W, state.box.H, null);
      const svg = buildBoxCreaseSvg(tpl, state.box.L, state.box.W, state.box.H, {
        jobCode: state.box.jobCode,
        lamination: state.box.lamination,
        gsm: state.box.gsm
      });
      try {
        showToast('Generating Crease Line PDF...');
        const blob = await exportBoxPdf(svg, res.viewW, res.viewH + 16);
        const fn = `${state.box.jobCode}-BOX-CREASE-${tpl.id.toUpperCase()}-${state.box.L}x${state.box.W}x${state.box.H}.pdf`;
        downloadBlob(blob, fn);
        showToast(`Downloaded ${fn}`);
      } catch (err) {
        showToast(err.message);
      }
    });
    document.getElementById('box-dl-sheet-svg').addEventListener('click', () => {
      const est = state._boxEst;
      if (!est) return;
      const art2Url = state.box.secondDesign.file ? state.box.secondDesign.file.previewDataUrl : null;
      const svg = buildBoxSheetSvg(est, state.box.jobCode, art2Url, state.box.artDataUrl);
      const comboTag = est.d2Ups > 0 ? `-B1_${est.ups}_D2_${est.d2Ups}` : `-${est.ups}UPS`;
      const fn = `${state.box.jobCode}-BOX-SHEET-${est.sheet.id}${comboTag}.svg`;
      downloadText(svg, fn);
      showToast(`Downloaded ${fn}`);
    });
    document.getElementById('box-dl-die-pdf').addEventListener('click', async () => {
      const tpl = getActiveTemplate();
      const res = tpl.render(state.box.L, state.box.W, state.box.H, state.box.artDataUrl, state.box.artMode);
      const svg = buildBoxDielineSvg(tpl, state.box.L, state.box.W, state.box.H, {
        jobCode: state.box.jobCode,
        artDataUrl: state.box.artDataUrl,
        artMode: state.box.artMode,
        artW: state.box.artW,
        artH: state.box.artH,
        lamination: state.box.lamination,
        gsm: state.box.gsm
      });
      try {
        showToast('Generating Box Dieline PDF...');
        const blob = await exportBoxPdf(svg, res.viewW, res.viewH + 16);
        const fn = `${state.box.jobCode}-BOX-DIELINE-${tpl.id.toUpperCase()}-${state.box.L}x${state.box.W}x${state.box.H}.pdf`;
        downloadBlob(blob, fn);
        showToast(`Downloaded ${fn}`);
      } catch (err) {
        showToast(err.message);
      }
    });
    document.getElementById('box-dl-sheet-pdf').addEventListener('click', async () => {
      const est = state._boxEst;
      if (!est) return;
      try {
        showToast('Generating lossless vector Box Sheet PDF...');
        const { blob, qcMode } = await exportBoxSheetPdf(
          est,
          state.box.jobCode,
          state.box.secondDesign.enabled ? state.box.secondDesign.file : null,
          state.box.artFile
        );
        const comboTag = est.d2Ups > 0 ? `-B1_${est.ups}_D2_${est.d2Ups}` : `-${est.ups}UPS`;
        const fn = `${state.box.jobCode}-BOX-SHEET-${est.sheet.id}${comboTag}.pdf`;
        downloadBlob(blob, fn);
        showToast(`Downloaded ${fn} · QC: ${qcMode}`);
      } catch (err) {
        showToast(err.message);
      }
    });

    // ---------- VISITING CARD STUDIO EVENTS ----------
    document.getElementById('vc-copy-code').addEventListener('click', () => copyText(state.card.jobCode, 'Card job code copied!'));
    document.getElementById('vc-regen-code').addEventListener('click', () => {
      state.card.jobCode = generateJobCode('SVIS');
      renderCard();
      showToast('New matched card job code generated!');
    });
    document.getElementById('vc-file-input').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        showToast(`Reading ${file.name}...`);
        const parsed = await parseDesignFile(file);
        state.card.designFile = parsed;
        state.card.cardW = Math.max(30, Math.min(200, Math.round(parsed.widthMm * 10) / 10));
        state.card.cardH = Math.max(25, Math.min(200, Math.round(parsed.heightMm * 10) / 10));
        document.getElementById('vc-w').value = state.card.cardW;
        document.getElementById('vc-h').value = state.card.cardH;
        document.getElementById('vc-size-preset').value = 'custom';
        renderCard();
        showToast(`Loaded ${parsed.type}: ${parsed.widthMm}×${parsed.heightMm} mm`);
      } catch (err) {
        showToast(err.message);
      }
    });
    document.getElementById('vc-load-sample').addEventListener('click', () => {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="90mm" height="54mm" viewBox="0 0 90 54">
        <rect width="90" height="54" fill="#0f172a"/>
        <rect x="0" y="0" width="90" height="4" fill="#d4af37"/>
        <text x="8" y="20" font-family="Plus Jakarta Sans, sans-serif" font-size="6.8" font-weight="800" fill="#ffffff">SRI OM PACKAGING</text>
        <text x="8" y="26.5" font-family="Plus Jakarta Sans, sans-serif" font-size="3.2" font-weight="600" fill="#fde68a">By Myloggo Graphics</text>
        <line x1="8" y1="32" x2="48" y2="32" stroke="#d4af37" stroke-width="0.6"/>
        <text x="8" y="40" font-family="JetBrains Mono, monospace" font-size="3.1" fill="#e2e8f0">WhatsApp: +91 98818 00000</text>
        <text x="8" y="46" font-family="JetBrains Mono, monospace" font-size="2.6" fill="#94a3b8">90×54mm · 350 GSM · CMYK</text>
      </svg>`;
      state.card.designFile = {
        name: 'sri-om-sample-card-cmyk.svg',
        ext: 'svg', type: 'SVG', widthMm: 90, heightMm: 54,
        colorMode: 'CMYK Vector', cmykDetected: true,
        previewDataUrl: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg),
        svgText: svg, pdfBytes: null
      };
      state.card.cardW = 90; state.card.cardH = 54;
      document.getElementById('vc-w').value = 90;
      document.getElementById('vc-h').value = 54;
      document.getElementById('vc-size-preset').value = 'in_std';
      renderCard();
      showToast('Sample visiting card loaded (90 × 54 mm)');
    });

    document.getElementById('vc-size-preset').addEventListener('change', (e) => {
      const p = CARD_SIZES.find((x) => x.id === e.target.value);
      if (p && p.id !== 'custom') {
        state.card.cardW = p.w;
        state.card.cardH = p.h;
        document.getElementById('vc-w').value = p.w;
        document.getElementById('vc-h').value = p.h;
      }
      renderCard();
    });
    document.getElementById('vc-w').addEventListener('input', (e) => {
      state.card.cardW = Math.max(30, Math.min(200, Number(e.target.value) || 30));
      document.getElementById('vc-size-preset').value = 'custom';
      renderCard();
    });
    document.getElementById('vc-h').addEventListener('input', (e) => {
      state.card.cardH = Math.max(25, Math.min(200, Number(e.target.value) || 25));
      document.getElementById('vc-size-preset').value = 'custom';
      renderCard();
    });
    document.querySelectorAll('#vc-qty-pills .pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.card.sheetsQty = Number(btn.dataset.qty);
        document.getElementById('vc-qty-input').value = state.card.sheetsQty;
        renderCard();
      });
    });
    document.getElementById('vc-qty-input').addEventListener('input', (e) => {
      state.card.sheetsQty = Math.max(1, Number(e.target.value) || 1);
      renderCard();
    });
    document.getElementById('vc-sheet').addEventListener('change', (e) => { state.card.sheetId = e.target.value; renderCard(); });
    document.getElementById('vc-sides').addEventListener('change', (e) => { state.card.sides = Number(e.target.value); renderCard(); });
    document.getElementById('vc-stock').addEventListener('change', (e) => { state.card.stockId = e.target.value; renderCard(); });
    document.getElementById('vc-lam').addEventListener('change', (e) => { state.card.lamination = e.target.value; renderCard(); });
    document.getElementById('vc-uv').addEventListener('change', (e) => { state.card.spotUv = e.target.value; renderCard(); });
    document.getElementById('vc-foil').addEventListener('change', (e) => { state.card.foil = e.target.value; renderCard(); });
    document.getElementById('vc-corner').addEventListener('change', (e) => { state.card.cornerStyle = e.target.value; renderCard(); });
    document.getElementById('vc-emboss').addEventListener('change', (e) => { state.card.emboss = e.target.checked; renderCard(); });
    document.getElementById('vc-edge-touch').addEventListener('change', (e) => { state.card.gapMm = e.target.checked ? 0 : 2; renderCard(); });
    document.getElementById('vc-rotate').addEventListener('change', (e) => { state.card.allowRotate = e.target.checked; renderCard(); });
    document.querySelectorAll('#vc-canvas-tabs button').forEach((btn) => {
      btn.addEventListener('click', () => { state.card.canvasMode = btn.dataset.mode; renderCard(); });
    });

    // Back Side Artwork controls (shown when Both Sides is selected)
    document.getElementById('vc-back-input').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        showToast(`Reading back side: ${file.name}...`);
        const parsed = await parseDesignFile(file);
        state.card.backFile = parsed;
        state.card.canvasMode = 'back_preview';
        renderCard();
        showToast(`Back side loaded: ${parsed.widthMm}×${parsed.heightMm} mm`);
      } catch (err) {
        showToast(err.message);
      }
    });
    document.getElementById('vc-load-back-sample').addEventListener('click', () => {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="90mm" height="54mm" viewBox="0 0 90 54">
        <rect width="90" height="54" fill="#1e293b"/>
        <rect x="6" y="6" width="78" height="42" rx="2" fill="none" stroke="#d4af37" stroke-width="0.6"/>
        <text x="45" y="23" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="6.2" font-weight="800" fill="#fde68a">BACK SIDE</text>
        <text x="45" y="30" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="3.4" fill="#e2e8f0">Packaging · Labels · Boxes · Cards</text>
        <text x="45" y="39" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="2.9" fill="#94a3b8">+91 98818 00000</text>
      </svg>`;
      state.card.backFile = {
        name: 'sri-om-sample-card-back-cmyk.svg',
        ext: 'svg', type: 'SVG', widthMm: 90, heightMm: 54,
        colorMode: 'CMYK Vector', cmykDetected: true,
        previewDataUrl: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg),
        svgText: svg, pdfBytes: null
      };
      state.card.canvasMode = 'back_preview';
      renderCard();
      showToast('Sample back side loaded');
    });
    document.getElementById('vc-clear-back').addEventListener('click', () => {
      state.card.backFile = null;
      if (state.card.canvasMode === 'back_preview') state.card.canvasMode = 'preview';
      renderCard();
      showToast('Cleared back side artwork');
    });

    // Foil / Spot UV Mask file upload controls
    document.getElementById('vc-fx-input').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        showToast(`Reading Foil/UV mask: ${file.name}...`);
        const parsed = await parseDesignFile(file);
        state.card.fxFile = parsed;
        state.card.canvasMode = 'foil_uv';
        renderCard();
        showToast(`Foil/UV mask loaded: ${parsed.widthMm}×${parsed.heightMm} mm`);
      } catch (err) {
        showToast(err.message);
      }
    });
    document.getElementById('vc-clear-fx').addEventListener('click', () => {
      state.card.fxFile = null;
      renderCard();
      showToast('Cleared Foil/UV mask file');
    });

    // Card Downloads (all PDFs left, all SVGs right, lossless QC)
    async function dlCardPdf(mode, suffix, isBack = false) {
      const est = state._cardEst;
      if (!est) return;
      try {
        showToast(`Generating ${suffix} PDF...`);
        const { blob, qcMode } = await exportCardPdf(est, {
          mode,
          jobCode: state.card.jobCode,
          design1File: isBack ? state.card.backFile : state.card.designFile,
          design2File: null,
          fxFile: state.card.fxFile
        });
        const fn = `${state.card.jobCode}-CARD-${suffix}-${est.sheet.id}-${est.d1Ups}UPS.pdf`;
        downloadBlob(blob, fn);
        showToast(`Downloaded ${fn} · QC: ${qcMode}`);
      } catch (err) {
        showToast(err.message);
      }
    }
    function dlCardSvg(mode, suffix, isBack = false) {
      const est = state._cardEst;
      if (!est) return;
      const art = isBack ? state.card.backFile : state.card.designFile;
      const svg = buildCardSheetSvg(est, {
        mode,
        jobCode: state.card.jobCode,
        art1DataUrl: art ? art.previewDataUrl : null,
        art2DataUrl: null,
        fxDataUrl: state.card.fxFile ? state.card.fxFile.previewDataUrl : null
      });
      const fn = `${state.card.jobCode}-CARD-${suffix}-${est.sheet.id}-${est.d1Ups}UPS.svg`;
      downloadText(svg, fn);
      showToast(`Downloaded ${fn}`);
    }
    document.getElementById('vc-dl-print-pdf').addEventListener('click', () => dlCardPdf('print', 'FRONT', false));
    document.getElementById('vc-dl-print-svg').addEventListener('click', () => dlCardSvg('print', 'FRONT', false));
    document.getElementById('vc-dl-back-pdf').addEventListener('click', () => dlCardPdf('print', 'BACK', true));
    document.getElementById('vc-dl-back-svg').addEventListener('click', () => dlCardSvg('print', 'BACK', true));
    document.getElementById('vc-dl-die-pdf').addEventListener('click', () => dlCardPdf('dieline', 'DIELINE', false));
    document.getElementById('vc-dl-die-svg').addEventListener('click', () => dlCardSvg('dieline', 'DIELINE', false));
    document.getElementById('vc-dl-fx-pdf').addEventListener('click', () => dlCardPdf('foil_uv', 'FOILUV', false));
    document.getElementById('vc-dl-fx-svg').addEventListener('click', () => dlCardSvg('foil_uv', 'FOILUV', false));
  }

  function renderCard() {
    const c = state.card;
    const isBoth = c.sides === 2;
    if (!isBoth && c.canvasMode === 'back_preview') {
      c.canvasMode = 'preview';
    }
    const est = computeCardEstimate({
      cardW: c.cardW,
      cardH: c.cardH,
      sheetId: c.sheetId,
      sheetsQty: c.sheetsQty,
      sides: c.sides,
      stockId: c.stockId,
      lamination: c.lamination,
      spotUv: c.spotUv,
      foil: c.foil,
      emboss: c.emboss,
      cornerStyle: c.cornerStyle,
      marginMm: 8,
      gapMm: c.gapMm,
      allowRotate: c.allowRotate,
      secondDesign: null
    });
    state._cardEst = est;

    // Toggle Back Side UI based on Single vs Both Sides
    document.getElementById('vc-back-card').style.display = isBoth ? 'block' : 'none';
    document.getElementById('vc-tab-back').style.display = isBoth ? 'inline-block' : 'none';
    document.getElementById('vc-back-dl-row').style.display = isBoth ? 'grid' : 'none';
    document.getElementById('vc-fn-back-row').style.display = isBoth ? 'block' : 'none';

    document.getElementById('vc-job-code').textContent = c.jobCode;
    document.querySelectorAll('#vc-qty-pills .pill-btn').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.qty) === Number(c.sheetsQty));
    });
    document.querySelectorAll('#vc-canvas-tabs button').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === c.canvasMode);
    });

    const meta = document.getElementById('vc-file-meta');
    if (c.designFile) {
      meta.style.display = 'flex';
      document.getElementById('vc-file-type').textContent = c.designFile.type;
      document.getElementById('vc-file-name').textContent = c.designFile.name;
      document.getElementById('vc-file-dim').textContent = `${c.designFile.widthMm} × ${c.designFile.heightMm} mm`;
    } else {
      meta.style.display = 'none';
    }

    const backMeta = document.getElementById('vc-back-meta');
    if (c.backFile) {
      backMeta.style.display = 'flex';
      document.getElementById('vc-back-type').textContent = c.backFile.type;
      document.getElementById('vc-back-name').textContent = c.backFile.name;
      document.getElementById('vc-back-dim').textContent = `${c.backFile.widthMm} × ${c.backFile.heightMm} mm`;
    } else {
      backMeta.style.display = 'none';
    }

    const fxMeta = document.getElementById('vc-fx-meta');
    if (c.fxFile) {
      fxMeta.style.display = 'flex';
      document.getElementById('vc-fx-type').textContent = c.fxFile.type;
      document.getElementById('vc-fx-name').textContent = c.fxFile.name;
      document.getElementById('vc-fx-dim').textContent = `${c.fxFile.widthMm} × ${c.fxFile.heightMm} mm`;
    } else {
      fxMeta.style.display = 'none';
    }

    const isBackView = c.canvasMode === 'back_preview';
    const renderMode = isBackView ? 'preview' : c.canvasMode;
    const activeArt = isBackView ? c.backFile : c.designFile;
    const svg = buildCardSheetSvg(est, {
      mode: renderMode,
      jobCode: c.jobCode,
      art1DataUrl: activeArt ? activeArt.previewDataUrl : null,
      art2DataUrl: null,
      fxDataUrl: c.fxFile ? c.fxFile.previewDataUrl : null
    });
    document.getElementById('vc-canvas-stage').innerHTML = svg;

    document.getElementById('vc-m-ups').textContent = `${est.d1Ups} UPS`;
    document.getElementById('vc-m-mode').textContent = est.corner.name;
    document.getElementById('vc-m-util').textContent = `${est.layout.utilizationPct.toFixed(1)}%`;
    document.getElementById('vc-m-waste').textContent = `Waste: ${est.layout.wastePct.toFixed(1)}%`;
    document.getElementById('vc-m-sheet').textContent = est.sheet.id.replace('x', '×') + '"';
    document.getElementById('vc-m-press').textContent = `${est.sheet.type} · ${isBoth ? 'Both Sides' : 'Single Side'}`;
    document.getElementById('vc-m-percard').textContent = fmtINR(est.perCardIncGst, 2);

    document.getElementById('vc-q-pcs').textContent = fmtInt(est.totalPcs);
    document.getElementById('vc-q-per').textContent = fmtINR(est.perCardIncGst, 2);
    document.getElementById('vc-q-per-ex').textContent = `${fmtINR(est.perCardExGst, 2)} ex. GST`;
    document.getElementById('vc-q-sheets').textContent = `${fmtInt(est.qty)} × ₹${est.ratePerSheet.toFixed(2)}`;
    document.getElementById('vc-q-setup').textContent = fmtINR(est.setupCost);
    document.getElementById('vc-q-base').textContent = fmtINR(est.baseTotal);
    document.getElementById('vc-q-gst').textContent = fmtINR(est.gstAmount);
    document.getElementById('vc-q-total').textContent = fmtINR(est.grandTotal);

    document.getElementById('vc-fn-print').textContent = `${c.jobCode}-CARD-FRONT-${est.sheet.id}-${est.d1Ups}UPS.pdf`;
    document.getElementById('vc-fn-back').textContent = `${c.jobCode}-CARD-BACK-${est.sheet.id}-${est.d1Ups}UPS.pdf`;
    document.getElementById('vc-fn-die').textContent = `${c.jobCode}-CARD-DIELINE-${est.sheet.id}-${est.d1Ups}UPS.pdf`;
    document.getElementById('vc-fn-fx').textContent = `${c.jobCode}-CARD-FOILUV-${est.sheet.id}-${est.d1Ups}UPS.pdf`;

    const waMsg = [
      `*Visiting Card Quote Request*`,
      `Job Code: ${c.jobCode}`,
      `Card Size: ${c.cardW}×${c.cardH} mm (${est.corner.name})`,
      `Stock: ${est.stock.name} | ${isBoth ? 'Both Sides (Front + Back)' : 'Single Side'}`,
      `Finish: Lam ${c.lamination} | UV: ${c.spotUv} | Foil: ${c.foil}${c.emboss ? ' | Emboss' : ''}`,
      `Sheet: ${est.sheet.name} | ${ns.formatQtySlug(est.qty, est.d1Ups, 0)}`,
      `Est. Total (incl. 18% GST): ${fmtINR(est.grandTotal)} (${fmtINR(est.perCardIncGst)}/card)`,
      `— Sri Om Prints`
    ].join('\n');
    document.getElementById('vc-wa-quote').href = waUrl(waMsg);
  }

  // ---------- PROMOTION POSTER STUDIO ----------
  function syncPosterStocks() {
    const p = state.poster;
    const list = p.printType === 'sticker' ? STICKER_STOCKS : NORMAL_STOCKS;
    const sel = document.getElementById('ps-stock');
    if (!sel) return;
    if (!list.some((s) => s.id === p.stockId)) {
      p.stockId = list[0].id;
    }
    sel.innerHTML = list.map((s) => `<option value="${s.id}" ${s.id === p.stockId ? 'selected' : ''}>${s.name}</option>`).join('');
  }

  function renderPoster() {
    const p = state.poster;
    syncPosterStocks();
    const est = computePosterEstimate({
      printType: p.printType,
      posterW: p.posterW,
      posterH: p.posterH,
      sheetId: p.sheetId,
      sheetsQty: p.sheetsQty,
      stockId: p.stockId,
      lamination: p.lamination,
      cutType: p.cutType,
      eyelets: p.eyelets,
      spotUv: p.spotUv,
      marginMm: 8,
      gapMm: p.gapMm,
      allowRotate: p.allowRotate,
      shape: p.shape,
      secondDesign: p.secondDesign.enabled ? p.secondDesign : null
    });
    state._posterEst = est;

    document.getElementById('ps-job-code').textContent = p.jobCode;
    document.querySelectorAll('#ps-type-pills .pill-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.val === p.printType);
    });
    document.getElementById('ps-cut-group').style.display = p.printType === 'sticker' ? 'block' : 'none';
    document.querySelectorAll('#ps-cut-pills .pill-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.val === p.cutType);
    });
    document.querySelectorAll('#ps-qty-pills .pill-btn').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.qty) === Number(p.sheetsQty));
    });
    document.querySelectorAll('#ps-canvas-tabs button').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === p.canvasMode);
    });

    const meta = document.getElementById('ps-file-meta');
    if (p.designFile) {
      meta.style.display = 'flex';
      document.getElementById('ps-file-type').textContent = p.designFile.type;
      document.getElementById('ps-file-name').textContent = p.designFile.name;
      document.getElementById('ps-file-dim').textContent = `${p.designFile.widthMm} × ${p.designFile.heightMm} mm`;
    } else {
      meta.style.display = 'none';
    }

    document.getElementById('ps-d2-body').style.display = p.secondDesign.enabled ? 'block' : 'none';
    document.getElementById('ps-d2-file-name').textContent = p.secondDesign.file ? p.secondDesign.file.name : 'No file uploaded';
    document.getElementById('ps-d2-summary').textContent = `${est.d2Ups} ups added · ${est.layout.savedAreaPct.toFixed(1)}% saved`;

    const svg = buildPosterSheetSvg(est, {
      mode: p.canvasMode,
      jobCode: p.jobCode,
      art1DataUrl: p.designFile ? p.designFile.previewDataUrl : null,
      art2DataUrl: p.secondDesign.file ? p.secondDesign.file.previewDataUrl : null
    });
    document.getElementById('ps-canvas-stage').innerHTML = svg;

    document.getElementById('ps-m-ups').textContent = est.d2Ups > 0 ? `D1:${est.d1Ups} + Dx2:${est.d2Ups}` : `${est.d1Ups} UPS`;
    document.getElementById('ps-m-mode').textContent = p.printType === 'sticker' ? `Sticker · ${p.cutType}` : 'Normal Poster';
    document.getElementById('ps-m-util').textContent = `${est.layout.utilizationPct.toFixed(1)}%`;
    document.getElementById('ps-m-waste').textContent = est.d2Ups > 0 ? `Saved ${est.layout.savedAreaPct.toFixed(1)}%` : `Waste: ${est.layout.wastePct.toFixed(1)}%`;
    document.getElementById('ps-m-sheet').textContent = est.sheet.id.replace('x', '×') + '"';
    document.getElementById('ps-m-press').textContent = est.sheet.type;
    document.getElementById('ps-m-per').textContent = fmtINR(est.perPosterIncGst, 2);

    document.getElementById('ps-q-pcs').textContent = est.d2Ups > 0 ? `${fmtInt(est.totalPcs)} (${fmtInt(est.d1Pcs)}+${fmtInt(est.d2Pcs)})` : fmtInt(est.totalPcs);
    document.getElementById('ps-q-per').textContent = fmtINR(est.perPosterIncGst, 2);
    document.getElementById('ps-q-per-ex').textContent = `${fmtINR(est.perPosterExGst, 2)} ex. GST`;
    document.getElementById('ps-q-sheets').textContent = `${fmtInt(est.qty)} × ₹${est.ratePerSheet.toFixed(2)}`;
    document.getElementById('ps-q-base').textContent = fmtINR(est.baseTotal);
    document.getElementById('ps-q-gst').textContent = fmtINR(est.gstAmount);
    document.getElementById('ps-q-total').textContent = fmtINR(est.grandTotal);

    const tag = est.d2Ups > 0 ? `-D1_${est.d1Ups}_Dx2_${est.d2Ups}` : `-${est.d1Ups}UPS`;
    document.getElementById('ps-fn-print').textContent = `${p.jobCode}-POSTER-PRINT-${est.sheet.id}${tag}.pdf`;
    document.getElementById('ps-fn-die').textContent = `${p.jobCode}-POSTER-DIELINE-${est.sheet.id}${tag}.pdf`;

    const waMsg = [
      `*Promotion Poster Quote Request*`,
      `Job Code: ${p.jobCode}`,
      `Type: ${p.printType === 'sticker' ? `Sticker Print (${p.cutType})` : 'Normal Print'}`,
      `Size: ${p.posterW}×${p.posterH} mm | Stock: ${est.stock.name}`,
      `Finish: Lam ${p.lamination}${p.spotUv ? ' | UV' : ''}${p.eyelets ? ' | Eyelets' : ''}`,
      `Sheet: ${est.sheet.name} | ${ns.formatQtySlug(est.qty, est.d1Ups, est.d2Ups)}`,
      `Est. Total (incl. 18% GST): ${fmtINR(est.grandTotal)} (${fmtINR(est.perPosterIncGst)}/poster)`,
      `— Sri Om Prints`
    ].join('\n');
    document.getElementById('ps-wa-quote').href = waUrl(waMsg);
  }

  function bindPosterEvents() {
    document.getElementById('ps-copy-code').addEventListener('click', () => copyText(state.poster.jobCode, 'Poster job code copied!'));
    document.getElementById('ps-regen-code').addEventListener('click', () => { state.poster.jobCode = generateJobCode('SPOS'); renderPoster(); showToast('New poster job code generated!'); });
    document.getElementById('ps-file-input').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        showToast(`Reading ${file.name}...`);
        const parsed = await parseDesignFile(file);
        state.poster.designFile = parsed;
        state.poster.posterW = Math.max(40, Math.round(parsed.widthMm));
        state.poster.posterH = Math.max(40, Math.round(parsed.heightMm));
        document.getElementById('ps-w').value = state.poster.posterW;
        document.getElementById('ps-h').value = state.poster.posterH;
        document.getElementById('ps-size-preset').value = 'custom';
        renderPoster();
        showToast(`Loaded poster: ${parsed.widthMm}×${parsed.heightMm} mm`);
      } catch (err) {
        showToast(err.message);
      }
    });
    document.getElementById('ps-load-sample').addEventListener('click', () => {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="297mm" height="420mm" viewBox="0 0 297 420">
        <defs><linearGradient id="pg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#065f46"/><stop offset="100%" stop-color="#0284c7"/></linearGradient></defs>
        <rect width="297" height="420" fill="url(#pg)"/>
        <rect x="14" y="14" width="269" height="392" rx="8" fill="none" stroke="#fde047" stroke-width="2.5"/>
        <text x="148.5" y="108" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="22" font-weight="800" fill="#fde047">GRAND PROMOTION</text>
        <text x="148.5" y="158" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="40" font-weight="800" fill="#ffffff">UP TO 50% OFF</text>
        <text x="148.5" y="218" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="14" font-weight="600" fill="#e0f2fe">Custom Labels · Duplex Boxes · Visiting Cards · Posters</text>
        <rect x="44" y="275" width="209" height="44" rx="22" fill="#fde047"/>
        <text x="148.5" y="304" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="16" font-weight="700" fill="#0f172a">+91 98818 00000</text>
        <text x="148.5" y="365" text-anchor="middle" font-family="Plus Jakarta Sans, sans-serif" font-size="12" fill="#ffffff">Sri Om Prints · By Myloggo Graphics</text>
      </svg>`;
      state.poster.designFile = {
        name: 'sri-om-sample-poster-cmyk.svg', ext: 'svg', type: 'SVG', widthMm: 297, heightMm: 420,
        colorMode: 'CMYK Vector', cmykDetected: true,
        previewDataUrl: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg),
        svgText: svg, pdfBytes: null
      };
      state.poster.posterW = 297; state.poster.posterH = 420;
      document.getElementById('ps-w').value = 297; document.getElementById('ps-h').value = 420;
      document.getElementById('ps-size-preset').value = 'a3';
      renderPoster();
      showToast('Sample A3 promotion poster loaded');
    });

    document.querySelectorAll('#ps-type-pills .pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => { state.poster.printType = btn.dataset.val; renderPoster(); });
    });
    document.querySelectorAll('#ps-cut-pills .pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => { state.poster.cutType = btn.dataset.val; renderPoster(); });
    });
    document.getElementById('ps-size-preset').addEventListener('change', (e) => {
      const p = POSTER_SIZES.find((x) => x.id === e.target.value);
      if (p && p.id !== 'custom') {
        state.poster.posterW = Math.round(p.w); state.poster.posterH = Math.round(p.h);
        document.getElementById('ps-w').value = state.poster.posterW;
        document.getElementById('ps-h').value = state.poster.posterH;
      }
      renderPoster();
    });
    document.getElementById('ps-w').addEventListener('input', (e) => { state.poster.posterW = Math.max(40, Number(e.target.value) || 40); document.getElementById('ps-size-preset').value = 'custom'; renderPoster(); });
    document.getElementById('ps-h').addEventListener('input', (e) => { state.poster.posterH = Math.max(40, Number(e.target.value) || 40); document.getElementById('ps-size-preset').value = 'custom'; renderPoster(); });
    document.querySelectorAll('#ps-qty-pills .pill-btn').forEach((btn) => {
      btn.addEventListener('click', () => { state.poster.sheetsQty = Number(btn.dataset.qty); document.getElementById('ps-qty-input').value = state.poster.sheetsQty; renderPoster(); });
    });
    document.getElementById('ps-qty-input').addEventListener('input', (e) => { state.poster.sheetsQty = Math.max(1, Number(e.target.value) || 1); renderPoster(); });
    document.getElementById('ps-sheet').addEventListener('change', (e) => { state.poster.sheetId = e.target.value; renderPoster(); });
    document.getElementById('ps-stock').addEventListener('change', (e) => { state.poster.stockId = e.target.value; renderPoster(); });
    document.getElementById('ps-lam').addEventListener('change', (e) => { state.poster.lamination = e.target.value; renderPoster(); });
    document.getElementById('ps-shape').addEventListener('change', (e) => { state.poster.shape = e.target.value; renderPoster(); });
    document.getElementById('ps-uv').addEventListener('change', (e) => { state.poster.spotUv = e.target.checked; renderPoster(); });
    document.getElementById('ps-eyelets').addEventListener('change', (e) => { state.poster.eyelets = e.target.checked; renderPoster(); });
    document.getElementById('ps-edge-touch').addEventListener('change', (e) => { state.poster.gapMm = e.target.checked ? 0 : 2; renderPoster(); });
    document.getElementById('ps-rotate').addEventListener('change', (e) => { state.poster.allowRotate = e.target.checked; renderPoster(); });
    document.querySelectorAll('#ps-canvas-tabs button').forEach((btn) => {
      btn.addEventListener('click', () => { state.poster.canvasMode = btn.dataset.mode; renderPoster(); });
    });

    // Dx2 controls for Poster Studio
    document.getElementById('ps-d2-enable').addEventListener('change', (e) => { state.poster.secondDesign.enabled = e.target.checked; renderPoster(); });
    document.getElementById('ps-d2-w').addEventListener('input', (e) => { state.poster.secondDesign.w = Math.max(20, Number(e.target.value) || 20); renderPoster(); });
    document.getElementById('ps-d2-h').addEventListener('input', (e) => { state.poster.secondDesign.h = Math.max(20, Number(e.target.value) || 20); renderPoster(); });
    document.getElementById('ps-d2-file').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const parsed = await parseDesignFile(file);
        state.poster.secondDesign.file = parsed;
        state.poster.secondDesign.w = Math.max(20, Math.round(parsed.widthMm));
        state.poster.secondDesign.h = Math.max(20, Math.round(parsed.heightMm));
        document.getElementById('ps-d2-w').value = state.poster.secondDesign.w;
        document.getElementById('ps-d2-h').value = state.poster.secondDesign.h;
        renderPoster();
        showToast(`Poster Dx2 loaded: ${parsed.widthMm}×${parsed.heightMm} mm`);
      } catch (err) {
        showToast(err.message);
      }
    });
    document.getElementById('ps-d2-clear').addEventListener('click', () => { state.poster.secondDesign.file = null; renderPoster(); });

    async function dlPosterPdf(mode, suffix) {
      const est = state._posterEst;
      if (!est) return;
      try {
        showToast(`Generating poster ${suffix} PDF...`);
        const { blob, qcMode } = await exportPosterPdf(est, {
          mode,
          jobCode: state.poster.jobCode,
          design1File: state.poster.designFile,
          design2File: state.poster.secondDesign.enabled ? state.poster.secondDesign.file : null
        });
        const tag = est.d2Ups > 0 ? `-D1_${est.d1Ups}_Dx2_${est.d2Ups}` : `-${est.d1Ups}UPS`;
        const fn = `${state.poster.jobCode}-POSTER-${suffix}-${est.sheet.id}${tag}.pdf`;
        downloadBlob(blob, fn);
        showToast(`Downloaded ${fn} · QC: ${qcMode}`);
      } catch (err) {
        showToast(err.message);
      }
    }
    function dlPosterSvg(mode, suffix) {
      const est = state._posterEst;
      if (!est) return;
      const svg = buildPosterSheetSvg(est, {
        mode,
        jobCode: state.poster.jobCode,
        art1DataUrl: state.poster.designFile ? state.poster.designFile.previewDataUrl : null,
        art2DataUrl: state.poster.secondDesign.file ? state.poster.secondDesign.file.previewDataUrl : null
      });
      const tag = est.d2Ups > 0 ? `-D1_${est.d1Ups}_Dx2_${est.d2Ups}` : `-${est.d1Ups}UPS`;
      const fn = `${state.poster.jobCode}-POSTER-${suffix}-${est.sheet.id}${tag}.svg`;
      downloadText(svg, fn);
      showToast(`Downloaded ${fn}`);
    }
    document.getElementById('ps-dl-print-pdf').addEventListener('click', () => dlPosterPdf('print', 'PRINT'));
    document.getElementById('ps-dl-print-svg').addEventListener('click', () => dlPosterSvg('print', 'PRINT'));
    document.getElementById('ps-dl-die-pdf').addEventListener('click', () => dlPosterPdf('dieline', 'DIELINE'));
    document.getElementById('ps-dl-die-svg').addEventListener('click', () => dlPosterSvg('dieline', 'DIELINE'));
  }

  // ---------- DAILY ACCESS KEY GATE (DDMMYYYY, auto-resets daily) ----------
  const ACCESS_STORAGE_KEY = 'sriom_access_date_key';
  function getTodayAccessKey() {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = String(now.getFullYear());
    return `${dd}${mm}${yyyy}`;
  }
  function checkAccessGate() {
    const gate = document.getElementById('access-gate');
    if (!gate) return;
    const saved = localStorage.getItem(ACCESS_STORAGE_KEY);
    if (saved === getTodayAccessKey()) {
      gate.classList.add('hidden');
    } else {
      localStorage.removeItem(ACCESS_STORAGE_KEY);
      gate.classList.remove('hidden');
      const inp = document.getElementById('access-key-input');
      if (inp) setTimeout(() => inp.focus(), 50);
    }
  }
  function bindAccessGate() {
    const form = document.getElementById('access-form');
    const inp = document.getElementById('access-key-input');
    const err = document.getElementById('access-error');
    const lockBtn = document.getElementById('btn-lock-app');
    if (!form) return;

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const entered = (inp.value || '').trim();
      if (entered === getTodayAccessKey()) {
        localStorage.setItem(ACCESS_STORAGE_KEY, entered);
        err.textContent = '';
        inp.value = '';
        checkAccessGate();
        showToast('Access granted for today!');
      } else {
        err.textContent = 'Invalid access key. Please enter today\'s valid key.';
        inp.select();
      }
    });

    if (lockBtn) {
      lockBtn.addEventListener('click', () => {
        localStorage.removeItem(ACCESS_STORAGE_KEY);
        checkAccessGate();
        showToast('Studio locked.');
      });
    }

    // Auto-reset at midnight even if the tab stays open
    setInterval(checkAccessGate, 60000);
    checkAccessGate();
  }

  document.addEventListener('DOMContentLoaded', () => {
    // Configure pdf.js worker if available
    if (window.pdfjsLib) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
    }
    bindAccessGate();
    bindEvents();
    bindPosterEvents();
    renderSticker();
    renderBox();
    renderCard();
    renderPoster();
  });
})(window.SriOm);
