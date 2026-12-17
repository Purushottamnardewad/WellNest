import type { jsPDF } from 'jspdf';
import sansUrl from '@/assets/fonts/Inter-Regular.ttf?url';
import sansBoldUrl from '@/assets/fonts/Inter-SemiBold.ttf?url';
import italicUrl from '@/assets/fonts/SourceSerif4-Italic.ttf?url';
import serifUrl from '@/assets/fonts/SourceSerif4-Regular.ttf?url';
import serifBoldUrl from '@/assets/fonts/SourceSerif4-SemiBold.ttf?url';
import type { Letterhead } from './api';

/**
 * The doctor's letterhead that bills and reports are written on. Sizes are in
 * points on A4. Prescriptions are drawn by the API in the same style, see
 * Backend/src/modules/prescription/prescription.service.js
 */
export const COLORS = {
  dark: '#134932',
  primary: '#1a6642',
  text: '#141a18',
  muted: '#545f5b',
  border: '#dfe5e2',
  dots: '#7d8a84',
  watermark: '#f4f7f6',
  warning: '#8c4a06',
};

export const MARGIN = 48;
const BOTTOM = 68;

const FONTS = { sans: sansUrl, sansBold: sansBoldUrl, serif: serifUrl, serifBold: serifBoldUrl, italic: italicUrl };

type Style = {
  size?: number;
  font?: keyof typeof FONTS;
  color?: string;
  align?: 'left' | 'right' | 'center';
  /** Wraps the text to fit. */
  width?: number;
};
type Column = { title: string; width: number; align?: 'left' | 'right' };

const LABEL: Style = { size: 11.5, font: 'italic', color: COLORS.primary };
const SMALL: Style = { size: 9.5, font: 'sans', color: COLORS.muted };

const toBase64 = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error('Could not load the fonts for the PDF');
  const bytes = new Uint8Array(await response.arrayBuffer());
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));
};

// The stethoscope from public/icon.svg, on its 24 by 24 grid
const STETHOSCOPE: [string, number[]][] = [
  ['m', [5, 2]], ['l', [4, 2]], ['c', [2.9, 2, 2, 2.9, 2, 4]], ['l', [2, 9]],
  ['c', [2, 12.31, 4.69, 15, 8, 15]], ['c', [11.31, 15, 14, 12.31, 14, 9]],
  ['l', [14, 4]], ['c', [14, 2.9, 13.1, 2, 12, 2]], ['l', [11, 2]],
  ['m', [8, 15]], ['l', [8, 16]], ['c', [8, 19.31, 10.69, 22, 14, 22]],
  ['c', [17.31, 22, 20, 19.31, 20, 16]], ['l', [20, 12]],
];

const drawStethoscope = (doc: jsPDF, x: number, y: number, size: number, lineWidth: number, color: string) => {
  const scale = size / 24;
  const place = (values: number[]) => values.map((value, i) => (i % 2 ? y : x) + value * scale);

  doc.setDrawColor(color).setLineWidth(lineWidth * scale).setLineCap('round').setLineJoin('round');
  doc.path(STETHOSCOPE.map(([op, c]) => ({ op, c: place(c) }))).stroke();
  const [cx, cy] = place([20, 10]);
  doc.circle(cx, cy, 2 * scale, 'S');
};

interface PdfOptions {
  title: string;
  /** Next to the title, such as the number of a bill. */
  reference: string;
  doctorName: string;
  doctor?: Letterhead;
}

