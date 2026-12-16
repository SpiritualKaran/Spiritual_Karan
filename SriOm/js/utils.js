/* Sri Om Packaging Print Solutions - Shared Utilities */
window.SriOm = window.SriOm || {};

(function (ns) {
  const MM_PER_IN = 25.4;
  const PT_PER_MM = 72 / 25.4;
  const PT_PER_IN = 72;
  const WHATSAPP_NUMBER = '919881800000';

  ns.MM_PER_IN = MM_PER_IN;
  ns.PT_PER_MM = PT_PER_MM;
  ns.PT_PER_IN = PT_PER_IN;
  ns.WHATSAPP_NUMBER = WHATSAPP_NUMBER;

  ns.inToMm = (val) => val * MM_PER_IN;
  ns.mmToIn = (val) => val / MM_PER_IN;
  ns.mmToPt = (val) => val * PT_PER_MM;
  ns.inToPt = (val) => val * PT_PER_IN;

  ns.fmtINR = (val, decimals = 2) => {
    const n = Number(val) || 0;
    return '₹' + n.toLocaleString('en-IN', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  };

  ns.fmtInt = (val) => {
    return (Math.round(Number(val) || 0)).toLocaleString('en-IN');
  };

  // Auto-fit footer slug text inside sheet width so it never clips or overflows
  ns.fitSlugFontSize = (text, sheetWidthMm, maxFontMm = 6.2, minFontMm = 1.8, sidePadMm = 12) => {
    const usable = Math.max(20, sheetWidthMm - sidePadMm * 2);
    const len = Math.max(1, String(text || '').length);
    const charWidthFactor = 0.64; // conservative monospace width factor
    const fitted = usable / (len * charWidthFactor);
    return Math.max(minFontMm, Math.min(maxFontMm, Math.floor(fitted * 100) / 100));
  };

  // Standard compact quantity tag for bottom sheet information:
  // D1 -TSQ: 1000 - TPQ: 4000 | Dx2 -TSQ: 1000 - TPQ: 1000
  ns.formatQtySlug = (sheetsQty, d1Ups, d2Ups = 0) => {
    const tsq = Math.max(0, Math.round(Number(sheetsQty) || 0));
    const tpq1 = tsq * Math.max(0, Math.round(Number(d1Ups) || 0));
    let out = `D1 -TSQ: ${tsq} - TPQ: ${tpq1}`;
    const u2 = Math.max(0, Math.round(Number(d2Ups) || 0));
    if (u2 > 0) {
      const tpq2 = tsq * u2;
      out += ` | Dx2 -TSQ: ${tsq} - TPQ: ${tpq2}`;
    }
    return out;
  };

  ns.generateJobCode = (prefix = 'SOPS') => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let rand = '';
    for (let i = 0; i < 4; i++) {
      rand += chars[Math.floor(Math.random() * chars.length)];
    }
    return `${prefix}-${y}${m}${d}-${rand}`;
  };

  ns.showToast = (msg) => {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(ns._toastTimer);
    ns._toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
  };

  ns.copyText = async (text, msg = 'Copied to clipboard!') => {
    try {
      await navigator.clipboard.writeText(text);
      ns.showToast(msg);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      ns.showToast(msg);
    }
  };

  ns.waUrl = (message) => {
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  };

  ns.downloadBlob = (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  ns.downloadText = (content, filename, mime = 'image/svg+xml;charset=utf-8') => {
    const blob = new Blob([content], { type: mime });
    ns.downloadBlob(blob, filename);
  };

  // Convert SVG CSS length string to mm
  function svgLengthToMm(str) {
    if (!str) return null;
    const m = String(str).trim().match(/^([0-9.]+)\s*(mm|cm|in|pt|px|pc)?$/i);
    if (!m) return null;
    const val = parseFloat(m[1]);
    const unit = (m[2] || 'px').toLowerCase();
    switch (unit) {
      case 'mm': return val;
      case 'cm': return val * 10;
      case 'in': return val * 25.4;
      case 'pt': return val * (25.4 / 72);
      case 'pc': return val * (25.4 / 6);
      case 'px':
      default:
        // Standard 96 DPI CSS px -> mm
        return val * (25.4 / 96);
    }
  }

  // Parse an uploaded SVG, PDF, or raster image into unified design metadata
  ns.parseDesignFile = async (file) => {
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    const result = {
      name: file.name,
      ext,
      sizeBytes: file.size,
      type: 'unknown',
      widthMm: 75,
      heightMm: 50,
      colorMode: 'CMYK (Unverified)',
      cmykDetected: false,
      previewDataUrl: null,
      svgText: null,
      pdfBytes: null,
      warnings: []
    };

    if (ext === 'svg' || file.type === 'image/svg+xml') {
      result.type = 'SVG';
      const text = await file.text();
      result.svgText = text;
      const parser = new DOMParser();
      const doc = parser.parseFromString(text, 'image/svg+xml');
      const svgEl = doc.querySelector('svg');
      if (svgEl) {
        const wAttr = svgEl.getAttribute('width');
        const hAttr = svgEl.getAttribute('height');
        const vbAttr = svgEl.getAttribute('viewBox');
        let wMm = svgLengthToMm(wAttr);
        let hMm = svgLengthToMm(hAttr);

        if ((!wMm || !hMm) && vbAttr) {
          const parts = vbAttr.trim().split(/[\s,]+/).map(Number);
          if (parts.length === 4 && parts[2] > 0 && parts[3] > 0) {
            wMm = svgLengthToMm(parts[2] + 'px');
            hMm = svgLengthToMm(parts[3] + 'px');
          }
        }
        if (wMm && hMm && wMm > 1 && hMm > 1) {
          result.widthMm = Math.round(wMm * 10) / 10;
          result.heightMm = Math.round(hMm * 10) / 10;
        }
      }
      const lower = text.toLowerCase();
      if (lower.includes('cmyk') || lower.includes('device-cmyk') || lower.includes('icc-color')) {
        result.colorMode = 'CMYK Vector';
        result.cmykDetected = true;
      } else {
        result.colorMode = 'SVG Vector (Convert to CMYK on RIP)';
      }
      result.previewDataUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(text);
      return result;
    }

    if (ext === 'pdf' || file.type === 'application/pdf') {
      result.type = 'PDF';
      const buf = await file.arrayBuffer();
      const bytes = new Uint8Array(buf);
      result.pdfBytes = bytes;

      // Scan raw PDF header text for CMYK color space hints
      try {
        const decoder = new TextDecoder('latin1');
        const sample = decoder.decode(bytes.slice(0, Math.min(bytes.length, 250000)));
        if (/\/DeviceCMYK|\/CMYK|ICCBased/i.test(sample)) {
          result.colorMode = 'CMYK Ready';
          result.cmykDetected = true;
        } else {
          result.colorMode = 'PDF (Check CMYK Profile)';
        }
        // Fallback MediaBox regex if pdf-lib unavailable
        const mb = sample.match(/\/MediaBox\s*\[\s*([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s+([-\d.]+)\s*\]/);
        if (mb) {
          const wPt = Math.abs(parseFloat(mb[3]) - parseFloat(mb[1]));
          const hPt = Math.abs(parseFloat(mb[4]) - parseFloat(mb[2]));
          if (wPt > 5 && hPt > 5) {
            result.widthMm = Math.round((wPt / PT_PER_MM) * 10) / 10;
            result.heightMm = Math.round((hPt / PT_PER_MM) * 10) / 10;
          }
        }
      } catch { /* ignore */ }

      // Precise dimensions via pdf-lib if loaded
      if (window.PDFLib) {
        try {
          const pdfDoc = await window.PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
          const page = pdfDoc.getPages()[0];
          if (page) {
            // Use full page MediaBox so artwork matches pdf.js rendering edge-to-edge
            const size = page.getSize();
            result.widthMm = Math.round((size.width / PT_PER_MM) * 10) / 10;
            result.heightMm = Math.round((size.height / PT_PER_MM) * 10) / 10;
          }
        } catch (err) {
          result.warnings.push('Could not parse PDF boxes with pdf-lib; using detected MediaBox.');
        }
      }

      // Render page 1 preview via pdf.js if loaded
      if (window.pdfjsLib) {
        try {
          const loadingTask = window.pdfjsLib.getDocument({ data: bytes.slice() });
          const pdf = await loadingTask.promise;
          const page = await pdf.getPage(1);
          const viewport = page.getViewport({ scale: 2.0 });
          const canvas = document.createElement('canvas');
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          const ctx = canvas.getContext('2d');
          await page.render({ canvasContext: ctx, viewport }).promise;
          result.previewDataUrl = canvas.toDataURL('image/png');
        } catch (err) {
          result.warnings.push('PDF preview rendered as placeholder (CMYK/font encoding).');
        }
      }
      return result;
    }

    // Fallback for PNG/JPG artwork preview
    if (file.type.startsWith('image/')) {
      result.type = ext.toUpperCase();
      result.colorMode = 'RGB Image (Recommend PDF/SVG CMYK)';
      const dataUrl = await new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.readAsDataURL(file);
      });
      result.previewDataUrl = dataUrl;
      await new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          // Assume 300 DPI for print sizing
          result.widthMm = Math.round(((img.naturalWidth / 300) * MM_PER_IN) * 10) / 10;
          result.heightMm = Math.round(((img.naturalHeight / 300) * MM_PER_IN) * 10) / 10;
          resolve();
        };
        img.onerror = resolve;
        img.src = dataUrl;
      });
      return result;
    }

    throw new Error('Please upload a PDF, SVG, PNG, or JPG design file.');
  };

  // Convert an SVG string to a PNG data URL (for embedding cleanly in PDF if needed)
  ns.svgToPngDataUrl = (svgString, widthPx = 2200, heightPx = 3000) => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = widthPx;
        canvas.height = heightPx;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, widthPx, heightPx);
        ctx.drawImage(img, 0, 0, widthPx, heightPx);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL('image/png'));
      };
      img.onerror = (e) => {
        URL.revokeObjectURL(url);
        reject(e);
      };
      img.src = url;
    });
  };
})(window.SriOm);
