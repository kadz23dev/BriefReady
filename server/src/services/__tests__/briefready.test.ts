import { describe, expect, it } from 'vitest';
import { BriefCompiler } from '../BriefCompiler.js';
import { ChecklistService } from '../ChecklistService.js';
import { MissingDetector } from '../MissingDetector.js';
import { QuestionGenerator } from '../QuestionGenerator.js';
import { QuoteVerifier } from '../QuoteVerifier.js';
import { RequirementAnalyzer } from '../RequirementAnalyzer.js';

const BAKERY_SAMPLE =
  'I need a 5-page website for my bakery: Home, Menu, About, Contact and Gallery. People should be able to order cakes online. I will send the photos next week. Please make it simple and modern, and finish before 26 January.';

describe('QuoteVerifier', () => {
  it('verifies exact, whitespace-normalized, and case-normalized quotes', () => {
    const src = 'I need a   5-page website for my “bakery”.';
    expect(QuoteVerifier.verify(src, '5-page website for my “bakery”').verified).toBe(true);
    expect(QuoteVerifier.verify(src, '5-PAGE WEBSITE   FOR MY "bakery"').verified).toBe(true);
  });

  it('rejects unverifiable or fabricated quotations', () => {
    const src = 'I need a website for my bakery.';
    expect(QuoteVerifier.verify(src, 'Budget is $10,000').verified).toBe(false);
    expect(QuoteVerifier.verify(src, 'Not mentioned in the original request.').verified).toBe(false);
    expect(QuoteVerifier.verify(src, '').verified).toBe(false);
  });
});

describe('RequirementAnalyzer', () => {
  it('1. handles empty and whitespace-only requests safely', () => {
    const empty = RequirementAnalyzer.analyze('   \n\t  ', 'website');
    expect(empty.confirmed).toHaveLength(0);
    expect(empty.unclear).toHaveLength(0);
    expect(empty.missing).toHaveLength(0);
  });

  it('2. analyzes a simple website request without inventing quotes', () => {
    const res = RequirementAnalyzer.analyze('I need a website for my bakery.', 'website');
    expect(res.confirmed.length).toBeGreaterThanOrEqual(1);
    expect(res.confirmed.every((c) => c.verified)).toBe(true);
    expect(res.missing.length).toBeGreaterThan(5);
    expect(res.missing.every((m) => m.quote === 'Not mentioned in the original request.')).toBe(true);
  });

  it('3. analyzes detailed bakery website request accurately', () => {
    const res = RequirementAnalyzer.analyze(BAKERY_SAMPLE, 'website');
    const titles = res.confirmed.map((c) => c.title.toLowerCase());
    expect(titles.some((t) => t.includes('5-page'))).toBe(true);
    expect(titles.some((t) => t.includes('named pages'))).toBe(true);
    expect(titles.some((t) => t.includes('order cakes online'))).toBe(true);
    expect(titles.some((t) => t.includes('photos'))).toBe(true);
    expect(res.confirmed.every((c) => c.verified)).toBe(true);
  });

  it('4 & 5. detects vague design instructions and relative deadlines', () => {
    const res = RequirementAnalyzer.analyze(BAKERY_SAMPLE, 'website');
    const reasonCodes = res.unclear.map((u) => u.reasonCode);
    expect(reasonCodes).toContain('VAGUE_QUALITY');
    expect(reasonCodes).toContain('RELATIVE_DEADLINE');
    expect(reasonCodes).toContain('AMBIGUOUS_FUNCTIONALITY');
  });

  it('6. detects missing responsibilities (content writer, approver, etc.)', () => {
    const res = RequirementAnalyzer.analyze('I need a website for my bakery.', 'website');
    const missingKeys = res.missing.map((m) => m.templateKey);
    expect(missingKeys).toContain('content_ownership');
    expect(missingKeys).toContain('approver');
    expect(missingKeys).toContain('budget');
  });

  it('7. detects contradictory requirements', () => {
    const res = RequirementAnalyzer.analyze(
      'Make it a very simple basic website with full e-commerce and everything included.',
      'website'
    );
    expect(res.unclear.some((u) => u.reasonCode === 'CONFLICTING_INSTRUCTIONS')).toBe(true);
  });

  it('8. deduplicates repeated requirements in the same request', () => {
    const res = RequirementAnalyzer.analyze(
      'I need a contact form. Please include a contact form on the page.',
      'website'
    );
    const contactForms = res.confirmed.filter((c) => c.title.toLowerCase() === 'contact form');
    expect(contactForms).toHaveLength(1);
  });
});