/** Starts a PDF with the doctor's letterhead and a title. */
export const createPdf = async ({ title, reference, doctorName, doctor = {} }: PdfOptions) => {
  const [{ default: JsPDF }, ...fonts] = await Promise.all([
    // Big, so it's only downloaded when someone makes a PDF
    import('jspdf'),
    ...Object.entries(FONTS).map(async ([name, url]) => ({ name, data: await toBase64(url) })),
  ]);
  const doc = new JsPDF({ unit: 'pt', format: 'a4', compress: true });
  for (const { name, data } of fonts) {
    doc.addFileToVFS(`${name}.ttf`, data).addFont(`${name}.ttf`, name, 'normal');
  }
  doc.setProperties({ title: `WellNest ${title.toLowerCase()}`, author: 'WellNest' });
  doc.setLanguage('en-GB');

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const width = pageWidth - MARGIN * 2;
  const right = pageWidth - MARGIN;

  const setStyle = ({ size = 10, font = 'sans', color = COLORS.text }: Style) =>
    doc.setFont(font, 'normal').setFontSize(size).setTextColor(color);

  const wrap = (value: string, style: Style): string[] => {
    setStyle(style);
    return style.width ? doc.splitTextToSize(value, style.width) : [value];
  };

  const drawBackground = () => {
    doc.setFillColor(COLORS.primary).rect(0, 0, pageWidth, 6, 'F');
    drawStethoscope(doc, 137, 300, 322, 1.4, COLORS.watermark);
  };

  const pdf = {
    doc,
    width,
    right,
    /** Where the next thing goes. */
    y: 64,

    /** Writes text with its first line standing on y, and returns the height it took. */
    text(value: string, x: number, y: number, style: Style = {}) {
      const lines = wrap(value, style);
      const lineHeight = (style.size ?? 10) * 1.35;
      lines.forEach((line, i) => doc.text(line, x, y + i * lineHeight, { align: style.align ?? 'left' }));
      return lines.length * lineHeight;
    },

    line(y: number, { color = COLORS.border, weight = 0.75, x1 = MARGIN, x2 = right, dotted = false } = {}) {
      doc.setDrawColor(color).setLineWidth(weight).setLineCap('butt');
      if (dotted) doc.setLineDashPattern([1, 2], 0);
      doc.line(x1, y, x2, y);
      doc.setLineDashPattern([], 0);
    },

    /** Moves to a new page if something this tall doesn't fit on this one. */
    makeRoom(height: number) {
      if (pdf.y + height <= pageHeight - BOTTOM) return false;
      doc.addPage();
      drawBackground();
      pdf.y = 48;
      return true;
    },

    heading(value: string, note = '') {
      pdf.text(value, MARGIN, pdf.y, { size: 15, font: 'serifBold', color: COLORS.dark });
      if (note) pdf.text(note, right, pdf.y, { ...SMALL, align: 'right' });
    },

    /** Labels with their values on dotted lines, like a form filled in by hand. */
    form(fields: { label: string; value: string; share: number }[]) {
      const gap = 20;
      const free = width - gap * (fields.length - 1);
      const shares = fields.reduce((sum, { share }) => sum + share, 0);
      let x = MARGIN;
      const heights = fields.map(({ label, value, share }) => {
        const end = x + (free * share) / shares;
        setStyle(LABEL);
        const start = x + doc.getTextWidth(label) + 7;
        pdf.text(label, x, pdf.y, LABEL);
        const height = pdf.text(value, start, pdf.y, { size: 12, font: 'serifBold', width: end - start });
        pdf.line(pdf.y + height - 10, { color: COLORS.dots, x1: start, x2: end, dotted: true });
        x = end + gap;
        return height;
      });
      pdf.y += Math.max(...heights);
    },

    /** Long text wraps, and the titles are repeated on every new page. */
    table(columns: Column[], rows: string[][], { size = 12.5, padding = 12 } = {}) {
      const lineHeight = size * 1.35;
      const place = (column: Column, x: number) => (column.align === 'right' ? x + column.width : x);
      const draw = (cells: string[][], y: number, style: Style) => {
        let x = MARGIN;
        columns.forEach((column, i) => {
          setStyle(style);
          cells[i].forEach((line, n) => doc.text(line, place(column, x), y + n * lineHeight, { align: column.align ?? 'left' }));
          x += column.width;
        });
      };
      const drawTitles = () => {
        draw(columns.map(({ title: name }) => [name]), pdf.y + 12, LABEL);
        pdf.y += 21;
        pdf.line(pdf.y, { color: COLORS.primary, weight: 1.1 });
      };

      pdf.makeRoom(60);
      drawTitles();
      const style: Style = { size, font: 'serif' };
      for (const row of rows) {
        const cells = row.map((value, i) => wrap(value, { ...style, width: columns[i].width - (columns[i].align === 'right' ? 0 : 16) }));
        const height = Math.max(...cells.map((lines) => lines.length)) * lineHeight + padding * 2 - 4;
        if (pdf.makeRoom(height)) drawTitles();
        draw(cells, pdf.y + padding + size * 0.75, style);
        pdf.y += height;
        pdf.line(pdf.y);
      }
    },

    /** Like a rubber stamp, a little crooked. Its middle is at x and y. */
    stamp(value: string, note: string, x: number, y: number, color: string) {
      const angle = (11 * Math.PI) / 180;
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      // The transformation counts from the bottom of the page
      const up = pageHeight - y;
      const w = value.length > 4 ? 138 : 112;
      const h = note ? 56 : 44;

      doc.saveGraphicsState();
      doc.setCurrentTransformationMatrix(doc.Matrix(cos, sin, -sin, cos, x - x * cos + up * sin, up - x * sin - up * cos));
      doc.setDrawColor(color).setLineWidth(1.1);
      doc.roundedRect(x - w / 2, y - h / 2, w, h, 7, 7, 'S');
      doc.roundedRect(x - w / 2 + 3, y - h / 2 + 3, w - 6, h - 6, 5, 5, 'S');
      setStyle({ size: 25, font: 'sansBold', color });
      doc.text(value, x - (doc.getTextWidth(value) + (value.length - 1) * 2) / 2, y + (note ? 4 : 9), { charSpace: 2 });
      if (note) pdf.text(note, x, y + 18, { size: 9, font: 'sansBold', color, align: 'center' });
      doc.restoreGraphicsState();
    },

    /** Adds the footer to every page and downloads the file. */
    save(fileName: string, note: string) {
      const pages = doc.getNumberOfPages();
      for (let page = 1; page <= pages; page++) {
        doc.setPage(page);
        pdf.text(note, MARGIN, pageHeight - 34, { ...SMALL, size: 9 });
        pdf.text(`Page ${page} of ${pages}`, right, pageHeight - 34, { ...SMALL, size: 9, align: 'right' });
      }
      doc.save(fileName);
    },
  };

  drawBackground();

  // Doctor on the left, WellNest on the right
  drawStethoscope(doc, right - 26, 42, 26, 2, COLORS.primary);
  pdf.text('WellNest', right, 84, { size: 12, font: 'serifBold', color: COLORS.dark, align: 'right' });
  pdf.y += pdf.text(`Dr. ${doctorName}`, MARGIN, pdf.y, { size: 24, font: 'serifBold', color: COLORS.dark, width: 400 }) - 11;
  if (doctor.specialty) {
    pdf.y += pdf.text(doctor.specialty, MARGIN, pdf.y, { size: 12.75, font: 'italic', color: COLORS.primary, width: 400 });
  }
  const details = [doctor.qualifications, doctor.licenseNumber && `Reg. no. ${doctor.licenseNumber}`].filter(Boolean).join('  ·  ');
  if (details) pdf.y += pdf.text(details, MARGIN, pdf.y, { ...SMALL, width: 400 });
  pdf.y = Math.max(pdf.y, 96) + 6;
  pdf.line(pdf.y, { color: COLORS.primary, weight: 1.5 });
  pdf.line(pdf.y + 3, { color: COLORS.primary });

  pdf.y += 40;
  pdf.text(title, MARGIN, pdf.y, { size: 22.5, font: 'serifBold', color: COLORS.dark });
  pdf.text(reference, right, pdf.y, { ...SMALL, align: 'right' });
  pdf.y += 34;

  return pdf;
};
