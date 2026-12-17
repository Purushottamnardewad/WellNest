const path = require('path');
const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const { TIME_ZONE, ageOn, clinicDay } = require('../../utils/clinicTime');

// Same letterhead as the bills and reports made by the website, see
// Frontend/src/utils/pdfPage.ts. Sizes are in points on A4.
const COLORS = {
  dark: '#134932',
  primary: '#1a6642',
  text: '#141a18',
  muted: '#545f5b',
  border: '#dfe5e2',
  dots: '#7d8a84',
  watermark: '#f4f7f6',
};
const FONT_FILES = {
  sans: 'Inter-Regular.ttf',
  serif: 'SourceSerif4-Regular.ttf',
  serifBold: 'SourceSerif4-SemiBold.ttf',
  italic: 'SourceSerif4-Italic.ttf',
};
const PAGE_WIDTH = 595.28;
const PAGE_HEIGHT = 841.89;
const MARGIN = 48;
const WIDTH = PAGE_WIDTH - MARGIN * 2;
const RIGHT = PAGE_WIDTH - MARGIN;
const BOTTOM = PAGE_HEIGHT - 68;
const SIGN_OFF = 96;

// The stethoscope from Frontend/public/icon.svg, on its 24 by 24 grid
const STETHOSCOPE =
  'M5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 12 0V4a2 2 0 0 0-2-2h-1M8 15v1a6 6 0 0 0 12 0v-4M22 10a2 2 0 1 1-4 0a2 2 0 1 1 4 0';

const LABEL = { size: 11.5, font: 'italic', color: COLORS.primary };
const SMALL = { size: 9.5, color: COLORS.muted };

const formatDate = (value) =>
  new Date(value).toLocaleDateString('en-IN', { dateStyle: 'medium', timeZone: TIME_ZONE });

const setStyle = (doc, { size = 10, font = 'sans', color = COLORS.text, width = WIDTH, align = 'left' }) => {
  doc.font(font).fontSize(size).fillColor(color);
  return { width, align, baseline: 'alphabetic', lineGap: size * 1.35 - doc.currentLineHeight() };
};

const heightOf = (doc, text, style) => {
  const options = setStyle(doc, style);
  return doc.heightOfString(text, options);
};

/** Writes text with its first line standing on y, and returns the height it took. */
const write = (doc, text, x, y, style = {}) => {
  const options = setStyle(doc, style);
  const height = doc.heightOfString(text, options);
  doc.text(text, x, y, options);
  return height;
};

const line = (doc, y, { color = COLORS.border, weight = 0.75, x1 = MARGIN, x2 = RIGHT } = {}) =>
  doc.moveTo(x1, y).lineTo(x2, y).lineWidth(weight).strokeColor(color).stroke();

const drawStethoscope = (doc, x, y, size, lineWidth, color) => {
  doc.save().translate(x, y).scale(size / 24);
  doc.lineWidth(lineWidth).lineCap('round').lineJoin('round').path(STETHOSCOPE).stroke(color);
  doc.restore();
};

const drawBackground = (doc) => {
  doc.rect(0, 0, PAGE_WIDTH, 6).fill(COLORS.primary);
  drawStethoscope(doc, 137, 300, 322, 1.4, COLORS.watermark);
};

/** Doctor on the left, WellNest on the right. Details that aren't known are left out. */
const drawLetterhead = (doc, doctorName, doctor) => {
  drawStethoscope(doc, RIGHT - 26, 42, 26, 2, COLORS.primary);
  write(doc, 'WellNest', MARGIN, 84, { size: 12, font: 'serifBold', color: COLORS.dark, align: 'right' });

  let y = 64;
  y += write(doc, `Dr. ${doctorName}`, MARGIN, y, { size: 24, font: 'serifBold', color: COLORS.dark, width: 400 }) - 11;
  if (doctor?.specialty) {
    y += write(doc, doctor.specialty, MARGIN, y, { size: 12.75, font: 'italic', color: COLORS.primary, width: 400 });
  }
  const details = [doctor?.qualifications, doctor?.licenseNumber && `Reg. no. ${doctor.licenseNumber}`];
  if (details.some(Boolean)) {
    y += write(doc, details.filter(Boolean).join('  ·  '), MARGIN, y, { ...SMALL, width: 400 });
  }
  y = Math.max(y, 96) + 6;
  line(doc, y, { color: COLORS.primary, weight: 1.5 });
  line(doc, y + 3, { color: COLORS.primary });
  return y + 40;
};

