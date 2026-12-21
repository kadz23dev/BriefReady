import {
  BriefSection,
  ConfirmedRequirement,
  ProjectBrief,
  ProjectType,
  RequirementCollection,
} from '../types/analysis.js';

function formatBriefDate(date = new Date()): string {
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

/**
 * BriefCompiler compiles a structured 7-section Project Brief strictly from
 * Confirmed requirements. Unresolved items are explicitly marked "To be confirmed".
 * Uses a single O(K) pass over requirements and exits in O(1) when userEdited is true.
 */
export class BriefCompiler {
  static compile(
    requirements: RequirementCollection,
    projectType: ProjectType,
    existingBrief?: ProjectBrief
  ): ProjectBrief {
    // O(1) early exit: never silently overwrite user edits when recompiling
    if (existingBrief?.userEdited) {
      return {
        ...existingBrief,
        lastCompiledAt: new Date().toISOString(),
      };
    }

    const { confirmed, unclear, missing } = requirements;

    // Single O(K) pass over confirmed requirements
    let primaryDeliverable: ConfirmedRequirement | undefined;
    const deliverableSummaries: string[] = [];
    const deliverableTexts: string[] = [];
    const functionalTexts: string[] = [];
    const timelineTitles: string[] = [];
    const budgetTitles: string[] = [];
    const respTexts: string[] = [];
    let dodConfirmedDesc: string | undefined;

    for (const r of confirmed) {
      if (r.category === 'deliverable') {
        if (!primaryDeliverable) primaryDeliverable = r;
        deliverableSummaries.push(r.title);
        deliverableTexts.push(`${r.title} (“${r.quote}”)`);
      } else if (r.category === 'functionality') {
        deliverableSummaries.push(r.title);
        functionalTexts.push(`${r.title}: Requested (“${r.quote}”).`);
      } else if (r.category === 'timeline') {
        timelineTitles.push(r.title);
      } else if (r.category === 'budget') {
        budgetTitles.push(r.title);
      } else if (r.category === 'responsibility') {
        respTexts.push(`${r.title} (“${r.quote}”)`);
      }
      if (!dodConfirmedDesc && r.templateKey === 'definition_of_done') {
        dodConfirmedDesc = r.description;
      }
    }

    // Single O(K) pass over unclear requirements
    const unclearFuncReasons: string[] = [];
    let firstRelativeDeadlineQuote: string | undefined;
    const pendingTitles: string[] = [];

    for (const u of unclear) {
      pendingTitles.push(u.title);
      if (u.reasonCode === 'AMBIGUOUS_FUNCTIONALITY') {
        unclearFuncReasons.push(u.reason);
      } else if (!firstRelativeDeadlineQuote && u.reasonCode === 'RELATIVE_DEADLINE') {
        firstRelativeDeadlineQuote = u.quote;
      }
    }

    // Single O(K) pass over missing requirements
    const missingRespTitles: string[] = [];
    for (const m of missing) {
      pendingTitles.push(m.title);
      if (
        m.templateKey === 'content_ownership' ||
        m.templateKey === 'approver' ||
        m.templateKey === 'images_media'
      ) {
        missingRespTitles.push(m.title);
      }
    }

    const defaultTitle = primaryDeliverable
      ? primaryDeliverable.title
      : projectType === 'website'
        ? 'Website Project'
        : 'Client Project';

    const overviewContent =
      deliverableSummaries.length > 0
        ? `Confirmed scope includes: ${deliverableSummaries.join('; ')}.`
        : 'To be confirmed.';

    const deliverablesContent =
      deliverableTexts.length > 0
        ? `${deliverableTexts.join('. ')}.`
        : 'To be confirmed.';

    let functionalContent =
      functionalTexts.length > 0 ? functionalTexts.join(' ') : 'To be confirmed.';
    if (unclearFuncReasons.length > 0) {
      functionalContent += ` Unresolved details (${unclearFuncReasons.join('; ')}): To be confirmed.`;
    }

    const deadlinePart =
      timelineTitles.length > 0
        ? `Launch date: ${timelineTitles.join(', ')}.`
        : firstRelativeDeadlineQuote
          ? `Launch date: Client wrote “${firstRelativeDeadlineQuote}”. Exact date: To be confirmed.`
          : 'Launch date: To be confirmed.';
    const budgetPart =
      budgetTitles.length > 0
        ? `Budget: ${budgetTitles.join(', ')}.`
        : 'Budget: To be confirmed.';
    const constraintsContent = `${deadlinePart} ${budgetPart}`;

    const respPart =
      respTexts.length > 0
        ? `${respTexts.join('. ')}.`
        : 'Client responsibilities: To be confirmed.';
    const responsibilitiesContent =
      missingRespTitles.length > 0
        ? `${respPart} ${missingRespTitles.join(', ')}: To be confirmed.`
        : respPart;

    const pendingContent =
      pendingTitles.length > 0 ? `${pendingTitles.join(', ')}.` : 'No pending decisions.';

    const dodContent = dodConfirmedDesc ?? 'To be confirmed.';

    const sections: BriefSection[] = [
      {
        id: 's1',
        key: 'overview',
        heading: '1. Project overview',
        content: overviewContent,
        hasPending: deliverableSummaries.length === 0,
      },
      {
        id: 's2',
        key: 'deliverables',
        heading: '2. Confirmed deliverables',
        content: deliverablesContent,
        hasPending: deliverableTexts.length === 0,
      },
      {
        id: 's3',
        key: 'functionality',
        heading: '3. Functional requirements',
        content: functionalContent,
        hasPending: functionalTexts.length === 0 || unclearFuncReasons.length > 0,
      },
      {
        id: 's4',
        key: 'constraints',
        heading: '4. Constraints and deadlines',
        content: constraintsContent,
        hasPending: timelineTitles.length === 0 || budgetTitles.length === 0,
      },
      {
        id: 's5',
        key: 'responsibilities',
        heading: '5. Responsibilities',
        content: responsibilitiesContent,
        hasPending: respTexts.length === 0 || missingRespTitles.length > 0,
      },
      {
        id: 's6',
        key: 'pending',
        heading: '6. Pending decisions',
        content: pendingContent,
        hasPending: pendingTitles.length > 0,
      },
      {
        id: 's7',
        key: 'definition_of_done',
        heading: '7. Definition of done',
        content: dodContent,
        hasPending: !dodConfirmedDesc,
      },
    ];

    return {
      title: existingBrief?.title || defaultTitle,
      clientName: existingBrief?.clientName || 'To be confirmed',
      statusLabel: 'DRAFT',
      dateLabel: formatBriefDate(),
      sections,
      userEdited: false,
      lastCompiledAt: new Date().toISOString(),
    };
  }
}
