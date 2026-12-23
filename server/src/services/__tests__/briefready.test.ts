import { afterEach, describe, expect, it, vi } from 'vitest';
import { BriefCompiler } from '../BriefCompiler.js';
import { ChecklistService } from '../ChecklistService.js';
import { GeminiService } from '../geminiService.js';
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
    expect(missingKeys).toContain('contentResponsibility');
    expect(missingKeys).toContain('approvalProcess');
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

  it('18. Paw Palace regression: deduplicates hosting/domain, consolidates deadline, and omits false Project Purpose', () => {
    const pawPalaceRequest =
      'Hi, I own a pet grooming business called Paw Palace. I need a professional 4-page website with Home, Services, About Us and Contact pages. Customers should be able to view our grooming services, check their prices and request appointments through the website. I also want to showcase before-and-after photos of pets. The website should look premium, modern and friendly. It must work smoothly on mobile phones and desktops. I would love to have online payments if possible. We want to launch ASAP, preferably within the next few weeks. I already have a business logo, but I haven\'t prepared the website content and photographs yet. My staff will handle appointment requests manually.';

    const confirmed = [
      {
        id: 'c1',
        title: '4-Page Website',
        description: '4-page website with Home, Services, About Us, Contact',
        category: 'deliverable' as const,
        quote: 'I need a professional 4-page website with Home, Services, About Us and Contact pages.',
        status: 'CONFIRMED' as const,
        verified: true,
      },
      {
        id: 'c2',
        title: 'Grooming Services and Pricing',
        description: 'View grooming services and prices',
        category: 'functionality' as const,
        quote: 'view our grooming services, check their prices',
        status: 'CONFIRMED' as const,
        verified: true,
      },
      {
        id: 'c3',
        title: 'Appointment Requests',
        description: 'Request appointments through website',
        category: 'functionality' as const,
        quote: 'request appointments through the website',
        status: 'CONFIRMED' as const,
        verified: true,
      },
      {
        id: 'c4',
        title: 'Before-and-After Photos',
        description: 'Showcase before-and-after photos of pets',
        category: 'functionality' as const,
        quote: 'showcase before-and-after photos of pets',
        status: 'CONFIRMED' as const,
        verified: true,
      },
      {
        id: 'c5',
        title: 'Responsive Design',
        description: 'Works on mobile phones and desktops',
        category: 'technical' as const,
        quote: 'work smoothly on mobile phones and desktops',
        status: 'CONFIRMED' as const,
        verified: true,
      },
      {
        id: 'c6',
        title: 'Logo Provided',
        description: 'Business logo is available',
        category: 'responsibility' as const,
        quote: 'I already have a business logo',
        status: 'CONFIRMED' as const,
        verified: true,
      },
      {
        id: 'c7',
        title: 'Manual Appointment Handling',
        description: 'Staff will handle appointment requests manually',
        category: 'responsibility' as const,
        quote: 'My staff will handle appointment requests manually.',
        status: 'CONFIRMED' as const,
        verified: true,
      },
    ];

    const unclear = [
      {
        id: 'u1',
        title: 'Premium, modern and friendly design',
        quote: 'The website should look premium, modern and friendly.',
        reason: 'Subjective quality descriptors lack concrete visual references.',
        reasonCode: 'VAGUE_QUALITY' as const,
        suggestedQuestion: 'Could you share 2 websites whose style you like?',
        status: 'UNCLEAR' as const,
        verified: true,
      },
      {
        id: 'u2',
        title: 'Online payments',
        quote: 'I would love to have online payments if possible.',
        reason: 'Payment gateway and checkout scope are unspecified.',
        reasonCode: 'AMBIGUOUS_FUNCTIONALITY' as const,
        suggestedQuestion: 'Which payment gateway (e.g. Stripe, PayPal) is required?',
        status: 'UNCLEAR' as const,
        verified: true,
      },
      {
        id: 'u3',
        title: 'ASAP / Next few weeks deadline',
        quote: 'We want to launch ASAP, preferably within the next few weeks.',
        reason: 'Relative timeframe without an exact calendar date.',
        reasonCode: 'RELATIVE_DEADLINE' as const,
        suggestedQuestion: 'What exact calendar date should the website launch?',
        status: 'UNCLEAR' as const,
        verified: true,
      },
    ];

    // Verify every quotation against the source text
    for (const c of confirmed) {
      expect(QuoteVerifier.verify(pawPalaceRequest, c.quote).verificationStatus).toBe('VERIFIED');
    }
    for (const u of unclear) {
      expect(QuoteVerifier.verify(pawPalaceRequest, u.quote).verificationStatus).toBe('VERIFIED');
    }

    // Simulate AI missing items that previously caused duplicates
    const aiMissing = [
      {
        title: 'Project Budget',
        whyItMatters: 'Defines financial scope.',
        suggestedQuestion: 'What budget have you allocated?',
      },
      {
        title: 'Hosting and Domain Setup',
        whyItMatters: 'Clarifies hosting & domain ownership.',
        suggestedQuestion: 'Do you have a domain and hosting?',
      },
      {
        title: 'Exact delivery date',
        whyItMatters: 'Needs exact calendar date.',
        suggestedQuestion: 'What is the exact launch date?',
      },
    ];

    const missing = MissingDetector.detect(
      pawPalaceRequest,
      'website',
      confirmed,
      unclear,
      aiMissing
    );

    // Hosting/domain must appear at most once
    const hostingItems = missing.filter((m) =>
      /\b(hosting|domain)\b/i.test(m.title)
    );
    expect(hostingItems).toHaveLength(1);

    // Deadline must be consolidated into the Unclear item, not duplicated in Missing
    const deadlineItems = missing.filter(
      (m) => m.templateKey === 'deadline' || /\b(delivery date|deadline)\b/i.test(m.title)
    );
    expect(deadlineItems).toHaveLength(0);

    // Project Purpose must not be flagged as Missing when objectives are clear
    const purposeItems = missing.filter(
      (m) => m.templateKey === 'purpose' || /\bpurpose\b/i.test(m.title)
    );
    expect(purposeItems).toHaveLength(0);

    // Highest-impact item (Project Budget) should be ranked first
    expect(missing[0].title).toBe('Project Budget');
  });

  it('19. LensCraft regression: merges duplicate pageCount conflicts, preserves unrelated conflicts, and blocks conflicting confirmed page counts', async () => {
    const lensCraftRequest =
      'Hi, I run a photography studio called LensCraft. I need a professional portfolio website with exactly 3 pages: Home, Portfolio and Contact. Actually, I also want separate About and Pricing pages, so the website will need 5 pages in total. Please finish ASAP, no rush though.';

    vi.spyOn(GeminiService, 'extractRequirements').mockResolvedValueOnce({
      confirmed: [
        {
          title: 'Photography Studio Name',
          description: 'LensCraft photography studio',
          category: 'other',
          quote: 'LensCraft',
          templateKey: 'company_name',
        },
        {
          title: '3-page website',
          description: 'Website with 3 pages',
          category: 'deliverable',
          quote: 'exactly 3 pages: Home, Portfolio and Contact',
          templateKey: 'page_count',
        },
      ],
      unclear: [],
      missing: [],
      contradictions: [
        {
          title: 'Total Number of Pages',
          description:
            'The client first states the website has exactly 3 pages, and later states it needs 5 pages in total.',
          statementA:
            'I need a professional portfolio website with exactly 3 pages: Home, Portfolio and Contact.',
          quoteA: 'exactly 3 pages: Home, Portfolio and Contact',
          statementB:
            'Actually, I also want separate About and Pricing pages, so the website will need 5 pages in total.',
          quoteB: 'website will need 5 pages in total',
          suggestedQuestion:
            'Should the website contain 3 pages (Home, Portfolio, Contact) or 5 pages (Home, Portfolio, Contact, About, Pricing)?',
        },
      ],
    });

    const result = await RequirementAnalyzer.analyzeWithAI(lensCraftRequest, 'website');
    vi.restoreAllMocks();

    // Only 1 pageCount conflict (AI + deterministic merged), while unrelated timeline conflict remains separate
    const pageConflicts = result.contradictions.filter((c) => c.conflictKey === 'pageCount');
    expect(pageConflicts).toHaveLength(1);
    expect(pageConflicts[0].verificationStatusA).toBe('VERIFIED');
    expect(pageConflicts[0].verificationStatusB).toBe('VERIFIED');
    expect(pageConflicts[0].startOffsetA).toBeGreaterThanOrEqual(0);
    expect(pageConflicts[0].startOffsetB).toBeGreaterThanOrEqual(0);

    const timelineConflicts = result.contradictions.filter((c) => c.conflictKey === 'timeline');
    expect(timelineConflicts).toHaveLength(1);

    // Conflicting page count must NOT be marked as Confirmed
    expect(result.confirmed.some((c) => c.templateKey === 'page_count')).toBe(false);

    // Only 1 page-count clarification question should be generated
    const questions = QuestionGenerator.generate(result);
    const pageQuestions = questions.filter((q) =>
      /\b(3 pages|5 pages|how many pages|page count)\b/i.test(q.text)
    );
    expect(pageQuestions).toHaveLength(1);

    // Brief must keep conflict unresolved in Unresolved Decisions
    const brief = BriefCompiler.compile(result, 'website');
    const unresolvedSection = brief.sections.find((s) => s.key === 'pending');
    expect(unresolvedSection?.content).toContain('CONFLICT: Total Number of Pages');
  });

  it('20. QuestionGenerator: globally deduplicates LensCraft questions, refines booking/payment/deadline wording, balances priorities, and preserves user edits', () => {
    const reqs = {
      confirmed: [],
      unclear: [
        {
          id: 'u-book',
          title: 'Online photography session booking',
          quote: 'book photography sessions online',
          reason: 'Booking workflow is unspecified.',
          reasonCode: 'AMBIGUOUS_FUNCTIONALITY' as const,
          suggestedQuestion: 'Will sessions be held as video meetings?',
          status: 'UNCLEAR' as const,
          verified: true,
        },
        {
          id: 'u-pay',
          title: 'Advance payments',
          quote: 'accept advance payments too',
          reason: 'Payment gateway and deposit rules are unspecified.',
          reasonCode: 'AMBIGUOUS_FUNCTIONALITY' as const,
          suggestedQuestion: 'What payment gateway do you want?',
          status: 'UNCLEAR' as const,
          verified: true,
        },
        {
          id: 'u-dead',
          title: 'End of this month deadline',
          quote: 'ready by the end of this month',
          reason: 'Relative deadline without exact date.',
          reasonCode: 'RELATIVE_DEADLINE' as const,
          suggestedQuestion: 'When is the end of this month?',
          status: 'UNCLEAR' as const,
          verified: true,
        },
        {
          id: 'u-style',
          title: 'Premium and creative design',
          quote: 'look premium and creative',
          reason: 'Subjective design preference.',
          reasonCode: 'VAGUE_QUALITY' as const,
          suggestedQuestion: 'Can you share 2 reference websites?',
          status: 'UNCLEAR' as const,
          verified: true,
        },
      ],
      missing: [
        {
          id: 'm-pages',
          title: 'Number of pages',
          quote: 'Not mentioned in the original request.',
          whyItMatters: 'Defines page scope.',
          suggestedQuestion: 'How many pages are actually needed?',
          status: 'MISSING' as const,
          templateKey: 'page_count',
        },
        {
          id: 'm-content',
          title: 'Content responsibility',
          quote: 'Not mentioned in the original request.',
          whyItMatters: 'Clarifies who writes copy.',
          suggestedQuestion: 'Will you provide the written page copy, or should I create it?',
          status: 'MISSING' as const,
          templateKey: 'content_ownership',
        },
        {
          id: 'm-budget',
          title: 'Project Budget',
          quote: 'Not mentioned in the original request.',
          whyItMatters: 'Defines budget scope.',
          suggestedQuestion: 'What is your allocated budget?',
          status: 'MISSING' as const,
          templateKey: 'budget',
        },
      ],
      contradictions: [
        {
          id: 'c-pages',
          conflictKey: 'pageCount',
          title: 'Total Number of Pages',
          description: 'Client mentions 3 pages and later 5 pages.',
          statementA: '3 pages',
          quoteA: '3 pages',
          verificationStatusA: 'VERIFIED' as const,
          statementB: '5 pages',
          quoteB: '5 pages',
          verificationStatusB: 'VERIFIED' as const,
          status: 'CONFLICT' as const,
          suggestedQuestion:
            'Do you want a 3-page website (Home, Portfolio, Contact) or a 5-page website (Home, Portfolio, Contact, About, Pricing)?',
        },
      ],
    };

    const generated = QuestionGenerator.generate(reqs, 7);
    expect(generated.length).toBeLessThanOrEqual(7);

    // Exactly 1 pageCount question, and it comes from the conflict (not missing)
    const pageCountQs = generated.filter((q) => q.decisionKey === 'pageCount');
    expect(pageCountQs).toHaveLength(1);
    expect(pageCountQs[0].relatedRequirementId).toBe('c-pages');

    // Booking question uses appointment-slot wording, never video meetings
    const bookingQ = generated.find((q) => q.decisionKey === 'bookingWorkflow');
    expect(bookingQ?.text).toBe(
      'Would you prefer a booking request form or a calendar with available appointment slots?'
    );
    expect(bookingQ?.text.toLowerCase()).not.toContain('video meeting');

    // Payment question uses advance-payment wording
    const paymentQ = generated.find((q) => q.decisionKey === 'paymentMethod');
    expect(paymentQ?.text).toBe(
      'Should online advance payments be included in the first release? If yes, which payment gateway and deposit amount would you prefer?'
    );

    // Deadline has 1 question
    expect(generated.filter((q) => q.decisionKey === 'deadline')).toHaveLength(1);

    // Priorities are balanced (CRITICAL, IMPORTANT, OPTIONAL)
    expect(generated.some((q) => q.priority === 'CRITICAL')).toBe(true);
    expect(generated.some((q) => q.priority === 'IMPORTANT')).toBe(true);

    // Regeneration preserves manually edited, answered, and user-created questions with stable IDs
    const editedBudget = {
      ...generated.find((q) => q.decisionKey === 'budget')!,
      text: 'Custom edited budget question?',
      userEdited: true,
      answered: true,
      answer: '$2,500',
    };
    const customUserQ = {
      id: 'q-custom-1',
      text: 'Do you need multilingual support?',
      priority: 'OPTIONAL' as const,
      reason: 'Added by freelancer',
      answered: false,
      userCreated: true,
    };
    const regenerated = QuestionGenerator.generate(reqs, 7, [editedBudget, customUserQ]);
    const preservedBudget = regenerated.find((q) => q.id === editedBudget.id);
    expect(preservedBudget?.text).toBe('Custom edited budget question?');
    expect(preservedBudget?.answer).toBe('$2,500');
    expect(regenerated.some((q) => q.id === 'q-custom-1')).toBe(true);
  });

  it('21. UrbanThread E-commerce regression: deduplicates hosting and umbrella revisions/acceptance, avoids advance-payment hallucination, and preserves 30-day target + UPI/card preferences', () => {
    const urbanThreadRequest =
      'Hi, I run a clothing brand called UrbanThread. I want an e-commerce website where customers can browse clothing, select sizes and colours, add products to their cart and place orders. We have around 150 products initially. Customers should be able to create accounts and track their orders. I would prefer UPI and card payments. The website should also offer discount coupons. The design should be premium, minimal and fast. We want to launch within 30 days. I already have product images and our logo, but product descriptions are still being prepared. We will manage inventory from our side. I would also like customers to receive updates about their orders.';

    const confirmed = [
      {
        id: 'ut-c1',
        title: 'E-commerce Website',
        description: 'Clothing e-commerce website',
        category: 'deliverable' as const,
        quote: 'I want an e-commerce website',
        status: 'CONFIRMED' as const,
        verified: true,
        templateKey: 'project_type',
      },
      {
        id: 'ut-c1b',
        title: 'Initial 150-Product Catalogue',
        description: 'Around 150 products initially',
        category: 'deliverable' as const,
        quote: '150 products initially',
        status: 'CONFIRMED' as const,
        verified: true,
      },
      {
        id: 'ut-c1c',
        title: 'Product Browsing, Size and Colour Selection',
        description: 'Browse clothing, select sizes and colours',
        category: 'functionality' as const,
        quote: 'browse clothing, select sizes and colours',
        status: 'CONFIRMED' as const,
        verified: true,
      },
      {
        id: 'ut-c1d',
        title: 'Shopping Cart and Order Placement',
        description: 'Add products to cart and place orders',
        category: 'functionality' as const,
        quote: 'add products to their cart and place orders',
        status: 'CONFIRMED' as const,
        verified: true,
      },
      {
        id: 'ut-c1e',
        title: 'Customer Accounts and Order Tracking',
        description: 'Create accounts and track orders',
        category: 'functionality' as const,
        quote: 'create accounts and track their orders',
        status: 'CONFIRMED' as const,
        verified: true,
      },
      {
        id: 'ut-c1f',
        title: 'Discount Coupons',
        description: 'Offer discount coupons',
        category: 'functionality' as const,
        quote: 'offer discount coupons',
        status: 'CONFIRMED' as const,
        verified: true,
      },
      {
        id: 'ut-c1g',
        title: 'Order Updates',
        description: 'Customers receive updates about their orders',
        category: 'functionality' as const,
        quote: 'customers to receive updates about their orders',
        status: 'CONFIRMED' as const,
        verified: true,
      },
      {
        id: 'ut-c2',
        title: 'Payment Methods',
        description: 'Client prefers UPI and card payments',
        category: 'technical' as const,
        quote: 'I would prefer UPI and card payments',
        status: 'CONFIRMED' as const,
        verified: true,
        templateKey: 'payment_methods',
      },
      {
        id: 'ut-c3',
        title: 'Timeline',
        description: 'Target launch within 30 days',
        category: 'timeline' as const,
        quote: 'launch within 30 days.',
        status: 'CONFIRMED' as const,
        verified: true,
        templateKey: 'deadline',
      },
      {
        id: 'ut-c4',
        title: 'Product Descriptions Preparation Status',
        description: 'Product descriptions are still being prepared',
        category: 'content' as const,
        quote: 'product descriptions are still being prepared',
        status: 'CONFIRMED' as const,
        verified: true,
      },
    ];

    const unclear = [
      {
        id: 'ut-u1',
        title: 'Order Updates Delivery Channel',
        quote: 'customers to receive updates about their orders',
        reason: 'Delivery channel (email, SMS, WhatsApp) is unspecified.',
        reasonCode: 'AMBIGUOUS_FUNCTIONALITY' as const,
        suggestedQuestion: 'Through which channels should customers receive order updates?',
        status: 'UNCLEAR' as const,
        verified: true,
      },
    ];

    const aiMissing = [
      {
        title: 'Project Budget',
        whyItMatters: 'Defines scope boundaries.',
        suggestedQuestion: 'What budget is allocated?',
        templateKey: 'budget',
      },
      {
        title: 'Hosting and Domain Setup',
        whyItMatters: 'Clarifies hosting ownership.',
        suggestedQuestion: 'Do you already have a domain and hosting?',
        templateKey: 'hosting_domain',
      },
      {
        title: 'Payment Gateway Provider',
        whyItMatters: 'Requires choosing a gateway for UPI and card payments.',
        suggestedQuestion: 'Which payment gateway should process UPI and card payments?',
        templateKey: 'payment_gateway',
      },
      {
        title: 'Revision Rounds and Acceptance Criteria',
        whyItMatters: 'Umbrella item that should not duplicate separate canonical decisions.',
        suggestedQuestion: 'How many revisions and what acceptance criteria?',
        templateKey: 'revisions',
      },
    ];

    const missing = MissingDetector.detect(
      urbanThreadRequest,
      'ecommerce',
      confirmed,
      unclear,
      aiMissing
    );

    // 1. No duplicate hosting decisions
    expect(missing.filter((m) => m.templateKey === 'domainHosting')).toHaveLength(1);

    // 2. Umbrella "Revision Rounds and Acceptance Criteria" is omitted; separate canonical items remain unique
    expect(missing.some((m) => /revision rounds and acceptance criteria/i.test(m.title))).toBe(false);
    expect(missing.filter((m) => m.templateKey === 'revisionPolicy')).toHaveLength(1);
    expect(missing.filter((m) => m.templateKey === 'definitionOfDone')).toHaveLength(1);

    // 3. Questions: UPI/card gateway question asks about UPI/card gateway, NOT advance payments
    const questions = QuestionGenerator.generate({
      confirmed,
      unclear,
      missing,
      contradictions: [],
    });
    const paymentQ = questions.find((q) => q.decisionKey === 'paymentMethod');
    expect(paymentQ?.text).toBe(
      'Which payment gateway should process UPI and card payments?'
    );
    expect(paymentQ?.text.toLowerCase()).not.toContain('advance payment');

    // Product descriptions + remaining page copy consolidated into 1 contentResponsibility question
    const contentQs = questions.filter((q) => q.decisionKey === 'contentResponsibility');
    expect(contentQs).toHaveLength(1);
    expect(contentQs[0].text).toBe(
      'When will the product descriptions be ready, and who will provide the remaining page copy?'
    );

    // Notification channel has 1 clarification question without duplicates
    expect(questions.filter((q) => q.decisionKey === 'notificationChannel')).toHaveLength(1);
    expect(questions.length).toBeLessThanOrEqual(7);

    // 4. Nine-section brief preserves 30-day target window (no double ".."), all confirmed items, and UPI/card preference
    const brief = BriefCompiler.compile(
      { confirmed, unclear, missing, contradictions: [] },
      'ecommerce'
    );
    const timelineSec = brief.sections.find((s) => s.key === 'timeline');
    expect(timelineSec?.content).toContain('Target launch window: Within 30 days.');
    expect(timelineSec?.content).not.toContain('..');
    expect(timelineSec?.content).toContain('Exact calendar launch date: To be confirmed.');

    const deliverablesSec = brief.sections.find((s) => s.key === 'deliverables');
    expect(deliverablesSec?.content).toContain('150-Product Catalogue');

    const funcSec = brief.sections.find((s) => s.key === 'functionality');
    expect(funcSec?.content).toContain('Product Browsing, Size and Colour Selection');
    expect(funcSec?.content).toContain('Shopping Cart and Order Placement');
    expect(funcSec?.content).toContain('Customer Accounts and Order Tracking');
    expect(funcSec?.content).toContain('Discount Coupons');
    expect(funcSec?.content).toContain('Order Updates');

    const techSec = brief.sections.find((s) => s.key === 'technical');
    expect(techSec?.content).toContain('I would prefer UPI and card payments');
    expect(techSec?.content).toContain('Payment gateway provider: To be confirmed');
  });

  it('22. SoleStreet PDF brief regression: fixes brand name, meaningful objectives, 120-product catalog, assets status, and ecommerce page question', () => {
    const soleStreetRequest =
      'Hi, I own an online footwear brand called SoleStreet. I want to launch an e-commerce website where customers can explore our shoes, filter products by category, select sizes, add products to their cart and complete their orders. We are planning to launch with approximately 120 products, including sneakers, formal shoes and casual footwear. Customers should be able to register, log in and track their orders. We would prefer UPI and credit/debit card payments. We also want to offer promotional discount codes and send customers updates whenever their orders are shipped or delivered. The website should have a premium, minimal and fast design. We are targeting a launch within the next 30 days. Our logo and product photographs are ready. Product descriptions are currently being written by our team. We will manage product inventory ourselves.';

    const confirmed = [
      {
        id: 'ss-c1',
        title: 'E-commerce Website',
        description: 'Launch an e-commerce website for SoleStreet footwear brand',
        category: 'deliverable' as const,
        quote: 'launch an e-commerce website',
        status: 'CONFIRMED' as const,
        verified: true,
        templateKey: 'website_type',
      },
      {
        id: 'ss-c2',
        title: 'Product Filtering',
        description: 'Allow customers to filter products by category and select sizes',
        category: 'functionality' as const,
        quote: 'filter products by category, select sizes',
        status: 'CONFIRMED' as const,
        verified: true,
      },
      {
        id: 'ss-c3',
        title: 'Cart and Checkout',
        description: 'Add products to cart and complete orders',
        category: 'functionality' as const,
        quote: 'add products to their cart and complete their orders',
        status: 'CONFIRMED' as const,
        verified: true,
      },
      {
        id: 'ss-c4',
        title: 'Product Catalog Scope',
        description: 'Launch with approximately 120 products including sneakers, formal shoes, and casual footwear',
        category: 'content' as const,
        quote: 'approximately 120 products, including sneakers, formal shoes and casual footwear',
        status: 'CONFIRMED' as const,
        verified: true,
        templateKey: 'product_catalog',
      },
      {
        id: 'ss-c5',
        title: 'User Accounts',
        description: 'Customers should be able to register, log in, and track their orders',
        category: 'functionality' as const,
        quote: 'register, log in and track their orders',
        status: 'CONFIRMED' as const,
        verified: true,
      },
      {
        id: 'ss-c6',
        title: 'Preferred Payment Methods',
        description: 'Prefer UPI and credit/debit card payments',
        category: 'functionality' as const,
        quote: 'UPI and credit/debit card payments',
        status: 'CONFIRMED' as const,
        verified: true,
        templateKey: 'payment_methods',
      },
      {
        id: 'ss-c7',
        title: 'Promotional Discount Codes',
        description: 'Offer promotional discount codes',
        category: 'functionality' as const,
        quote: 'offer promotional discount codes',
        status: 'CONFIRMED' as const,
        verified: true,
      },
      {
        id: 'ss-c8',
        title: 'Order Notifications',
        description: 'Send customers updates whenever their orders are shipped or delivered',
        category: 'functionality' as const,
        quote: 'send customers updates whenever their orders are shipped or delivered',
        status: 'CONFIRMED' as const,
        verified: true,
        templateKey: 'order_notifications',
      },
      {
        id: 'ss-c9',
        title: 'Assets Status: Logo and Photos',
        description: 'Logo and product photographs are ready',
        category: 'content' as const,
        quote: 'Our logo and product photographs are ready',
        status: 'CONFIRMED' as const,
        verified: true,
        templateKey: 'brand_assets',
      },
      {
        id: 'ss-c10',
        title: 'Assets Status: Product Descriptions',
        description: 'Product descriptions are currently being written by the team',
        category: 'content' as const,
        quote: 'Product descriptions are currently being written by our team',
        status: 'CONFIRMED' as const,
        verified: true,
        templateKey: 'content_responsibility',
      },
      {
        id: 'ss-c11',
        title: 'Inventory Management Responsibility',
        description: 'Client will manage product inventory themselves',
        category: 'responsibility' as const,
        quote: 'We will manage product inventory ourselves',
        status: 'CONFIRMED' as const,
        verified: true,
        templateKey: 'inventory_management',
      },
      {
        id: 'ss-c12',
        title: 'SoloStreet',
        description: 'SoloStreet',
        category: 'other' as const,
        quote: 'Manual entry (unquoted)',
        status: 'CONFIRMED' as const,
        verified: false,
      },
    ];

    const unclear = [
      {
        id: 'ss-u1',
        title: 'Launch Deadline',
        quote: 'within the next 30 days',
        reason: 'Relative launch window without an exact calendar date.',
        reasonCode: 'RELATIVE_DEADLINE' as const,
        suggestedQuestion: 'What exact calendar date should the website launch?',
        status: 'UNCLEAR' as const,
        verified: true,
      },
    ];

    const missing = MissingDetector.detect(soleStreetRequest, 'ecommerce', confirmed, unclear);
    const brief = BriefCompiler.compile(
      { confirmed, unclear, missing, contradictions: [] },
      'ecommerce',
      undefined,
      soleStreetRequest
    );

    // 1. Exact brand name extracted & malformed "SoloStreet: SoloStreet" excluded
    expect(brief.clientName).toBe('SoleStreet');
    expect(brief.title).toContain('SoleStreet');

    const objSec = brief.sections.find((s) => s.key === 'objectives');
    expect(objSec?.content).not.toContain('SoloStreet');
    expect(objSec?.content).toContain('filter products by category');
    expect(objSec?.content).toContain('promotional discount codes');

    // 2. 120-product catalog + all three categories in deliverables
    const delivSec = brief.sections.find((s) => s.key === 'deliverables');
    expect(delivSec?.content).toContain('approximately 120 products');
    expect(delivSec?.content).toContain('sneakers');
    expect(delivSec?.content).toContain('formal shoes');
    expect(delivSec?.content).toContain('casual footwear');

    // 3. Assets & inventory preserved in responsibilities
    const respSec = brief.sections.find((s) => s.key === 'responsibilities');
    expect(respSec?.content).toContain('Our logo and product photographs are ready');
    expect(respSec?.content).toContain('Product descriptions are currently being written by our team');
    expect(respSec?.content).toContain('We will manage product inventory ourselves');

    // 4. Functional & technical sections preserve all confirmed features + unresolved gateway/notifications
    const funcSec = brief.sections.find((s) => s.key === 'functionality');
    expect(funcSec?.content).toContain('Order Notifications');
    expect(funcSec?.content).toContain('User Accounts');

    const techSec = brief.sections.find((s) => s.key === 'technical');
    expect(techSec?.content).toContain('Payment gateway provider: To be confirmed');
    expect(techSec?.content).toContain('Notification delivery provider/channel: To be confirmed');

    // 5. E-commerce page-count question asks about informational/policy pages
    const pageMissing = missing.find((m) => m.templateKey === 'pageCount');
    expect(pageMissing?.suggestedQuestion).toContain('informational and policy pages');
  });

  it('23. GeminiService.getConfiguredKeys deduplicates GEMINI_API_KEYS and GEMINI_API_KEY and skips placeholders', () => {
    const keys = GeminiService.getConfiguredKeys(
      'key-primary',
      ' key-1 , your_gemini_api_key_here , key-2, key-primary '
    );
    expect(keys).toEqual(['key-1', 'key-2', 'key-primary']);

    const empty = GeminiService.getConfiguredKeys('your_gemini_api_key_here', ' , ');
    expect(empty).toEqual([]);
  });
});
