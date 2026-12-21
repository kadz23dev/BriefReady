import crypto from 'node:crypto';
import {
  ConfirmedRequirement,
  MissingRequirement,
  ProjectType,
  UnclearRequirement,
} from '../types/analysis.js';

const NOT_MENTIONED = 'Not mentioned in the original request.';

export interface MissingTemplate {
  key: string;
  title: string;
  whyItMatters: string;
  suggestedQuestion: string;
  /** Keywords in request text or extracted titles that indicate this topic was already addressed */
  satisfiedByKeywords: string[];
  /** Impact rank (lower number = higher priority) */
  priorityRank: number;
}

const COMMON_TEMPLATES: MissingTemplate[] = [
  {
    key: 'budget',
    title: 'Project Budget',
    whyItMatters: 'Defines scope boundaries and feasible technical options.',
    suggestedQuestion: 'What budget range and payment schedule do you have in mind?',
    satisfiedByKeywords: ['budget', '$', 'usd', 'eur', 'gbp', 'inr', '₹', '£', '€', 'allocated budget'],
    priorityRank: 1,
  },
  {
    key: 'deadline',
    title: 'Exact delivery date',
    whyItMatters: 'Establishes a concrete target launch date and schedule.',
    suggestedQuestion: 'What exact calendar date should the project be completed?',
    satisfiedByKeywords: [
      '2025', '2026', '2027',
      'january', 'february', 'march', 'april', 'may', 'june',
      'july', 'august', 'september', 'october', 'november', 'december',
    ],
    priorityRank: 3,
  },
  {
    key: 'purpose',
    title: 'Project purpose',
    whyItMatters: 'Clarifies the primary business goal (leads, sales, or information).',
    suggestedQuestion: 'What is the main goal you want this project to achieve?',
    satisfiedByKeywords: [
      'goal', 'purpose', 'objective', 'increase sales', 'generate leads',
      'showcase', 'display', 'request appointments', 'book appointments',
      'place orders', 'order online', 'sell products',
    ],
    priorityRank: 6,
  },
  {
    key: 'approver',
    title: 'Approval process',
    whyItMatters: 'Identifies who signs off deliverables at each milestone.',
    suggestedQuestion: 'Who will review and approve the work at each stage?',
    satisfiedByKeywords: ['approve', 'approver', 'sign-off', 'sign off'],
    priorityRank: 7,
  },
  {
    key: 'revision_rounds',
    title: 'Revision rounds',
    whyItMatters: 'Prevents unbounded scope creep during feedback cycles.',
    suggestedQuestion: 'How many revision rounds should be included in the scope?',
    satisfiedByKeywords: ['revision', 'revisions', 'feedback rounds'],
    priorityRank: 8,
  },
  {
    key: 'definition_of_done',
    title: 'Acceptance criteria',
    whyItMatters: 'Defines what must be working for the project to be considered complete.',
    suggestedQuestion: 'What specific criteria must be met for you to consider the project complete?',
    satisfiedByKeywords: ['definition of done', 'acceptance criteria', 'complete when'],
    priorityRank: 9,
  },
];

const WEBSITE_TEMPLATES: MissingTemplate[] = [
  {
    key: 'page_count',
    title: 'Number of pages',
    whyItMatters: 'Defines the exact scope and layout effort required.',
    suggestedQuestion: 'How many pages does the website need, and what should each page be called?',
    satisfiedByKeywords: ['page', 'pages', 'home', 'menu', 'about', 'contact', 'gallery', 'services'],
    priorityRank: 4,
  },
  {
    key: 'content_ownership',
    title: 'Content responsibility',
    whyItMatters: 'Clarifies who will write and supply the page text.',
    suggestedQuestion: 'Will you provide the written page copy, or should I create it?',
    satisfiedByKeywords: ['copy', 'written content', 'page text', 'i will provide the text'],
    priorityRank: 4,
  },
  {
    key: 'images_media',
    title: 'Images and media',
    whyItMatters: 'Missing or late photos frequently delay website launches.',
    suggestedQuestion: 'Who will provide the photos, logo, and other media, and when will they be ready?',
    satisfiedByKeywords: ['image', 'images', 'photo', 'photos', 'photographs', 'logo', 'media', 'pictures'],
    priorityRank: 5,
  },
  {
    key: 'domain_hosting',
    title: 'Hosting & domain responsibility',
    whyItMatters: 'Clarifies who owns and pays for the domain name and hosting.',
    suggestedQuestion: 'Do you already have a domain name and web hosting, or should I set them up?',
    satisfiedByKeywords: ['domain', 'hosting', 'vercel', 'netlify', 'aws', 'godaddy', 'namecheap', 'cloudflare'],
    priorityRank: 3,
  },
  ...COMMON_TEMPLATES,
];