/** Labels with their values on dotted lines, like a form filled in by hand. */
const drawForm = (doc, y, fields) => {
  const gap = 20;
  const free = WIDTH - gap * (fields.length - 1);
  const shares = fields.reduce((sum, { share }) => sum + share, 0);
  let x = MARGIN;
  const heights = fields.map(({ label, value, share }) => {
    const end = x + (free * share) / shares;
    setStyle(doc, LABEL);
    const start = x + doc.widthOfString(label) + 7;
    write(doc, label, x, y, LABEL);
    const height = write(doc, value, start, y, { size: 12, font: 'serifBold', width: end - start });
    doc.dash(1, { space: 2 });
    line(doc, y + height - 10, { color: COLORS.dots, x1: start, x2: end });
    doc.undash();
    x = end + gap;
    return height;
  });
  return y + Math.max(...heights);
};

const describePatient = (patient, day) => {
  const age = ageOn(patient?.dateOfBirth, day);
  const years = age !== null && (age < 1 ? 'Under 1' : String(age));
  return [years, patient?.gender].filter(Boolean).join(', ');
};

const drawTitles = (doc, y) => {
  write(doc, 'Medicine', MARGIN, y + 12, LABEL);
  write(doc, 'How often', MARGIN, y + 12, { ...LABEL, align: 'right' });
  line(doc, y + 21, { color: COLORS.primary, weight: 1.1 });
  return y + 21;
};

/** A numbered list. Nothing is cut short: long names and instructions wrap. */
const drawMedicines = (doc, y, medications, newPage) => {
  const indent = 26;
  const sideWidth = 120;
  const nameStyle = { size: 14, font: 'serifBold', width: WIDTH - indent - sideWidth - 20 };
  const textStyle = { size: 10, color: COLORS.muted, width: nameStyle.width };
  const sideStyle = { size: 11.5, font: 'serifBold', width: sideWidth, align: 'right' };
  const sideNote = { ...SMALL, width: sideWidth, align: 'right' };

  y = drawTitles(doc, y);
  medications.forEach(({ name, dosage, frequency, duration, instructions }, index) => {
    const title = `${name}, ${dosage}`;
    // "for 7 days", so it can't be read as every 7 days
    const note = /^\d/.test(duration) ? `for ${duration}` : duration;
    const titleHeight = heightOf(doc, title, nameStyle);
    const sideHeight = frequency ? heightOf(doc, frequency, sideStyle) : 0;
    const height =
      21 +
      Math.max(
        titleHeight + heightOf(doc, instructions, textStyle),
        sideHeight + heightOf(doc, note, sideNote)
      );
    if (y + height > BOTTOM) y = drawTitles(doc, newPage());

    const top = y + 23;
    write(doc, `${index + 1}.`, MARGIN, top, { size: 13, font: 'serif', color: COLORS.primary });
    // The dosage continues the name in a lighter weight
    const options = setStyle(doc, nameStyle);
    doc.text(name, MARGIN + indent, top, { ...options, continued: true });
    doc.font('serif').fillColor(COLORS.muted).text(`  ${dosage}`, options);
    write(doc, instructions, MARGIN + indent, top + titleHeight - 2, textStyle);

    if (frequency) write(doc, frequency, RIGHT - sideWidth, top, sideStyle);
    write(doc, note, RIGHT - sideWidth, top + sideHeight, sideNote);

    y += height;
    line(doc, y);
  });
  return y;
};

const drawAdvice = (doc, y, notes, newPage) => {
  const style = { size: 12, font: 'serif' };
  const paragraphs = notes.split('\n').map((paragraph) => paragraph.trim() || ' ');
  if (y + 20 + heightOf(doc, paragraphs[0], style) > BOTTOM) y = newPage();
  write(doc, 'Advice', MARGIN, y, LABEL);
  y += 20;
  for (const paragraph of paragraphs) {
    if (y + heightOf(doc, paragraph, style) > BOTTOM) y = newPage() + 12;
    y += write(doc, paragraph, MARGIN, y, style);
  }
  return y;
};

