import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { StoreDeltaRecord, VisitRecord } from '../types/immersion';
import { buildReportSummary, pdfText, ReportSummaryPayload } from './reportData';

type Rgb = [number, number, number];

const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN = 9;
const CONTENT_W = PAGE_W - MARGIN * 2; // 192mm

const C = {
  navy: [15, 23, 42] as Rgb,
  slate700: [51, 65, 85] as Rgb,
  slate600: [71, 85, 105] as Rgb,
  slate500: [100, 116, 139] as Rgb,
  slate400: [148, 163, 184] as Rgb,
  slate200: [226, 232, 240] as Rgb,
  slate100: [241, 245, 249] as Rgb,
  slate50: [248, 250, 252] as Rgb,
  white: [255, 255, 255] as Rgb,
  orange: [234, 88, 12] as Rgb,
  orangeBg: [255, 237, 213] as Rgb,
  emerald: [21, 128, 61] as Rgb,
  emeraldBg: [220, 252, 231] as Rgb,
  emeraldSoft: [236, 253, 245] as Rgb,
  amber: [180, 83, 9] as Rgb,
  amberBar: [217, 119, 6] as Rgb,
  amberBg: [254, 243, 199] as Rgb,
  amberSoft: [255, 251, 235] as Rgb,
  red: [185, 28, 28] as Rgb,
  redBg: [254, 226, 226] as Rgb,
  indigo: [79, 70, 229] as Rgb,
  sky: [2, 132, 199] as Rgb,
  green: [22, 163, 74] as Rgb,
  lime: [34, 197, 94] as Rgb,
};

