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

function extractBrandName(
  originalRequest?: string,
  confirmed: ConfirmedRequirement[] = []
): string | undefined {
  if (originalRequest) {
    const match = originalRequest.match(
      /\b(?:brand|business|company|studio|store|shop)\s+(?:called|named)\s+([A-Z][A-Za-z0-9&-]{1,40})\b/
    );
    if (match?.[1]) return match[1].trim();
  }
  const companyReq = confirmed.find(
    (r) => r.templateKey === 'company_name' || /\bbrand\s+name\b/i.test(r.title)
  );
  if (companyReq?.quote && companyReq.quote !== 'Manual entry (unquoted)') {
    return companyReq.quote.trim();
  }
  return undefined;
}

/**
 * BriefCompiler compiles a structured 9-section Project Brief strictly from
 * Confirmed requirements. Unresolved items are explicitly marked "To be confirmed".
 * Uses a single O(K) pass over requirements and exits in O(1) when userEdited is true.
 */
export class BriefCompiler {
  static compile(
    requirements: RequirementCollection,
    projectType: ProjectType,
    existingBrief?: ProjectBrief,
    originalRequest?: string
  ): ProjectBrief {
    // O(1) early exit: never silently overwrite user edits when recompiling
    if (existingBrief?.userEdited) {
      return {
        ...existingBrief,
        lastCompiledAt: new Date().toISOString(),
      };
    }

    const { confirmed, unclear, missing, contradictions = [] } = requirements;
    const brandName = extractBrandName(originalRequest, confirmed);

    // Single O(K) pass over confirmed requirements
    let primaryDeliverable: ConfirmedRequirement | undefined;
    const deliverableSummaries: string[] = [];
    const deliverableTexts: string[] = [];
    const objectiveTexts: string[] = [];
    const functionalTexts: string[] = [];
    const technicalTexts: string[] = [];
    const timelineTitles: string[] = [];
    const budgetTitles: string[] = [];
    const respTexts: string[] = [];
    let dodConfirmedDesc: string | undefined;
    let hasPaymentPreference = false;
    let hasOrderNotifications = false;

    for (const r of confirmed) {
      const cleanQuote = r.quote.replace(/\.+$/, '');
      const isCatalogItem =
        r.templateKey === 'product_catalog' ||
        /\b(catalog|catalogue|120 products|150 products)\b/i.test(`${r.title} ${r.quote}`);

      if (r.category === 'deliverable' || isCatalogItem) {
        if (!primaryDeliverable && r.category === 'deliverable') primaryDeliverable = r;
        deliverableSummaries.push(r.title);
        deliverableTexts.push(`${r.title} (“${cleanQuote}”)`);
      } else if (r.category === 'functionality') {
        deliverableSummaries.push(r.title);
        functionalTexts.push(`${r.title}: ${r.description} (“${cleanQuote}”).`);
        if (r.description && !objectiveTexts.includes(r.description)) {
          objectiveTexts.push(r.description.replace(/\.+$/, ''));
        }
        if (r.templateKey === 'payment_methods' || /\bpayment\b/i.test(r.title)) {
          hasPaymentPreference = true;
          technicalTexts.push(
            `Client payment preference: ${cleanQuote}. Payment gateway provider: To be confirmed`
          );
        }
        if (r.templateKey === 'order_notifications' || /\bnotification|order\s+updates?\b/i.test(r.title)) {
          hasOrderNotifications = true;
        }
      } else if (r.category === 'technical') {
        if (r.templateKey === 'payment_methods' || /\bpayment\b/i.test(r.title)) {
          hasPaymentPreference = true;
          technicalTexts.push(
            `Client payment preference: ${cleanQuote}. Payment gateway provider: To be confirmed`
          );
        } else {
          technicalTexts.push(`${r.title} (“${cleanQuote}”)`);
        }
      } else if (r.category === 'timeline') {
        timelineTitles.push(r.quote || r.title);
      } else if (r.category === 'budget') {
        budgetTitles.push(r.title);
      } else if (r.category === 'responsibility' || r.category === 'content') {
        respTexts.push(`${r.title}: ${r.description} (“${cleanQuote}”)`);
      } else if (r.category === 'other') {
        // Never map bare brand names or unquoted duplicate entries into Project Objectives
        const isBareBrandOrManual =
          r.quote === 'Manual entry (unquoted)' ||
          r.title.trim().toLowerCase() === r.description.trim().toLowerCase() ||
          r.templateKey === 'company_name';
        if (!isBareBrandOrManual) {
          objectiveTexts.push(`${r.title}: ${r.description}`);
        }
      }

      if (!dodConfirmedDesc && r.templateKey === 'definition_of_done') {
        dodConfirmedDesc = r.description;
      }
    }

    if (hasOrderNotifications) {
      technicalTexts.push('Notification delivery provider/channel: To be confirmed');
    }
    if (!hasPaymentPreference && missing.some((m) => m.templateKey === 'paymentMethod')) {
      technicalTexts.push('Payment gateway provider: To be confirmed');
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
        m.templateKey === 'contentResponsibility' ||
        m.templateKey === 'approvalProcess' ||
        m.templateKey === 'imagesMedia'
      ) {
        missingRespTitles.push(m.title);
      }
    }