const drawSignOff = (doc, prescription, doctor, qr) => {
  const y = BOTTOM - SIGN_OFF + 14;
  if (qr) {
    doc.image(qr, MARGIN, y, { width: 64 });
    write(doc, 'Scan for the number, patient, doctor and date', MARGIN + 76, y + 30, { ...SMALL, size: 9, width: 115 });
  }

  const width = 172;
  const x = RIGHT - width;
  line(doc, y + 30, { color: COLORS.text, x1: x });
  const used = write(doc, `Dr. ${prescription.doctorName}`, x, y + 45, { size: 12, font: 'serifBold', width, align: 'center' });
  if (doctor?.licenseNumber) {
    write(doc, `Reg. no. ${doctor.licenseNumber}`, x, y + 44 + used, { ...SMALL, size: 9, width, align: 'center' });
  }
};

const drawFooters = (doc, text) => {
  const { count } = doc.bufferedPageRange();
  for (let page = 0; page < count; page++) {
    doc.switchToPage(page);
    write(doc, text, MARGIN, PAGE_HEIGHT - 34, { ...SMALL, size: 9 });
    write(doc, `Page ${page + 1} of ${count}`, MARGIN, PAGE_HEIGHT - 34, { ...SMALL, size: 9, align: 'right' });
  }
};

/**
 * The prescription as a PDF. The patient and doctor add their age, gender,
 * specialty and registration number, and may be missing if an account is gone.
 */
exports.generatePrescriptionPDF = async (prescription, { patient = null, doctor = null } = {}) => {
  const number = String(prescription._id).slice(-8).toUpperCase();
  const date = formatDate(prescription.createdAt);
  const qr = await QRCode.toBuffer(
    [
      `WellNest prescription ${number}`,
      `Patient: ${prescription.patientName}`,
      `Doctor: Dr. ${prescription.doctorName}`,
      `Date: ${date}`,
    ].join('\n'),
    { width: 288, margin: 0, color: { dark: COLORS.dark, light: '#ffffff' } }
  ).catch(() => null);

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      // Everything is placed by hand, so pdfkit never adds a page of its own
      margin: 0,
      bufferPages: true,
      lang: 'en-IN',
      info: { Title: `Prescription for ${prescription.patientName}`, Author: 'WellNest' },
    });
    const parts = [];
    doc.on('data', (part) => parts.push(part));
    doc.on('end', () => resolve(Buffer.concat(parts)));
    doc.on('error', reject);

    for (const [name, file] of Object.entries(FONT_FILES)) {
      doc.registerFont(name, path.join(__dirname, '../../assets/fonts', file));
    }
    const newPage = () => {
      doc.addPage();
      drawBackground(doc);
      return MARGIN;
    };

    drawBackground(doc);
    let y = drawLetterhead(doc, prescription.doctorName, doctor);

    write(doc, 'Prescription', MARGIN, y, { size: 22.5, font: 'serifBold', color: COLORS.dark });
    write(doc, `No. ${number}`, MARGIN, y, { ...SMALL, align: 'right' });

    const about = describePatient(patient, clinicDay(new Date(prescription.createdAt)));
    y = drawForm(doc, y + 34, [
      { label: 'Patient', value: prescription.patientName, share: 1.5 },
      ...(about ? [{ label: 'Age', value: about, share: 0.9 }] : []),
      { label: 'Date', value: date, share: 1 },
    ]);

    y = drawMedicines(doc, y + 22, prescription.medications, newPage);

    const notes = prescription.notes?.trim();
    if (notes) y = drawAdvice(doc, y + 32, notes, newPage);

    if (y > BOTTOM - SIGN_OFF) newPage();
    drawSignOff(doc, prescription, doctor, qr);

    drawFooters(doc, `Prescription no. ${number} for ${prescription.patientName}`);
    doc.end();
  });
};