const ECOMMERCE_TEMPLATES: MissingTemplate[] = [
  ...WEBSITE_TEMPLATES.map((tpl) =>
    tpl.key === 'page_count'
      ? {
          ...tpl,
          suggestedQuestion:
            'Which informational and policy pages (e.g., About Us, Contact, FAQ, Shipping & Returns, Privacy Policy) are required for the e-commerce website?',
        }
      : tpl
  ),
  {
    key: 'payment_requirements',
    title: 'Payment requirements',
    whyItMatters: 'Online ordering requires a chosen payment gateway, currency, and checkout flow.',
    suggestedQuestion: 'Which payment methods or gateways (e.g. Stripe, PayPal, cash on delivery) are required?',
    satisfiedByKeywords: ['stripe', 'paypal', 'razorpay', 'payment', 'credit card', 'cash on delivery', 'checkout'],
    priorityRank: 2,
  },
  {
    key: 'shipping_tax',
    title: 'Shipping & tax rules',
    whyItMatters: 'Delivery zones, pickup options, and tax rules affect checkout logic.',
    suggestedQuestion: 'Do customers pick up orders, or do you need delivery/shipping and tax calculations?',
    satisfiedByKeywords: ['shipping', 'delivery', 'pickup', 'tax', 'vat', 'gst'],
    priorityRank: 5,
  },
];

const MOBILE_TEMPLATES: MissingTemplate[] = [
  {
    key: 'platforms',
    title: 'Target platforms (iOS / Android)',
    whyItMatters: 'Determines whether native, cross-platform, or single-OS development is needed.',
    suggestedQuestion: 'Should the app target iOS, Android, or both?',
    satisfiedByKeywords: ['ios', 'android', 'iphone', 'ipad', 'react native', 'flutter', 'cross-platform'],
    priorityRank: 2,
  },
  {
    key: 'app_store_accounts',
    title: 'App Store & Play Store accounts',
    whyItMatters: 'Store publishing requires developer accounts and review lead time.',
    suggestedQuestion: 'Do you already have Apple Developer and Google Play Console accounts?',
    satisfiedByKeywords: ['app store', 'play store', 'apple developer', 'google play', 'testflight'],
    priorityRank: 4,
  },
  {
    key: 'backend_api',
    title: 'Backend & API requirements',
    whyItMatters: 'Clarifies whether an existing API exists or a new backend must be built.',
    suggestedQuestion: 'Does an existing backend/API exist, or should we build it from scratch?',
    satisfiedByKeywords: ['api', 'backend', 'firebase', 'supabase', 'database', 'server'],
    priorityRank: 3,
  },
  ...COMMON_TEMPLATES,
];

const UIUX_TEMPLATES: MissingTemplate[] = [
  {
    key: 'handoff_format',
    title: 'Design tool & handoff format',
    whyItMatters: 'Ensures deliverables match what your engineering team expects.',
    suggestedQuestion: 'Do you need final deliverables in Figma, Adobe XD, or another format?',
    satisfiedByKeywords: ['figma', 'sketch', 'adobe xd', 'prototype', 'wireframe'],
    priorityRank: 2,
  },
  {
    key: 'brand_guidelines',
    title: 'Brand guidelines & assets',
    whyItMatters: 'Existing logos, fonts, and color palettes anchor visual design.',
    suggestedQuestion: 'Do you have existing brand guidelines, logos, or color palettes to follow?',
    satisfiedByKeywords: ['brand', 'logo', 'color', 'palette', 'font', 'typography', 'style guide'],
    priorityRank: 3,
  },
  {
    key: 'breakpoints',
    title: 'Target devices & screen sizes',
    whyItMatters: 'Defines which viewports (mobile, tablet, desktop) must be designed.',
    suggestedQuestion: 'Which screen sizes or devices should the designs cover?',
    satisfiedByKeywords: ['mobile', 'desktop', 'tablet', 'responsive', 'breakpoint'],
    priorityRank: 4,
  },
  ...COMMON_TEMPLATES,
];

