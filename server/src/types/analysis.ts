export type ProjectType = 'website' | 'general';

export type RequirementStatus = 'CONFIRMED' | 'UNCLEAR' | 'MISSING';

export type RequirementCategory =
  | 'deliverable'
  | 'functionality'
  | 'content'
  | 'timeline'
  | 'budget'
  | 'responsibility'
  | 'technical'
  | 'other';

export type UnclearReasonCode =
  | 'VAGUE_QUALITY'
  | 'RELATIVE_DEADLINE'
  | 'UNSPECIFIED_QUANTITY'
  | 'AMBIGUOUS_FUNCTIONALITY'
  | 'CONFLICTING_INSTRUCTIONS'
  | 'UNCLEAR_RESPONSIBILITY'
  | 'MANUAL_REVIEW';

export interface ConfirmedRequirement {
  id: string;
  title: string;
  description: string;
  category: RequirementCategory;
  quote: string;
  status: 'CONFIRMED';
  verified: boolean;
  needsReview?: boolean;
  templateKey?: string;
}

export interface UnclearRequirement {
  id: string;
  title: string;
  quote: string;
  reason: string;
  reasonCode: UnclearReasonCode;
  suggestedQuestion: string;
  status: 'UNCLEAR';
  verified: boolean;
  templateKey?: string;
}

export interface MissingRequirement {
  id: string;
  title: string;
  quote: string;
  whyItMatters: string;
  suggestedQuestion: string;
  status: 'MISSING';
  templateKey?: string;
}

export interface RequirementCollection {
  confirmed: ConfirmedRequirement[];
  unclear: UnclearRequirement[];
  missing: MissingRequirement[];
}

export interface BriefSection {
  id: string;
  key: string;
  heading: string;
  content: string;
  hasPending?: boolean;
}

export interface ProjectBrief {
  title: string;
  clientName: string;
  statusLabel: string;
  dateLabel: string;
  sections: BriefSection[];
  userEdited: boolean;
  lastCompiledAt: string;
}

export interface ChecklistItem {
  id: string;
  title: string;
  description: string;
  status: 'CONFIRMED' | 'PENDING';
  sourceRequirementId?: string;
  completed: boolean;
}

export type QuestionPriority = 'CRITICAL' | 'IMPORTANT' | 'OPTIONAL';

export interface ClientQuestion {
  id: string;
  text: string;
  priority: QuestionPriority;
  relatedRequirementId?: string;
  reason: string;
}

export interface AnalysisDTO {
  id: string;
  originalRequest: string;
  projectType: ProjectType;
  status: 'completed' | 'draft';
  requirements: RequirementCollection;
  brief: ProjectBrief;
  checklist: ChecklistItem[];
  questions: ClientQuestion[];
  createdAt: string;
  updatedAt: string;
}
