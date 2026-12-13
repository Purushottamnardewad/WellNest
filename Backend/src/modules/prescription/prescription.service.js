const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const { TIME_ZONE } = require('../../utils/clinicTime');

// ─────────────────────────────────────────────────────
// WellNest Brand Palette
// ─────────────────────────────────────────────────────
const C = {
  teal:       '#0D9488',
  tealDark:   '#065F53',
  tealLight:  '#CCFBF1',
  tealMuted:  '#99F6E4',
  dark:       '#111827',
  heading:    '#1F2937',
  body:       '#374151',
  muted:      '#6B7280',
  light:      '#9CA3AF',
  subtle:     '#D1D5DB',
  border:     '#E5E7EB',
  bgCard:     '#F3F4F6',
  bgLight:    '#F9FAFB',
  white:      '#FFFFFF',
};

// ─────────────────────────────────────────────────────
// Layout Constants (A4: 595.28 × 841.89)
// ─────────────────────────────────────────────────────
const MARGIN = 45;
const PAGE_W = 595.28;
const CONTENT_W = PAGE_W - MARGIN * 2;
const RIGHT_EDGE = PAGE_W - MARGIN;

// ─────────────────────────────────────────────────────
// Utility helpers
// ─────────────────────────────────────────────────────

function fmtDate(s) {
  if (!s) return null;
  try {
    const d = new Date(s);
    if (isNaN(d)) return null;
    return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: TIME_ZONE });
  } catch { return null; }
}

function fmtTime(s) {
  if (!s) return null;
  try {
    const d = new Date(s);
    if (isNaN(d)) return null;
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true, timeZone: TIME_ZONE });
  } catch { return null; }
}

function hLine(doc, y, opts = {}) {
  doc.strokeColor(opts.color || C.border)
    .lineWidth(opts.w || 0.5)
    .moveTo(opts.x1 || MARGIN, y)
    .lineTo(opts.x2 || RIGHT_EDGE, y)
    .stroke();
}

function roundRect(doc, x, y, w, h, r, opts = {}) {
  if (opts.fill && opts.stroke) {
    doc.roundedRect(x, y, w, h, r).fillAndStroke(opts.fill, opts.stroke);
  } else if (opts.fill) {
    doc.roundedRect(x, y, w, h, r).fill(opts.fill);
  } else if (opts.stroke) {
    doc.roundedRect(x, y, w, h, r).strokeColor(opts.stroke).lineWidth(opts.lw || 0.5).stroke();
  }
}

/** Conditionally render a label: value row; returns the new y. */
function infoRow(doc, x, y, label, value, maxW) {
  if (!value) return y;
  doc.font('Helvetica-Bold').fontSize(7.5).fillColor(C.muted)
    .text(label.toUpperCase(), x, y, { width: maxW });
  doc.font('Helvetica').fontSize(9).fillColor(C.body)
    .text(String(value), x, y + 9, { width: maxW });
  return y + 22;
}

/**
 * Generate a QR code as a PNG data-URI buffer.
 * Encodes a JSON payload with prescription metadata.
 */
async function generateQR(prescription) {
  const payload = JSON.stringify({
    id: prescription?._id || '',
    patient: prescription?.patientName || '',
    doctor: prescription?.doctorName || '',
    date: fmtDate(prescription?.createdAt) || '',
  });
  return QRCode.toBuffer(payload, {
    width: 80,
    margin: 0,
    color: { dark: C.tealDark, light: '#FFFFFF00' },
    errorCorrectionLevel: 'M',
  });
}

// ─────────────────────────────────────────────────────
// Main PDF Generator
// ─────────────────────────────────────────────────────

