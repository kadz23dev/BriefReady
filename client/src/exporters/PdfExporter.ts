import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  buildExportFilename,
  type StructuredBriefDocument,
} from '../utils/briefDocumentBuilder';
import { loadBriefReadyLogo } from '../utils/logoLoader';

interface JsPdfWithAutoTable extends jsPDF {
  lastAutoTable?: { finalY: number };
}

export async function exportBriefToPdf(doc: StructuredBriefDocument): Promise<string> {
  const pdf = new jsPDF({ unit: 'pt', format: 'a4' }) as JsPdfWithAutoTable;
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 44;
  const contentWidth = pageWidth - margin * 2;
  let y = 44;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 54) {
      pdf.addPage();
      y = 48;
    }
  };

  // Top bar with official BriefReady logo
  let headerBottomY = y + 10;
  try {
    const logo = await loadBriefReadyLogo();
    const logoWidth = 140;
    const logoHeight = logoWidth * (logo.height / logo.width);
    pdf.addImage(logo.dataUrl, 'PNG', margin, y - 14, logoWidth, logoHeight);
    pdf.setTextColor(17, 17, 17);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9);
    pdf.text(doc.headerBadge, pageWidth - margin, y + logoHeight / 2 - 10, { align: 'right' });
    headerBottomY = y - 14 + logoHeight + 8;
  } catch {
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(11);
    pdf.setTextColor(47, 60, 255);
    pdf.text('BriefReady', margin, y);
    pdf.setTextColor(17, 17, 17);
    pdf.setFontSize(9);
    pdf.text(doc.headerBadge, pageWidth - margin, y, { align: 'right' });
  }

  y = headerBottomY;
  pdf.setDrawColor(17, 17, 17);
  pdf.setLineWidth(1.5);
  pdf.line(margin, y, pageWidth - margin, y);
  y += 26;

  // Title & Subtitle
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(22);
  pdf.text(doc.title, margin, y);
  y += 18;

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(11);
  pdf.setTextColor(51, 51, 51);
  pdf.text(doc.subtitle, margin, y);
  y += 18;

  // Metadata table
  autoTable(pdf, {
    startY: y,
    margin: { left: margin, right: margin },
    head: [['Client', 'Prepared', 'Version', 'Status']],
    body: [[doc.clientName, doc.preparedDate, doc.version, doc.documentStatus]],
    styles: {
      font: 'helvetica',
      fontSize: 9.5,
      textColor: [17, 17, 17],
      lineColor: [85, 85, 85],
      lineWidth: 0.5,
      cellPadding: 6,
    },
    headStyles: {
      fillColor: [238, 240, 250],
      textColor: [17, 17, 17],
      fontStyle: 'bold',
    },
    didParseCell: (data) => {
      if (
        data.section === 'body' &&
        typeof data.cell.raw === 'string' &&
        /to be confirmed/i.test(data.cell.raw)
      ) {
        data.cell.styles.fillColor = [255, 197, 61];
      }
    },
  });

  y = (pdf.lastAutoTable?.finalY ?? y + 40) + 22;

  // Sections
  for (const sec of doc.sections) {
    ensureSpace(50);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(12);
    pdf.setTextColor(17, 17, 17);
    pdf.text(`${sec.numberLabel} ${sec.heading}`, margin, y);
    y += 6;
    pdf.setDrawColor(17, 17, 17);
    pdf.setLineWidth(0.75);
    pdf.line(margin, y, pageWidth - margin, y);
    y += 14;

    if (sec.table) {
      autoTable(pdf, {
        startY: y,
        margin: { left: margin, right: margin },
        head: [sec.table.headers],
        body: sec.table.rows,
        styles: {
          font: 'helvetica',
          fontSize: 9.5,
          textColor: [17, 17, 17],
          lineColor: [85, 85, 85],
          lineWidth: 0.5,
          cellPadding: 6,
        },
        headStyles: {
          fillColor: [238, 240, 250],
          textColor: [17, 17, 17],
          fontStyle: 'bold',
        },
        didParseCell: (data) => {
          if (
            data.section === 'body' &&
            typeof data.cell.raw === 'string' &&
            /to be confirmed/i.test(data.cell.raw)
          ) {
            data.cell.styles.fillColor = [255, 244, 200];
          }
        },
      });
      y = (pdf.lastAutoTable?.finalY ?? y + 30) + 18;
    } else if (sec.bullets && sec.bullets.length > 0) {
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(10);
      for (const b of sec.bullets) {
        ensureSpace(18);
        const wrapped = pdf.splitTextToSize(`•  ${b}`, contentWidth);
        pdf.text(wrapped, margin, y);
        y += wrapped.length * 14 + 2;
      }
      y += 10;
    } else {
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(10);
      const isTbcOnly = /^to be confirmed\.?$/i.test(sec.rawContent.trim());
      if (isTbcOnly) {
        pdf.setFillColor(255, 197, 61);
        pdf.rect(margin - 2, y - 10, 95, 14, 'F');
      }
      const wrapped = pdf.splitTextToSize(sec.rawContent, contentWidth);
      ensureSpace(wrapped.length * 14 + 10);
      pdf.text(wrapped, margin, y);
      y += wrapped.length * 14 + 14;
    }
  }

  // Page numbering and footer on every page
  const totalPages = pdf.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    pdf.setPage(i);
    pdf.setDrawColor(17, 17, 17);
    pdf.setLineWidth(0.5);
    pdf.line(margin, pageHeight - 36, pageWidth - margin, pageHeight - 36);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8.5);
    pdf.setTextColor(85, 85, 85);
    pdf.text(doc.footerNote, margin, pageHeight - 22);
    pdf.text(`Page ${i} of ${totalPages}`, pageWidth - margin, pageHeight - 22, { align: 'right' });
  }

  const filename = buildExportFilename(doc.title, 'pdf');
  pdf.save(filename);
  return filename;
}