const SOFTWARE_TEMPLATES: MissingTemplate[] = [
  {
    key: 'tech_stack',
    title: 'Technical stack & hosting',
    whyItMatters: 'Constraints on language, cloud provider, or existing infrastructure shape architecture.',
    suggestedQuestion: 'Are there required technologies, cloud providers, or existing systems to integrate with?',
    satisfiedByKeywords: ['react', 'node', 'python', 'aws', 'gcp', 'azure', 'docker', 'postgres', 'mongodb'],
    priorityRank: 2,
  },
  {
    key: 'auth_roles',
    title: 'Users & access roles',
    whyItMatters: 'Authentication and role-based permissions significantly affect scope.',
    suggestedQuestion: 'Who will use the system and what user roles or permissions are needed?',
    satisfiedByKeywords: ['login', 'auth', 'role', 'admin', 'permission', 'sso', 'oauth'],
    priorityRank: 3,
  },
  {
    key: 'integrations',
    title: 'Third-party integrations',
    whyItMatters: 'External APIs (payments, CRM, email) affect timeline and reliability.',
    suggestedQuestion: 'Which third-party tools or APIs must this software integrate with?',
    satisfiedByKeywords: ['integrate', 'integration', 'webhook', 'crm', 'stripe', 'slack', 'api'],
    priorityRank: 4,
  },
  ...COMMON_TEMPLATES,
];

const GENERAL_TEMPLATES: MissingTemplate[] = [
  {
    key: 'deliverables',
    title: 'Specific deliverables',
    whyItMatters: 'Defines the concrete outputs expected at the end of the project.',
    suggestedQuestion: 'What exact deliverables should be handed over when the project finishes?',
    satisfiedByKeywords: ['deliverable', 'website', 'app', 'design', 'report', 'system'],
    priorityRank: 2,
  },
  {
    key: 'responsibilities',
    title: 'Client vs. developer responsibilities',
    whyItMatters: 'Prevents delays caused by unclear ownership of assets, accounts, or content.',
    suggestedQuestion: 'Which assets, accounts, or content will you provide versus what should I handle?',
    satisfiedByKeywords: ['i will provide', 'we will provide', 'we have', 'you will handle'],
    priorityRank: 4,
  },
  ...COMMON_TEMPLATES,
];

const TEMPLATE_MAP: Record<ProjectType, MissingTemplate[]> = {
  website: WEBSITE_TEMPLATES,
  ecommerce: ECOMMERCE_TEMPLATES,
  mobile: MOBILE_TEMPLATES,
  uiux: UIUX_TEMPLATES,
  software: SOFTWARE_TEMPLATES,
  general: GENERAL_TEMPLATES,
};

const SLOT_PRIORITY: Record<string, number> = {
  budget: 1,
  payment_requirements: 2,
  platforms: 2,
  handoff_format: 2,
  tech_stack: 2,
  deliverables: 2,
  domain_hosting: 3,
  deadline: 3,
  backend_api: 3,
  brand_guidelines: 3,
  auth_roles: 3,
  content_ownership: 4,
  images_media: 4,
  page_count: 4,
  app_store_accounts: 4,
  breakpoints: 4,
  integrations: 4,
  responsibilities: 4,
  shipping_tax: 5,
  purpose: 6,
  approver: 7,
  revision_rounds: 8,
  definition_of_done: 9,
};

function makeId(): string {
  return `miss-${crypto.randomUUID().slice(0, 8)}`;
}

/**
 * MissingDetector identifies unresolved project decisions using configurable
 * per-category templates, canonical slot deduplication, deadline consolidation,
 * and priority ranking.
 */
