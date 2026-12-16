/* Sri Om Packaging Print Solutions - Market-Researched Duplex & Gift Box Template Library */
window.SriOm = window.SriOm || {};

(function (ns) {
  const CUT = '#EC008C';     // Process Magenta (Cut)
  const FOLD = '#00AEEF';    // Process Cyan (Crease / Fold)
  const GLUE = '#94A3B8';    // Glue flap stroke
  const DIM = '#334155';     // Dimension text

  // Standard Indian commercial duplex & digital press sheets
  ns.BOX_SHEETS = [
    { id: '13x19', name: '13" × 19" Digital', type: 'Digital', widthIn: 13, heightIn: 19, widthMm: 330.2, heightMm: 482.6, printRatePerSheet: 18, plateCost: 0 },
    { id: '18x25', name: '18" × 25" Half Crown', type: 'Offset', widthIn: 18, heightIn: 25, widthMm: 457.2, heightMm: 635.0, printRatePerSheet: 2.2, plateCost: 1400 },
    { id: '20x30', name: '20" × 30" Crown', type: 'Offset', widthIn: 20, heightIn: 30, widthMm: 508.0, heightMm: 762.0, printRatePerSheet: 2.6, plateCost: 1600 },
    { id: '23x36', name: '23" × 36" Full / Demy', type: 'Offset', widthIn: 23, heightIn: 36, widthMm: 584.2, heightMm: 914.4, printRatePerSheet: 3.2, plateCost: 2000 },
    { id: '25x36', name: '25" × 36" Double Crown', type: 'Offset', widthIn: 25, heightIn: 36, widthMm: 635.0, heightMm: 914.4, printRatePerSheet: 3.5, plateCost: 2200 }
  ];

  // Helper to build a generic tuck-end carton SVG dieline (supports RTE, STE, Auto-Lock, Seal End, Snap Lock, Window)
  function renderTuckCarton(L, W, H, opts = {}) {
    const glue = opts.glue || 15;
    const tuck = Math.min(24, Math.max(14, W * 0.4));
    const dust = Math.min(W * 0.72, Math.max(15, W * 0.65));
    const topFlapH = W + tuck;
    const botFlapH = opts.bottomType === 'autolock'
      ? Math.max(W * 0.85, 22)
      : opts.bottomType === 'seal'
        ? W * 0.65
        : W + tuck;
    const headerH = opts.gable ? Math.max(38, W * 0.7) : topFlapH;

    const totalW = glue + L + W + L + W;
    const totalH = headerH + H + botFlapH;
    const pad = 18;
    const x0 = pad;
    const yTop = pad + headerH;
    const yBot = yTop + H;

    const pGlue = x0;
    const p1 = pGlue + glue;       // Front Left (L)
    const p2 = p1 + L;             // Side Right (W)
    const p3 = p2 + W;             // Back (L)
    const p4 = p3 + L;             // Side Left (W)
    const pEnd = p4 + W;

    const lines = [];
    const shapes = [];

    // Body panels (with optional tiled artwork across Front, Back & both Side panels)
    shapes.push(`<rect x="${p1}" y="${yTop}" width="${L}" height="${H}" fill="${opts.frontTint || '#fdf2f8'}" fill-opacity="0.22" stroke="none"/>`);
    if (opts.artDataUrl && opts.artMode === 'tile') {
      shapes.push(`<image href="${opts.artDataUrl}" xlink:href="${opts.artDataUrl}" x="${p1}" y="${yTop}" width="${L}" height="${H}" preserveAspectRatio="xMidYMid meet" opacity="0.92"/>`);
      shapes.push(`<image href="${opts.artDataUrl}" xlink:href="${opts.artDataUrl}" x="${p2}" y="${yTop}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice" opacity="0.92"/>`);
      shapes.push(`<image href="${opts.artDataUrl}" xlink:href="${opts.artDataUrl}" x="${p3}" y="${yTop}" width="${L}" height="${H}" preserveAspectRatio="xMidYMid meet" opacity="0.92"/>`);
      shapes.push(`<image href="${opts.artDataUrl}" xlink:href="${opts.artDataUrl}" x="${p4}" y="${yTop}" width="${W}" height="${H}" preserveAspectRatio="xMidYMid slice" opacity="0.92"/>`);
    }

    // Glue flap (left side, hatched)
    shapes.push(`<polygon points="${pGlue},${yTop + 8} ${p1},${yTop} ${p1},${yBot} ${pGlue},${yBot - 8}" fill="url(#glueHatch)" stroke="${CUT}" stroke-width="1"/>`);

    // Outer body cut & vertical creases
    lines.push(`<line x1="${p1}" y1="${yTop}" x2="${p1}" y2="${yBot}" stroke="${FOLD}" stroke-width="1" stroke-dasharray="4 3"/>`);
    lines.push(`<line x1="${p2}" y1="${yTop}" x2="${p2}" y2="${yBot}" stroke="${FOLD}" stroke-width="1" stroke-dasharray="4 3"/>`);
    lines.push(`<line x1="${p3}" y1="${yTop}" x2="${p3}" y2="${yBot}" stroke="${FOLD}" stroke-width="1" stroke-dasharray="4 3"/>`);
    lines.push(`<line x1="${p4}" y1="${yTop}" x2="${p4}" y2="${yBot}" stroke="${FOLD}" stroke-width="1" stroke-dasharray="4 3"/>`);
    lines.push(`<line x1="${pEnd}" y1="${yTop}" x2="${pEnd}" y2="${yBot}" stroke="${CUT}" stroke-width="1.2"/>`);

    // Top construction
    if (opts.gable) {
      // Peaked gable roof + integrated handle cutouts
      const roof = headerH * 0.55;
      const handleH = headerH * 0.45;
      const gPanels = [
        [p1, L, true],
        [p2, W, false],
        [p3, L, true],
        [p4, W, false]
      ];
      gPanels.forEach(([px, pw, hasHandle]) => {
        lines.push(`<line x1="${px}" y1="${yTop}" x2="${px + pw}" y2="${yTop}" stroke="${FOLD}" stroke-width="1" stroke-dasharray="4 3"/>`);
        if (hasHandle) {
          shapes.push(`<path d="M ${px},${yTop} L ${px},${yTop - headerH} L ${px + pw},${yTop - headerH} L ${px + pw},${yTop}" fill="#fff" stroke="${CUT}" stroke-width="1.1"/>`);
          lines.push(`<line x1="${px}" y1="${yTop - roof}" x2="${px + pw}" y2="${yTop - roof}" stroke="${FOLD}" stroke-width="0.9" stroke-dasharray="3 2"/>`);
          const hw = pw * 0.42;
          const hx = px + (pw - hw) / 2;
          const hy = yTop - headerH + handleH * 0.25;
          shapes.push(`<rect x="${hx}" y="${hy}" width="${hw}" height="${handleH * 0.5}" rx="5" fill="#e2e8f0" stroke="${CUT}" stroke-width="1"/>`);
        } else {
          shapes.push(`<path d="M ${px},${yTop} L ${px + pw * 0.5},${yTop - roof} L ${px + pw},${yTop}" fill="#f8fafc" stroke="${CUT}" stroke-width="1.1"/>`);
        }
      });
    } else if (opts.toteHandle) {
      lines.push(`<line x1="${p1}" y1="${yTop}" x2="${pEnd}" y2="${yTop}" stroke="${FOLD}" stroke-width="1" stroke-dasharray="4 3"/>`);
      [p1, p3].forEach((px) => {
        shapes.push(`<path d="M ${px},${yTop} L ${px},${yTop - headerH * 0.72} L ${px + L},${yTop - headerH * 0.72} L ${px + L},${yTop}" fill="#f8fafc" stroke="${CUT}" stroke-width="1.1"/>`);
        const hw = L * 0.36;
        shapes.push(`<rect x="${px + (L - hw) / 2}" y="${yTop - headerH * 0.52}" width="${hw}" height="${Math.max(10, headerH * 0.22)}" rx="6" fill="#e2e8f0" stroke="${CUT}" stroke-width="1"/>`);
      });
      [p2, p4].forEach((px) => {
        shapes.push(`<path d="M ${px},${yTop} L ${px + 4},${yTop - dust * 0.7} L ${px + W - 4},${yTop - dust * 0.7} L ${px + W},${yTop}" fill="#fff" stroke="${CUT}" stroke-width="1"/>`);
      });
    } else {
      // Standard tuck flap on Front (p1) or Back (p3)
      const topTuckX = p1;
      shapes.push(`<path d="M ${topTuckX},${yTop} L ${topTuckX},${yTop - W} C ${topTuckX},${yTop - W - tuck} ${topTuckX + 10},${yTop - W - tuck} ${topTuckX + 10},${yTop - W - tuck} L ${topTuckX + L - 10},${yTop - W - tuck} C ${topTuckX + L},${yTop - W - tuck} ${topTuckX + L},${yTop - W} ${topTuckX + L},${yTop - W} L ${topTuckX + L},${yTop}" fill="#fff" stroke="${CUT}" stroke-width="1.1"/>`);
      lines.push(`<line x1="${topTuckX}" y1="${yTop - W}" x2="${topTuckX + L}" y2="${yTop - W}" stroke="${FOLD}" stroke-width="0.9" stroke-dasharray="3 2"/>`);
      lines.push(`<line x1="${topTuckX}" y1="${yTop}" x2="${topTuckX + L}" y2="${yTop}" stroke="${FOLD}" stroke-width="1" stroke-dasharray="4 3"/>`);

      // Top dust flaps on sides
      [p2, p4].forEach((px) => {
        shapes.push(`<path d="M ${px},${yTop} L ${px + 3},${yTop - dust} L ${px + W - 8},${yTop - dust} L ${px + W},${yTop - dust * 0.75} L ${px + W},${yTop}" fill="#fff" stroke="${CUT}" stroke-width="1.05"/>`);
        lines.push(`<line x1="${px}" y1="${yTop}" x2="${px + W}" y2="${yTop}" stroke="${FOLD}" stroke-width="1" stroke-dasharray="4 3"/>`);
      });
      // Back top cut edge
      lines.push(`<line x1="${p3}" y1="${yTop}" x2="${p4}" y2="${yTop}" stroke="${CUT}" stroke-width="1.2"/>`);
    }

    // Bottom construction
    lines.push(`<line x1="${p1}" y1="${yBot}" x2="${pEnd}" y2="${yBot}" stroke="${FOLD}" stroke-width="1" stroke-dasharray="4 3"/>`);
    if (opts.bottomType === 'autolock') {
      shapes.push(`<path d="M ${p1},${yBot} L ${p1 + 4},${yBot + botFlapH} L ${p1 + L - 10},${yBot + botFlapH} L ${p1 + L},${yBot + botFlapH * 0.45} L ${p1 + L},${yBot}" fill="#f8fafc" stroke="${CUT}" stroke-width="1.1"/>`);
      shapes.push(`<path d="M ${p2},${yBot} L ${p2 + 3},${yBot + botFlapH * 0.72} L ${p2 + W - 3},${yBot + botFlapH * 0.72} L ${p2 + W},${yBot}" fill="#f8fafc" stroke="${CUT}" stroke-width="1.05"/>`);
      shapes.push(`<path d="M ${p3},${yBot} L ${p3 + 10},${yBot + botFlapH} L ${p3 + L - 4},${yBot + botFlapH} L ${p3 + L},${yBot}" fill="#f8fafc" stroke="${CUT}" stroke-width="1.1"/>`);
      shapes.push(`<path d="M ${p4},${yBot} L ${p4 + 3},${yBot + botFlapH * 0.72} L ${p4 + W - 3},${yBot + botFlapH * 0.72} L ${p4 + W},${yBot}" fill="#f8fafc" stroke="${CUT}" stroke-width="1.05"/>`);
      // Diagonal glue crease on crash bottom
      lines.push(`<line x1="${p1}" y1="${yBot}" x2="${p1 + L * 0.5}" y2="${yBot + botFlapH * 0.8}" stroke="${FOLD}" stroke-width="0.9" stroke-dasharray="3 2"/>`);
      lines.push(`<line x1="${p3 + L}" y1="${yBot}" x2="${p3 + L * 0.5}" y2="${yBot + botFlapH * 0.8}" stroke="${FOLD}" stroke-width="0.9" stroke-dasharray="3 2"/>`);
    } else if (opts.bottomType === 'seal') {
      [p1, p3].forEach((px) => {
        shapes.push(`<rect x="${px + 1}" y="${yBot}" width="${L - 2}" height="${botFlapH}" fill="#fff" stroke="${CUT}" stroke-width="1.05"/>`);
      });
      [p2, p4].forEach((px) => {
        shapes.push(`<rect x="${px + 2}" y="${yBot}" width="${W - 4}" height="${botFlapH * 0.75}" fill="#f8fafc" stroke="${CUT}" stroke-width="1"/>`);
      });
    } else {
      // Reverse tuck bottom on back (p3), Straight tuck bottom on front (p1)
      const botTuckX = opts.reverse ? p3 : p1;
      shapes.push(`<path d="M ${botTuckX},${yBot} L ${botTuckX},${yBot + W} C ${botTuckX},${yBot + W + tuck} ${botTuckX + 10},${yBot + W + tuck} ${botTuckX + 10},${yBot + W + tuck} L ${botTuckX + L - 10},${yBot + W + tuck} C ${botTuckX + L},${yBot + W + tuck} ${botTuckX + L},${yBot + W} ${botTuckX + L},${yBot + W} L ${botTuckX + L},${yBot}" fill="#fff" stroke="${CUT}" stroke-width="1.1"/>`);
      lines.push(`<line x1="${botTuckX}" y1="${yBot + W}" x2="${botTuckX + L}" y2="${yBot + W}" stroke="${FOLD}" stroke-width="0.9" stroke-dasharray="3 2"/>`);
      [p2, p4].forEach((px) => {
        shapes.push(`<path d="M ${px},${yBot} L ${px + 3},${yBot + dust} L ${px + W - 8},${yBot + dust} L ${px + W},${yBot + dust * 0.75} L ${px + W},${yBot}" fill="#fff" stroke="${CUT}" stroke-width="1.05"/>`);
      });
      const otherX = opts.reverse ? p1 : p3;
      lines.push(`<line x1="${otherX}" y1="${yBot}" x2="${otherX + L}" y2="${yBot}" stroke="${CUT}" stroke-width="1.2"/>`);
    }

    // Optional die-cut display window on front panel
    if (opts.window) {
      const ww = L * 0.66;
      const wh = H * 0.52;
      const wx = p1 + (L - ww) / 2;
      const wy = yTop + (H - wh) * 0.42;
      shapes.push(`<rect x="${wx}" y="${wy}" width="${ww}" height="${wh}" rx="${Math.min(10, ww * 0.12)}" fill="#e0f2fe" fill-opacity="0.7" stroke="${CUT}" stroke-width="1.1"/>`);
      shapes.push(`<text x="${wx + ww / 2}" y="${wy + wh / 2 + 3}" text-anchor="middle" font-size="8" font-family="JetBrains Mono, monospace" fill="#0369a1" font-weight="700">PVC WINDOW</text>`);
    }

    // Labels inside panels
    const labels = `
      <text x="${pGlue + glue / 2}" y="${yTop + H / 2}" text-anchor="middle" transform="rotate(-90 ${pGlue + glue / 2} ${yTop + H / 2})" font-size="7" font-family="JetBrains Mono, monospace" fill="${GLUE}" font-weight="700">GLUE</text>
      <text x="${p1 + L / 2}" y="${yTop + H - 10}" text-anchor="middle" font-size="9" font-family="Plus Jakarta Sans, sans-serif" fill="${DIM}" font-weight="700">FRONT (${L}×${H})</text>
      <text x="${p2 + W / 2}" y="${yTop + H / 2}" text-anchor="middle" font-size="8" font-family="Plus Jakarta Sans, sans-serif" fill="${DIM}" font-weight="600">SIDE</text>
      <text x="${p3 + L / 2}" y="${yTop + H / 2}" text-anchor="middle" font-size="9" font-family="Plus Jakarta Sans, sans-serif" fill="${DIM}" font-weight="600">BACK</text>
      <text x="${p4 + W / 2}" y="${yTop + H / 2}" text-anchor="middle" font-size="8" font-family="Plus Jakarta Sans, sans-serif" fill="${DIM}" font-weight="600">SIDE</text>
    `;

    return {
      viewW: totalW + pad * 2,
      viewH: totalH + pad * 2,
      inner: shapes.join('\n') + lines.join('\n') + labels
    };
  }

  // Open-top / Double-wall tray dieline
  function renderTrayDieline(L, W, H, doubleWall = false) {
    const f = doubleWall ? H * 1.85 : H;
    const pad = 20;
    const totalW = f + L + f;
    const totalH = f + W + f;
    const cx = pad + f;
    const cy = pad + f;

    const inner = `
      <rect x="${cx}" y="${cy}" width="${L}" height="${W}" fill="#f8fafc" stroke="${FOLD}" stroke-width="1" stroke-dasharray="4 3"/>
      <rect x="${cx}" y="${cy - f}" width="${L}" height="${f}" fill="#fff" stroke="${CUT}" stroke-width="1.15"/>
      <rect x="${cx}" y="${cy + W}" width="${L}" height="${f}" fill="#fff" stroke="${CUT}" stroke-width="1.15"/>
      <rect x="${cx - f}" y="${cy}" width="${f}" height="${W}" fill="#fff" stroke="${CUT}" stroke-width="1.15"/>
      <rect x="${cx + L}" y="${cy}" width="${f}" height="${W}" fill="#fff" stroke="${CUT}" stroke-width="1.15"/>
      <!-- corner glue tabs -->
      <rect x="${cx - f * 0.65}" y="${cy - f * 0.65}" width="${f * 0.65}" height="${f * 0.65}" fill="url(#glueHatch)" stroke="${CUT}" stroke-width="0.9"/>
      <rect x="${cx + L}" y="${cy - f * 0.65}" width="${f * 0.65}" height="${f * 0.65}" fill="url(#glueHatch)" stroke="${CUT}" stroke-width="0.9"/>
      <rect x="${cx - f * 0.65}" y="${cy + W}" width="${f * 0.65}" height="${f * 0.65}" fill="url(#glueHatch)" stroke="${CUT}" stroke-width="0.9"/>
      <rect x="${cx + L}" y="${cy + W}" width="${f * 0.65}" height="${f * 0.65}" fill="url(#glueHatch)" stroke="${CUT}" stroke-width="0.9"/>
      ${doubleWall ? `
        <line x1="${cx}" y1="${cy - H}" x2="${cx + L}" y2="${cy - H}" stroke="${FOLD}" stroke-width="0.9" stroke-dasharray="3 2"/>
        <line x1="${cx}" y1="${cy + W + H}" x2="${cx + L}" y2="${cy + W + H}" stroke="${FOLD}" stroke-width="0.9" stroke-dasharray="3 2"/>
        <line x1="${cx - H}" y1="${cy}" x2="${cx - H}" y2="${cy + W}" stroke="${FOLD}" stroke-width="0.9" stroke-dasharray="3 2"/>
        <line x1="${cx + L + H}" y1="${cy}" x2="${cx + L + H}" y2="${cy + W}" stroke="${FOLD}" stroke-width="0.9" stroke-dasharray="3 2"/>
      ` : ''}
      <text x="${cx + L / 2}" y="${cy + W / 2}" text-anchor="middle" font-size="10" font-family="Plus Jakarta Sans, sans-serif" font-weight="700" fill="${DIM}">${doubleWall ? 'DOUBLE-WALL TRAY BASE' : 'TRAY BASE'} (${L}×${W})</text>
    `;
    return { viewW: totalW + pad * 2, viewH: totalH + pad * 2, inner };
  }

  // Sleeve + Drawer tray combined layout preview
  function renderSleeveTrayDieline(L, W, H) {
    const pad = 20;
    const glue = 14;
    const sW = glue + W + H + W + H;
    const sH = L;
    const tray = renderTrayDieline(L - 2, W - 2, H - 2, false);
    const totalW = Math.max(sW, tray.viewW) + pad * 2;
    const totalH = sH + pad * 2 + tray.viewH;
    const inner = `
      <g transform="translate(${pad}, ${pad})">
        <rect x="0" y="0" width="${glue}" height="${sH}" fill="url(#glueHatch)" stroke="${CUT}" stroke-width="1"/>
        <rect x="${glue}" y="0" width="${W}" height="${sH}" fill="#fdf2f8" fill-opacity="0.5" stroke="${FOLD}" stroke-width="1" stroke-dasharray="4 3"/>
        <rect x="${glue + W}" y="0" width="${H}" height="${sH}" fill="#fff" stroke="${FOLD}" stroke-width="1" stroke-dasharray="4 3"/>
        <rect x="${glue + W + H}" y="0" width="${W}" height="${sH}" fill="#fff" stroke="${FOLD}" stroke-width="1" stroke-dasharray="4 3"/>
        <rect x="${glue + W + H + W}" y="0" width="${H}" height="${sH}" fill="#fff" stroke="${CUT}" stroke-width="1.2"/>
        <rect x="0" y="0" width="${sW}" height="${sH}" fill="none" stroke="${CUT}" stroke-width="1.2"/>
        <text x="${glue + W / 2}" y="${sH / 2}" text-anchor="middle" font-size="9" font-family="Plus Jakarta Sans, sans-serif" font-weight="700" fill="${DIM}">OUTER SLEEVE</text>
      </g>
      <g transform="translate(0, ${sH + pad})">${tray.inner}</g>
    `;
    return { viewW: totalW, viewH: totalH, inner };
  }

  // Rigid Magnetic Book-Style Gift Box Wrap Dieline
  function renderMagneticRigidDieline(L, W, H) {
    const pad = 22;
    const wrap = 18;
    const spine = H + 3;
    const flap = Math.max(40, H * 0.9);
    const x0 = pad + wrap;
    const y0 = pad + wrap;
    const wTotal = W + spine + W + spine + flap;
    const inner = `
      <rect x="${pad}" y="${pad}" width="${wTotal + wrap * 2}" height="${L + wrap * 2}" rx="4" fill="#f8fafc" stroke="${CUT}" stroke-width="1.3"/>
      <rect x="${x0}" y="${y0}" width="${W}" height="${L}" fill="#fff" stroke="${FOLD}" stroke-width="1" stroke-dasharray="4 3"/>
      <rect x="${x0 + W}" y="${y0}" width="${spine}" height="${L}" fill="#eff6ff" stroke="${FOLD}" stroke-width="1" stroke-dasharray="4 3"/>
      <rect x="${x0 + W + spine}" y="${y0}" width="${W}" height="${L}" fill="#fdf2f8" stroke="${FOLD}" stroke-width="1" stroke-dasharray="4 3"/>
      <rect x="${x0 + W + spine + W}" y="${y0}" width="${spine}" height="${L}" fill="#eff6ff" stroke="${FOLD}" stroke-width="1" stroke-dasharray="4 3"/>
      <rect x="${x0 + W * 2 + spine * 2}" y="${y0}" width="${flap}" height="${L}" fill="#fef3c7" stroke="${FOLD}" stroke-width="1" stroke-dasharray="4 3"/>
      <!-- Magnet positions -->
      <circle cx="${x0 + W * 2 + spine * 2 + flap * 0.55}" cy="${y0 + L * 0.25}" r="5.5" fill="none" stroke="${CUT}" stroke-width="1.2"/>
      <circle cx="${x0 + W * 2 + spine * 2 + flap * 0.55}" cy="${y0 + L * 0.75}" r="5.5" fill="none" stroke="${CUT}" stroke-width="1.2"/>
      <text x="${x0 + W / 2}" y="${y0 + L / 2}" text-anchor="middle" font-size="9" font-weight="700" fill="${DIM}">BASE BOARD</text>
      <text x="${x0 + W + spine + W / 2}" y="${y0 + L / 2}" text-anchor="middle" font-size="9" font-weight="700" fill="${DIM}">TOP COVER</text>
      <text x="${x0 + W * 2 + spine * 2 + flap / 2}" y="${y0 + L / 2}" text-anchor="middle" font-size="8" font-weight="700" fill="#92400e" transform="rotate(-90 ${x0 + W * 2 + spine * 2 + flap / 2} ${y0 + L / 2})">MAGNET FLAP</text>
    `;
    return { viewW: wTotal + wrap * 2 + pad * 2, viewH: L + wrap * 2 + pad * 2, inner };
  }

  // Curved Pillow Box Dieline
  function renderPillowDieline(L, W, H) {
    const pad = 22;
    const glue = 14;
    const x0 = pad + glue;
    const y0 = pad + 20;
    const arc = Math.min(34, W * 0.42);
    const totalW = glue + W + W;
    const totalH = L + arc * 2;
    const inner = `
      <rect x="${pad}" y="${y0 + arc * 0.25}" width="${glue}" height="${L - arc * 0.5}" fill="url(#glueHatch)" stroke="${CUT}" stroke-width="1"/>
      <path d="M ${x0},${y0} Q ${x0 + W / 2},${y0 - arc} ${x0 + W},${y0} Q ${x0 + W * 1.5},${y0 - arc} ${x0 + W * 2},${y0} L ${x0 + W * 2},${y0 + L} Q ${x0 + W * 1.5},${y0 + L + arc} ${x0 + W},${y0 + L} Q ${x0 + W / 2},${y0 + L + arc} ${x0},${y0 + L} Z" fill="#fdf2f8" fill-opacity="0.35" stroke="${CUT}" stroke-width="1.25"/>
      <line x1="${x0}" y1="${y0}" x2="${x0}" y2="${y0 + L}" stroke="${FOLD}" stroke-width="1" stroke-dasharray="4 3"/>
      <line x1="${x0 + W}" y1="${y0}" x2="${x0 + W}" y2="${y0 + L}" stroke="${FOLD}" stroke-width="1" stroke-dasharray="4 3"/>
      <path d="M ${x0},${y0} Q ${x0 + W / 2},${y0 + arc} ${x0 + W},${y0}" fill="none" stroke="${FOLD}" stroke-width="1" stroke-dasharray="4 3"/>
      <path d="M ${x0 + W},${y0} Q ${x0 + W * 1.5},${y0 + arc} ${x0 + W * 2},${y0}" fill="none" stroke="${FOLD}" stroke-width="1" stroke-dasharray="4 3"/>
      <path d="M ${x0},${y0 + L} Q ${x0 + W / 2},${y0 + L - arc} ${x0 + W},${y0 + L}" fill="none" stroke="${FOLD}" stroke-width="1" stroke-dasharray="4 3"/>
      <path d="M ${x0 + W},${y0 + L} Q ${x0 + W * 1.5},${y0 + L - arc} ${x0 + W * 2},${y0 + L}" fill="none" stroke="${FOLD}" stroke-width="1" stroke-dasharray="4 3"/>
      <text x="${x0 + W / 2}" y="${y0 + L / 2}" text-anchor="middle" font-size="9" font-weight="700" fill="${DIM}">PILLOW FRONT</text>
      <text x="${x0 + W * 1.5}" y="${y0 + L / 2}" text-anchor="middle" font-size="9" font-weight="700" fill="${DIM}">PILLOW BACK</text>
    `;
    return { viewW: totalW + pad * 2, viewH: totalH + pad * 2 + 10, inner };
  }

  // Hexagonal 6-sided Gift Box Dieline
  function renderHexDieline(L, W, H) {
    const pad = 22;
    const s = Math.max(24, Math.min(L, W) * 0.55);
    const glue = 14;
    const bodyW = glue + s * 6;
    const x0 = pad + glue;
    const y0 = pad + s * 1.05;
    const lines = [];
    for (let i = 0; i <= 6; i++) {
      lines.push(`<line x1="${x0 + i * s}" y1="${y0}" x2="${x0 + i * s}" y2="${y0 + H}" stroke="${i === 6 ? CUT : FOLD}" stroke-width="${i === 6 ? 1.2 : 0.9}" ${i === 6 ? '' : 'stroke-dasharray="4 3"'}/>`);
    }
    const hexPts = (cx, cy, r) => {
      const pts = [];
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 6;
        pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`);
      }
      return pts.join(' ');
    };
    const inner = `
      <rect x="${pad}" y="${y0 + 6}" width="${glue}" height="${H - 12}" fill="url(#glueHatch)" stroke="${CUT}" stroke-width="1"/>
      <rect x="${x0}" y="${y0}" width="${s * 6}" height="${H}" fill="#fdf2f8" fill-opacity="0.3" stroke="${CUT}" stroke-width="1.2"/>
      ${lines.join('\n')}
      <polygon points="${hexPts(x0 + s * 1.5, y0 - s * 0.88, s * 0.88)}" fill="#fff" stroke="${CUT}" stroke-width="1.15"/>
      <polygon points="${hexPts(x0 + s * 1.5, y0 + H + s * 0.88, s * 0.88)}" fill="#fff" stroke="${CUT}" stroke-width="1.15"/>
      <text x="${x0 + s * 3}" y="${y0 + H / 2}" text-anchor="middle" font-size="9" font-weight="700" fill="${DIM}">6-SIDED HEXAGONAL BODY</text>
    `;
    return { viewW: bodyW + pad * 2, viewH: H + s * 3.6 + pad * 2, inner };
  }

  // Pyramid Gift Box
  function renderPyramidDieline(L, W, H) {
    const pad = 24;
    const base = Math.max(L, W);
    const total = base + H * 2;
    const cx = pad + total / 2;
    const cy = pad + total / 2;
    const hb = base / 2;
    const inner = `
      <rect x="${cx - hb}" y="${cy - hb}" width="${base}" height="${base}" fill="#fdf2f8" stroke="${FOLD}" stroke-width="1.1" stroke-dasharray="4 3"/>
      <polygon points="${cx - hb},${cy - hb} ${cx},${cy - hb - H} ${cx + hb},${cy - hb}" fill="#fff" stroke="${CUT}" stroke-width="1.2"/>
      <polygon points="${cx + hb},${cy - hb} ${cx + hb + H},${cy} ${cx + hb},${cy + hb}" fill="#fff" stroke="${CUT}" stroke-width="1.2"/>
      <polygon points="${cx + hb},${cy + hb} ${cx},${cy + hb + H} ${cx - hb},${cy + hb}" fill="#fff" stroke="${CUT}" stroke-width="1.2"/>
      <polygon points="${cx - hb},${cy + hb} ${cx - hb - H},${cy} ${cx - hb},${cy - hb}" fill="#fff" stroke="${CUT}" stroke-width="1.2"/>
      <text x="${cx}" y="${cy + 3}" text-anchor="middle" font-size="9" font-weight="700" fill="${DIM}">BASE (${base}×${base})</text>
    `;
    return { viewW: total + pad * 2, viewH: total + pad * 2, inner };
  }

  // Simple SVG Thumbnail helper
  const THUMBS = {
    tuck: `<svg viewBox="0 0 64 42" width="54" height="36"><rect x="12" y="12" width="40" height="18" fill="#fdf2f8" stroke="#ec008c" stroke-width="1.5"/><rect x="12" y="4" width="16" height="8" fill="#fff" stroke="#ec008c" stroke-width="1.3"/><rect x="36" y="30" width="16" height="8" fill="#fff" stroke="#ec008c" stroke-width="1.3"/><line x1="28" y1="12" x2="28" y2="30" stroke="#00aeef" stroke-dasharray="2 2"/><line x1="36" y1="12" x2="36" y2="30" stroke="#00aeef" stroke-dasharray="2 2"/></svg>`,
    ste: `<svg viewBox="0 0 64 42" width="54" height="36"><rect x="12" y="12" width="40" height="18" fill="#eff6ff" stroke="#0f4c81" stroke-width="1.5"/><rect x="12" y="4" width="16" height="8" fill="#fff" stroke="#ec008c" stroke-width="1.3"/><rect x="12" y="30" width="16" height="8" fill="#fff" stroke="#ec008c" stroke-width="1.3"/><line x1="28" y1="12" x2="28" y2="30" stroke="#00aeef" stroke-dasharray="2 2"/></svg>`,
    tray: `<svg viewBox="0 0 64 42" width="54" height="36"><rect x="18" y="11" width="28" height="20" fill="#e0f2fe" stroke="#00aeef" stroke-dasharray="2 2"/><rect x="18" y="3" width="28" height="8" fill="#fff" stroke="#ec008c" stroke-width="1.3"/><rect x="18" y="31" width="28" height="8" fill="#fff" stroke="#ec008c" stroke-width="1.3"/><rect x="8" y="11" width="10" height="20" fill="#fff" stroke="#ec008c" stroke-width="1.3"/><rect x="46" y="11" width="10" height="20" fill="#fff" stroke="#ec008c" stroke-width="1.3"/></svg>`,
    handle: `<svg viewBox="0 0 64 42" width="54" height="36"><rect x="16" y="16" width="32" height="20" fill="#fef3c7" stroke="#ec008c" stroke-width="1.4"/><path d="M16 16 L20 6 L44 6 L48 16" fill="#fff" stroke="#ec008c" stroke-width="1.4"/><rect x="26" y="9" width="12" height="4" rx="2" fill="#cbd5e1"/></svg>`,
    gift: `<svg viewBox="0 0 64 42" width="54" height="36"><rect x="10" y="10" width="44" height="22" rx="2" fill="#fdf2f8" stroke="#ec008c" stroke-width="1.5"/><line x1="28" y1="10" x2="28" y2="32" stroke="#00aeef" stroke-dasharray="2 2"/><line x1="36" y1="10" x2="36" y2="32" stroke="#00aeef" stroke-dasharray="2 2"/><circle cx="50" cy="16" r="2" fill="#ec008c"/><circle cx="50" cy="26" r="2" fill="#ec008c"/></svg>`,
    pillow: `<svg viewBox="0 0 64 42" width="54" height="36"><path d="M12 12 Q32 2 52 12 L52 30 Q32 40 12 30 Z" fill="#fdf2f8" stroke="#ec008c" stroke-width="1.5"/><path d="M12 12 Q32 22 52 12" fill="none" stroke="#00aeef" stroke-dasharray="2 2"/><path d="M12 30 Q32 20 52 30" fill="none" stroke="#00aeef" stroke-dasharray="2 2"/></svg>`,
    hex: `<svg viewBox="0 0 64 42" width="54" height="36"><polygon points="22,8 42,8 52,21 42,34 22,34 12,21" fill="#eff6ff" stroke="#ec008c" stroke-width="1.5"/><polygon points="26,12 38,12 45,21 38,30 26,30 19,21" fill="none" stroke="#00aeef" stroke-dasharray="2 2"/></svg>`,
    pyramid: `<svg viewBox="0 0 64 42" width="54" height="36"><rect x="24" y="13" width="16" height="16" fill="#fef3c7" stroke="#00aeef" stroke-dasharray="2 2"/><polygon points="24,13 32,3 40,13" fill="#fff" stroke="#ec008c" stroke-width="1.2"/><polygon points="40,13 54,21 40,29" fill="#fff" stroke="#ec008c" stroke-width="1.2"/><polygon points="40,29 32,39 24,29" fill="#fff" stroke="#ec008c" stroke-width="1.2"/><polygon points="24,29 10,21 24,13" fill="#fff" stroke="#ec008c" stroke-width="1.2"/></svg>`
  };

  ns.BOX_TEMPLATES = [
    // --- FOLDING CARTONS ---
    {
      id: 'rte',
      category: 'Folding Cartons',
      name: 'Reverse Tuck End (RTE)',
      tag: 'Pharma · Cosmetics · FMCG',
      thumb: THUMBS.tuck,
      defaultDims: { L: 85, W: 45, H: 130 },
      recGsm: 300,
      dieCost: 900,
      pasteRate: 0.9,
      getFlatSize: (L, W, H) => ({ w: 2 * (L + W) + 15, h: H + 2 * W + 34 }),
      render: (L, W, H, art, artMode) => renderTuckCarton(L, W, H, { reverse: true, artDataUrl: art, artMode })
    },
    {
      id: 'ste',
      category: 'Folding Cartons',
      name: 'Straight Tuck End (STE)',
      tag: 'Premium Retail · Skincare',
      thumb: THUMBS.ste,
      defaultDims: { L: 90, W: 50, H: 140 },
      recGsm: 300,
      dieCost: 950,
      pasteRate: 0.95,
      getFlatSize: (L, W, H) => ({ w: 2 * (L + W) + 15, h: H + 2 * W + 34 }),
      render: (L, W, H, art, artMode) => renderTuckCarton(L, W, H, { reverse: false, frontTint: '#e0f2fe', artDataUrl: art, artMode })
    },
    {
      id: 'autolock',
      category: 'Folding Cartons',
      name: 'Auto-Lock Crash Bottom',
      tag: 'Heavy Bottles · Glass Jars',
      thumb: THUMBS.tuck,
      defaultDims: { L: 95, W: 70, H: 150 },
      recGsm: 350,
      dieCost: 1350,
      pasteRate: 1.45,
      getFlatSize: (L, W, H) => ({ w: 2 * (L + W) + 18, h: H + W + 18 + Math.max(W * 0.85, 22) }),
      render: (L, W, H, art, artMode) => renderTuckCarton(L, W, H, { bottomType: 'autolock', artDataUrl: art, artMode })
    },
    {
      id: 'sealend',
      category: 'Folding Cartons',
      name: 'Seal End Box',
      tag: 'Food · Tea · Soap · Cereal',
      thumb: THUMBS.ste,
      defaultDims: { L: 110, W: 60, H: 160 },
      recGsm: 300,
      dieCost: 900,
      pasteRate: 1.0,
      getFlatSize: (L, W, H) => ({ w: 2 * (L + W) + 15, h: H + W * 1.65 + 16 }),
      render: (L, W, H, art, artMode) => renderTuckCarton(L, W, H, { bottomType: 'seal', artDataUrl: art, artMode })
    },
    {
      id: 'snaplock',
      category: 'Folding Cartons',
      name: 'Snap-Lock (1-2-3 Bottom)',
      tag: 'Candles · Electronics',
      thumb: THUMBS.tuck,
      defaultDims: { L: 100, W: 80, H: 120 },
      recGsm: 350,
      dieCost: 1150,
      pasteRate: 1.1,
      getFlatSize: (L, W, H) => ({ w: 2 * (L + W) + 16, h: H + 2 * W + 24 }),
      render: (L, W, H, art, artMode) => renderTuckCarton(L, W, H, { bottomType: 'autolock', reverse: true, artDataUrl: art, artMode })
    },

    // --- TRAY & SLEEVE ---
    {
      id: 'sleeve-tray',
      category: 'Tray & Sleeve',
      name: 'Sleeve & Sliding Tray',
      tag: 'Luxury Gift · Soap · Chocolate',
      thumb: THUMBS.tray,
      defaultDims: { L: 140, W: 95, H: 40 },
      recGsm: 350,
      dieCost: 1500,
      pasteRate: 1.85,
      getFlatSize: (L, W, H) => ({ w: Math.max(2 * (W + H) + 14, L + 2 * H), h: L + W + 2 * H + 12 }),
      render: (L, W, H) => renderSleeveTrayDieline(L, W, H)
    },
    {
      id: 'open-tray',
      category: 'Tray & Sleeve',
      name: 'Open-Top Display Tray',
      tag: 'Retail Counter · Bakery',
      thumb: THUMBS.tray,
      defaultDims: { L: 160, W: 110, H: 45 },
      recGsm: 350,
      dieCost: 950,
      pasteRate: 1.0,
      getFlatSize: (L, W, H) => ({ w: L + 2 * H, h: W + 2 * H }),
      render: (L, W, H) => renderTrayDieline(L, W, H, false)
    },
    {
      id: 'double-tray',
      category: 'Tray & Sleeve',
      name: 'Double-Wall Frame Tray',
      tag: 'Sweets · Mithai · Apparel',
      thumb: THUMBS.tray,
      defaultDims: { L: 180, W: 130, H: 45 },
      recGsm: 350,
      dieCost: 1350,
      pasteRate: 1.65,
      getFlatSize: (L, W, H) => ({ w: L + 3.7 * H, h: W + 3.7 * H }),
      render: (L, W, H) => renderTrayDieline(L, W, H, true)
    },
    {
      id: 'mailer',
      category: 'Tray & Sleeve',
      name: 'Mailer Box (Tuck-Front)',
      tag: 'E-Commerce · PR Subscription',
      thumb: THUMBS.tray,
      defaultDims: { L: 190, W: 140, H: 55 },
      recGsm: 400,
      dieCost: 1450,
      pasteRate: 0.75,
      getFlatSize: (L, W, H) => ({ w: L + 3.5 * H, h: 2 * W + 3 * H }),
      render: (L, W, H) => renderTrayDieline(L, W, H, true)
    },

    // --- HANDLE BOXES ---
    {
      id: 'gable',
      category: 'Handle Boxes',
      name: 'Gable Box (Handle)',
      tag: 'Bakery · Party Favors · Gifts',
      thumb: THUMBS.handle,
      defaultDims: { L: 150, W: 90, H: 110 },
      recGsm: 350,
      dieCost: 1450,
      pasteRate: 1.6,
      getFlatSize: (L, W, H) => ({ w: 2 * (L + W) + 18, h: H + Math.max(38, W * 0.7) + W * 0.85 }),
      render: (L, W, H, art, artMode) => renderTuckCarton(L, W, H, { gable: true, bottomType: 'autolock', artDataUrl: art, artMode })
    },
    {
      id: 'tote-handle',
      category: 'Handle Boxes',
      name: 'Carry Handle Tote Box',
      tag: 'Retail Events · Garments',
      thumb: THUMBS.handle,
      defaultDims: { L: 160, W: 80, H: 160 },
      recGsm: 350,
      dieCost: 1350,
      pasteRate: 1.5,
      getFlatSize: (L, W, H) => ({ w: 2 * (L + W) + 18, h: H + W * 1.6 }),
      render: (L, W, H, art, artMode) => renderTuckCarton(L, W, H, { toteHandle: true, bottomType: 'autolock', artDataUrl: art, artMode })
    },
    {
      id: 'cake-handle',
      category: 'Handle Boxes',
      name: 'Cake Box (Handle + Window)',
      tag: 'Patisserie · Custom Cakes',
      thumb: THUMBS.handle,
      defaultDims: { L: 180, W: 180, H: 110 },
      recGsm: 350,
      dieCost: 1550,
      pasteRate: 1.5,
      getFlatSize: (L, W, H) => ({ w: 2 * (L + W) + 18, h: H + Math.max(45, W * 0.65) + W * 0.55 }),
      render: (L, W, H, art, artMode) => renderTuckCarton(L, W, H, { gable: true, window: true, bottomType: 'autolock', artDataUrl: art, artMode })
    },
    {
      id: 'bottle-carrier',
      category: 'Handle Boxes',
      name: 'Bottle / Wine Carrier',
      tag: 'Beverages · Luxury Gifting',
      thumb: THUMBS.handle,
      defaultDims: { L: 95, W: 95, H: 220 },
      recGsm: 400,
      dieCost: 1400,
      pasteRate: 1.65,
      getFlatSize: (L, W, H) => ({ w: 2 * (L + W) + 18, h: H + W * 1.5 }),
      render: (L, W, H, art, artMode) => renderTuckCarton(L, W, H, { toteHandle: true, bottomType: 'autolock', artDataUrl: art, artMode })
    },

    // --- GIFT & SPECIALTY ---
    {
      id: 'magnetic-rigid',
      category: 'Gift & Specialty',
      name: 'Magnetic Flip-Top Gift Box',
      tag: 'Luxury Tech · PR · Corporate',
      thumb: THUMBS.gift,
      defaultDims: { L: 180, W: 130, H: 55 },
      recGsm: 400,
      dieCost: 1850,
      pasteRate: 4.5,
      getFlatSize: (L, W, H) => ({ w: 2 * W + 2 * (H + 3) + Math.max(40, H * 0.9) + 36, h: L + 36 }),
      render: (L, W, H) => renderMagneticRigidDieline(L, W, H)
    },
    {
      id: 'lid-base-gift',
      category: 'Gift & Specialty',
      name: 'Two-Piece Lift-Off Lid Box',
      tag: 'Jewelry · Shoes · Ethnic Wear',
      thumb: THUMBS.tray,
      defaultDims: { L: 170, W: 120, H: 60 },
      recGsm: 350,
      dieCost: 1650,
      pasteRate: 2.2,
      getFlatSize: (L, W, H) => ({ w: L + 2 * H + 8, h: W + 2 * H + 8 }),
      render: (L, W, H) => renderTrayDieline(L, W, H, false)
    },
    {
      id: 'pillow',
      category: 'Gift & Specialty',
      name: 'Pillow Gift Box',
      tag: 'Favors · Scarves · Jewelry',
      thumb: THUMBS.pillow,
      defaultDims: { L: 140, W: 95, H: 32 },
      recGsm: 300,
      dieCost: 1200,
      pasteRate: 1.15,
      getFlatSize: (L, W) => ({ w: 2 * W + 14, h: L + Math.min(34, W * 0.42) * 2 }),
      render: (L, W, H) => renderPillowDieline(L, W, H)
    },
    {
      id: 'hexagonal',
      category: 'Gift & Specialty',
      name: 'Hexagonal Gift Box',
      tag: 'Chocolates · Perfume · Candles',
      thumb: THUMBS.hex,
      defaultDims: { L: 90, W: 90, H: 110 },
      recGsm: 350,
      dieCost: 1650,
      pasteRate: 2.1,
      getFlatSize: (L, W, H) => {
        const s = Math.max(24, Math.min(L, W) * 0.55);
        return { w: 6 * s + 14, h: H + s * 3.5 };
      },
      render: (L, W, H) => renderHexDieline(L, W, H)
    },
    {
      id: 'window-display',
      category: 'Gift & Specialty',
      name: 'Window Display Box',
      tag: 'Pastries · Toys · Cosmetics',
      thumb: THUMBS.tuck,
      defaultDims: { L: 120, W: 70, H: 140 },
      recGsm: 300,
      dieCost: 1250,
      pasteRate: 1.65,
      getFlatSize: (L, W, H) => ({ w: 2 * (L + W) + 15, h: H + 2 * W + 34 }),
      render: (L, W, H, art, artMode) => renderTuckCarton(L, W, H, { window: true, reverse: true, artDataUrl: art, artMode })
    },
    {
      id: 'pyramid',
      category: 'Gift & Specialty',
      name: 'Pyramid Gift Box',
      tag: 'Weddings · Festive Hampers',
      thumb: THUMBS.pyramid,
      defaultDims: { L: 95, W: 95, H: 90 },
      recGsm: 300,
      dieCost: 1150,
      pasteRate: 1.2,
      getFlatSize: (L, W, H) => {
        const base = Math.max(L, W);
        return { w: base + H * 2, h: base + H * 2 };
      },
      render: (L, W, H) => renderPyramidDieline(L, W, H)
    }
  ];
})(window.SriOm);
