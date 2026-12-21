import type { Analysis, BriefSection } from '../types/analysis';

export interface StructuredBriefTable {
  headers: string[];
  rows: string[][];
}

export interface StructuredBriefSection {
  id: string;
  key: string;
  numberLabel: string;
  heading: string;
  rawContent: string;
  table?: StructuredBriefTable;
  bullets?: string[];
}

export interface StructuredBriefDocument {
  title: string;
  subtitle: string;
  headerBadge: string;
  clientName: string;
  preparedDate: string;
  version: string;
  documentStatus: string;
  sections: StructuredBriefSection[];
  footerNote: string;
  openItemsCount: number;
}

export function buildExportFilename(title: string, ext: 'docx' | 'pdf' | 'md'): string {
  const slug = title
    .trim()
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
  return `BriefReady_${slug || 'Project_Brief'}.${ext}`;
}

function getSectionNumber(index: number, heading: string): string {
  const match = heading.match(/^(\d+(?:\.\d+)?)\s+/);
  if (match) {
    return match[1].includes('.') ? match[1] : `${match[1]}.0`;
  }
  return `${index + 1}.0`;
}

function stripNumberPrefix(heading: string): string {
  return heading.replace(/^\d+(?:\.\d+)?\.?\s+/, '').trim();
}

/**
 * Builds a single unified document structure from the current Analysis state
 * and any user edits in brief.sections. Used by UI, Copy Brief, DOCX, PDF, and Markdown.
 */
export function buildStructuredBrief(
  analysis: Analysis,
  overrideTitle?: string,
  overrideClientName?: string,
  overrideSections?: BriefSection[]
): StructuredBriefDocument {
  const title = (overrideTitle ?? analysis.brief.title).trim() || 'Project Brief';
  const clientName = (overrideClientName ?? analysis.brief.clientName).trim() || 'To be confirmed';
  const sourceSections = overrideSections ?? analysis.brief.sections;

  const { confirmed, unclear, missing } = analysis.requirements;
  const openItemsCount = unclear.length + missing.length;
  const documentStatus = openItemsCount > 0 ? 'Awaiting answers' : 'Ready for sign-off';

  const sections: StructuredBriefSection[] = sourceSections.map((sec, idx) => {
    const numberLabel = getSectionNumber(idx, sec.heading);
    const cleanHeading = stripNumberPrefix(sec.heading);

    // If this specific section was manually edited, respect the user's exact text
    if (sec.edited) {
      return {
        id: sec.id,
        key: sec.key,
        numberLabel,
        heading: cleanHeading,
        rawContent: sec.content,
      };
    }

    // Build structured tables/lists strictly from Confirmed/Unclear/Missing requirements
    if (sec.key === 'functionality') {
      const funcs = confirmed.filter((r) => r.category === 'functionality');
      const ambig = unclear.filter((u) => u.reasonCode === 'AMBIGUOUS_FUNCTIONALITY');
      const rows: string[][] = funcs.map((f) => {
        const matchingAmbig = ambig.find((a) =>
          a.quote.toLowerCase().includes(f.title.toLowerCase()) ||
          f.quote.toLowerCase().includes(a.quote.toLowerCase())
        );
        return [
          f.title,
          matchingAmbig
            ? `Requested (“${f.quote}”). ${matchingAmbig.reason} To be confirmed`
            : `Requested (“${f.quote}”).`,
        ];
      });
      if (rows.length === 0 && ambig.length > 0) {
        for (const a of ambig) {
          rows.push([a.title, `${a.reason} To be confirmed`]);
        }
      }
      if (rows.length > 0) {
        return {
          id: sec.id,
          key: sec.key,
          numberLabel,
          heading: cleanHeading,
          rawContent: sec.content,
          table: { headers: ['Requirement', 'Detail'], rows },
        };
      }
    }

    if (sec.key === 'constraints' || sec.key === 'timeline') {
      const timelineConf = confirmed.filter((r) => r.category === 'timeline');
      const budgetConf = confirmed.filter((r) => r.category === 'budget');
      const relDeadline = unclear.find((u) => u.reasonCode === 'RELATIVE_DEADLINE');

      const launchDetail =
        timelineConf.length > 0
          ? timelineConf.map((t) => `${t.title} (“${t.quote.replace(/\.+$/, '')}”)`).join('; ') +
            '. Exact calendar launch date: To be confirmed'
          : relDeadline
            ? `Target launch window: “${relDeadline.quote.replace(/\.+$/, '')}”. Exact calendar launch date: To be confirmed`
            : 'To be confirmed';

      const budgetDetail =
        budgetConf.length > 0
          ? budgetConf.map((b) => `${b.title} (“${b.quote}”)`).join('; ')
          : 'To be confirmed';

      return {
        id: sec.id,
        key: sec.key,
        numberLabel,
        heading: cleanHeading,
        rawContent: sec.content,
        table: {
          headers: ['Constraint', 'Detail'],
          rows: [
            ['Launch date', launchDetail],
            ['Budget', budgetDetail],
          ],
        },
      };
    }

    if (sec.key === 'responsibilities') {
      const respConf = confirmed.filter(
        (r) =>
          (r.category === 'responsibility' || r.category === 'content') &&
          r.templateKey !== 'product_catalog'
      );
      const photoUnclear = unclear.find((u) => u.title.toLowerCase().includes('photo'));
      const rows: string[][] = [];

      for (const r of respConf) {
        const isPhoto = r.title.toLowerCase().includes('photo');
        rows.push([
          isPhoto ? 'Photographs' : r.title,
          'Client',
          isPhoto && photoUnclear ? `“${photoUnclear.quote}”: To be confirmed` : `“${r.quote}”`,
        ]);
      }

      const missingResp = missing.filter((m) =>
        ['contentResponsibility', 'approvalProcess', 'content_ownership', 'approver'].includes(
          m.templateKey ?? ''
        )
      );
      for (const m of missingResp) {
        rows.push([m.title, 'To be confirmed', 'To be confirmed']);
      }

      if (rows.length > 0) {
        return {
          id: sec.id,
          key: sec.key,
          numberLabel,
          heading: cleanHeading,
          rawContent: sec.content,
          table: { headers: ['Item', 'Owner', 'Due'], rows },
        };
      }
    }

    if (sec.key === 'pending') {
      const bullets = [
        ...unclear
          .filter((u) => u.reasonCode === 'VAGUE_QUALITY')
          .map((u) => `${u.title} (“${u.quote}”)`),
        ...missing
          .filter(
            (m) =>
              ![
                'budget',
                'deadline',
                'contentResponsibility',
                'approvalProcess',
                'content_ownership',
                'approver',
              ].includes(m.templateKey ?? '')
          )
          .map((m) => m.title),
      ];
      if (bullets.length > 0) {
        return {
          id: sec.id,
          key: sec.key,
          numberLabel,
          heading: cleanHeading,
          rawContent: sec.content,
          bullets,
        };
      }
    }

    return {
      id: sec.id,
      key: sec.key,
      numberLabel,
      heading: cleanHeading,
      rawContent: sec.content,
    };
  });

  return {
    title,
    subtitle: 'Project requirements report',
    headerBadge: `PROJECT BRIEF · ${analysis.brief.statusLabel || 'DRAFT'}`,
    clientName,
    preparedDate: analysis.brief.dateLabel,
    version: '0.1',
    documentStatus,
    sections,
    footerNote: 'Drafted from the client’s original request. Please review before sharing.',
    openItemsCount,
  };
}