export class MissingDetector {
  /**
   * Maps an arbitrary AI or template title/key into a canonical slot ID so
   * semantically identical items (e.g. "Hosting and Domain Setup" and
   * "Hosting & domain responsibility") are merged into a single Missing item.
   */
  static inferCanonicalSlot(title: string, explicitKey?: string): string {
    const t = `${title} ${explicitKey ?? ''}`.toLowerCase();

    if (/\b(hosting|domain|hosting_domain|domain_hosting)\b/.test(t)) return 'domainHosting';
    if (/\b(budget|cost|price\s*range|financial)\b/.test(t)) return 'budget';
    if (/\b(deadline|delivery\s+date|launch\s+date|timeline)\b/.test(t)) return 'deadline';
    if (/\b(purpose|objective|business\s+goal)\b/.test(t)) return 'purpose';
    if (/\b(approv|sign-?off|approver)\b/.test(t)) return 'approvalProcess';
    if (/\b(revision)\b/.test(t) && /\b(acceptance|definition\s+of\s+done)\b/.test(t)) {
      return 'umbrella_revision_acceptance';
    }
    if (/\b(revision|revisions|revision_rounds)\b/.test(t)) return 'revisionPolicy';
    if (/\b(acceptance|definition\s+of\s+done|definition_of_done)\b/.test(t)) {
      return 'definitionOfDone';
    }
    if (/\b(payment|gateway|checkout|payment_gateway|payment_requirements)\b/.test(t)) {
      return 'paymentMethod';
    }
    if (/\b(notification|order\s+updates?|delivery\s+channel|sms|whatsapp)\b/.test(t)) {
      return 'notificationChannel';
    }
    if (/\b(content|copy|text)\b/.test(t) && /\b(photo|image|media)\b/.test(t)) {
      return 'content_and_media';
    }
    if (/\b(content|copy|written|content_ownership)\b/.test(t)) return 'contentResponsibility';
    if (/\b(photo|image|media|logo|images_media)\b/.test(t)) return 'imagesMedia';
    if (/\b(page_count|number of pages)\b/.test(t)) return 'pageCount';

    if (explicitKey) return explicitKey;
    return title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  }

  /**
   * Infers a more specific template set when projectType is 'website' or 'general'
   * if strong domain signals are present (e.g. online ordering -> ecommerce).
   */
  static resolveEffectiveCategory(originalRequest: string, projectType: ProjectType): ProjectType {
    const lower = originalRequest.toLowerCase();
    if (projectType === 'website') {
      if (/\b(order\s+online|online\s+order|e-?commerce|checkout|shopping\s+cart|sell\s+products)\b/i.test(lower)) {
        return 'ecommerce';
      }
      return 'website';
    }
    if (projectType === 'general') {
      if (/\b(ios|android|mobile\s+app)\b/i.test(lower)) return 'mobile';
      if (/\b(figma|wireframe|ui\/ux|prototype)\b/i.test(lower)) return 'uiux';
      if (/\b(e-?commerce|online\s+store|checkout)\b/i.test(lower)) return 'ecommerce';
      if (/\b(website|landing\s+page|web\s+page)\b/i.test(lower)) return 'website';
    }
    return projectType;
  }

