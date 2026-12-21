import { describe, expect, it } from 'vitest';
import {
  buildExportFilename,
  buildStructuredBrief,
} from '../../../../client/src/utils/briefDocumentBuilder';
import type { Analysis } from '../../../../client/src/types/analysis';

function makeSoleStreetAnalysis(): Analysis {
  return {
    id: 'test-solestreet-1',
    originalRequest:
      'Hi, I own an online footwear brand called SoleStreet. I want to launch an e-commerce website...',
    projectType: 'ecommerce',
    status: 'completed',
    createdAt: '2026-12-22T00:00:00.000Z',
    updatedAt: '2026-12-22T00:00:00.000Z',
    requirements: {
      confirmed: [
        {
          id: 'c1',
          title: 'E-commerce Website',
          description: 'Launch an e-commerce website',
          category: 'deliverable',
          quote: 'launch an e-commerce website',
          status: 'CONFIRMED',
          verified: true,
        },
        {
          id: 'c2',
          title: 'Product Filtering',
          description: 'Filter products by category and select sizes',
          category: 'functionality',
          quote: 'filter products by category, select sizes',
          status: 'CONFIRMED',
          verified: true,
        },
        {
          id: 'c3',
          title: 'Assets Status: Logo and Photos',
          description: 'Logo and product photographs are ready',
          category: 'content',
          quote: 'Our logo and product photographs are ready',
          status: 'CONFIRMED',
          verified: true,
        },
        {
          id: 'c4',
          title: 'Inventory Management Responsibility',
          description: 'Client manages inventory',
          category: 'responsibility',
          quote: 'We will manage product inventory ourselves',
          status: 'CONFIRMED',
          verified: true,
        },
      ],
      unclear: [
        {
          id: 'u1',
          title: 'Premium, minimal and fast design',
          quote: 'premium, minimal and fast design',
          reason: 'Subjective quality descriptors.',
          reasonCode: 'VAGUE_QUALITY',
          suggestedQuestion: 'Share 2 reference websites.',
          status: 'UNCLEAR',
          verified: true,
        },
        {
          id: 'u2',
          title: 'Launch Deadline',
          quote: 'within the next 30 days',
          reason: 'Relative launch window.',
          reasonCode: 'RELATIVE_DEADLINE',
          suggestedQuestion: 'What exact calendar date should the website launch?',
          status: 'UNCLEAR',
          verified: true,
        },
      ],
      missing: [
        {
          id: 'm1',
          title: 'Project Budget',
          quote: 'Not mentioned in the original request.',
          whyItMatters: 'Defines scope.',
          suggestedQuestion: 'What is your budget?',
          status: 'MISSING',
          templateKey: 'budget',
        },
        {
          id: 'm2',
          title: 'Payment Gateway Selection',
          quote: 'Not mentioned in the original request.',
          whyItMatters: 'Required for checkout.',
          suggestedQuestion: 'Which payment gateway?',
          status: 'MISSING',
          templateKey: 'paymentMethod',
        },
      ],
      contradictions: [],
    },
    brief: {
      title: 'SoleStreet — E-commerce Website',
      clientName: 'SoleStreet',
      statusLabel: 'DRAFT',
      dateLabel: '22 December 2026',
      userEdited: false,
      lastCompiledAt: '2026-12-22T00:00:00.000Z',
      sections: [
        { id: 's1', key: 'overview', heading: '1. Project Overview', content: 'Overview text' },
        { id: 's2', key: 'objectives', heading: '2. Project Objectives', content: 'Objectives text' },
        {
          id: 's3',
          key: 'deliverables',
          heading: '3. Confirmed Deliverables',
          content: 'E-commerce Website (“launch an e-commerce website”).',
        },
        {
          id: 's4',
          key: 'functionality',
          heading: '4. Functional Requirements',
          content: 'Product Filtering: Requested.',
        },
        { id: 's5', key: 'technical', heading: '5. Technical Constraints', content: 'Tech text' },
        { id: 's6', key: 'timeline', heading: '6. Timeline and Deadlines', content: 'Timeline text' },
        {
          id: 's7',
          key: 'responsibilities',
          heading: '7. Responsibilities',
          content: 'Responsibilities text',
        },
        { id: 's8', key: 'pending', heading: '8. Unresolved Decisions', content: 'Pending text' },
        { id: 's9', key: 'definition_of_done', heading: '9. Definition of Done', content: 'To be confirmed.' },
      ],
    },
    checklist: [],
    questions: [],
  };
}

