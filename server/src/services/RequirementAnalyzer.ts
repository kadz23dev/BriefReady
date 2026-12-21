import crypto from 'node:crypto';
import {
  ConfirmedRequirement,
  ContradictionItem,
  MissingRequirement,
  ProjectType,
  RequirementCollection,
  UnclearRequirement,
} from '../types/analysis.js';
import { GeminiService } from './geminiService.js';
import { MissingDetector } from './MissingDetector.js';
import { QuoteVerifier } from './QuoteVerifier.js';

const NOT_MENTIONED = 'Not mentioned in the original request.';

// Precompiled regular expressions for O(N) single-pass / bounded rule scanning
const SENTENCE_SPLIT_RE = /[^.!?\n]+[.!?]?/g;
const PAGE_COUNT_WEBSITE_RE =
  /\b(\d{1,2})\s*-?\s*page\s+(?:website|site)(?:\s+for\s+[^.,;!\n]+)?/i;
const WEBSITE_FOR_RE =
  /\b(?:a\s+)?(?:website|web\s+app|landing\s+page|portfolio|e-?commerce\s+store|online\s+store|portal)\s+(?:for\s+[^.,;!\n]+)?/i;
const GENERAL_PROJECT_RE =
  /\b(?:a\s+)?(?:mobile\s+app|ios\s+app|android\s+app|desktop\s+app|dashboard|api|backend|automation|branding\s+package|software\s+tool|crm|platform)(?:\s+for\s+[^.,;!\n]+)?/i;
const NAMED_PAGES_RE =
  /\b([A-Z][a-z]+(?:\s*,\s*[A-Z][a-z]+)+(?:\s*(?:,|and)\s*[A-Z][a-z]+))\b/;
const ORDERING_FEATURE_RE = /\b(order(?:ing)?\s+[\w\s]{1,30}\s*online|online\s+order(?:ing)?|checkout|shopping\s+cart|e-?commerce)\b/i;
const FEATURE_PHRASES_RE =
  /\b(contact\s+form|booking\s+system|appointment\s+booking|user\s+login|authentication|search\s+bar|newsletter|blog|gallery|admin\s+panel|payment\s+integration|stripe|paypal|map\s+integration|analytics)\b/gi;
const CLIENT_ASSET_RE =
  /\b(I\s+will\s+(?:send|provide|share|supply)\s+(?:the\s+)?[\w\s]{2,35}|we\s+(?:already\s+)?have\s+(?:the\s+)?(?:logo|photos|images|content|copy|text|domain|hosting))\b/gi;
const EXPLICIT_BUDGET_RE =
  /(?:budget\s+(?:is|of)\s+)?([\$£€₹]\s?\d[\d,]*(?:\s?-\s?[\$£€₹]?\s?\d[\d,]*)?|\d[\d,]+\s?(?:usd|eur|gbp|inr))/i;
const EXPLICIT_FULL_DATE_RE =
  /\b(\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4}|(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4}|\d{4}-\d{2}-\d{2})\b/i;
const RELATIVE_DEADLINE_RE =
  /\b(before\s+\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)|next\s+(?:week|month|friday|monday)|this\s+(?:week|month|weekend)|asap|as\s+soon\s+as\s+possible|quickly|urgently?|right\s+away|in\s+a\s+few\s+days|end\s+of\s+(?:the\s+)?(?:week|month))\b/gi;
const VAGUE_QUALITY_RE =
  /\b(simple\s+and\s+modern|modern\s+and\s+simple|clean\s+and\s+modern|modern|simple|attractive|professional|user-?friendly|high-?quality|sleek|minimalist|nice|aesthetic|intuitive|clean)\b/gi;
const UNSPECIFIED_QTY_RE =
  /\b(a\s+few\s+(?:pages|sections|features)|some\s+(?:pages|features)|several\s+(?:pages|features)|etc\.?|and\s+more)\b/gi;
const UNCLEAR_RESP_RE =
  /\b(someone\s+will|maybe\s+you\s+can|we\s+might\s+(?:send|provide)|not\s+sure\s+who)\b/gi;
