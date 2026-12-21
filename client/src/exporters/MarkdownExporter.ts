import {
  buildExportFilename,
  type StructuredBriefDocument,
} from '../utils/briefDocumentBuilder';

export function briefToMarkdownString(doc: StructuredBriefDocument): string {
  const lines: string[] = [
    `# ${doc.title}`,
    `**${doc.subtitle}** · \`${doc.headerBadge}\``,
    '',
    '| Client | Prepared | Version | Status |',
    '| --- | --- | --- | --- |',
    `| ${doc.clientName} | ${doc.preparedDate} | ${doc.version} | ${doc.documentStatus} |`,
    '',
  ];

  for (const sec of doc.sections) {
    lines.push(`## ${sec.numberLabel} ${sec.heading}`);
    lines.push('');

    if (sec.table) {
      lines.push(`| ${sec.table.headers.join(' | ')} |`);
      lines.push(`| ${sec.table.headers.map(() => '---').join(' | ')} |`);
      for (const row of sec.table.rows) {
        lines.push(`| ${row.join(' | ')} |`);
      }
      lines.push('');
    } else if (sec.bullets && sec.bullets.length > 0) {
      for (const b of sec.bullets) {
        lines.push(`- ${b}`);
      }
      lines.push('');
    } else {
      lines.push(sec.rawContent);
      lines.push('');
    }
  }

  lines.push('---');
  lines.push(`*${doc.footerNote}*`);
  return lines.join('\n');
}

export function exportBriefToMarkdown(doc: StructuredBriefDocument): string {
  const content = briefToMarkdownString(doc);
  const filename = buildExportFilename(doc.title, 'md');
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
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