describe('briefDocumentBuilder', () => {
  it('builds structured tables for Functional Requirements, Timeline, Responsibilities, and bullets for Unresolved Decisions', () => {
    const analysis = makeSoleStreetAnalysis();
    const doc = buildStructuredBrief(analysis);

    expect(doc.title).toBe('SoleStreet — E-commerce Website');
    expect(doc.clientName).toBe('SoleStreet');
    expect(doc.sections).toHaveLength(9);

    const funcSec = doc.sections.find((s) => s.key === 'functionality');
    expect(funcSec?.table?.rows).toHaveLength(1);
    expect(funcSec?.table?.rows[0][0]).toBe('Product Filtering');

    const timelineSec = doc.sections.find((s) => s.key === 'timeline');
    expect(timelineSec?.table?.rows[0][1]).toContain('within the next 30 days');
    expect(timelineSec?.table?.rows[0][1]).toContain('Exact calendar launch date: To be confirmed');

    const respSec = doc.sections.find((s) => s.key === 'responsibilities');
    expect(respSec?.table?.rows.length).toBeGreaterThanOrEqual(2);

    const pendingSec = doc.sections.find((s) => s.key === 'pending');
    expect(pendingSec?.bullets).toContain('Payment Gateway Selection');
  });

  it('preserves tables in 4.0, 6.0, 7.0 and bullets in 8.0 when ONLY 3.0 Confirmed Deliverables is edited', () => {
    const analysis = makeSoleStreetAnalysis();
    analysis.brief.userEdited = true;
    analysis.brief.sections = analysis.brief.sections.map((s) =>
      s.key === 'deliverables'
        ? { ...s, content: 'E-commerce Website, Sneakers, Formal Shoes and Casual Footwear', edited: true }
        : s
    );

    const doc = buildStructuredBrief(analysis);

    // Edited section uses exact user text
    const delivSec = doc.sections.find((s) => s.key === 'deliverables');
    expect(delivSec?.rawContent).toContain('Sneakers, Formal Shoes and Casual Footwear');

    // Unedited table/list sections retain their structured tables and bullets
    const funcSec = doc.sections.find((s) => s.key === 'functionality');
    expect(funcSec?.table?.rows).toHaveLength(1);

    const respSec = doc.sections.find((s) => s.key === 'responsibilities');
    expect(respSec?.table?.rows.length).toBeGreaterThanOrEqual(2);

    const pendingSec = doc.sections.find((s) => s.key === 'pending');
    expect(pendingSec?.bullets).toContain('Payment Gateway Selection');
  });

  it('renders rawContent instead of table only for the specific section marked edited: true', () => {
    const analysis = makeSoleStreetAnalysis();
    analysis.brief.userEdited = true;
    analysis.brief.sections = analysis.brief.sections.map((s) =>
      s.key === 'functionality'
        ? { ...s, content: 'Custom edited functional requirements prose.', edited: true }
        : s
    );

    const doc = buildStructuredBrief(analysis);
    const funcSec = doc.sections.find((s) => s.key === 'functionality');
    expect(funcSec?.table).toBeUndefined();
    expect(funcSec?.rawContent).toBe('Custom edited functional requirements prose.');

    // Other sections still retain their tables
    const respSec = doc.sections.find((s) => s.key === 'responsibilities');
    expect(respSec?.table).toBeDefined();
  });

  it('sanitizes export filenames cleanly', () => {
    expect(buildExportFilename('SoleStreet — E-commerce Website', 'pdf')).toBe(
      'BriefReady_SoleStreet_E-commerce_Website.pdf'
    );
  });
});