function hexToRgb(hex: string): Rgb {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return C.slate700;
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function scoreColor(val: number | null): Rgb {
  if (val === null) return C.slate400;
  if (val >= 85) return C.emerald;
  if (val >= 70) return C.amberBar;
  return C.red;
}

function scoreCellStyle(val: number | null): { fillColor: Rgb; textColor: Rgb } {
  if (val === null) return { fillColor: C.slate100, textColor: C.slate400 };
  if (val >= 90) return { fillColor: C.emeraldBg, textColor: [6, 78, 59] };
  if (val >= 85) return { fillColor: C.emeraldSoft, textColor: C.emerald };
  if (val >= 75) return { fillColor: C.amberSoft, textColor: C.amber };
  if (val >= 70) return { fillColor: [255, 247, 237], textColor: [154, 52, 18] };
  return { fillColor: C.redBg, textColor: C.red };
}

function deltaCellStyle(val: number | null): { fillColor: Rgb; textColor: Rgb } {
  if (val === null) return { fillColor: C.white, textColor: C.slate400 };
  if (val > 2) return { fillColor: C.emeraldSoft, textColor: C.emerald };
  if (val < -2) return { fillColor: C.redBg, textColor: C.red };
  return { fillColor: C.slate50, textColor: C.slate600 };
}

function fmt(val: number | null, digits = 1): string {
  return val !== null && Number.isFinite(val) ? val.toFixed(digits) : 'N/A';
}

function fmtDelta(val: number | null): string {
  if (val === null || !Number.isFinite(val)) return '-';
  return `${val > 0 ? '+' : ''}${val.toFixed(1)}`;
}

function getLastTableY(doc: jsPDF, fallback: number): number {
  const anyDoc = doc as unknown as { lastAutoTable?: { finalY: number } };
  return anyDoc.lastAutoTable?.finalY ?? fallback;
}

function drawFooter(doc: jsPDF, pageNum: number, totalPages: number, generatedAt: string) {
  doc.setDrawColor(...C.slate200);
  doc.setLineWidth(0.25);
  doc.line(MARGIN, PAGE_H - 9, PAGE_W - MARGIN, PAGE_H - 9);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(...C.slate500);
  doc.text('EIGER Store Immersion Analytics Hub | Sumber: Google Sheets Live (Tanpa PII Observer)', MARGIN, PAGE_H - 5.5);
  doc.text(`Dicetak: ${pdfText(generatedAt)}  |  Halaman ${pageNum} / ${totalPages}`, PAGE_W - MARGIN, PAGE_H - 5.5, {
    align: 'right',
  });
}

function drawSubHeader(doc: jsPDF, title: string, rightLabel: string) {
  doc.setFillColor(...C.navy);
  doc.rect(MARGIN, 8, CONTENT_W, 9.5, 'F');
  doc.setFillColor(...C.orange);
  doc.rect(MARGIN, 8, 2.2, 9.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(...C.white);
  doc.text(pdfText(title), MARGIN + 5, 14.1);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(203, 213, 225);
  doc.text(pdfText(rightLabel), PAGE_W - MARGIN - 3.5, 14.0, { align: 'right' });
}

function drawSectionTitle(doc: jsPDF, x: number, y: number, title: string, subtitle?: string) {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.setTextColor(...C.navy);
  doc.text(pdfText(title), x, y);
  if (subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.3);
    doc.setTextColor(...C.slate500);
    doc.text(pdfText(subtitle), x, y + 3.2);
  }
}

function drawDashedLine(
  doc: jsPDF,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: Rgb,
  dash = 1.2,
  gap = 1.0,
) {
  doc.setDrawColor(...color);
  doc.setLineWidth(0.28);
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.sqrt(dx * dx + dy * dy);
  if (len <= 0) return;
  const steps = Math.floor(len / (dash + gap));
  for (let i = 0; i <= steps; i++) {
    const t0 = (i * (dash + gap)) / len;
    const t1 = Math.min(1, (i * (dash + gap) + dash) / len);
    doc.line(x1 + dx * t0, y1 + dy * t0, x1 + dx * t1, y1 + dy * t1);
  }
}

// === PAGE 1 BUILDER ===
function renderPage1(doc: jsPDF, data: ReportSummaryPayload) {
  // Header Banner (8..26mm)
  doc.setFillColor(...C.navy);
  doc.rect(MARGIN, 8, CONTENT_W, 18, 'F');
  doc.setFillColor(...C.orange);
  doc.rect(MARGIN, 8, 2.8, 18, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13.5);
  doc.setTextColor(...C.white);
  doc.text('EIGER Store Immersion — Executive Summary', MARGIN + 6, 15.8);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(203, 213, 225);
  doc.text(
    pdfText(`Cakupan: ${data.scopeLabel}  |  Periode: ${data.dateRangeLabel}  |  ${data.totalVisits} Kunjungan, ${data.uniqueStores} Store Unik`),
    MARGIN + 6,
    21.5,
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.8);
  doc.setTextColor(251, 146, 60);
  doc.text('MYSTERY SHOPPER REPORT', PAGE_W - MARGIN - 4, 15.0, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  doc.setTextColor(203, 213, 225);
  doc.text(pdfText(`Dicetak: ${data.generatedAt}`), PAGE_W - MARGIN - 4, 21.3, { align: 'right' });

  // KPI Strip (29..45mm) — 6 crisp cards
  const kpiY = 29;
  const kpiH = 16;
  const gap = 2;
  const cardW = (CONTENT_W - gap * 5) / 6;

  const kpis = [
    {
      label: 'OVERALL SCORE',
      value: `${fmt(data.overallScore)}`,
      unit: '/100',
      sub: `${data.excellentCount} Exc | ${data.stableCount} Stb | ${data.priorityCount} Pr`,
      accent: scoreColor(data.overallScore),
    },
    {
      label: 'KUNJUNGAN / STORE',
      value: `${data.totalVisits}`,
      unit: `/ ${data.uniqueStores} st`,
      sub: `${data.multiVisitCount} store multi-visit`,
      accent: C.navy,
    },
    {
      label: 'PRIORITY WATCHLIST',
      value: `${data.priorityWatchlistStores}`,
      unit: 'store',
      sub: `${data.belowTargetStores} skor <70 / ind <=2`,
      accent: data.priorityWatchlistStores > 0 ? C.red : C.emerald,
    },
    {
      label: 'RATA-RATA DELTA',
      value: fmtDelta(data.avgDelta),
      unit: 'poin',
      sub: `${data.improvedCount}(+) ${data.stableDeltaCount}(=) ${data.declinedCount}(-)`,
      accent: data.avgDelta === null ? C.slate400 : data.avgDelta > 2 ? C.emerald : data.avgDelta < -2 ? C.red : C.slate600,
    },
    {
      label: 'TERLEMAH',
      value: fmt(data.weakestIndicator?.score100 ?? null),
      unit: data.weakestIndicator ? `(${fmt(data.weakestIndicator.avg5)}/5)` : '',
      sub: pdfText(data.weakestIndicator?.shortLabel ?? '-'),
      accent: C.orange,
    },
    {
      label: 'KELENGKAPAN FOTO',
      value: data.avgPhotoCompleteness !== null ? `${Math.round(data.avgPhotoCompleteness)}%` : '-',
      unit: 'non-skor',
      sub: `${data.totalCuratedPhotos} terkurasi unik`,
      accent: C.sky,
    },
  ];

  kpis.forEach((k, idx) => {
    const x = MARGIN + idx * (cardW + gap);
    doc.setFillColor(...C.white);
    doc.setDrawColor(...C.slate200);
    doc.setLineWidth(0.25);
    doc.roundedRect(x, kpiY, cardW, kpiH, 1.2, 1.2, 'FD');
    doc.setFillColor(...k.accent);
    doc.rect(x, kpiY, cardW, 1.1, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.4);
    doc.setTextColor(...C.slate500);
    doc.text(k.label, x + 2, kpiY + 4.2);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(...(idx === 2 || idx === 3 || idx === 4 ? k.accent : C.navy));
    doc.text(k.value, x + 2, kpiY + 10.2);

    const valW = doc.getTextWidth(k.value);
    if (k.unit) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(5.8);
      doc.setTextColor(...C.slate400);
      doc.text(k.unit, x + 2.6 + valW, kpiY + 10.0);
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.4);
    doc.setTextColor(...C.slate600);
    doc.text(k.sub, x + 2, kpiY + 13.8, { maxWidth: cardW - 3.5 });
  });

  // Narasi Eksekutif Otomatis (48..81mm)
  const narY = 48;
  const narH = 33;
  doc.setFillColor(...C.slate50);
  doc.setDrawColor(...C.slate200);
  doc.setLineWidth(0.25);
  doc.roundedRect(MARGIN, narY, CONTENT_W, narH, 1.2, 1.2, 'FD');
  doc.setFillColor(...C.orange);
  doc.rect(MARGIN, narY, 1.4, narH, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.6);
  doc.setTextColor(...C.navy);
  doc.text('NARASI EKSEKUTIF & INSIGHT UTAMA', MARGIN + 4, narY + 4.8);

  const colW = (CONTENT_W - 12) / 2;
  const titles = ['Posisi Performa Nasional', 'Kekuatan & Bottleneck Pilar', 'Momentum Kunjungan Ulang', 'Suara Lapangan & Foto'];
  data.executiveNarratives.slice(0, 4).forEach((text, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const tx = MARGIN + 4 + col * (colW + 4);
    const ty = narY + 9.2 + row * 12;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.2);
    doc.setTextColor(...C.slate700);
    doc.text(`${i + 1}. ${titles[i]}`, tx, ty);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.95);
    doc.setTextColor(...C.slate600);
    const lines = doc.splitTextToSize(text, colW);
    doc.text(lines.slice(0, 3), tx, ty + 3.0);
  });

  // 2-Column Vector Visual Row (84..139mm)
  const visY = 84;
  const visH = 55;
  const leftW = 90;
  const rightX = MARGIN + leftW + 4;
  const rightW = CONTENT_W - leftW - 4;

  // Left card: 4 Pilar Horizontal Bar Chart
  doc.setFillColor(...C.white);
  doc.setDrawColor(...C.slate200);
  doc.roundedRect(MARGIN, visY, leftW, visH, 1.2, 1.2, 'FD');
  drawSectionTitle(doc, MARGIN + 3.5, visY + 5, 'Performa 4 Pilar Utama (0-100)', 'Bobot setara 25% | Garis putus = Target Excellent 85');

  const barAreaX = MARGIN + 3.5;
  const barTrackX = MARGIN + 36;
  const barTrackW = 42;
  const barStartY = visY + 15;
  const barStep = 9.5;
  const targetX = barTrackX + (85 / 100) * barTrackW;

  // Reference line 85
  drawDashedLine(doc, targetX, barStartY - 3, targetX, barStartY + barStep * 3.7, C.emerald);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.2);
  doc.setTextColor(...C.emerald);
  doc.text('Target 85', targetX, barStartY - 4.2, { align: 'center' });

  data.pillarSummaries.forEach((p, idx) => {
    const y = barStartY + idx * barStep;
    const score = p.score100 ?? 0;
    const fillW = Math.max(0, Math.min(100, score) / 100) * barTrackW;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.2);
    doc.setTextColor(...C.slate700);
    doc.text(pdfText(p.shortLabel), barAreaX, y + 3.4);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.2);
    doc.setTextColor(...C.slate400);
    doc.text(`n=${p.validCount}${p.naCount > 0 ? ` | N/A=${p.naCount}` : ''}`, barAreaX, y + 6.2);

    // Track
    doc.setFillColor(...C.slate100);
    doc.roundedRect(barTrackX, y + 0.5, barTrackW, 4.6, 0.8, 0.8, 'F');
    // Bar
    doc.setFillColor(...scoreColor(p.score100));
    doc.roundedRect(barTrackX, y + 0.5, fillW, 4.6, 0.8, 0.8, 'F');

    // Score value
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.5);
    doc.setTextColor(...C.navy);
    doc.text(`${fmt(p.score100)}`, barTrackX + barTrackW + 2, y + 3.6);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.1);
    doc.setTextColor(...C.slate500);
    doc.text(`${fmt(p.avg5)}/5`, barTrackX + barTrackW + 2, y + 6.2);
  });

  // Mini band legend inside pillar card
  doc.setFontSize(5.1);
  doc.setTextColor(...C.slate500);
  doc.setFillColor(...C.emerald);
  doc.rect(MARGIN + 3.5, visY + visH - 4.8, 2.2, 2.2, 'F');
  doc.text('>=85 Excellent', MARGIN + 6.5, visY + visH - 3.0);
  doc.setFillColor(...C.amberBar);
  doc.rect(MARGIN + 25, visY + visH - 4.8, 2.2, 2.2, 'F');
  doc.text('70-84.9 Stabil', MARGIN + 28, visY + visH - 3.0);
  doc.setFillColor(...C.red);
  doc.rect(MARGIN + 46, visY + visH - 4.8, 2.2, 2.2, 'F');
  doc.text('<70 Priority', MARGIN + 49, visY + visH - 3.0);

  // Right card: Trend Line Chart
  doc.setFillColor(...C.white);
  doc.setDrawColor(...C.slate200);
  doc.roundedRect(rightX, visY, rightW, visH, 1.2, 1.2, 'FD');
  drawSectionTitle(
    doc,
    rightX + 3.5,
    visY + 5,
    'Tren Penilaian per Tanggal Kunjungan',
    `${data.trendSeries.length} tanggal unik | Skala 40-100`,
  );

  const tx0 = rightX + 10;
  const ty0 = visY + 13;
  const tw = rightW - 14.5;
  const th = visH - 22;
  const yMin = 40;
  const yMax = 100;
  const mapY = (v: number) => ty0 + ((yMax - Math.max(yMin, Math.min(yMax, v))) / (yMax - yMin)) * th;

  // Grid & Y labels
  [40, 55, 70, 85, 100].forEach((tick) => {
    const gy = mapY(tick);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5);
    doc.setTextColor(...C.slate400);
    doc.text(String(tick), tx0 - 1.5, gy + 1.4, { align: 'right' });
    if (tick === 85) drawDashedLine(doc, tx0, gy, tx0 + tw, gy, C.emerald);
    else if (tick === 70) drawDashedLine(doc, tx0, gy, tx0 + tw, gy, C.amberBar);
    else {
      doc.setDrawColor(...C.slate100);
      doc.setLineWidth(0.2);
      doc.line(tx0, gy, tx0 + tw, gy);
    }
  });

  const validTrend = data.trendSeries.filter((p) => p.overall !== null);
  if (validTrend.length >= 2) {
    doc.setDrawColor(...C.navy);
    doc.setLineWidth(0.55);
    const points = validTrend.map((p, idx) => ({
      x: tx0 + (idx / (validTrend.length - 1)) * tw,
      y: mapY(p.overall as number),
      label: p.shortDate,
      val: p.overall as number,
    }));
    for (let i = 0; i < points.length - 1; i++) {
      doc.line(points[i].x, points[i].y, points[i + 1].x, points[i + 1].y);
    }
    points.forEach((pt) => {
      doc.setFillColor(...scoreColor(pt.val));
      doc.circle(pt.x, pt.y, 0.85, 'F');
    });
    // X axis labels (first, middle, last + min/max highlights)
    const labelIdx = Array.from(new Set([0, Math.floor(points.length / 2), points.length - 1]));
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5);
    doc.setTextColor(...C.slate500);
    labelIdx.forEach((li) => {
      const align = li === 0 ? 'left' : li === points.length - 1 ? 'right' : 'center';
      doc.text(pdfText(points[li].label), points[li].x, ty0 + th + 3.8, { align });
    });
    // Mark peak & trough with subtle white backing so dashed/solid lines never cross text
    const minPt = points.reduce((a, b) => (b.val < a.val ? b : a));
    const maxPt = points.reduce((a, b) => (b.val > a.val ? b : a));
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(4.9);

    const maxTxt = maxPt.val.toFixed(1);
    const maxW = doc.getTextWidth(maxTxt) + 1.4;
    const maxLy = Math.max(ty0 - 1.2, maxPt.y - 2.3);
    doc.setFillColor(...C.white);
    doc.rect(maxPt.x - maxW / 2, maxLy - 1.8, maxW, 2.4, 'F');
    doc.setTextColor(...C.emerald);
    doc.text(maxTxt, maxPt.x, maxLy, { align: 'center' });

    const minTxt = minPt.val.toFixed(1);
    const minW = doc.getTextWidth(minTxt) + 1.4;
    const minLy = Math.min(ty0 + th - 0.5, minPt.y + 3.4);
    doc.setFillColor(...C.white);
    doc.rect(minPt.x - minW / 2, minLy - 1.8, minW, 2.4, 'F');
    doc.setTextColor(...C.red);
    doc.text(minTxt, minPt.x, minLy, { align: 'center' });
  } else if (validTrend.length === 1) {
    const cx = tx0 + tw / 2;
    const cy = mapY(validTrend[0].overall as number);
    doc.setFillColor(...C.orange);
    doc.circle(cx, cy, 1.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6);
    doc.setTextColor(...C.navy);
    doc.text(`${validTrend[0].shortDate}: ${fmt(validTrend[0].overall)}`, cx, cy - 3, { align: 'center' });
  }

  // Inline legend for trend
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5);
  doc.setTextColor(...C.slate500);
  doc.text('Garis hijau = Target 85  |  Garis kuning = Batas Stabil 70  |  Label menampilkan puncak & titik terendah', tx0, visY + visH - 2.6);

  // 14-Indicator Diagnostic Ranking + Inline 100% Stacked Distribution Bar (142..283mm)
  drawSectionTitle(
    doc,
    MARGIN,
    144.2,
    'Diagnostik 14 Indikator & Distribusi Skala 1-5 (Terendah ke Tertinggi)',
    'Bar warna: Merah (1) | Oranye (2) | Kuning (3) | Hijau Muda (4) | Hijau Tua (5)  --  N/A dikecualikan dari penyebut',
  );

  const scaleColors: Rgb[] = [C.red, C.orange, C.amberBar, C.lime, C.emerald];

  autoTable(doc, {
    startY: 149.2,
    margin: { left: MARGIN, right: MARGIN, bottom: 11 },
    theme: 'grid',
    head: [['Indikator', 'Pilar', 'Skor', '1-5', 'Distribusi Skala 1-5 (100% Stacked)', 'Top(5)', '1-2', 'n / N/A']],
    body: data.indicatorDistributions.map((ind) => [
      pdfText(ind.label),
      pdfText(ind.pillarLabel),
      fmt(ind.score100),
      fmt(ind.avg5),
      '', // Drawn as vector stacked bar in didDrawCell
      `${ind.topBoxPct}%`,
      `${ind.bottomTwoPct}%`,
      `${ind.validCount}/${ind.naCount}`,
    ]),
    styles: {
      fontSize: 6.2,
      cellPadding: { top: 2.35, bottom: 2.35, left: 2.0, right: 2.0 },
      lineColor: C.slate200,
      lineWidth: 0.15,
      textColor: C.slate700,
      valign: 'middle',
    },
    headStyles: {
      fillColor: C.navy,
      textColor: C.white,
      fontSize: 6.1,
      fontStyle: 'bold',
      cellPadding: { top: 2.4, bottom: 2.4, left: 2.0, right: 2.0 },
    },
    columnStyles: {
      0: { cellWidth: 42, fontStyle: 'bold', textColor: C.navy },
      1: { cellWidth: 23, textColor: C.slate600 },
      2: { cellWidth: 14, halign: 'right', fontStyle: 'bold' },
      3: { cellWidth: 12, halign: 'right' },
      4: { cellWidth: 61 },
      5: { cellWidth: 13, halign: 'right', textColor: C.emerald, fontStyle: 'bold' },
      6: { cellWidth: 13, halign: 'right' },
      7: { cellWidth: 14, halign: 'center', textColor: C.slate500 },
    },
    didParseCell: (hook) => {
      if (hook.section !== 'body') return;
      const row = data.indicatorDistributions[hook.row.index];
      if (!row) return;
      if (hook.column.index === 2) {
        const st = scoreCellStyle(row.score100);
        hook.cell.styles.fillColor = st.fillColor;
        hook.cell.styles.textColor = st.textColor;
      }
      if (hook.column.index === 6 && row.bottomTwoPct > 0) {
        hook.cell.styles.textColor = C.red;
        hook.cell.styles.fontStyle = 'bold';
      }
    },
    didDrawCell: (hook) => {
      if (hook.section !== 'body' || hook.column.index !== 4) return;
      const row = data.indicatorDistributions[hook.row.index];
      if (!row || row.validCount === 0) return;

      const padX = 2.0;
      const barW = hook.cell.width - padX * 2;
      const barH = 4.2;
      const bx = hook.cell.x + padX;
      const by = hook.cell.y + (hook.cell.height - barH) / 2;
      const pcts = [row.s1Pct, row.s2Pct, row.s3Pct, row.s4Pct, row.s5Pct];
      const totalPct = pcts.reduce((a, b) => a + b, 0) || 100;

      let cursorX = bx;
      pcts.forEach((pct, sIdx) => {
        if (pct <= 0) return;
        const segW = (pct / totalPct) * barW;
        doc.setFillColor(...scaleColors[sIdx]);
        doc.rect(cursorX, by, segW, barH, 'F');
        if (pct >= 14) {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(4.7);
          doc.setTextColor(...C.white);
          doc.text(`${Math.round(pct)}%`, cursorX + segW / 2, by + 3.0, { align: 'center' });
        }
        cursorX += segW;
      });
    },
  });

  drawFooter(doc, 1, 3, data.generatedAt);
}