  static detect(
    originalRequest: string,
    projectType: ProjectType,
    confirmed: ConfirmedRequirement[],
    unclear: UnclearRequirement[],
    aiMissing: Array<{
      title: string;
      whyItMatters: string;
      suggestedQuestion: string;
      templateKey?: string;
    }> = []
  ): MissingRequirement[] {
    const effectiveCategory = this.resolveEffectiveCategory(originalRequest, projectType);
    const templates = TEMPLATE_MAP[effectiveCategory] ?? GENERAL_TEMPLATES;
    const lowerRequest = originalRequest.toLowerCase();

    // Build O(k) lookup sets of already-covered canonical slots
    const coveredSlots = new Set<string>();
    const coveredTextParts: string[] = [lowerRequest];
    let clearFeatureCount = 0;

    for (const c of confirmed) {
      const slot = this.inferCanonicalSlot(c.title, c.templateKey);
      // Confirming a payment method preference (e.g. UPI/cards) does not resolve the payment gateway decision
      if (slot !== 'paymentMethod' || c.templateKey === 'payment_gateway') {
        if (c.templateKey) coveredSlots.add(c.templateKey);
        coveredSlots.add(slot);
      }
      if (c.category === 'deliverable' || c.category === 'functionality') {
        clearFeatureCount++;
      }
      coveredTextParts.push(c.title.toLowerCase(), c.description.toLowerCase());
    }

    for (const u of unclear) {
      if (u.templateKey) coveredSlots.add(this.inferCanonicalSlot(u.title, u.templateKey));
      // Consolidate vague deadlines: if an Unclear relative deadline exists, do not also emit Missing deadline
      if (u.reasonCode === 'RELATIVE_DEADLINE') {
        coveredSlots.add('deadline');
      }
      if (u.reasonCode === 'AMBIGUOUS_FUNCTIONALITY' && /\bpayment\b/i.test(u.title)) {
        coveredSlots.add('paymentMethod');
      }
      coveredSlots.add(this.inferCanonicalSlot(u.title, u.templateKey));
      coveredTextParts.push(u.title.toLowerCase());
    }

    // If the request already states >=2 clear deliverables/features, project purpose is not missing
    if (clearFeatureCount >= 2) {
      coveredSlots.add('purpose');
    }

    const combinedText = coveredTextParts.join(' ');
    const results: Array<{ item: MissingRequirement; rank: number }> = [];
    const seenSlots = new Set<string>();

    // 1. Add AI-detected missing items first, deduplicating by canonical slot
    for (const raw of aiMissing) {
      const slot = this.inferCanonicalSlot(raw.title, raw.templateKey);
      // Skip umbrella "Revision Rounds and Acceptance Criteria" so separate canonical decisions remain distinct
      if (slot === 'umbrella_revision_acceptance') continue;
      if (!slot || seenSlots.has(slot) || coveredSlots.has(slot)) continue;

      seenSlots.add(slot);
      // If AI combined content & media into one item, mark both sub-slots covered
      if (slot === 'content_and_media') {
        seenSlots.add('contentResponsibility');
        seenSlots.add('imagesMedia');
      }

      results.push({
        item: {
          id: makeId(),
          title: raw.title,
          quote: NOT_MENTIONED,
          whyItMatters: raw.whyItMatters,
          suggestedQuestion: raw.suggestedQuestion,
          status: 'MISSING',
          templateKey: slot,
        },
        rank: SLOT_PRIORITY[slot] ?? 5,
      });
    }

    // 2. Supplement with configurable category templates if canonical slot is not covered
    for (const tpl of templates) {
      const canonicalTplKey = this.inferCanonicalSlot(tpl.title, tpl.key);
      if (coveredSlots.has(canonicalTplKey) || seenSlots.has(canonicalTplKey)) continue;

      // Avoid false positives when information was supplied with different wording
      const isSatisfied = tpl.satisfiedByKeywords.some((kw) => combinedText.includes(kw));
      if (isSatisfied) continue;

      seenSlots.add(canonicalTplKey);
      results.push({
        item: {
          id: makeId(),
          title: tpl.title,
          quote: NOT_MENTIONED,
          whyItMatters: tpl.whyItMatters,
          suggestedQuestion: tpl.suggestedQuestion,
          status: 'MISSING',
          templateKey: canonicalTplKey,
        },
        rank: tpl.priorityRank,
      });
    }

    // If order updates are requested without specifying Email/SMS/WhatsApp/In-app, track notificationChannel
    const mentionsOrderUpdates = /\border\s+updates?\b|\bupdates?\s+about\s+(?:their\s+)?orders?\b/i.test(
      lowerRequest
    );
    const mentionsChannel = /\b(email|sms|whatsapp|in-app|push\s+notification)\b/i.test(lowerRequest);
    if (mentionsOrderUpdates && !mentionsChannel && !coveredSlots.has('notificationChannel') && !seenSlots.has('notificationChannel')) {
      seenSlots.add('notificationChannel');
      results.push({
        item: {
          id: makeId(),
          title: 'Order notification delivery channel',
          quote: NOT_MENTIONED,
          whyItMatters: 'Clarifies whether order updates should be sent via Email, SMS, WhatsApp, or In-app.',
          suggestedQuestion: 'Through which channels (Email, SMS, WhatsApp, or In-app) should customers receive order updates?',
          status: 'MISSING',
          templateKey: 'notificationChannel',
        },
        rank: 4,
      });
    }

    // Rank missing decisions by actual project impact
    results.sort((a, b) => a.rank - b.rank);
    return results.map((r) => r.item);
  }
}