describe('BriefCompiler, ChecklistService, QuestionGenerator', () => {
  it('13. generates at most 7 prioritized, unique questions', () => {
    const reqs = RequirementAnalyzer.analyze(BAKERY_SAMPLE, 'website');
    const questions = QuestionGenerator.generate(reqs);
    expect(questions.length).toBeLessThanOrEqual(7);
    expect(questions.length).toBeGreaterThan(0);
    const texts = questions.map((q) => q.text.toLowerCase());
    expect(new Set(texts).size).toBe(texts.length);
    // Critical questions appear before Optional
    const firstOptional = questions.findIndex((q) => q.priority === 'OPTIONAL');
    const lastCritical = questions.map((q) => q.priority).lastIndexOf('CRITICAL');
    if (firstOptional !== -1 && lastCritical !== -1) {
      expect(lastCritical).toBeLessThan(firstOptional);
    }
  });

  it('14. compiles brief using only confirmed facts and preserves user edits', () => {
    const reqs = RequirementAnalyzer.analyze(BAKERY_SAMPLE, 'website');
    const brief = BriefCompiler.compile(reqs, 'website');
    expect(brief.sections).toHaveLength(9);
    const dod = brief.sections.find((s) => s.key === 'definition_of_done');
    expect(dod?.content).toBe('To be confirmed.');

    const edited = { ...brief, userEdited: true, title: 'Custom Bakery Title' };
    const recompiled = BriefCompiler.compile(reqs, 'website', edited);
    expect(recompiled.title).toBe('Custom Bakery Title');
  });

  it('11. calculates checklist completion percentage accurately without auto-completing missing items', () => {
    const reqs = RequirementAnalyzer.analyze(BAKERY_SAMPLE, 'website');
    const items = ChecklistService.generate(reqs);
    expect(items.every((i) => i.completed === false)).toBe(true);
    expect(items.every((i) => Boolean(i.createdAt && i.updatedAt))).toBe(true);

    items[0].completed = true;
    const progress = ChecklistService.calculateProgress(items);
    expect(progress.completedCount).toBe(1);
    expect(progress.totalCount).toBe(items.length);
    expect(progress.percentage).toBe(Math.round((1 / items.length) * 100));
  });

  it('15. QuoteVerifier returns offsets and VERIFIED / INVALID / UNVERIFIED statuses', () => {
    const text = 'Build a five-page bakery website.';
    const valid = QuoteVerifier.verify(text, 'five-page bakery website');
    expect(valid.verificationStatus).toBe('VERIFIED');
    expect(valid.startOffset).toBe(8);
    expect(valid.endOffset).toBe(32);

    const invalid = QuoteVerifier.verify(text, 'Budget is $10,000');
    expect(invalid.verificationStatus).toBe('INVALID');
    expect(invalid.startOffset).toBe(-1);

    const empty = QuoteVerifier.verify(text, '');
    expect(empty.verificationStatus).toBe('UNVERIFIED');
  });

  it('16. detects contradictory page counts without silently choosing one', () => {
    const conflicts = RequirementAnalyzer.detectContradictions(
      'Build a five-page website for our bakery. Actually I only need 3 pages.'
    );
    expect(conflicts.length).toBeGreaterThanOrEqual(1);
    expect(conflicts[0].status).toBe('CONFLICT');
    expect(conflicts[0].verificationStatusA).toBe('VERIFIED');
    expect(conflicts[0].verificationStatusB).toBe('VERIFIED');
  });

  it('17. MissingDetector selects category-specific templates and avoids false positives', () => {
    const mobileMissing = MissingDetector.detect(
      'Build an iOS and Android app with Stripe payments.',
      'mobile',
      [],
      []
    );
    expect(mobileMissing.some((m) => m.templateKey === 'platforms')).toBe(false);
    expect(mobileMissing.some((m) => m.templateKey === 'app_store_accounts')).toBe(true);
  });
});