// === PAGE 2 BUILDER ===
function renderPage2(doc: jsPDF, data: ReportSummaryPayload) {
  doc.addPage();
  drawSubHeader(
    doc,
    '02. Perbandingan Segmen, Konteks Operasional & Progresi K1 vs K2',
    `${data.cityRows.length} Kota  |  ${data.multiVisitCount} Store Multi-Visit`,
  );

  // 2-Column Visual Row (21..72mm)
  const visY = 21;
  const visH = 51;
  const cardW = (CONTENT_W - 4) / 2;
  const rightX = MARGIN + cardW + 4;

  // Left: Flagship vs Store Grouped Bar
  doc.setFillColor(...C.white);
  doc.setDrawColor(...C.slate200);
  doc.roundedRect(MARGIN, visY, cardW, visH, 1.2, 1.2, 'FD');
  drawSectionTitle(doc, MARGIN + 3.5, visY + 5, 'Perbandingan Flagship vs Store', 'Overall & 4 Pilar (Target 85 putus-putus)');

  const seriesMeta = [
    { key: 'Overall', label: 'Overall', color: C.navy },
    { key: 'Readiness', label: 'Read.', color: C.indigo },
    { key: 'Kebersihan', label: 'Bersih', color: C.sky },
    { key: 'Display & VM', label: 'Disp.', color: C.orange },
    { key: 'Stok & Staf', label: 'Staf', color: C.green },
  ] as const;

  const gx0 = MARGIN + 9;
  const gy0 = visY + 13;
  const gw = cardW - 13;
  const gh = visH - 23;
  const gMapY = (v: number) => gy0 + ((100 - Math.max(0, Math.min(100, v))) / 100) * gh;

  [0, 50, 85, 100].forEach((t) => {
    const yy = gMapY(t);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(4.8);
    doc.setTextColor(...C.slate400);
    doc.text(String(t), gx0 - 1.2, yy + 1.2, { align: 'right' });
    if (t === 85) drawDashedLine(doc, gx0, yy, gx0 + gw, yy, C.emerald);
    else {
      doc.setDrawColor(...C.slate100);
      doc.setLineWidth(0.18);
      doc.line(gx0, yy, gx0 + gw, yy);
    }
  });

  const types = data.storeTypeData.slice(0, 3);
  if (types.length > 0) {
    const grpSlot = gw / types.length;
    const innerW = Math.min(24, grpSlot * 0.72);
    const barW = innerW / seriesMeta.length;

    types.forEach((row, gIdx) => {
      const startX = gx0 + gIdx * grpSlot + (grpSlot - innerW) / 2;
      seriesMeta.forEach((sm, sIdx) => {
        const val = row[sm.key] ?? 0;
        const bx = startX + sIdx * barW + 0.3;
        const by = gMapY(val);
        doc.setFillColor(...sm.color);
        doc.rect(bx, by, Math.max(1.8, barW - 0.6), gy0 + gh - by, 'F');
        if (sIdx === 0) {
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(4.3);
          doc.setTextColor(...C.white);
          doc.text(val.toFixed(0), bx + (Math.max(1.8, barW - 0.6)) / 2, by + 3.2, { align: 'center' });
        }
      });
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(5.5);
      doc.setTextColor(...C.slate700);
      doc.text(`${pdfText(row.jenis)} (n=${row.n})`, gx0 + gIdx * grpSlot + grpSlot / 2, gy0 + gh + 3.4, {
        align: 'center',
      });
    });
  }
  // Mini legend
  seriesMeta.forEach((sm, idx) => {
    const lx = MARGIN + 5 + idx * 17.5;
    doc.setFillColor(...sm.color);
    doc.rect(lx, visY + visH - 4.4, 2.0, 2.0, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5);
    doc.setTextColor(...C.slate600);
    doc.text(sm.label, lx + 2.6, visY + visH - 2.6);
  });

  // Right: Dampak Traffic & Distribusi Antrean Kasir
  doc.setFillColor(...C.white);
  doc.setDrawColor(...C.slate200);
  doc.roundedRect(rightX, visY, cardW, visH, 1.2, 1.2, 'FD');
  drawSectionTitle(doc, rightX + 3.5, visY + 5, 'Dampak Traffic & Antrean Kasir', 'Skor per kondisi traffic dan distribusi waktu antre');

  const trMeta = [
    { key: 'overall', label: 'Overall', color: C.navy },
    { key: 'cleanliness', label: 'Kebersihan', color: C.sky },
    { key: 'stafProaktif', label: 'Staf Proaktif', color: C.green },
  ] as const;

  const tx0 = rightX + 8.5;
  const tw = 49;
  const th = visH - 23;
  const tMapY = (v: number) => gy0 + ((100 - Math.max(0, Math.min(100, v))) / 100) * th;

  [0, 50, 85, 100].forEach((t) => {
    const yy = tMapY(t);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(4.7);
    doc.setTextColor(...C.slate400);
    doc.text(String(t), tx0 - 1.2, yy + 1.2, { align: 'right' });
    if (t === 85) drawDashedLine(doc, tx0, yy, tx0 + tw, yy, C.emerald);
    else {
      doc.setDrawColor(...C.slate100);
      doc.setLineWidth(0.18);
      doc.line(tx0, yy, tx0 + tw, yy);
    }
  });

  const tSlot = tw / Math.max(1, data.trafficRows.length);
  data.trafficRows.forEach((tr, idx) => {
    const innerW = tSlot * 0.72;
    const bw = innerW / 3;
    const sx = tx0 + idx * tSlot + (tSlot - innerW) / 2;
    trMeta.forEach((m, mi) => {
      const val = tr[m.key] ?? 0;
      const by = tMapY(val);
      doc.setFillColor(...m.color);
      doc.rect(sx + mi * bw + 0.25, by, Math.max(1.5, bw - 0.5), gy0 + th - by, 'F');
    });
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.1);
    doc.setTextColor(...C.slate700);
    doc.text(`${tr.level} (${tr.count})`, tx0 + idx * tSlot + tSlot / 2, gy0 + th + 3.4, { align: 'center' });
  });

  trMeta.forEach((m, idx) => {
    const lx = rightX + 4.5 + idx * 19;
    doc.setFillColor(...m.color);
    doc.rect(lx, visY + visH - 4.4, 2.0, 2.0, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(4.9);
    doc.setTextColor(...C.slate600);
    doc.text(m.label, lx + 2.6, visY + visH - 2.6);
  });

  // Queue breakdown mini horizontal bars on right half of card
  const qx = rightX + 61.5;
  const qw = cardW - 65;
  doc.setDrawColor(...C.slate200);
  doc.setLineWidth(0.2);
  doc.line(qx - 2, visY + 11, qx - 2, visY + visH - 4);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.8);
  doc.setTextColor(...C.navy);
  doc.text('Waktu Antre Kasir', qx, visY + 13.5);

  data.queueRows.forEach((q, idx) => {
    const qy = visY + 18 + idx * 7.2;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.2);
    doc.setTextColor(...C.slate700);
    doc.text(q.bucket, qx, qy + 2.0);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...C.navy);
    doc.text(`${q.pct}% (${q.count})`, qx + qw, qy + 2.0, { align: 'right' });

    doc.setFillColor(...C.slate100);
    doc.roundedRect(qx, qy + 2.8, qw, 2.2, 0.5, 0.5, 'F');
    doc.setFillColor(...C.orange);
    doc.roundedRect(qx, qy + 2.8, (q.pct / 100) * qw, 2.2, 0.5, 0.5, 'F');
  });

  // Segment Narrative Box (75..87mm)
  doc.setFillColor(...C.slate50);
  doc.setDrawColor(...C.slate200);
  doc.roundedRect(MARGIN, 75, CONTENT_W, 12.5, 1.2, 1.2, 'FD');
  doc.setFillColor(...C.indigo);
  doc.rect(MARGIN, 75, 1.4, 12.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.2);
  doc.setTextColor(...C.navy);
  doc.text('INSIGHT SEGMEN & OPERASIONAL:', MARGIN + 4, 79.4);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.0);
  doc.setTextColor(...C.slate600);
  const segLines = doc.splitTextToSize(data.segmentNarrative, CONTENT_W - 8);
  doc.text(segLines.slice(0, 2), MARGIN + 4, 82.8);

  // City Performance Matrix Table
  drawSectionTitle(doc, MARGIN, 91.5, 'Matriks Performa per Kota (Diurutkan dari Overall Tertinggi)');
  const citiesToShow = data.cityRows.slice(0, 16);

  autoTable(doc, {
    startY: 94.0,
    margin: { left: MARGIN, right: MARGIN },
    theme: 'grid',
    head: [['Kota Baku', 'Store', 'Visit', 'Overall', 'Readiness', 'Kebersihan', 'Display & VM', 'Stok & Staf']],
    body: citiesToShow.map((c) => [
      pdfText(c.city),
      String(c.storeCount),
      String(c.visitCount),
      fmt(c.overall),
      fmt(c.readiness),
      fmt(c.cleanliness),
      fmt(c.display),
      fmt(c.service),
    ]),
    styles: {
      fontSize: 6.2,
      cellPadding: { top: 2.0, bottom: 2.0, left: 2.2, right: 2.2 },
      lineColor: C.slate200,
      lineWidth: 0.15,
      textColor: C.slate700,
    },
    headStyles: { fillColor: C.navy, textColor: C.white, fontSize: 6.1, fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 52, fontStyle: 'bold', textColor: C.navy },
      1: { cellWidth: 16, halign: 'right' },
      2: { cellWidth: 16, halign: 'right' },
      3: { cellWidth: 21, halign: 'right', fontStyle: 'bold' },
      4: { cellWidth: 22, halign: 'right' },
      5: { cellWidth: 22, halign: 'right' },
      6: { cellWidth: 22, halign: 'right' },
      7: { cellWidth: 21, halign: 'right' },
    },
    didParseCell: (hook) => {
      if (hook.section !== 'body') return;
      const row = citiesToShow[hook.row.index];
      if (!row) return;
      const map: Record<number, number | null> = {
        3: row.overall,
        4: row.readiness,
        5: row.cleanliness,
        6: row.display,
        7: row.service,
      };
      if (hook.column.index in map) {
        const st = scoreCellStyle(map[hook.column.index]);
        hook.cell.styles.fillColor = st.fillColor;
        hook.cell.styles.textColor = st.textColor;
      }
    },
  });

  // Multi-Visit Delta Table
  let yAfterCity = getLastTableY(doc, 175) + 6;
  drawSectionTitle(
    doc,
    MARGIN,
    yAfterCity,
    `Evaluasi Before-vs-After (Delta K2 vs K1) — ${data.multiVisitCount} Store Multi-Visit`,
    `Rata-rata Delta: ${fmtDelta(data.avgDelta)} poin  |  Membaik (>+2): ${data.improvedCount}  |  Stabil (-2 s/d +2): ${data.stableDeltaCount}  |  Menurun (<-2): ${data.declinedCount}`,
  );
  yAfterCity += 5.5;

  const deltasToShow = data.deltas.slice(0, 15);
  if (deltasToShow.length === 0) {
    doc.setFillColor(...C.slate50);
    doc.setDrawColor(...C.slate200);
    doc.roundedRect(MARGIN, yAfterCity, CONTENT_W, 14, 1.2, 1.2, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(...C.slate500);
    doc.text('Tidak ada store dengan >= 2 kunjungan pada cakupan filter aktif.', MARGIN + CONTENT_W / 2, yAfterCity + 8.5, {
      align: 'center',
    });
  } else {
    autoTable(doc, {
      startY: yAfterCity,
      margin: { left: MARGIN, right: MARGIN, bottom: 11 },
      theme: 'grid',
      head: [['Nama Store', 'Kota', 'K1', 'Akhir', 'Delta', 'D.Read', 'D.Bersih', 'D.Disp', 'D.Staf', 'Status']],
      body: deltasToShow.map((d) => [
        pdfText(d.namaStoreBaku),
        pdfText(d.kotaBaku),
        fmt(d.prevOverall),
        fmt(d.latestOverall),
        fmtDelta(d.deltaTotal),
        fmtDelta(d.deltaPillars.readiness),
        fmtDelta(d.deltaPillars.cleanliness),
        fmtDelta(d.deltaPillars.display),
        fmtDelta(d.deltaPillars.service),
        d.classification,
      ]),
      styles: {
        fontSize: 5.95,
        cellPadding: { top: 2.0, bottom: 2.0, left: 1.8, right: 1.8 },
        lineColor: C.slate200,
        lineWidth: 0.15,
        textColor: C.slate700,
      },
      headStyles: { fillColor: C.navy, textColor: C.white, fontSize: 5.9, fontStyle: 'bold' },
      columnStyles: {
        0: { cellWidth: 53, fontStyle: 'bold', textColor: C.navy },
        1: { cellWidth: 23 },
        2: { cellWidth: 13, halign: 'right' },
        3: { cellWidth: 13, halign: 'right', fontStyle: 'bold' },
        4: { cellWidth: 15, halign: 'right', fontStyle: 'bold' },
        5: { cellWidth: 14, halign: 'right' },
        6: { cellWidth: 15, halign: 'right' },
        7: { cellWidth: 14, halign: 'right' },
        8: { cellWidth: 14, halign: 'right' },
        9: { cellWidth: 18, halign: 'center', fontStyle: 'bold' },
      },
      didParseCell: (hook) => {
        if (hook.section !== 'body') return;
        const row = deltasToShow[hook.row.index];
        if (!row) return;
        if (hook.column.index === 4) {
          const st = deltaCellStyle(row.deltaTotal);
          hook.cell.styles.fillColor = st.fillColor;
          hook.cell.styles.textColor = st.textColor;
        }
        if (hook.column.index === 9) {
          if (row.classification === 'Membaik') hook.cell.styles.textColor = C.emerald;
          else if (row.classification === 'Menurun') hook.cell.styles.textColor = C.red;
          else hook.cell.styles.textColor = C.amber;
        }
      },
    });
  }

  drawFooter(doc, 2, 3, data.generatedAt);
}

