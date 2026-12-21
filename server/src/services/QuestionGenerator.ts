import crypto from 'node:crypto';
import {
  ClientQuestion,
  QuestionPriority,
  RequirementCollection,
} from '../types/analysis.js';

const DEFAULT_MAX_QUESTIONS = 7;

function makeId(): string {
  return `q-${crypto.randomUUID().slice(0, 8)}`;
}

function classifyUnclearPriority(reasonCode: string): QuestionPriority {
  if (
    reasonCode === 'AMBIGUOUS_FUNCTIONALITY' ||
    reasonCode === 'RELATIVE_DEADLINE' ||
    reasonCode === 'CONFLICTING_INSTRUCTIONS'
  ) {
    return 'CRITICAL';
  }
  if (reasonCode === 'VAGUE_QUALITY') {
    return 'OPTIONAL';
  }
  return 'IMPORTANT';
}

function classifyMissingPriority(templateKey?: string): QuestionPriority {
  if (templateKey === 'budget' || templateKey === 'deadline' || templateKey === 'payment_requirements') {
    return 'CRITICAL';
  }
  if (
    templateKey === 'content_ownership' ||
    templateKey === 'approver' ||
    templateKey === 'revision_rounds' ||
    templateKey === 'definition_of_done' ||
    templateKey === 'domain_hosting'
  ) {
    return 'IMPORTANT';
  }
  return 'OPTIONAL';
}

/**
 * QuestionGenerator creates up to 7 prioritized, deduplicated, polite,
 * and actionable client questions from contradictions, unclear, and missing requirements.
 */
export class QuestionGenerator {
  static generate(
    requirements: RequirementCollection,
    maxQuestions = DEFAULT_MAX_QUESTIONS
  ): ClientQuestion[] {
    const candidates: ClientQuestion[] = [];
    const seenTexts = new Set<string>();

    const pushUnique = (q: ClientQuestion) => {
      const norm = q.text.trim().toLowerCase();
      if (!norm || seenTexts.has(norm)) return;
      seenTexts.add(norm);
      candidates.push(q);
    };

    for (const conflict of requirements.contradictions ?? []) {
      pushUnique({
        id: makeId(),
        text: conflict.suggestedQuestion,
        priority: 'CRITICAL',
        relatedRequirementId: conflict.id,
        reason: conflict.description,
        answered: false,
      });
    }

    for (const uncl of requirements.unclear) {
      pushUnique({
        id: makeId(),
        text: uncl.suggestedQuestion,
        priority: classifyUnclearPriority(uncl.reasonCode),
        relatedRequirementId: uncl.id,
        reason: uncl.reason,
        answered: false,
      });
    }

    for (const miss of requirements.missing) {
      pushUnique({
        id: makeId(),
        text: miss.suggestedQuestion,
        priority: classifyMissingPriority(miss.templateKey),
        relatedRequirementId: miss.id,
        reason: miss.whyItMatters,
        answered: false,
      });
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

    return [...critical, ...important, ...optional].slice(0, maxQuestions);
  }
}
