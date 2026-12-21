import crypto from 'node:crypto';
import { ChecklistItem, RequirementCollection } from '../types/analysis.js';

function makeId(): string {
  return `chk-${crypto.randomUUID().slice(0, 8)}`;
}

/**
 * ChecklistService generates deliverables checklist items from Confirmed
 * deliverables/features and important Pending decisions.
 * Missing requirements are never automatically marked completed.
 */
export class ChecklistService {
  static generate(requirements: RequirementCollection): ChecklistItem[] {
    const items: ChecklistItem[] = [];
    const seen = new Set<string>();
    const now = new Date().toISOString();

    for (const conf of requirements.confirmed) {
      const key = conf.title.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      items.push({
        id: makeId(),
        title: conf.title,
        description: conf.description,
        status: 'CONFIRMED',
        sourceRequirementId: conf.id,
        completed: false,
        createdAt: now,
        updatedAt: now,
      });
    }

    for (const uncl of requirements.unclear) {
      const key = uncl.title.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      items.push({
        id: makeId(),
        title: uncl.title,
        description: uncl.reason,
        status: 'PENDING',
        sourceRequirementId: uncl.id,
        completed: false,
        createdAt: now,
        updatedAt: now,
      });
    }

    // Include key blocking missing items (content, domain/hosting, budget) as PENDING
    const priorityMissingKeys = new Set([
      'content_ownership',
      'domain_hosting',
      'budget',
      'approver',
      'definition_of_done',
    ]);
    for (const miss of requirements.missing) {
      if (!miss.templateKey || !priorityMissingKeys.has(miss.templateKey)) continue;
      const key = miss.title.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      items.push({
        id: makeId(),
        title: miss.title,
        description: miss.whyItMatters,
        status: 'PENDING',
        sourceRequirementId: miss.id,
        completed: false,
        createdAt: now,
        updatedAt: now,
      });
    }

    return items;
  }

  static calculateProgress(items: ChecklistItem[]): {
    completedCount: number;
    totalCount: number;
    percentage: number;
  } {
    const totalCount = items.length;
    if (totalCount === 0) {
      return { completedCount: 0, totalCount: 0, percentage: 0 };
    }
    const completedCount = items.reduce((acc, item) => acc + (item.completed ? 1 : 0), 0);
    return {
      completedCount,
      totalCount,
      percentage: Math.round((completedCount / totalCount) * 100),
    };
  }
}