// === PAGE 3 BUILDER ===
function renderPage3(doc: jsPDF, data: ReportSummaryPayload) {
  doc.addPage();
  drawSubHeader(
    doc,
    '03. Priority Watchlist, Suara Mystery Shopper & Rencana Tindak Lanjut',
    `${data.priorityWatchlistStores} Store Perlu Perhatian`,
  );

  // Priority Watchlist Table (Top 12)
  drawSectionTitle(
    doc,
    MARGIN,
    22.5,
    'Priority Watchlist — 12 Kunjungan Skor Terendah / Titik Kritis (Indikator <= 2)',
    'Diurutkan dari Overall terendah untuk prioritas inspeksi ulang dan perbaikan cepat',
  );

  autoTable(doc, {
    startY: 27.5,
    margin: { left: MARGIN, right: MARGIN },
    theme: 'grid',
    head: [['ID', 'Nama Store', 'Kota', 'Siklus | Tgl', 'Overall', 'Indikator Lemah (<=2)', 'Delta', 'Status']],
    body: data.watchlist.map((w) => [
      w.idStore,
      w.storeName,
      w.city,
      pdfText(w.cycleDate),
      fmt(w.overall),
      pdfText(w.weakIndicators),
      fmtDelta(w.deltaTotal),
      w.status,
    ]),
    styles: {
      fontSize: 6.0,
      cellPadding: { top: 2.0, bottom: 2.0, left: 1.8, right: 1.8 },
      lineColor: C.slate200,
      lineWidth: 0.15,
      textColor: C.slate700,
    },
    headStyles: { fillColor: C.navy, textColor: C.white, fontSize: 5.9, fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 15, textColor: C.slate500 },
      1: { cellWidth: 46, fontStyle: 'bold', textColor: C.navy },
      2: { cellWidth: 21 },
      3: { cellWidth: 29 },
      4: { cellWidth: 13, halign: 'right', fontStyle: 'bold' },
      5: { cellWidth: 40, textColor: C.slate600 },
      6: { cellWidth: 12, halign: 'right' },
      7: { cellWidth: 16, halign: 'center', fontStyle: 'bold' },
    },
    didParseCell: (hook) => {
      if (hook.section !== 'body') return;
      const row = data.watchlist[hook.row.index];
      if (!row) return;
      if (hook.column.index === 4) {
        const st = scoreCellStyle(row.overall);
        hook.cell.styles.fillColor = st.fillColor;
        hook.cell.styles.textColor = st.textColor;
      }
      if (hook.column.index === 6) {
        const st = deltaCellStyle(row.deltaTotal);
        hook.cell.styles.textColor = st.textColor;
      }
      if (hook.column.index === 7) {
        if (row.status === 'Priority') hook.cell.styles.textColor = C.red;
        else if (row.status === 'Stabil') hook.cell.styles.textColor = C.amber;
        else hook.cell.styles.textColor = C.emerald;
      }
    },
  });

  // 2-Column Voice of Mystery Shopper Section
  const voiceY = getLastTableY(doc, 114) + 5.5;
  const voiceH = 66;
  const leftW = 86;
  const rightX = MARGIN + leftW + 4;
  const rightW = CONTENT_W - leftW - 4;

  // Left: Top 12 Keywords horizontal bar chart
  doc.setFillColor(...C.white);
  doc.setDrawColor(...C.slate200);
  doc.roundedRect(MARGIN, voiceY, leftW, voiceH, 1.2, 1.2, 'FD');
  drawSectionTitle(doc, MARGIN + 3.5, voiceY + 5, 'Top 12 Kata Kunci Suara Shopper', 'Frekuensi catatan unik setelah filter stopword');

  const kws = data.topKeywords.slice(0, 12);
  const maxKw = Math.max(1, kws[0]?.count ?? 1);
  const kwBarX = MARGIN + 25;
  const kwBarMaxW = leftW - 40;
  kws.forEach((kw, idx) => {
    const ky = voiceY + 11.2 + idx * 4.35;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.5);
    doc.setTextColor(...C.slate700);
    doc.text(pdfText(kw.text), MARGIN + 3.5, ky + 2.3);

    doc.setFillColor(...C.slate100);
    doc.rect(kwBarX, ky + 0.4, kwBarMaxW, 2.6, 'F');
    doc.setFillColor(...hexToRgb(kw.color));
    doc.rect(kwBarX, ky + 0.4, (kw.count / maxKw) * kwBarMaxW, 2.6, 'F');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.1);
    doc.setTextColor(...C.slate600);
    doc.text(`${kw.count} (${kw.pct}%)`, kwBarX + kwBarMaxW + 1.5, ky + 2.3);
  });

  // Right: Representative Verbatim Quotes
  doc.setFillColor(...C.white);
  doc.setDrawColor(...C.slate200);
  doc.roundedRect(rightX, voiceY, rightW, voiceH, 1.2, 1.2, 'FD');
  drawSectionTitle(doc, rightX + 3.5, voiceY + 5, 'Kutipan Verbatim Terpilih (Skor Terendah)', 'Bukti suara lapangan langsung (identitas observer disamarkan)');

  const quotes = data.representativeQuotes.slice(0, 4);
  const qH = 12.2;
  quotes.forEach((q, idx) => {
    const qy = voiceY + 10.2 + idx * (qH + 1.5);
    doc.setFillColor(...C.slate50);
    doc.setDrawColor(...C.slate200);
    doc.roundedRect(rightX + 3, qy, rightW - 6, qH, 0.9, 0.9, 'FD');
    doc.setFillColor(...scoreColor(q.overall));
    doc.rect(rightX + 3, qy, 1.1, qH, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(5.4);
    doc.setTextColor(...C.navy);
    const hasCityInName = q.storeName.toLowerCase().includes(q.city.toLowerCase());
    const headerName = hasCityInName ? q.storeName : `${q.storeName} (${q.city})`;
    doc.text(pdfText(headerName), rightX + 5.6, qy + 3.4, { maxWidth: rightW - 38 });
    doc.setTextColor(...scoreColor(q.overall));
    doc.text(`Skor ${fmt(q.overall)} | ${pdfText(q.themes)}`, rightX + rightW - 4.5, qy + 3.4, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.25);
    doc.setTextColor(...C.slate600);
    const lines = doc.splitTextToSize(`"${q.snippet}"`, rightW - 10);
    doc.text(lines.slice(0, 2), rightX + 5.6, qy + 6.5);
  });

  // Action Plan Table (4 Pillars)
  const actY = voiceY + voiceH + 5.5;
  drawSectionTitle(
    doc,
    MARGIN,
    actY,
    'Rekomendasi Aksi Prioritas Berdasarkan Data (4 Pilar)',
    'Diurutkan dari pilar terlemah untuk eksekusi cepat tim Spatial, VM/Marketing, dan Retail Ops',
  );

  autoTable(doc, {
    startY: actY + 4.8,
    margin: { left: MARGIN, right: MARGIN },
    theme: 'grid',
    head: [['Pilar & Skor', 'Temuan Fokus', 'Rekomendasi Tindak Lanjut Praktis', 'Pemilik', 'Prioritas']],
    body: data.actionItems.map((a) => [
      pdfText(a.pillarLabel),
      pdfText(a.focusFinding),
      pdfText(a.recommendation),
      pdfText(a.owner),
      a.priority,
    ]),
    styles: {
      fontSize: 6.0,
      cellPadding: { top: 2.5, bottom: 2.5, left: 2.2, right: 2.2 },
      lineColor: C.slate200,
      lineWidth: 0.15,
      textColor: C.slate700,
      valign: 'middle',
    },
    headStyles: { fillColor: C.navy, textColor: C.white, fontSize: 6.0, fontStyle: 'bold' },
    columnStyles: {
      0: { cellWidth: 38, fontStyle: 'bold', textColor: C.navy },
      1: { cellWidth: 34, textColor: C.slate600 },
      2: { cellWidth: 79 },
      3: { cellWidth: 23, halign: 'center' },
      4: { cellWidth: 18, halign: 'center', fontStyle: 'bold' },
    },
    didParseCell: (hook) => {
      if (hook.section !== 'body' || hook.column.index !== 4) return;
      const item = data.actionItems[hook.row.index];
      if (!item) return;
      if (item.priority === 'P1 Kritis') {
        hook.cell.styles.fillColor = C.redBg;
        hook.cell.styles.textColor = C.red;
      } else if (item.priority === 'P2 Tinggi') {
        hook.cell.styles.fillColor = C.orangeBg;
        hook.cell.styles.textColor = [154, 52, 18];
      } else {
        hook.cell.styles.fillColor = C.emeraldSoft;
        hook.cell.styles.textColor = C.emerald;
      }
    },
  });

  // Compact Methodology & Privacy Note at bottom of Page 3
  const noteY = Math.max(getLastTableY(doc, 240) + 6, PAGE_H - 28);
  const noteH = 15.5;
  if (noteY + noteH < PAGE_H - 10) {
    doc.setFillColor(...C.slate50);
    doc.setDrawColor(...C.slate200);
    doc.roundedRect(MARGIN, noteY, CONTENT_W, noteH, 1.2, 1.2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.2);
    doc.setTextColor(...C.navy);
    doc.text('METODOLOGI, KUALITAS DATA & PRIVASI', MARGIN + 3.5, noteY + 4.3);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(5.45);
    doc.setTextColor(...C.slate600);
    const methText = pdfText(
      `Skor: 14 indikator berskala 1-5 dikelompokkan ke 4 pilar bobot setara (25% tiap pilar), dikonversi ke indeks 0-100 = (rata-rata valid / 5) x 100. ` +
        `Nilai kosong, '-', atau 'Tidak Terlihat / Tidak Diakses' diperlakukan sebagai N/A dan tidak mengurangi pembagi. ` +
        `Dokumentasi foto (${data.totalCuratedPhotos} ID Foto Baru unik) bersifat non-skor. Tanggal dinormalisasi ke YYYY-MM-DD (dukungan bulan EN/ID). ` +
        `Laporan ini publik: kolom internal Drive (N:R) dibuang saat parsing dan nama asli observer tidak pernah ditampilkan.`,
    );
    const methLines = doc.splitTextToSize(methText, CONTENT_W - 7);
    doc.text(methLines.slice(0, 3), MARGIN + 3.5, noteY + 7.7);
  }

  drawFooter(doc, 3, 3, data.generatedAt);
}

/**
 * Generate the exact 3-page compact PDF and return the jsPDF instance (useful for both download and testing).
 */
export function buildExecutivePdfDocument(
  visits: VisitRecord[],
  storeDeltas: StoreDeltaRecord[],
  totalCuratedPhotos: number,
  options: { scopeLabel?: string; generatedAt?: string } = {},
): jsPDF {
  const summary = buildReportSummary(visits, storeDeltas, totalCuratedPhotos, options);
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  renderPage1(doc, summary);
  renderPage2(doc, summary);
  renderPage3(doc, summary);

  return doc;
}

export function downloadExecutivePdfReport(
  visits: VisitRecord[],
  storeDeltas: StoreDeltaRecord[],
  totalCuratedPhotos: number,
  options: { scopeLabel?: string } = {},
): { pageCount: number; fileName: string } {
  const doc = buildExecutivePdfDocument(visits, storeDeltas, totalCuratedPhotos, options);
  const dateStamp = new Date().toISOString().slice(0, 10);
  const fileName = `EIGER-Store-Immersion-Report-${dateStamp}.pdf`;
  doc.save(fileName);
  return { pageCount: doc.getNumberOfPages(), fileName };
}