const DOMAIN_HOSTING_RE = /\b(domain|hosting|vercel|netlify|aws|godaddy|namecheap|cloudflare)\b/i;
const INTEGRATION_RE = /\b(integrat(?:e|ion)\s+with\s+[\w\s]{2,30}|crm|mailchimp|shopify|wordpress|stripe)\b/i;
const REVISION_RE = /\b(\d+\s+revision\s+rounds?|revisions?\s+included)\b/i;
const APPROVAL_RE = /\b(approv(?:e|al)\s+by\s+[\w\s]{2,25}|sign-?off\s+by\s+[\w\s]{2,25})\b/i;

interface MissingTemplate {
  key: string;
  title: string;
  whyItMatters: string;
  suggestedQuestion: string;
}

const WEBSITE_MISSING_TEMPLATES: MissingTemplate[] = [
  {
    key: 'purpose',
    title: 'Project purpose',
    whyItMatters: 'Clarifies the primary business goal (leads, sales, or information).',
    suggestedQuestion: 'What is the main goal you want this website to achieve for your business?',
  },
  {
    key: 'page_count',
    title: 'Number of pages',
    whyItMatters: 'Defines the exact scope and layout effort required.',
    suggestedQuestion: 'How many pages does the website need, and what should each page be called?',
  },
  {
    key: 'features',
    title: 'Features',
    whyItMatters: 'Prevents unexpected functional scope creep during development.',
    suggestedQuestion: 'Which specific features (forms, booking, ordering, search) must be included?',
  },
  {
    key: 'content_ownership',
    title: 'Content writer',
    whyItMatters: 'Who will write the page text?',
    suggestedQuestion: 'Will you provide the page text, or should I write it?',
  },
  {
    key: 'images_media',
    title: 'Images and media',
    whyItMatters: 'Missing or late photos frequently delay website launches.',
    suggestedQuestion: 'Who will provide the photos, logo, and other media, and when will they be ready?',
  },
  {
    key: 'design_references',
    title: 'Design references',
    whyItMatters: 'Visual examples align expectations on style before design starts.',
    suggestedQuestion: 'Could you share two websites whose style you like?',
  },
  {
    key: 'deadline',
    title: 'Deadline',
    whyItMatters: 'Establishes a concrete target launch date and schedule.',
    suggestedQuestion: 'What exact date should the website go live?',
  },
  {
    key: 'milestones',
    title: 'Milestones',
    whyItMatters: 'Breaks delivery into reviewable checkpoints.',
    suggestedQuestion: 'Would you like to review progress in weekly milestones (design, build, launch)?',
  },
  {
    key: 'budget',
    title: 'Budget',
    whyItMatters: 'What budget have you set?',
    suggestedQuestion: 'What budget and payment schedule do you have in mind?',
  },
  {
    key: 'domain_hosting',
    title: 'Domain and hosting',
    whyItMatters: 'Do you already have these?',
    suggestedQuestion: 'Do you already have a domain name and web hosting, or should I set them up?',
  },
  {
    key: 'integrations',
    title: 'Integrations',
    whyItMatters: 'Third-party tools (payments, email, CRM) affect timeline and cost.',
    suggestedQuestion: 'Do you need integrations with external tools like payment gateways, email, or CRM?',
  },
  {
    key: 'approver',
    title: 'Approver',
    whyItMatters: 'Who signs off the work?',
    suggestedQuestion: 'Who will approve the work at each stage?',
  },
  {
    key: 'revision_rounds',
    title: 'Revision rounds',
    whyItMatters: 'How many rounds are included?',
    suggestedQuestion: 'How many revision rounds do you expect to be included?',
  },
  {
    key: 'definition_of_done',
    title: 'Definition of done',
    whyItMatters: 'What makes the project complete?',
    suggestedQuestion: 'What must be working for you to consider the project complete?',
  },
  {
    key: 'support',
    title: 'Support',
    whyItMatters: 'Is help needed after launch?',
    suggestedQuestion: 'Will you need ongoing maintenance or support after launch?',
  },
];

