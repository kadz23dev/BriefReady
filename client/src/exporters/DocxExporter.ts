import {
  BorderStyle,
  Document,
  HeadingLevel,
  ImageRun,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import {
  buildExportFilename,
  type StructuredBriefDocument,
} from '../utils/briefDocumentBuilder';
import { loadBriefReadyLogo } from '../utils/logoLoader';

const TBC_SPLIT_RE = /(To be confirmed\.?)/gi;

function buildHighlightedRuns(text: string, size = 22): TextRun[] {
  const parts = text.split(TBC_SPLIT_RE);
  return parts
    .filter((p) => p.length > 0)
    .map((part) => {
      const isTbc = /^to be confirmed\.?$/i.test(part);
      return new TextRun({
        text: part,
        size,
        font: 'Space Grotesk',
        italics: isTbc,
        highlight: isTbc ? 'yellow' : undefined,
      });
    });
}

function buildDocxTable(headers: string[], rows: string[][]): Table {
  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map(
      (h) =>
        new TableCell({
          shading: { type: ShadingType.CLEAR, fill: 'EEF0FA', color: 'auto' },
          children: [
            new Paragraph({
              children: [new TextRun({ text: h, bold: true, size: 20, font: 'Space Grotesk' })],
            }),
          ],
        })
    ),
  });

  const bodyRows = rows.map(
    (row) =>
      new TableRow({
        children: row.map(
          (cell) =>
            new TableCell({
              children: [
                new Paragraph({
                  children: buildHighlightedRuns(cell, 20),
                }),
              ],
            })
        ),
      })
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 6, color: '111111' },
      bottom: { style: BorderStyle.SINGLE, size: 6, color: '111111' },
      left: { style: BorderStyle.SINGLE, size: 6, color: '111111' },
      right: { style: BorderStyle.SINGLE, size: 6, color: '111111' },
      insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: '555555' },
      insideVertical: { style: BorderStyle.SINGLE, size: 4, color: '555555' },
    },
    rows: [headerRow, ...bodyRows],
  });
}

export async function exportBriefToDocx(doc: StructuredBriefDocument): Promise<string> {
  let logoParagraph: Paragraph;
  try {
    const logo = await loadBriefReadyLogo();
    const targetWidth = 175;
    const targetHeight = Math.max(32, Math.round(targetWidth * (logo.height / logo.width)));
    logoParagraph = new Paragraph({
      children: [
        new ImageRun({
          type: 'png',
          data: logo.uint8Array,
          transformation: {
            width: targetWidth,
            height: targetHeight,
          },
        }),
        new TextRun({
          text: `     ${doc.headerBadge}`,
          bold: true,
          size: 18,
          color: '111111',
          font: 'IBM Plex Mono',
        }),
      ],
      spacing: { after: 160 },
    });
  } catch {
    logoParagraph = new Paragraph({
      children: [
        new TextRun({
          text: `BriefReady   |   ${doc.headerBadge}`,
          bold: true,
          size: 20,
          color: '2F3CFF',
          font: 'Space Grotesk',
        }),
      ],
      spacing: { after: 120 },
    });
  }

  const children: Array<Paragraph | Table> = [
    logoParagraph,
    new Paragraph({
      text: doc.title,
      heading: HeadingLevel.TITLE,
      spacing: { after: 60 },
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: doc.subtitle,
          size: 24,
          color: '333333',
          font: 'Space Grotesk',
        }),
      ],
      spacing: { after: 200 },
    }),
    buildDocxTable(
      ['Client', 'Prepared', 'Version', 'Status'],
      [[doc.clientName, doc.preparedDate, doc.version, doc.documentStatus]]
    ),
    new Paragraph({ text: '', spacing: { after: 160 } }),
  ];

  for (const sec of doc.sections) {
    children.push(
      new Paragraph({
        text: `${sec.numberLabel} ${sec.heading}`,
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 200, after: 100 },
      })
    );

    if (sec.table) {
      children.push(buildDocxTable(sec.table.headers, sec.table.rows));
      children.push(new Paragraph({ text: '', spacing: { after: 100 } }));
    } else if (sec.bullets && sec.bullets.length > 0) {
      for (const b of sec.bullets) {
        children.push(
          new Paragraph({
            bullet: { level: 0 },
            children: buildHighlightedRuns(b, 22),
            spacing: { after: 60 },
          })
        );
      }
    } else {
      children.push(
        new Paragraph({
          children: buildHighlightedRuns(sec.rawContent, 22),
          spacing: { after: 120 },
        })
      );
    }
  }

  children.push(
    new Paragraph({
      children: [
        new TextRun({
          text: doc.footerNote,
          italics: true,
          size: 18,
          color: '555555',
          font: 'Space Grotesk',
        }),
      ],
      spacing: { before: 240 },
    })
  );

  const docxFile = new Document({
    sections: [{ children }],
  });

  const blob = await Packer.toBlob(docxFile);
  const filename = buildExportFilename(doc.title, 'docx');
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return filename;
}