exports.generatePrescriptionPDF = async (prescription) => {
  // Pre-generate the QR code image buffer
  let qrBuffer;
  try {
    qrBuffer = await generateQR(prescription);
  } catch {
    qrBuffer = null;
  }

  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        size: 'A4',
        margins: { top: 30, bottom: 50, left: MARGIN, right: MARGIN },
        bufferPages: true,
        info: {
          Title: 'WellNest Digital Prescription',
          Author: 'WellNest Healthcare',
        },
      });

      const buffers = [];
      doc.on('data', (c) => buffers.push(c));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', reject);

      let y = 0;

      // ═══════════════════════════════════════════════
      //  1. TOP ACCENT BAR
      // ═══════════════════════════════════════════════
      doc.rect(0, 0, PAGE_W, 5).fill(C.teal);
      y = 18;

      // ═══════════════════════════════════════════════
      //  2. HEADER  —  Left: brand  |  Right: meta
      // ═══════════════════════════════════════════════

      // --- Left: WellNest branding ---
      // Cross icon (medical plus symbol)
      doc.save();
      roundRect(doc, MARGIN, y, 28, 28, 6, { fill: C.teal });
      doc.fontSize(18).fillColor(C.white).font('Helvetica-Bold')
        .text('+', MARGIN + 7.5, y + 3.5);
      doc.restore();

      doc.fontSize(22).fillColor(C.teal).font('Helvetica-Bold')
        .text('WellNest', MARGIN + 36, y);
      doc.fontSize(8).fillColor(C.muted).font('Helvetica')
        .text('Digital Healthcare Platform', MARGIN + 37, y + 22);

      // --- Right: Prescription metadata ---
      const metaX = 350;
      doc.fontSize(16).fillColor(C.heading).font('Helvetica-Bold')
        .text('DIGITAL PRESCRIPTION', metaX, y, { width: RIGHT_EDGE - metaX, align: 'right' });

      const dateStr = fmtDate(prescription?.createdAt) || 'N/A';
      const timeStr = fmtTime(prescription?.createdAt);
      const rxId = prescription?._id ? String(prescription._id).slice(-8).toUpperCase() : 'N/A';

      doc.fontSize(8).fillColor(C.muted).font('Helvetica');
      doc.text(`Rx No: ${rxId}`, metaX, y + 20, { width: RIGHT_EDGE - metaX, align: 'right' });
      let metaLine = `Date: ${dateStr}`;
      if (timeStr) metaLine += `  |  Time: ${timeStr}`;
      doc.text(metaLine, metaX, y + 31, { width: RIGHT_EDGE - metaX, align: 'right' });

      y += 50;

      // Divider
      hLine(doc, y, { color: C.teal, w: 1.2 });
      y += 16;

      // ═══════════════════════════════════════════════
      //  3. DOCTOR & PATIENT CARDS  (side-by-side)
      // ═══════════════════════════════════════════════
      const cardW = (CONTENT_W - 16) / 2;   // 16px gap
      const cardLeftX = MARGIN;
      const cardRightX = MARGIN + cardW + 16;
      const cardPad = 14;
      const cardStartY = y;

      // ---- Doctor Card ----
      // We measure dynamic height first
      let dY = cardStartY + cardPad;

      // Section label
      dY += 12; // space for label

      // Doctor name
      dY += 16;

      // Optional fields
      const docFields = [
        { l: 'Specialization', v: prescription?.specialization },
        { l: 'Reg. / License No.', v: prescription?.licenseNumber },
        { l: 'Hospital / Clinic', v: prescription?.hospitalName },
        { l: 'Email', v: prescription?.doctorEmail },
        { l: 'Phone', v: prescription?.doctorPhone },
      ];
      docFields.forEach(f => { if (f.v) dY += 22; });

      const docCardH = Math.max(dY - cardStartY + cardPad, 88);

      // ---- Patient Card ----
      let pY = cardStartY + cardPad;
      pY += 12; // label
      pY += 16; // name

      const patFields = [
        { l: 'Patient ID', v: prescription?.patientId },
        { l: 'Age', v: prescription?.age },
        { l: 'Gender', v: prescription?.gender },
        { l: 'Date', v: dateStr },
      ];
      if (timeStr) patFields.push({ l: 'Time', v: timeStr });
      patFields.forEach(f => { if (f.v) pY += 22; });

      const patCardH = Math.max(pY - cardStartY + cardPad, 88);
      const tallestCard = Math.max(docCardH, patCardH);

      // Draw cards at uniform height
      roundRect(doc, cardLeftX, cardStartY, cardW, tallestCard, 8, {
        fill: C.tealLight, stroke: C.teal, lw: 0.6,
      });
      roundRect(doc, cardRightX, cardStartY, cardW, tallestCard, 8, {
        fill: C.bgLight, stroke: C.border, lw: 0.6,
      });

      // Render doctor card content
      dY = cardStartY + cardPad;
      doc.fontSize(7.5).fillColor(C.teal).font('Helvetica-Bold')
        .text('PRESCRIBING DOCTOR', cardLeftX + cardPad, dY);
      dY += 14;

      const doctorName = prescription?.doctorName || 'N/A';
      doc.fontSize(13).fillColor(C.dark).font('Helvetica-Bold')
        .text(`Dr. ${doctorName}`, cardLeftX + cardPad, dY, { width: cardW - cardPad * 2 });
      dY += 18;

      docFields.forEach(f => {
        dY = infoRow(doc, cardLeftX + cardPad, dY, f.l, f.v, cardW - cardPad * 2);
      });

      // Render patient card content
      pY = cardStartY + cardPad;
      doc.fontSize(7.5).fillColor(C.teal).font('Helvetica-Bold')
        .text('PATIENT INFORMATION', cardRightX + cardPad, pY);
      pY += 14;

      const patientName = prescription?.patientName || 'N/A';
      doc.fontSize(13).fillColor(C.dark).font('Helvetica-Bold')
        .text(patientName, cardRightX + cardPad, pY, { width: cardW - cardPad * 2 });
      pY += 18;

      patFields.forEach(f => {
        pY = infoRow(doc, cardRightX + cardPad, pY, f.l, f.v, cardW - cardPad * 2);
      });

      y = cardStartY + tallestCard + 20;

      // ═══════════════════════════════════════════════
      //  4. ℞ HEADING
      // ═══════════════════════════════════════════════
      doc.fontSize(32).fillColor(C.teal).font('Helvetica-Bold')
        .text('℞', MARGIN, y - 4);

      doc.fontSize(12).fillColor(C.heading).font('Helvetica-Bold')
        .text('PRESCRIBED MEDICATIONS', MARGIN + 36, y + 6);

      hLine(doc, y + 28, { color: C.tealMuted, w: 0.5 });
      y += 36;

      // ═══════════════════════════════════════════════
      //  5. MEDICATIONS TABLE
      // ═══════════════════════════════════════════════
      const meds = Array.isArray(prescription?.medications) ? prescription.medications : [];

      if (meds.length > 0) {
        const tX = MARGIN;
        const tW = CONTENT_W;
        // Columns: #(30), Medicine(130), Dosage(80), Frequency(80), Duration(70), Instructions(rest)
        const cW = [30, 128, 78, 78, 68, tW - 382];
        const hdrH = 26;

        // Header row
        roundRect(doc, tX, y, tW, hdrH, 5, { fill: C.teal });

        const hdrs = ['#', 'Medicine', 'Dosage', 'Frequency', 'Duration', 'Instructions'];
        doc.fontSize(8).fillColor(C.white).font('Helvetica-Bold');
        let cx = tX;
        hdrs.forEach((h, i) => {
          doc.text(h, cx + 6, y + 8, { width: cW[i] - 12, align: i === 0 ? 'center' : 'left' });
          cx += cW[i];
        });
        y += hdrH;

        // Data rows
        meds.forEach((med, idx) => {
          // Compute row height based on instructions wrapping
          const instrText = med.instructions || 'N/A';
          const instrH = doc.heightOfString(instrText, { width: cW[5] - 12, font: 'Helvetica', fontSize: 8.5 });
          const rowH = Math.max(instrH + 14, 28);

          // Page break check
          if (y + rowH > doc.page.height - 100) {
            doc.addPage();
            y = 40;
          }

          // Alternating row background
          const bg = idx % 2 === 0 ? C.white : C.bgLight;
          doc.rect(tX, y, tW, rowH).fill(bg);
          doc.rect(tX, y, tW, rowH).strokeColor(C.border).lineWidth(0.3).stroke();

          // Vertical cell dividers
          cx = tX;
          cW.forEach((w, i) => {
            if (i > 0) {
              doc.strokeColor(C.border).lineWidth(0.2)
                .moveTo(cx, y).lineTo(cx, y + rowH).stroke();
            }
            cx += w;
          });

          // Cell values
          cx = tX;
          const vals = [
            `${idx + 1}`,
            med.name || 'N/A',
            med.dosage || 'N/A',
            med.frequency || '—',
            med.duration || 'N/A',
            instrText,
          ];

          vals.forEach((text, i) => {
            const isName = i === 1;
            doc.font(isName ? 'Helvetica-Bold' : 'Helvetica')
              .fontSize(isName ? 9 : 8.5)
              .fillColor(C.body);

            // Instructions column wraps; others are single-line
            if (i === 5) {
              doc.text(text, cx + 6, y + 7, { width: cW[i] - 12 });
            } else {
              doc.text(text, cx + 6, y + 8, {
                width: cW[i] - 12,
                lineBreak: false,
                ellipsis: true,
                align: i === 0 ? 'center' : 'left',
              });
            }
            cx += cW[i];
          });

          y += rowH;
        });

        // Bottom accent line
        hLine(doc, y, { color: C.teal, w: 1 });

      } else {
        doc.fontSize(10).fillColor(C.light).font('Helvetica-Oblique')
          .text('No medications prescribed.', MARGIN, y);
        y += 16;
      }

      y += 22;

      // ═══════════════════════════════════════════════
      //  6. ADDITIONAL NOTES (hidden if empty)
      // ═══════════════════════════════════════════════
      const notes = prescription?.notes?.trim();
      if (notes) {
        // Page-break guard
        if (y + 70 > doc.page.height - 100) {
          doc.addPage();
          y = 40;
        }

        // Label with icon-style pill
        roundRect(doc, MARGIN, y, 8, 14, 2, { fill: C.teal });
        doc.fontSize(10).fillColor(C.heading).font('Helvetica-Bold')
          .text('ADDITIONAL NOTES', MARGIN + 14, y + 1);
        y += 20;

        // Measure then draw
        const nH = doc.heightOfString(notes, { width: CONTENT_W - 28, font: 'Helvetica', fontSize: 9 });
        const boxH = Math.max(nH + 20, 38);

        roundRect(doc, MARGIN, y, CONTENT_W, boxH, 6, {
          fill: C.tealLight, stroke: C.tealMuted, lw: 0.5,
        });

        doc.fontSize(9).fillColor(C.body).font('Helvetica')
          .text(notes, MARGIN + 14, y + 10, { width: CONTENT_W - 28 });

        y += boxH + 18;
      }

      // ═══════════════════════════════════════════════
      //  7. SIGNATURE BLOCK + QR CODE
      // ═══════════════════════════════════════════════
      // We position this at least at a minimum Y so it doesn't crowd medication rows,
      // but also doesn't leave a huge gap.
      const sigMinY = doc.page.height - 170;
      if (y + 90 > doc.page.height - 60) {
        doc.addPage();
        y = 40;
      }
      y = Math.max(y + 10, sigMinY);

      hLine(doc, y, { color: C.subtle, w: 0.5 });
      y += 16;

      // QR code on the left
      if (qrBuffer) {
        try {
          doc.image(qrBuffer, MARGIN, y, { width: 72, height: 72 });
          doc.fontSize(6).fillColor(C.light).font('Helvetica')
            .text('Scan to verify', MARGIN, y + 74, { width: 72, align: 'center' });
        } catch {
          // Silently skip if image embedding fails
        }
      }

      // Signature area on the right
      const sigX = 370;
      const sigW = RIGHT_EDGE - sigX;

      // Signature line
      hLine(doc, y + 44, { x1: sigX, x2: RIGHT_EDGE, color: C.dark, w: 0.8 });

      doc.fontSize(12).fillColor(C.dark).font('Helvetica-Bold')
        .text(`Dr. ${prescription?.doctorName || 'N/A'}`, sigX, y + 50, { width: sigW, align: 'center' });

      doc.fontSize(8).fillColor(C.light).font('Helvetica-Oblique')
        .text('Digital Signature', sigX, y + 64, { width: sigW, align: 'center' });

      doc.fontSize(8).fillColor(C.teal).font('Helvetica-Bold')
        .text('WellNest', sigX, y + 76, { width: sigW, align: 'center' });

      // ═══════════════════════════════════════════════
      //  8. FOOTER  (every page)
      // ═══════════════════════════════════════════════
      const pages = doc.bufferedPageRange();
      for (let i = 0; i < pages.count; i++) {
        doc.switchToPage(i);

        const fY = doc.page.height - 42;
        hLine(doc, fY - 4, { color: C.teal, w: 0.4 });

        doc.fontSize(6.5).fillColor(C.light).font('Helvetica')
          .text(
            'Generated digitally by WellNest  •  This prescription is electronically generated and does not require a physical signature.',
            MARGIN, fY,
            { width: CONTENT_W, align: 'center' }
          );

        doc.fontSize(6).fillColor(C.subtle).font('Helvetica')
          .text(
            'For medical emergencies call your healthcare provider immediately.',
            MARGIN, fY + 10,
            { width: CONTENT_W, align: 'center' }
          );

        // Page number (right)
        if (pages.count > 1) {
          doc.fontSize(7).fillColor(C.light).font('Helvetica')
            .text(`Page ${i + 1} of ${pages.count}`, MARGIN, fY + 10, { width: CONTENT_W, align: 'right' });
        }
      }

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
};