const GENERAL_MISSING_TEMPLATES: MissingTemplate[] = [
  {
    key: 'purpose',
    title: 'Project purpose',
    whyItMatters: 'Clarifies the business problem this project solves.',
    suggestedQuestion: 'What is the primary goal or problem this project needs to solve?',
  },
  {
    key: 'deliverables',
    title: 'Core deliverables',
    whyItMatters: 'Defines the tangible outputs expected at handoff.',
    suggestedQuestion: 'What specific deliverables do you expect at the end of the project?',
  },
  {
    key: 'features',
    title: 'Key requirements',
    whyItMatters: 'Establishes functional boundaries before work starts.',
    suggestedQuestion: 'Which specific capabilities or workflows must be included in v1?',
  },
  {
    key: 'content_ownership',
    title: 'Content & assets',
    whyItMatters: 'Clarifies who supplies data, text, or branding assets.',
    suggestedQuestion: 'What materials, data, or copy will you provide, and by when?',
  },
  {
    key: 'design_references',
    title: 'Reference examples',
    whyItMatters: 'Aligns quality and style expectations early.',
    suggestedQuestion: 'Can you share 1–2 examples or references of what you have in mind?',
  },
  {
    key: 'deadline',
    title: 'Deadline',
    whyItMatters: 'Sets a firm, unambiguous delivery date.',
    suggestedQuestion: 'What is your exact target completion date?',
  },
  {
    key: 'milestones',
    title: 'Milestones',
    whyItMatters: 'Defines intermediate checkpoints for feedback.',
    suggestedQuestion: 'What review milestones would you like during the project?',
  },
  {
    key: 'budget',
    title: 'Budget',
    whyItMatters: 'Confirms budget range and payment structure.',
    suggestedQuestion: 'What budget and payment schedule do you have in mind?',
  },
  {
    key: 'domain_hosting',
    title: 'Environment & access',
    whyItMatters: 'Confirms where the deliverable will live and who owns accounts.',
    suggestedQuestion: 'Where will this be hosted or deployed, and do you already have accounts set up?',
  },
  {
    key: 'approver',
    title: 'Approver',
    whyItMatters: 'Identifies the final decision-maker.',
    suggestedQuestion: 'Who has final sign-off on deliverables?',
  },
  {
    key: 'revision_rounds',
    title: 'Revision rounds',
    whyItMatters: 'Prevents unlimited unpaid iteration cycles.',
    suggestedQuestion: 'How many revision rounds should be included?',
  },
  {
    key: 'definition_of_done',
    title: 'Definition of done',
    whyItMatters: 'Establishes objective acceptance criteria.',
    suggestedQuestion: 'What criteria must be met for you to consider the project complete?',
  },
  {
    key: 'support',
    title: 'Post-delivery support',
    whyItMatters: 'Clarifies whether ongoing support is expected.',
    suggestedQuestion: 'Do you need ongoing support or maintenance after handoff?',
  },
];

function makeId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

