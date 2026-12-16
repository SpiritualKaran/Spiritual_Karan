/* Sri Om Packaging Print Solutions - Universal Multi-Design Gang Sheet UI Controller */
(function (ns) {
  const {
    fmtInt, generateJobCode, showToast, copyText, downloadText, downloadBlob,
    parseDesignFile, computeGangLayout, buildGangSvg, exportGangPdf, GANG_PALETTE,
    inToMm
  } = ns;

  const STUDIO_PRESETS = {
    sticker: {
      label: 'Sticker Label Studio',
      prefix: 'SMUL',
      duplex: false,
      defaultW: 70, defaultH: 50,
      sheets: [
        { id: '13x19', name: '13" × 19" Digital', widthMm: inToMm(13), heightMm: inToMm(19) },
        { id: '15x20', name: '15" × 20" Offset', widthMm: inToMm(15), heightMm: inToMm(20) }
      ]
    },
    box: {
      label: 'Box Studio',
      prefix: 'BMUL',
      duplex: false,
      defaultW: 160, defaultH: 120,
      sheets: [
        { id: '13x19', name: '13" × 19" Digital', widthMm: inToMm(13), heightMm: inToMm(19) },
        { id: '18x25', name: '18" × 25" Half Crown', widthMm: inToMm(18), heightMm: inToMm(25) },
        { id: '20x30', name: '20" × 30" Crown', widthMm: inToMm(20), heightMm: inToMm(30) },
        { id: '23x36', name: '23" × 36" Full / Demy', widthMm: inToMm(23), heightMm: inToMm(36) },
        { id: '25x36', name: '25" × 36" Double Crown', widthMm: inToMm(25), heightMm: inToMm(36) }
      ]
    },
    card: {
      label: 'Visiting Card Studio',
      prefix: 'VMUL',
      duplex: true,
      defaultW: 90, defaultH: 54,
      sheets: [
        { id: '13x19', name: '13" × 19" Digital', widthMm: inToMm(13), heightMm: inToMm(19) },
        { id: '15x20', name: '15" × 20" Offset', widthMm: inToMm(15), heightMm: inToMm(20) },
        { id: '18x25', name: '18" × 25" Half Crown', widthMm: inToMm(18), heightMm: inToMm(25) },
        { id: '20x30', name: '20" × 30" Crown', widthMm: inToMm(20), heightMm: inToMm(30) }
      ]
    },
    poster: {
      label: 'Poster Studio',
      prefix: 'PMUL',
      duplex: false,
      defaultW: 210, defaultH: 297,
      sheets: [
        { id: '13x19', name: '13" × 19" Digital', widthMm: inToMm(13), heightMm: inToMm(19) },
        { id: '18x25', name: '18" × 25" Half Crown', widthMm: inToMm(18), heightMm: inToMm(25) },
        { id: '20x30', name: '20" × 30" Crown', widthMm: inToMm(20), heightMm: inToMm(30) },
        { id: '23x36', name: '23" × 36" Full / Demy', widthMm: inToMm(23), heightMm: inToMm(36) },
        { id: '25x36', name: '25" × 36" Double Crown', widthMm: inToMm(25), heightMm: inToMm(36) },
        { id: '36x48', name: '36" × 48" Large Plotter', widthMm: inToMm(36), heightMm: inToMm(48) }
      ]
    }
  };

  let nextId = 1;
  const gState = {
    studio: 'sticker',
    jobCode: generateJobCode('SMUL'),
    sheetId: '13x19',
    sheetsQty: 100,
    marginMm: 8,
    gapMm: 0,
    allowRotate: true,
    canvasMode: 'preview', // 'preview' | 'back_preview' | 'print' | 'dieline'
    designs: [
      { id: nextId++, name: 'Design 1', w: 90, h: 54, ups: 4, frontFile: null, backFile: null },
      { id: nextId++, name: 'Design 2', w: 70, h: 50, ups: 4, frontFile: null, backFile: null }
    ]
  };

  function getPreset() {
    return STUDIO_PRESETS[gState.studio] || STUDIO_PRESETS.sticker;
  }

  function syncSheetOptions() {
    const preset = getPreset();
    const sel = document.getElementById('gang-sheet');
    if (!sel) return;
    if (!preset.sheets.some((s) => s.id === gState.sheetId)) {
      gState.sheetId = preset.sheets[0].id;
    }
    sel.innerHTML = preset.sheets.map((s) => `<option value="${s.id}" ${s.id === gState.sheetId ? 'selected' : ''}>${s.name}</option>`).join('');
  }

  function getActiveSheet() {
    const preset = getPreset();
    return preset.sheets.find((s) => s.id === gState.sheetId) || preset.sheets[0];
  }

  function renderDesignList(layout) {
    const preset = getPreset();
    const wrap = document.getElementById('gang-design-list');
    if (!wrap) return;
    wrap.innerHTML = gState.designs.map((d, idx) => {
      const col = GANG_PALETTE[idx % GANG_PALETTE.length];
      const st = layout.perDesignStats[idx] || { placedUps: 0, unplacedUps: 0 };
      const frontName = d.frontFile ? d.frontFile.name : 'No file';
      const backName = d.backFile ? d.backFile.name : 'No back file';
      const tpq = gState.sheetsQty * st.placedUps;
      return `
        <div class="gang-item" data-id="${d.id}">
          <div class="gang-item-head">
            <span class="gang-badge" style="background:${col.bg};color:${col.text};border:1px solid ${col.stroke};">D${idx + 1}</span>
            <span style="font-size:0.74rem;font-family:var(--font-mono);color:${st.unplacedUps > 0 ? '#b45309' : '#059669'};font-weight:700;">
              ${st.placedUps}/${d.ups} ups · TPQ ${fmtInt(tpq)}
            </span>
            <button type="button" class="icon-btn gang-remove" data-id="${d.id}" title="Remove Design">×</button>
          </div>
          <div class="gang-fields">
            <div class="input-unit"><input class="input gang-w" data-id="${d.id}" type="number" min="5" max="1200" step="0.5" value="${d.w}" /><span>W mm</span></div>
            <div class="input-unit"><input class="input gang-h" data-id="${d.id}" type="number" min="5" max="1500" step="0.5" value="${d.h}" /><span>H mm</span></div>
            <div class="input-unit"><input class="input gang-ups" data-id="${d.id}" type="number" min="1" max="500" step="1" value="${d.ups}" /><span>UPS</span></div>
          </div>
          <div class="gang-file-row">
            <label class="btn btn-outline btn-sm" style="cursor:pointer;padding:4px 9px;font-size:0.73rem;">
              ${preset.duplex ? 'Front File' : 'Upload File'}
              <input class="gang-front-file" data-id="${d.id}" type="file" accept=".pdf,.svg,.png,.jpg,.jpeg,application/pdf,image/svg+xml" hidden />
            </label>
            <span style="font-size:0.72rem;color:var(--muted);max-width:160px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${frontName}</span>
            ${preset.duplex ? `
              <label class="btn btn-outline btn-sm" style="cursor:pointer;padding:4px 9px;font-size:0.73rem;border-color:#0f766e;color:#0f766e;">
                Back File
                <input class="gang-back-file" data-id="${d.id}" type="file" accept=".pdf,.svg,.png,.jpg,.jpeg,application/pdf,image/svg+xml" hidden />
              </label>
              <span style="font-size:0.72rem;color:var(--muted);max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${backName}</span>
            ` : ''}
          </div>
        </div>`;
    }).join('');

    // Wire row listeners
    wrap.querySelectorAll('.gang-remove').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (gState.designs.length <= 1) {
          showToast('Keep at least 1 design in the gang sheet.');
          return;
        }
        const id = Number(btn.dataset.id);
        gState.designs = gState.designs.filter((d) => d.id !== id);
        renderGang();
      });
    });
    wrap.querySelectorAll('.gang-w').forEach((inp) => {
      inp.addEventListener('input', () => {
        const d = gState.designs.find((x) => x.id === Number(inp.dataset.id));
        if (d) { d.w = Math.max(5, Number(inp.value) || 5); renderGang(false); }
      });
    });
    wrap.querySelectorAll('.gang-h').forEach((inp) => {
      inp.addEventListener('input', () => {
        const d = gState.designs.find((x) => x.id === Number(inp.dataset.id));
        if (d) { d.h = Math.max(5, Number(inp.value) || 5); renderGang(false); }
      });
    });
    wrap.querySelectorAll('.gang-ups').forEach((inp) => {
      inp.addEventListener('input', () => {
        const d = gState.designs.find((x) => x.id === Number(inp.dataset.id));
        if (d) { d.ups = Math.max(1, Math.round(Number(inp.value) || 1)); renderGang(false); }
      });
    });
    wrap.querySelectorAll('.gang-front-file').forEach((inp) => {
      inp.addEventListener('change', async () => {
        const file = inp.files[0];
        if (!file) return;
        const d = gState.designs.find((x) => x.id === Number(inp.dataset.id));
        if (!d) return;
        try {
          const parsed = await parseDesignFile(file);
          d.frontFile = parsed;
          d.name = parsed.name;
          d.w = Math.max(5, Math.round(parsed.widthMm * 10) / 10);
          d.h = Math.max(5, Math.round(parsed.heightMm * 10) / 10);
          renderGang();
          showToast(`Loaded ${file.name} (${d.w}×${d.h} mm)`);
        } catch (err) {
          showToast(err.message);
        }
      });
    });
    wrap.querySelectorAll('.gang-back-file').forEach((inp) => {
      inp.addEventListener('change', async () => {
        const file = inp.files[0];
        if (!file) return;
        const d = gState.designs.find((x) => x.id === Number(inp.dataset.id));
        if (!d) return;
        try {
          const parsed = await parseDesignFile(file);
          d.backFile = parsed;
          renderGang();
          showToast(`Back file paired: ${file.name}`);
        } catch (err) {
          showToast(err.message);
        }
      });
    });
  }

  function renderGang(rebuildList = true) {
    const preset = getPreset();
    syncSheetOptions();
    const sheet = getActiveSheet();

    const layout = computeGangLayout({
      sheet,
      designs: gState.designs,
      marginMm: gState.marginMm,
      gapMm: gState.gapMm,
      allowRotate: gState.allowRotate
    });
    ns._gangLayout = layout;

    if (!preset.duplex && gState.canvasMode === 'back_preview') {
      gState.canvasMode = 'preview';
    }

    document.getElementById('gang-job-code').textContent = gState.jobCode;
    document.getElementById('gang-studio-sel').value = gState.studio;
    document.getElementById('gang-tab-back').style.display = preset.duplex ? 'inline-block' : 'none';
    document.getElementById('gang-back-dl-row').style.display = preset.duplex ? 'grid' : 'none';
    document.getElementById('gang-duplex-note').style.display = preset.duplex ? 'block' : 'none';
    document.getElementById('gang-fn-back-row').style.display = preset.duplex ? 'block' : 'none';

    document.querySelectorAll('#gang-canvas-tabs button').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.mode === gState.canvasMode);
    });

    if (rebuildList) renderDesignList(layout);

    // Warning if some requested ups didn't fit
    const warn = document.getElementById('gang-warn');
    if (layout.totalUnplaced > 0) {
      warn.style.display = 'block';
      warn.textContent = `⚠ ${layout.totalUnplaced} requested UPS did not fit on ${sheet.name}. Choose a larger sheet or reduce per-design UPS.`;
    } else {
      warn.style.display = 'none';
    }

    // Canvas preview
    const svg = buildGangSvg(layout, {
      mode: gState.canvasMode,
      jobCode: gState.jobCode,
      studioLabel: preset.label.toUpperCase(),
      sheetsQty: gState.sheetsQty,
      isBack: gState.canvasMode === 'back_preview'
    });
    document.getElementById('gang-canvas-stage').innerHTML = svg;

    // Metrics
    document.getElementById('gang-m-designs').textContent = `${gState.designs.length} Designs`;
    document.getElementById('gang-m-ups').textContent = `${layout.totalPlaced}/${layout.totalRequested} UPS`;
    document.getElementById('gang-m-util').textContent = `${layout.utilizationPct.toFixed(1)}%`;
    document.getElementById('gang-m-waste').textContent = `Waste: ${layout.wastePct.toFixed(1)}%`;

    // Filenames
    const tag = `${sheet.id}-${layout.totalPlaced}UPS`;
    document.getElementById('gang-fn-front').textContent = `${gState.jobCode}-GANG-FRONT-${tag}.pdf`;
    document.getElementById('gang-fn-back').textContent = `${gState.jobCode}-GANG-BACK-MIRRORED-${tag}.pdf`;
    document.getElementById('gang-fn-die').textContent = `${gState.jobCode}-GANG-DIELINE-${tag}.pdf`;
  }

  function openGangForStudio(studio) {
    if (STUDIO_PRESETS[studio]) {
      gState.studio = studio;
      gState.jobCode = generateJobCode(STUDIO_PRESETS[studio].prefix);
      syncSheetOptions();
      const preset = getPreset();
      gState.designs = [
        { id: nextId++, name: 'Design 1', w: preset.defaultW, h: preset.defaultH, ups: studio === 'card' ? 10 : 4, frontFile: null, backFile: null },
        { id: nextId++, name: 'Design 2', w: Math.round(preset.defaultW * 0.75), h: Math.round(preset.defaultH * 0.75), ups: studio === 'card' ? 10 : 4, frontFile: null, backFile: null }
      ];
    }
    const navBtn = document.querySelector('.nav-tab[data-view="gang"]');
    if (navBtn) navBtn.click();
    renderGang();
  }

  ns.openGangForStudio = openGangForStudio;

  function bindGangEvents() {
    if (!document.getElementById('view-gang')) return;

    document.querySelectorAll('[data-open-gang]').forEach((btn) => {
      btn.addEventListener('click', () => openGangForStudio(btn.dataset.openGang));
    });

    document.getElementById('gang-studio-sel').addEventListener('change', (e) => {
      gState.studio = e.target.value;
      gState.jobCode = generateJobCode(getPreset().prefix);
      renderGang();
    });
    document.getElementById('gang-sheet').addEventListener('change', (e) => { gState.sheetId = e.target.value; renderGang(); });
    document.getElementById('gang-qty').addEventListener('input', (e) => { gState.sheetsQty = Math.max(1, Number(e.target.value) || 1); renderGang(); });
    document.getElementById('gang-margin').addEventListener('input', (e) => { gState.marginMm = Math.max(2, Number(e.target.value) || 2); renderGang(); });
    document.getElementById('gang-gap').addEventListener('input', (e) => { gState.gapMm = Math.max(0, Number(e.target.value) || 0); renderGang(); });
    document.getElementById('gang-edge-touch').addEventListener('change', (e) => {
      gState.gapMm = e.target.checked ? 0 : 2;
      document.getElementById('gang-gap').value = gState.gapMm;
      renderGang();
    });
    document.getElementById('gang-rotate').addEventListener('change', (e) => { gState.allowRotate = e.target.checked; renderGang(); });

    document.getElementById('gang-add-design').addEventListener('click', () => {
      const p = getPreset();
      gState.designs.push({
        id: nextId++,
        name: `Design ${gState.designs.length + 1}`,
        w: p.defaultW,
        h: p.defaultH,
        ups: gState.studio === 'card' ? 6 : 2,
        frontFile: null,
        backFile: null
      });
      renderGang();
    });

    document.getElementById('gang-copy-code').addEventListener('click', () => copyText(gState.jobCode, 'Gang job code copied!'));
    document.getElementById('gang-regen-code').addEventListener('click', () => { gState.jobCode = generateJobCode(getPreset().prefix); renderGang(); });

    document.querySelectorAll('#gang-canvas-tabs button').forEach((btn) => {
      btn.addEventListener('click', () => { gState.canvasMode = btn.dataset.mode; renderGang(false); });
    });

    async function dlPdf(mode, suffix, isBack = false) {
      const layout = ns._gangLayout;
      if (!layout) return;
      try {
        showToast(`Generating Multi-Design ${suffix} PDF...`);
        const { blob, qcMode } = await exportGangPdf(layout, {
          mode,
          jobCode: gState.jobCode,
          studioLabel: getPreset().label.toUpperCase(),
          sheetsQty: gState.sheetsQty,
          isBack
        });
        const fn = `${gState.jobCode}-GANG-${suffix}-${layout.sheet.id}-${layout.totalPlaced}UPS.pdf`;
        downloadBlob(blob, fn);
        showToast(`Downloaded ${fn} · QC: ${qcMode}`);
      } catch (err) {
        showToast(err.message);
      }
    }
    function dlSvg(mode, suffix, isBack = false) {
      const layout = ns._gangLayout;
      if (!layout) return;
      const svg = buildGangSvg(layout, {
        mode,
        jobCode: gState.jobCode,
        studioLabel: getPreset().label.toUpperCase(),
        sheetsQty: gState.sheetsQty,
        isBack
      });
      const fn = `${gState.jobCode}-GANG-${suffix}-${layout.sheet.id}-${layout.totalPlaced}UPS.svg`;
      downloadText(svg, fn);
      showToast(`Downloaded ${fn}`);
    }

    document.getElementById('gang-dl-front-pdf').addEventListener('click', () => dlPdf('print', 'FRONT', false));
    document.getElementById('gang-dl-front-svg').addEventListener('click', () => dlSvg('print', 'FRONT', false));
    document.getElementById('gang-dl-back-pdf').addEventListener('click', () => dlPdf('print', 'BACK-MIRRORED', true));
    document.getElementById('gang-dl-back-svg').addEventListener('click', () => dlSvg('back_preview', 'BACK-MIRRORED', true));
    document.getElementById('gang-dl-die-pdf').addEventListener('click', () => dlPdf('dieline', 'DIELINE', false));
    document.getElementById('gang-dl-die-svg').addEventListener('click', () => dlSvg('dieline', 'DIELINE', false));
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindGangEvents();
    renderGang();
  });
})(window.SriOm);
