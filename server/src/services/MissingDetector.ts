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
}

const COMMON_TEMPLATES: MissingTemplate[] = [
  {
    key: 'purpose',
    title: 'Project purpose',
    whyItMatters: 'Clarifies the primary business goal (leads, sales, or information).',
    suggestedQuestion: 'What is the main goal you want this project to achieve?',
    satisfiedByKeywords: ['goal', 'purpose', 'objective', 'increase sales', 'generate leads'],
  },
  {
    key: 'deadline',
    title: 'Exact delivery date',
    whyItMatters: 'Establishes a concrete target launch date and schedule.',
    suggestedQuestion: 'What exact calendar date should the project be completed?',
    satisfiedByKeywords: ['2025', '2026', '2027', 'january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'],
  },
  {
    key: 'budget',
    title: 'Budget',
    whyItMatters: 'Defines scope boundaries and feasible technical options.',
    suggestedQuestion: 'What budget range and payment schedule do you have in mind?',
    satisfiedByKeywords: ['budget', '$', 'usd', 'eur', 'gbp', 'inr', '₹', '£', '€', 'price', 'cost'],
  },
  {
    key: 'approver',
    title: 'Approval process',
    whyItMatters: 'Identifies who signs off deliverables at each milestone.',
    suggestedQuestion: 'Who will review and approve the work at each stage?',
    satisfiedByKeywords: ['approve', 'approver', 'sign-off', 'sign off'],
  },
  {
    key: 'revision_rounds',
    title: 'Revision rounds',
    whyItMatters: 'Prevents unbounded scope creep during feedback cycles.',
    suggestedQuestion: 'How many revision rounds should be included in the scope?',
    satisfiedByKeywords: ['revision', 'revisions', 'feedback rounds'],
  },
  {
    key: 'definition_of_done',
    title: 'Acceptance criteria',
    whyItMatters: 'Defines what must be working for the project to be considered complete.',
    suggestedQuestion: 'What specific criteria must be met for you to consider the project complete?',
    satisfiedByKeywords: ['definition of done', 'acceptance criteria', 'complete when'],
  },
];

const WEBSITE_TEMPLATES: MissingTemplate[] = [
  {
    key: 'page_count',
    title: 'Number of pages',
    whyItMatters: 'Defines the exact scope and layout effort required.',
    suggestedQuestion: 'How many pages does the website need, and what should each page be called?',
    satisfiedByKeywords: ['page', 'pages', 'home', 'menu', 'about', 'contact', 'gallery'],
  },
  {
    key: 'content_ownership',
    title: 'Content responsibility',
    whyItMatters: 'Clarifies who will write and supply the page text.',
    suggestedQuestion: 'Will you provide the written page copy, or should I create it?',
    satisfiedByKeywords: ['copy', 'text', 'content', 'write the', 'i will provide the text'],
  },
  {
    key: 'images_media',
    title: 'Images and media',
    whyItMatters: 'Missing or late photos frequently delay website launches.',
    suggestedQuestion: 'Who will provide the photos, logo, and other media, and when will they be ready?',
    satisfiedByKeywords: ['image', 'images', 'photo', 'photos', 'logo', 'media', 'pictures'],
  },
  {
    key: 'domain_hosting',
    title: 'Hosting & domain responsibility',
    whyItMatters: 'Clarifies who owns and pays for the domain name and hosting.',
    suggestedQuestion: 'Do you already have a domain name and web hosting, or should I set them up?',
    satisfiedByKeywords: ['domain', 'hosting', 'vercel', 'netlify', 'aws', 'godaddy', 'namecheap', 'cloudflare'],
  },
  ...COMMON_TEMPLATES,
];

const ECOMMERCE_TEMPLATES: MissingTemplate[] = [
  ...WEBSITE_TEMPLATES,
  {
    key: 'payment_requirements',
    title: 'Payment requirements',
    whyItMatters: 'Online ordering requires a chosen payment gateway, currency, and checkout flow.',
    suggestedQuestion: 'Which payment methods or gateways (e.g. Stripe, PayPal, cash on delivery) are required?',
    satisfiedByKeywords: ['stripe', 'paypal', 'razorpay', 'payment', 'credit card', 'cash on delivery', 'checkout'],
  },
  {
    key: 'shipping_tax',
    title: 'Shipping & tax rules',
    whyItMatters: 'Delivery zones, pickup options, and tax rules affect checkout logic.',
    suggestedQuestion: 'Do customers pick up orders, or do you need delivery/shipping and tax calculations?',
    satisfiedByKeywords: ['shipping', 'delivery', 'pickup', 'tax', 'vat', 'gst'],
  },
];