function capitalizeFirst(s: string): string {
  if (!s) return s;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/**
 * Deterministic, linear-time O(N) requirement analyzer.
 * Normalizes source text once per analysis and verifies every extracted quote.
 */
export class RequirementAnalyzer {
  /**
   * Maps a conflict record to a canonical key (e.g. 'pageCount', 'timeline', 'budget')
   * so duplicate detections of the same underlying decision are merged while
   * unrelated conflicts remain separate.
   */
  static inferConflictKey(
    title: string,
    description = '',
    quoteA = '',
    quoteB = ''
  ): string {
    const combined = `${title} ${description} ${quoteA} ${quoteB}`.toLowerCase();
    if (/\bpages?\b|\bpage\s*count\b/.test(combined)) {
      return 'pageCount';
    }
    if (/\b(asap|urgent|rush|deadline|timeline|delivery\s+date|launch\s+date)\b/.test(combined)) {
      return 'timeline';
    }
    if (/\b(budget|cost|price\s*range)\b/.test(combined)) {
      return 'budget';
    }
    return title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  }

  /**
   * Detects deterministic contradictions (e.g. conflicting page counts or deadlines)
   * without silently picking one over the other.
   */
  static detectContradictions(
    originalRequest: string,
    preNormalizedOriginal?: string
  ): ContradictionItem[] {
    const preNorm = preNormalizedOriginal ?? QuoteVerifier.normalize(originalRequest);
    const contradictions: ContradictionItem[] = [];

    // 1. Conflicting page counts (e.g. "five-page" / "5-page" vs "3 pages")
    const wordToNum: Record<string, number> = {
      one: 1, two: 2, three: 3, four: 4, five: 5,
      six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    };
    const pageMatches: Array<{ count: number; quote: string }> = [];
    const pageRe = /\b(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten)\s*-?\s*pages?\b/gi;
    let pm: RegExpExecArray | null;
    while ((pm = pageRe.exec(originalRequest)) !== null) {
      const rawNum = pm[1].toLowerCase();
      const count = wordToNum[rawNum] ?? Number.parseInt(rawNum, 10);
      if (!Number.isNaN(count)) {
        pageMatches.push({ count, quote: pm[0] });
      }
    }
    if (pageMatches.length >= 2) {
      const first = pageMatches[0];
      const conflicting = pageMatches.find((m) => m.count !== first.count);
      if (conflicting) {
        const vA = QuoteVerifier.verify(originalRequest, first.quote, preNorm);
        const vB = QuoteVerifier.verify(originalRequest, conflicting.quote, preNorm);
        contradictions.push({
          id: makeId('conf_'),
          conflictKey: 'pageCount',
          title: 'Conflicting page count',
          description: `Request specifies both "${first.quote}" (${first.count}) and "${conflicting.quote}" (${conflicting.count}).`,
          statementA: `${first.count} pages`,
          quoteA: first.quote,
          startOffsetA: vA.startOffset,
          endOffsetA: vA.endOffset,
          verificationStatusA: vA.verificationStatus,
          statementB: `${conflicting.count} pages`,
          quoteB: conflicting.quote,
          startOffsetB: vB.startOffset,
          endOffsetB: vB.endOffset,
          verificationStatusB: vB.verificationStatus,
          status: 'CONFLICT',
          resolved: false,
          suggestedQuestion: `You mentioned both "${first.quote}" and "${conflicting.quote}" — how many pages are actually needed?`,
        });
      }
    }

    // 2. Conflicting urgency (e.g. "ASAP" / "urgent" vs "no rush" / "whenever")
    const rushMatch = originalRequest.match(/\b(asap|as\s+soon\s+as\s+possible|urgent(?:ly)?|rush)\b/i);
    const noRushMatch = originalRequest.match(/\b(no\s+rush|whenever\s+you\s+can|no\s+hurry)\b/i);
    if (rushMatch && noRushMatch) {
      const vA = QuoteVerifier.verify(originalRequest, rushMatch[0], preNorm);
      const vB = QuoteVerifier.verify(originalRequest, noRushMatch[0], preNorm);
      contradictions.push({
        id: makeId('conf_'),
        conflictKey: 'timeline',
        title: 'Conflicting timeline urgency',
        description: `Request mentions both "${rushMatch[0]}" and "${noRushMatch[0]}".`,
        statementA: rushMatch[0],
        quoteA: rushMatch[0],
        startOffsetA: vA.startOffset,
        endOffsetA: vA.endOffset,
        verificationStatusA: vA.verificationStatus,
        statementB: noRushMatch[0],
        quoteB: noRushMatch[0],
        startOffsetB: vB.startOffset,
        endOffsetB: vB.endOffset,
        verificationStatusB: vB.verificationStatus,
        status: 'CONFLICT',
        resolved: false,
        suggestedQuestion: `Could you clarify your target timeline, as the message mentions both "${rushMatch[0]}" and "${noRushMatch[0]}"?`,
      });
    }

    return contradictions;
  }

  /**
   * Full AI-powered pipeline:
   * Original Request -> Gemini Flash Extraction -> Zod Validation ->
   * Quote Verification -> Missing Detection -> Contradiction Detection -> Final Ledger.
   */
  static async analyzeWithAI(
    rawRequest: string,
    projectType: ProjectType
  ): Promise<RequirementCollection> {
    const originalRequest = rawRequest.trim();
    if (!originalRequest) {
      return { confirmed: [], unclear: [], missing: [], contradictions: [] };
    }

    const aiResult = await GeminiService.extractRequirements(originalRequest, projectType);
    const preNorm = QuoteVerifier.normalize(originalRequest);

    const confirmed: ConfirmedRequirement[] = [];
    const seenConfirmed = new Set<string>();
    for (const item of aiResult.confirmed) {
      const key = `${item.title.toLowerCase()}:${QuoteVerifier.normalize(item.quote)}`;
      if (seenConfirmed.has(key)) continue;
      seenConfirmed.add(key);

      const check = QuoteVerifier.verify(originalRequest, item.quote, preNorm);
      confirmed.push({
        id: makeId('conf'),
        title: item.title,
        description: item.description,
        category: item.category,
        quote: item.quote,
        startOffset: check.startOffset,
        endOffset: check.endOffset,
        verificationStatus: check.verificationStatus,
        status: 'CONFIRMED',
        verified: check.verified,
        needsReview: !check.verified,
        templateKey: item.templateKey,
      });
    }

    const unclear: UnclearRequirement[] = [];
    const seenUnclear = new Set<string>();
    for (const item of aiResult.unclear) {
      const key = `${item.title.toLowerCase()}:${QuoteVerifier.normalize(item.quote)}`;
      if (seenUnclear.has(key)) continue;
      seenUnclear.add(key);

      const check = QuoteVerifier.verify(originalRequest, item.quote, preNorm);
      unclear.push({
        id: makeId('uncl'),
        title: item.title,
        quote: item.quote,
        startOffset: check.startOffset,
        endOffset: check.endOffset,
        verificationStatus: check.verificationStatus,
        reason: item.reason,
        reasonCode: item.reasonCode,
        suggestedQuestion: item.suggestedQuestion,
        status: 'UNCLEAR',
        verified: check.verified,
        needsReview: !check.verified,
        templateKey: item.templateKey,
      });
    }

    const missing = MissingDetector.detect(
      originalRequest,
      projectType,
      confirmed,
      unclear,
      aiResult.missing
    );

    const contradictions: ContradictionItem[] = [];
    const seenConflictKeys = new Set<string>();

    for (const c of aiResult.contradictions) {
      const conflictKey = this.inferConflictKey(c.title, c.description, c.quoteA, c.quoteB);
      if (seenConflictKeys.has(conflictKey)) continue;
      seenConflictKeys.add(conflictKey);

      const vA = QuoteVerifier.verify(originalRequest, c.quoteA, preNorm);
      const vB = QuoteVerifier.verify(originalRequest, c.quoteB, preNorm);
      contradictions.push({
        id: makeId('conf_'),
        conflictKey,
        title: c.title,
        description: c.description,
        statementA: c.statementA,
        quoteA: c.quoteA,
        startOffsetA: vA.startOffset,
        endOffsetA: vA.endOffset,
        verificationStatusA: vA.verificationStatus,
        statementB: c.statementB,
        quoteB: c.quoteB,
        startOffsetB: vB.startOffset,
        endOffsetB: vB.endOffset,
        verificationStatusB: vB.verificationStatus,
        status: 'CONFLICT',
        resolved: false,
        suggestedQuestion: c.suggestedQuestion,
      });
    }

    for (const detConflict of this.detectContradictions(originalRequest, preNorm)) {
      const conflictKey =
        detConflict.conflictKey ??
        this.inferConflictKey(
          detConflict.title,
          detConflict.description,
          detConflict.quoteA,
          detConflict.quoteB
        );
      if (!seenConflictKeys.has(conflictKey)) {
        seenConflictKeys.add(conflictKey);
        contradictions.push({ ...detConflict, conflictKey });
      }
    }

    // Do not mark either conflicting page count as Confirmed until the conflict is resolved
    const filteredConfirmed = seenConflictKeys.has('pageCount')
      ? confirmed.filter(
          (c) =>
            c.templateKey !== 'page_count' &&
            !/\b\d+\s*-?\s*pages?\b/i.test(c.title)
        )
      : confirmed;

    return { confirmed: filteredConfirmed, unclear, missing, contradictions };
  }

  static analyze(rawRequest: string, projectType: ProjectType): RequirementCollection {
    const originalRequest = rawRequest.trim();
    if (!originalRequest) {
      return { confirmed: [], unclear: [], missing: [], contradictions: [] };
    }

    // Normalize once per analysis for O(1) repeated quote verifications
    const normalizedOriginal = QuoteVerifier.normalize(originalRequest);

    const confirmed: ConfirmedRequirement[] = [];
    const unclear: UnclearRequirement[] = [];
    const seenQuotes = new Set<string>();
    const coveredKeys = new Set<string>();

    const addConfirmed = (
      title: string,
      description: string,
      category: ConfirmedRequirement['category'],
      quote: string,
      templateKey?: string
    ) => {
      const cleanQuote = quote.trim();
      const normKey = `C:${QuoteVerifier.normalize(cleanQuote)}`;
      if (!cleanQuote || seenQuotes.has(normKey)) return;

      const check = QuoteVerifier.verify(originalRequest, cleanQuote, normalizedOriginal);
      if (!check.verified) return; // Never fabricate or promote unverified quotes

      seenQuotes.add(normKey);
      if (templateKey) coveredKeys.add(templateKey);

      confirmed.push({
        id: makeId('conf'),
        title,
        description,
        category,
        quote: cleanQuote,
        startOffset: check.startOffset,
        endOffset: check.endOffset,
        verificationStatus: check.verificationStatus,
        status: 'CONFIRMED',
        verified: true,
        templateKey,
      });
    };

    const addUnclear = (
      title: string,
      quote: string,
      reason: string,
      reasonCode: UnclearRequirement['reasonCode'],
      suggestedQuestion: string,
      templateKey?: string
    ) => {
      const cleanQuote = quote.trim();
      const normKey = `U:${title.toLowerCase()}:${QuoteVerifier.normalize(cleanQuote)}`;
      if (!cleanQuote || seenQuotes.has(normKey)) return;

      const check = QuoteVerifier.verify(originalRequest, cleanQuote, normalizedOriginal);
      if (!check.verified) return;

      seenQuotes.add(normKey);
      if (templateKey) coveredKeys.add(templateKey);

      unclear.push({
        id: makeId('uncl'),
        title,
        quote: cleanQuote,
        startOffset: check.startOffset,
        endOffset: check.endOffset,
        verificationStatus: check.verificationStatus,
        reason,
        reasonCode,
        suggestedQuestion,
        status: 'UNCLEAR',
        verified: true,
        templateKey,
      });
    };

    // Single-pass sentence scan: O(N)
    const sentences = originalRequest.match(SENTENCE_SPLIT_RE) ?? [originalRequest];

    for (const rawSentence of sentences) {
      const sentence = rawSentence.trim();
      if (!sentence) continue;

      // 1. Project deliverable & page count
      const pageMatch = sentence.match(PAGE_COUNT_WEBSITE_RE);
      if (pageMatch) {
        addConfirmed(
          `${pageMatch[1]}-page website`,
          `Client explicitly requested a ${pageMatch[0].trim()}.`,
          'deliverable',
          pageMatch[0],
          'page_count'
        );
        coveredKeys.add('purpose');
        coveredKeys.add('deliverables');
      } else {
        const webMatch = sentence.match(WEBSITE_FOR_RE);
        if (webMatch) {
          addConfirmed(
            capitalizeFirst(webMatch[0].trim()),
            `Client requested: ${webMatch[0].trim()}.`,
            'deliverable',
            webMatch[0],
            'purpose'
          );
          coveredKeys.add('deliverables');
        } else {
          const genMatch = sentence.match(GENERAL_PROJECT_RE);
          if (genMatch) {
            addConfirmed(
              capitalizeFirst(genMatch[0].trim()),
              `Client requested: ${genMatch[0].trim()}.`,
              'deliverable',
              genMatch[0],
              'deliverables'
            );
            coveredKeys.add('purpose');
          }
        }
      }

      // 2. Named pages list (e.g. "Home, Menu, About, Contact and Gallery")
      const namedPagesMatch = sentence.match(NAMED_PAGES_RE);
      if (namedPagesMatch) {
        addConfirmed(
          'Named pages list',
          `Explicitly listed pages: ${namedPagesMatch[1]}.`,
          'deliverable',
          namedPagesMatch[1],
          'page_count'
        );
      }

      // 3. Ordering / E-commerce (confirmed feature + unclear payment vs enquiry)
      const orderMatch = sentence.match(ORDERING_FEATURE_RE);
      if (orderMatch) {
        addConfirmed(
          capitalizeFirst(orderMatch[1].trim()),
          `Client requested "${orderMatch[1].trim()}".`,
          'functionality',
          orderMatch[1],
          'features'
        );
        if (!/\b(stripe|paypal|credit\s+card|enquiry\s+only|cash\s+on\s+delivery|checkout\s+with)\b/i.test(sentence)) {
          addUnclear(
            'Ordering payment',
            orderMatch[1],
            'Payment or enquiry only?',
            'AMBIGUOUS_FUNCTIONALITY',
            'Should customers only send an enquiry, or order and pay online?'
          );
        }
      }

      // 4. Explicit feature phrases
      FEATURE_PHRASES_RE.lastIndex = 0;
      let featMatch: RegExpExecArray | null;
      while ((featMatch = FEATURE_PHRASES_RE.exec(sentence)) !== null) {
        const phrase = featMatch[1].trim();
        addConfirmed(
          capitalizeFirst(phrase),
          `Client requested ${phrase}.`,
          'functionality',
          phrase,
          'features'
        );
      }

      // 5. Client-provided assets / responsibilities
      CLIENT_ASSET_RE.lastIndex = 0;
      let assetMatch: RegExpExecArray | null;
      while ((assetMatch = CLIENT_ASSET_RE.exec(sentence)) !== null) {
        const phrase = assetMatch[1].trim();
        const isPhoto = /photo|image|picture/i.test(phrase);
        addConfirmed(
          isPhoto ? 'Client sends photos' : 'Client-provided assets',
          `Client stated: "${phrase}".`,
          'responsibility',
          phrase,
          isPhoto ? 'images_media' : 'content_ownership'
        );
      }

      // 6. Explicit budget
      const budgetMatch = sentence.match(EXPLICIT_BUDGET_RE);
      if (budgetMatch) {
        addConfirmed(
          `Budget: ${budgetMatch[1]}`,
          `Client stated a budget of ${budgetMatch[1]}.`,
          'budget',
          budgetMatch[0],
          'budget'
        );
      }

      // 7. Explicit full date vs relative deadline
      const fullDateMatch = sentence.match(EXPLICIT_FULL_DATE_RE);
      if (fullDateMatch && !/\bbefore\b/i.test(sentence)) {
        addConfirmed(
          `Target date: ${fullDateMatch[1]}`,
          `Client specified exact date ${fullDateMatch[1]}.`,
          'timeline',
          fullDateMatch[0],
          'deadline'
        );
      }

      RELATIVE_DEADLINE_RE.lastIndex = 0;
      let relMatch: RegExpExecArray | null;
      while ((relMatch = RELATIVE_DEADLINE_RE.exec(sentence)) !== null) {
        const phrase = relMatch[1].trim();
        const isPhotoDelivery = /photo|image|content|copy|text|send/i.test(sentence) && /next\s+week|this\s+week|soon/i.test(phrase);
        if (isPhotoDelivery) {
          addUnclear(
            'Photo delivery',
            phrase,
            `“${phrase}”: which date?`,
            'RELATIVE_DEADLINE',
            'Which exact date next week will you send the photos?'
          );
        } else {
          addUnclear(
            'Deadline',
            phrase,
            `“${phrase}”: which date?`,
            'RELATIVE_DEADLINE',
            'What exact date should the website go live?',
            'deadline'
          );
        }
      }

      // 8. Vague quality / design style words
      VAGUE_QUALITY_RE.lastIndex = 0;
      let vagueMatch: RegExpExecArray | null;
      while ((vagueMatch = VAGUE_QUALITY_RE.exec(sentence)) !== null) {
        const phrase = vagueMatch[1].trim();
        addUnclear(
          'Design style',
          phrase,
          `“${phrase}”: any examples?`,
          'VAGUE_QUALITY',
          'Could you share two websites whose style you like?',
          'design_references'
        );
        break; // One design-style unclear card per sentence avoids noisy duplicates
      }

      // 9. Unspecified quantities
      UNSPECIFIED_QTY_RE.lastIndex = 0;
      let qtyMatch: RegExpExecArray | null;
      while ((qtyMatch = UNSPECIFIED_QTY_RE.exec(sentence)) !== null) {
        const phrase = qtyMatch[1].trim();
        addUnclear(
          'Unspecified quantity',
          phrase,
          `“${phrase}”: exact count not specified.`,
          'UNSPECIFIED_QUANTITY',
          `You mentioned "${phrase}" — what is the exact list or count needed?`
        );
      }

      // 10. Unclear responsibilities
      UNCLEAR_RESP_RE.lastIndex = 0;
      let respMatch: RegExpExecArray | null;
      while ((respMatch = UNCLEAR_RESP_RE.exec(sentence)) !== null) {
        const phrase = respMatch[1].trim();
        addUnclear(
          'Unclear responsibility',
          phrase,
          `“${phrase}”: owner is not clearly assigned.`,
          'UNCLEAR_RESPONSIBILITY',
          'Who specifically will be responsible for this task?'
        );
      }

      // 11. Domain/hosting, integrations, revisions, approvals
      const domMatch = sentence.match(DOMAIN_HOSTING_RE);
      if (domMatch) {
        addConfirmed(
          `Domain / Hosting (${domMatch[1]})`,
          `Client mentioned ${domMatch[1]}.`,
          'technical',
          domMatch[0],
          'domain_hosting'
        );
      }
      const intMatch = sentence.match(INTEGRATION_RE);
      if (intMatch) {
        addConfirmed(
          `Integration: ${intMatch[1]}`,
          `Client mentioned integration with ${intMatch[1]}.`,
          'technical',
          intMatch[0],
          'integrations'
        );
      }
      const revMatch = sentence.match(REVISION_RE);
      if (revMatch) {
        addConfirmed(
          `Revisions: ${revMatch[1]}`,
          `Client specified ${revMatch[1]}.`,
          'other',
          revMatch[0],
          'revision_rounds'
        );
      }
      const appMatch = sentence.match(APPROVAL_RE);
      if (appMatch) {
        addConfirmed(
          'Approval process',
          `Client specified ${appMatch[1]}.`,
          'responsibility',
          appMatch[0],
          'approver'
        );
      }
    }

    // 12. Contradictory instructions check (O(1) over extracted flags)
    const lowerAll = normalizedOriginal;
    if (
      (/\bsimple\b|\bbasic\b|\bminimal\b/.test(lowerAll) &&
        /\beverything\b|\bcomplex\b|\bfull e-?commerce\b|\benterprise\b/.test(lowerAll)) ||
      (/\basap\b|\burgent\b|\brush\b/.test(lowerAll) && /\bno rush\b|\bwhenever\b/.test(lowerAll))
    ) {
      const conflictQuote = sentences[0]?.trim() || originalRequest.slice(0, 80);
      addUnclear(
        'Conflicting scope instructions',
        conflictQuote,
        'The request contains potentially conflicting scope or timeline expectations.',
        'CONFLICTING_INSTRUCTIONS',
        'Can you clarify which priority matters most if scope and timeline conflict?'
      );
    }

    // 13. Missing requirements via configurable MissingDetector
    const missing = MissingDetector.detect(originalRequest, projectType, confirmed, unclear);
    const contradictions = this.detectContradictions(originalRequest, normalizedOriginal);

    return { confirmed, unclear, missing, contradictions };
  }
}
