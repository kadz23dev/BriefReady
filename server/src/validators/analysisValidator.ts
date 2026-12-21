import { z } from 'zod';

export const MAX_REQUEST_CHARS = 6000;

export const PROJECT_TYPES = [
  'website',
  'mobile',
  'ecommerce',
  'uiux',
  'software',
  'general',
] as const;

export const createAnalysisSchema = z.object({
  originalRequest: z
    .string({ required_error: 'Client request is required.' })
    .transform((s) => s.trim())
    .refine((s) => s.length > 0, 'Client request cannot be empty or whitespace only.')
    .refine(
      (s) => s.length <= MAX_REQUEST_CHARS,
      `Client request cannot exceed ${MAX_REQUEST_CHARS} characters.`
    ),
  projectType: z.enum(PROJECT_TYPES).default('website'),
});

export const updateAnalysisSchema = z.object({
  projectType: z.enum(PROJECT_TYPES).optional(),
  brief: z
    .object({
      title: z.string().min(1).max(200),
      clientName: z.string().min(1).max(200),
      statusLabel: z.string().min(1).max(50).optional(),
      dateLabel: z.string().min(1).max(100).optional(),
      sections: z.array(
        z.object({
          id: z.string().min(1),
          key: z.string().min(1),
          heading: z.string().min(1).max(200),
          content: z.string().max(4000),
          hasPending: z.boolean().optional(),
          edited: z.boolean().optional(),
        })
      ),
      userEdited: z.boolean().optional(),
      lastCompiledAt: z.string().optional(),
    })
    .optional(),
  resetBrief: z.boolean().optional(),
  addRequirement: z
    .object({
      status: z.enum(['CONFIRMED', 'UNCLEAR', 'MISSING']),
      title: z.string().trim().min(1, 'Title is required').max(200),
      description: z.string().trim().max(1000).optional(),
      category: z
        .enum([
          'deliverable',
          'functionality',
          'content',
          'timeline',
          'budget',
          'responsibility',
          'technical',
          'other',
        ])
        .optional(),
      quote: z.string().trim().max(1000).optional(),
      reason: z.string().trim().max(1000).optional(),
      suggestedQuestion: z.string().trim().max(500).optional(),
    })
    .optional(),
  addChecklistItem: z
    .object({
      title: z.string().trim().min(1, 'Title is required').max(200),
      description: z.string().trim().max(500).default(''),
      status: z.enum(['CONFIRMED', 'PENDING']).default('PENDING'),
    })
    .optional(),
  addQuestion: z
    .object({
      text: z.string().trim().min(1, 'Question text is required').max(500),
      priority: z.enum(['CRITICAL', 'IMPORTANT', 'OPTIONAL']).default('IMPORTANT'),
      reason: z.string().trim().max(500).default('Added manually'),
    })
    .optional(),
});

export const updateRequirementSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(1000).optional(),
  category: z
    .enum([
      'deliverable',
      'functionality',
      'content',
      'timeline',
      'budget',
      'responsibility',
      'technical',
      'other',
    ])
    .optional(),
  quote: z.string().trim().max(1000).optional(),
  reason: z.string().trim().max(1000).optional(),
  whyItMatters: z.string().trim().max(1000).optional(),
  suggestedQuestion: z.string().trim().max(500).optional(),
  status: z.enum(['CONFIRMED', 'UNCLEAR', 'MISSING']).optional(),
});

export const createChecklistItemSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  description: z.string().trim().max(500).default(''),
  status: z.enum(['CONFIRMED', 'PENDING']).default('PENDING'),
});

export const updateChecklistItemSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().max(500).optional(),
  status: z.enum(['CONFIRMED', 'PENDING']).optional(),
  completed: z.boolean().optional(),
});

export const createQuestionSchema = z.object({
  text: z.string().trim().min(1, 'Question text is required').max(500),
  priority: z.enum(['CRITICAL', 'IMPORTANT', 'OPTIONAL']).default('IMPORTANT'),
  reason: z.string().trim().max(500).default('Added manually'),
});

export const updateQuestionSchema = z.object({
  text: z.string().trim().min(1).max(500).optional(),
  priority: z.enum(['CRITICAL', 'IMPORTANT', 'OPTIONAL']).optional(),
  reason: z.string().trim().max(500).optional(),
  answered: z.boolean().optional(),
  answer: z.string().trim().max(2000).optional(),
});