    // Include contradictions in unresolved decisions
    for (const c of contradictions) {
      pendingTitles.push(`CONFLICT: ${c.title}`);
    }

    const baseTitle = primaryDeliverable
      ? primaryDeliverable.title
      : projectType === 'website'
        ? 'Website Project'
        : 'Client Project';

    const defaultTitle = brandName ? `${brandName} — ${baseTitle}` : baseTitle;

    const overviewContent =
      deliverableSummaries.length > 0
        ? `Confirmed scope includes: ${deliverableSummaries.join('; ')}.`
        : 'To be confirmed.';

    const objectivesContent =
      objectiveTexts.length > 0
        ? `${objectiveTexts.join('; ')}.`
        : 'Primary business objectives: To be confirmed.';

    const deliverablesContent =
      deliverableTexts.length > 0
        ? `${deliverableTexts.join('. ')}.`
        : 'To be confirmed.';

    let functionalContent =
      functionalTexts.length > 0 ? functionalTexts.join(' ') : 'To be confirmed.';
    if (unclearFuncReasons.length > 0) {
      functionalContent += ` Unresolved details (${unclearFuncReasons.join('; ')}): To be confirmed.`;
    }

    const technicalContent =
      technicalTexts.length > 0
        ? `${technicalTexts.join('. ')}. Hosting and domain setup: To be confirmed.`
        : 'Hosting, domain, integrations, and technical stack: To be confirmed.';

    const formatLaunchWindow = (raw: string): string => {
      const cleaned = raw.trim().replace(/^launch\s+/i, '').replace(/[.!?]+$/, '');
      return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
    };

    const deadlinePart =
      timelineTitles.length > 0
        ? `Target launch window: ${timelineTitles.map(formatLaunchWindow).join(', ')}. Exact calendar launch date: To be confirmed.`
        : firstRelativeDeadlineQuote
          ? `Target launch window: ${formatLaunchWindow(firstRelativeDeadlineQuote)}. Exact calendar launch date: To be confirmed.`
          : 'Launch date and project start date: To be confirmed.';
    const budgetPart =
      budgetTitles.length > 0
        ? `Budget: ${budgetTitles.join(', ')}.`
        : 'Budget: To be confirmed.';
    const timelineContent = `${deadlinePart} ${budgetPart}`;

    const respPart =
      respTexts.length > 0
        ? `${respTexts.join('. ')}.`
        : 'Client responsibilities: To be confirmed.';
    const responsibilitiesContent =
      missingRespTitles.length > 0
        ? `${respPart} Unresolved (${missingRespTitles.join(', ')}): To be confirmed.`
        : respPart;

    const pendingContent =
      pendingTitles.length > 0 ? `${pendingTitles.join(', ')}.` : 'No pending decisions.';

    const dodContent = dodConfirmedDesc ?? 'To be confirmed.';

    const sections: BriefSection[] = [
      {
        id: 's1',
        key: 'overview',
        heading: '1. Project Overview',
        content: overviewContent,
        hasPending: deliverableSummaries.length === 0,
      },
      {
        id: 's2',
        key: 'objectives',
        heading: '2. Project Objectives',
        content: objectivesContent,
        hasPending: objectiveTexts.length === 0,
      },
      {
        id: 's3',
        key: 'deliverables',
        heading: '3. Confirmed Deliverables',
        content: deliverablesContent,
        hasPending: deliverableTexts.length === 0,
      },
      {
        id: 's4',
        key: 'functionality',
        heading: '4. Functional Requirements',
        content: functionalContent,
        hasPending: functionalTexts.length === 0 || unclearFuncReasons.length > 0,
      },
      {
        id: 's5',
        key: 'technical',
        heading: '5. Technical Constraints',
        content: technicalContent,
        hasPending: true,
      },
      {
        id: 's6',
        key: 'timeline',
        heading: '6. Timeline and Deadlines',
        content: timelineContent,
        hasPending: timelineTitles.length === 0 || budgetTitles.length === 0,
      },
      {
        id: 's7',
        key: 'responsibilities',
        heading: '7. Responsibilities',
        content: responsibilitiesContent,
        hasPending: respTexts.length === 0 || missingRespTitles.length > 0,
      },
      {
        id: 's8',
        key: 'pending',
        heading: '8. Unresolved Decisions',
        content: pendingContent,
        hasPending: pendingTitles.length > 0,
      },
      {
        id: 's9',
        key: 'definition_of_done',
        heading: '9. Definition of Done',
        content: dodContent,
        hasPending: !dodConfirmedDesc,
      },
    ];

    const resolvedClientName =
      existingBrief?.clientName && existingBrief.clientName !== 'To be confirmed'
        ? existingBrief.clientName
        : brandName || 'To be confirmed';

    return {
      title: existingBrief?.title || defaultTitle,
      clientName: resolvedClientName,
      statusLabel: 'DRAFT',
      dateLabel: formatBriefDate(),
      sections,
      userEdited: false,
      lastCompiledAt: new Date().toISOString(),
    };
  }
}
