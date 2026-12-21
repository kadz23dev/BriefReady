import crypto from 'node:crypto';
import {
  ClientQuestion,
  QuestionPriority,
  RequirementCollection,
} from '../types/analysis.js';

const DEFAULT_MAX_QUESTIONS = 7;

const BOOKING_QUESTION =
  'Would you prefer a booking request form or a calendar with available appointment slots?';
const ADVANCE_PAYMENT_QUESTION =
  'Should online advance payments be included in the first release? If yes, which payment gateway and deposit amount would you prefer?';
const PAYMENT_GATEWAY_QUESTION =
  'Which payment gateway should process UPI and card payments?';
const CONTENT_AND_DESCRIPTIONS_QUESTION =
  'When will the product descriptions be ready, and who will provide the remaining page copy?';
const EXACT_DEADLINE_QUESTION =
  'What exact calendar date should the project launch?';

function makeId(): string {
  return `q-${crypto.randomUUID().slice(0, 8)}`;
}

/**
 * Maps any conflict, unclear, or missing requirement into a canonical
 * decision key so at most one active question is generated per decision.
 */
export function inferDecisionKey(
  title: string,
  text: string,
  reason = '',
  explicitKey?: string
): string {
  if (explicitKey === 'pageCount' || explicitKey === 'page_count') return 'pageCount';
  if (explicitKey === 'budget') return 'budget';
  if (explicitKey === 'deadline') return 'deadline';
  if (explicitKey === 'content_ownership') return 'contentResponsibility';
  if (explicitKey === 'images_media') return 'imagesMedia';
  if (explicitKey === 'domain_hosting') return 'domainHosting';
  if (explicitKey === 'revision_rounds') return 'revisionPolicy';
  if (explicitKey === 'approver') return 'approvalProcess';
  if (explicitKey === 'definition_of_done') return 'definitionOfDone';
  if (explicitKey === 'payment_requirements') return 'paymentMethod';
  if (explicitKey === 'design_references') return 'designStyle';

  const combined = `${title} ${text} ${reason}`.toLowerCase();

  if (/\b(how many pages|page count|total number of pages|3 pages|5 pages|\d+-page)\b/.test(combined)) {
    return 'pageCount';
  }
  if (/\b(book|booking|appointment|appointments|session|sessions)\b/.test(combined)) {
    return 'bookingWorkflow';
  }
  if (/\b(advance payment|payment|gateway|checkout|deposit|stripe|paypal)\b/.test(combined)) {
    return 'paymentMethod';
  }
  if (/\b(notification|order updates?|delivery channel|email, sms|whatsapp)\b/.test(combined)) {
    return 'notificationChannel';
  }
  if (/\b(deadline|launch date|delivery date|calendar date|asap|end of this month|few weeks)\b/.test(combined)) {
    return 'deadline';
  }
  if (/\b(budget|cost|price range|allocated)\b/.test(combined)) {
    return 'budget';
  }
  if (/\b(written|copy|content responsibility|page text|who will write)\b/.test(combined)) {
    return 'contentResponsibility';
  }
  if (/\b(photo|photographs|image|images|logo|media)\b/.test(combined)) {
    return 'imagesMedia';
  }
  if (/\b(hosting|domain)\b/.test(combined)) {
    return 'domainHosting';
  }
  if (/\b(revision|revisions)\b/.test(combined)) {
    return 'revisionPolicy';
  }
  if (/\b(approv|sign-?off)\b/.test(combined)) {
    return 'approvalProcess';
  }
  if (/\b(acceptance|definition of done|consider the project complete)\b/.test(combined)) {
    return 'definitionOfDone';
  }
  if (/\b(design style|modern|premium|friendly|examples|references)\b/.test(combined)) {
    return 'designStyle';
  }

  return explicitKey || title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

function classifyPriorityByDecision(
  decisionKey: string,
  fallbackReasonCode?: string
): QuestionPriority {
  if (
    decisionKey === 'pageCount' ||
    decisionKey === 'bookingWorkflow' ||
    decisionKey === 'paymentMethod' ||
    decisionKey === 'deadline' ||
    decisionKey === 'budget' ||
    fallbackReasonCode === 'CONFLICTING_INSTRUCTIONS'
  ) {
    return 'CRITICAL';
  }
  if (
    decisionKey === 'contentResponsibility' ||
    decisionKey === 'imagesMedia' ||
    decisionKey === 'notificationChannel' ||
    decisionKey === 'domainHosting' ||
    decisionKey === 'revisionPolicy' ||
    decisionKey === 'approvalProcess' ||
    decisionKey === 'definitionOfDone'
  ) {
    return 'IMPORTANT';
  }
  if (decisionKey === 'designStyle' || fallbackReasonCode === 'VAGUE_QUALITY') {
    return 'OPTIONAL';
  }
  return 'IMPORTANT';
}

function refineQuestionWording(
  decisionKey: string,
  rawText: string,
  contextText = ''
): string {
  const trimmed = rawText.trim();
  const combined = `${trimmed} ${contextText}`.toLowerCase();

  if (decisionKey === 'bookingWorkflow') {
    // Never refer to photography appointments as video meetings or generic online sessions
    if (/\b(video|meeting|online session|appointment|book|calendar|form)\b/i.test(trimmed)) {
      return BOOKING_QUESTION;
    }
  }
  if (decisionKey === 'paymentMethod') {
    if (/\b(advance\s+payment|deposit)\b/i.test(combined)) {
      return ADVANCE_PAYMENT_QUESTION;
    }
    if (/\b(upi|card)\b/i.test(combined)) {
      return PAYMENT_GATEWAY_QUESTION;
    }
  }
  if (decisionKey === 'contentResponsibility') {
    if (/\bproduct\s+description/i.test(combined)) {
      return CONTENT_AND_DESCRIPTIONS_QUESTION;
    }
  }
  if (decisionKey === 'deadline') {
    if (!/\bexact\b.*\bdate\b/i.test(trimmed)) {
      return EXACT_DEADLINE_QUESTION;
    }
  }
  return trimmed;
}

/**
 * QuestionGenerator creates up to 7 prioritized, globally deduplicated
 * client questions across Conflict, Unclear, and Missing sources, preserving
 * user-created, manually edited, and answered questions on regeneration.
 */
export class QuestionGenerator {
  static generate(
    requirements: RequirementCollection,
    maxQuestions = DEFAULT_MAX_QUESTIONS,
    existingQuestions: ClientQuestion[] = []
  ): ClientQuestion[] {
    const candidates: ClientQuestion[] = [];
    const seenDecisionKeys = new Set<string>();
    const seenTexts = new Set<string>();

    // Index existing preserved questions (userCreated, userEdited, or answered)
    const preservedByDecision = new Map<string, ClientQuestion>();
    const preservedStandalone: ClientQuestion[] = [];

    for (const eq of existingQuestions) {
      if (eq.userCreated || eq.userEdited || eq.answered) {
        const key = eq.decisionKey ?? inferDecisionKey('', eq.text, eq.reason);
        if (eq.userCreated) {
          preservedStandalone.push(eq);
        } else if (key && !preservedByDecision.has(key)) {
          preservedByDecision.set(key, eq);
        }
      }
    }

    const pushCandidate = (
      decisionKey: string,
      rawText: string,
      priority: QuestionPriority,
      relatedRequirementId: string,
      reason: string
    ) => {
      if (!decisionKey || seenDecisionKeys.has(decisionKey)) return;

      // Preserve existing user-edited or answered question for this decision
      const preserved = preservedByDecision.get(decisionKey);
      if (preserved) {
        seenDecisionKeys.add(decisionKey);
        seenTexts.add(preserved.text.trim().toLowerCase());
        candidates.push({ ...preserved, decisionKey, relatedRequirementId });
        return;
      }

      const text = refineQuestionWording(decisionKey, rawText, reason);
      const normText = text.toLowerCase();
      if (!normText || seenTexts.has(normText)) return;

      seenDecisionKeys.add(decisionKey);
      seenTexts.add(normText);

      // Keep stable ID if an existing auto-generated question had the same decisionKey
      const existingAuto = existingQuestions.find(
        (eq) =>
          !eq.userCreated &&
          (eq.decisionKey === decisionKey || eq.relatedRequirementId === relatedRequirementId)
      );

      candidates.push({
        id: existingAuto?.id ?? makeId(),
        text,
        priority,
        decisionKey,
        relatedRequirementId,
        reason,
        answered: existingAuto?.answered ?? false,
        answer: existingAuto?.answer,
      });
    };

    // 1. Conflict-derived questions win over Unclear/Missing for the same decision
    for (const conflict of requirements.contradictions ?? []) {
      const key = inferDecisionKey(
        conflict.title,
        conflict.suggestedQuestion,
        conflict.description,
        conflict.conflictKey
      );
      pushCandidate(
        key,
        conflict.suggestedQuestion,
        classifyPriorityByDecision(key, 'CONFLICTING_INSTRUCTIONS'),
        conflict.id,
        conflict.description
      );
    }

    // 2. Unclear requirement questions
    for (const uncl of requirements.unclear) {
      const key = inferDecisionKey(
        uncl.title,
        uncl.suggestedQuestion,
        uncl.reason,
        uncl.templateKey
      );
      pushCandidate(
        key,
        uncl.suggestedQuestion,
        classifyPriorityByDecision(key, uncl.reasonCode),
        uncl.id,
        uncl.reason
      );
    }

    // 3. Missing requirement questions
    const hasPreparedDescriptions = requirements.confirmed.some((c) =>
      /\bproduct\s+descriptions?\b.*\bprepared\b|\bprepared\b.*\bproduct\s+descriptions?\b/i.test(
        `${c.title} ${c.description} ${c.quote}`
      )
    );

    for (const miss of requirements.missing) {
      const key = inferDecisionKey(
        miss.title,
        miss.suggestedQuestion,
        miss.whyItMatters,
        miss.templateKey
      );
      const extraContext =
        key === 'contentResponsibility' && hasPreparedDescriptions
          ? 'product descriptions are still being prepared'
          : miss.whyItMatters;
      pushCandidate(
        key,
        miss.suggestedQuestion,
        classifyPriorityByDecision(key),
        miss.id,
        extraContext
      );
    }

    // Group by priority bucket in O(K) without full sort
    const critical: ClientQuestion[] = [];
    const important: ClientQuestion[] = [];
    const optional: ClientQuestion[] = [];

    for (const q of candidates) {
      if (q.priority === 'CRITICAL') critical.push(q);
      else if (q.priority === 'IMPORTANT') important.push(q);
      else optional.push(q);
    }

    const generated = [...critical, ...important, ...optional].slice(0, maxQuestions);

    // Always append user-created questions that aren't already in generated
    const generatedIds = new Set(generated.map((g) => g.id));
    for (const uq of preservedStandalone) {
      if (!generatedIds.has(uq.id)) {
        generated.push(uq);
      }
    }

    return generated;
  }
}