const MOBILE_TEMPLATES: MissingTemplate[] = [
  {
    key: 'platforms',
    title: 'Target platforms (iOS / Android)',
    whyItMatters: 'Determines whether native, cross-platform, or single-OS development is needed.',
    suggestedQuestion: 'Should the app target iOS, Android, or both?',
    satisfiedByKeywords: ['ios', 'android', 'iphone', 'ipad', 'react native', 'flutter', 'cross-platform'],
  },
  {
    key: 'app_store_accounts',
    title: 'App Store & Play Store accounts',
    whyItMatters: 'Store publishing requires developer accounts and review lead time.',
    suggestedQuestion: 'Do you already have Apple Developer and Google Play Console accounts?',
    satisfiedByKeywords: ['app store', 'play store', 'apple developer', 'google play', 'testflight'],
  },
  {
    key: 'backend_api',
    title: 'Backend & API requirements',
    whyItMatters: 'Clarifies whether an existing API exists or a new backend must be built.',
    suggestedQuestion: 'Does an existing backend/API exist, or should we build it from scratch?',
    satisfiedByKeywords: ['api', 'backend', 'firebase', 'supabase', 'database', 'server'],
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
  },
  {
    key: 'brand_guidelines',
    title: 'Brand guidelines & assets',
    whyItMatters: 'Existing logos, fonts, and color palettes anchor visual design.',
    suggestedQuestion: 'Do you have existing brand guidelines, logos, or color palettes to follow?',
    satisfiedByKeywords: ['brand', 'logo', 'color', 'palette', 'font', 'typography', 'style guide'],
  },
  {
    key: 'breakpoints',
    title: 'Target devices & screen sizes',
    whyItMatters: 'Defines which viewports (mobile, tablet, desktop) must be designed.',
    suggestedQuestion: 'Which screen sizes or devices should the designs cover?',
    satisfiedByKeywords: ['mobile', 'desktop', 'tablet', 'responsive', 'breakpoint'],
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
  },
  {
    key: 'auth_roles',
    title: 'Users & access roles',
    whyItMatters: 'Authentication and role-based permissions significantly affect scope.',
    suggestedQuestion: 'Who will use the system and what user roles or permissions are needed?',
    satisfiedByKeywords: ['login', 'auth', 'role', 'admin', 'permission', 'sso', 'oauth'],
  },
  {
    key: 'integrations',
    title: 'Third-party integrations',
    whyItMatters: 'External APIs (payments, CRM, email) affect timeline and reliability.',
    suggestedQuestion: 'Which third-party tools or APIs must this software integrate with?',
    satisfiedByKeywords: ['integrate', 'integration', 'webhook', 'crm', 'stripe', 'slack', 'api'],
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
  },
  {
    key: 'responsibilities',
    title: 'Client vs. developer responsibilities',
    whyItMatters: 'Prevents delays caused by unclear ownership of assets, accounts, or content.',
    suggestedQuestion: 'Which assets, accounts, or content will you provide versus what should I handle?',
    satisfiedByKeywords: ['i will provide', 'we will provide', 'we have', 'you will handle'],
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

function makeId(): string {
  return `miss-${crypto.randomUUID().slice(0, 8)}`;
}

/**
 * MissingDetector identifies unresolved project decisions using configurable
 * per-category templates while avoiding false positives when info is already
 * present in the request or extracted requirements.
 */
export class MissingDetector {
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

    // Build O(k) lookup sets of already-covered template keys and normalized titles
    const coveredKeys = new Set<string>();
    const coveredTextParts: string[] = [lowerRequest];

    for (const c of confirmed) {
      if (c.templateKey) coveredKeys.add(c.templateKey);
      coveredTextParts.push(c.title.toLowerCase(), c.description.toLowerCase());
    }
    for (const u of unclear) {
      if (u.templateKey) coveredKeys.add(u.templateKey);
      coveredTextParts.push(u.title.toLowerCase());
    }

    const combinedText = coveredTextParts.join(' ');
    const results: MissingRequirement[] = [];
    const seenTitles = new Set<string>();
    const seenKeys = new Set<string>();

    // 1. Add AI-detected missing items first (they are context-aware)
    for (const item of aiMissing) {
      const normTitle = item.title.trim().toLowerCase();
      if (!normTitle || seenTitles.has(normTitle)) continue;
      if (item.templateKey && coveredKeys.has(item.templateKey)) continue;
      seenTitles.add(normTitle);
      if (item.templateKey) seenKeys.add(item.templateKey);

      results.push({
        id: makeId(),
        title: item.title,
        quote: NOT_MENTIONED,
        whyItMatters: item.whyItMatters,
        suggestedQuestion: item.suggestedQuestion,
        status: 'MISSING',
        templateKey: item.templateKey,
      });
    }

    // 2. Supplement with configurable category templates if not already covered
    for (const tpl of templates) {
      if (coveredKeys.has(tpl.key) || seenKeys.has(tpl.key)) continue;
      const normTitle = tpl.title.toLowerCase();
      if (seenTitles.has(normTitle)) continue;

      // Avoid false positives when information was supplied with different wording
      const isSatisfied = tpl.satisfiedByKeywords.some((kw) => combinedText.includes(kw));
      if (isSatisfied) continue;

      seenTitles.add(normTitle);
      seenKeys.add(tpl.key);
      results.push({
        id: makeId(),
        title: tpl.title,
        quote: NOT_MENTIONED,
        whyItMatters: tpl.whyItMatters,
        suggestedQuestion: tpl.suggestedQuestion,
        status: 'MISSING',
        templateKey: tpl.key,
      });
    }

    return results;
  }
}
