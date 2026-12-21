export type ProjectType =
  | 'website'
  | 'mobile'
  | 'ecommerce'
  | 'uiux'
  | 'software'
  | 'general';

export type RequirementStatus = 'CONFIRMED' | 'UNCLEAR' | 'MISSING';

export type VerificationStatus = 'VERIFIED' | 'INVALID' | 'UNVERIFIED';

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
  startOffset?: number;
  endOffset?: number;
  verificationStatus: VerificationStatus;
  status: 'CONFIRMED';
  verified: boolean;
  needsReview?: boolean;
  templateKey?: string;
}

export interface UnclearRequirement {
  id: string;
  title: string;
  quote: string;
  startOffset?: number;
  endOffset?: number;
  verificationStatus: VerificationStatus;
  reason: string;
  reasonCode: UnclearReasonCode;
  suggestedQuestion: string;
  status: 'UNCLEAR';
  verified: boolean;
  needsReview?: boolean;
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

export interface ContradictionItem {
  id: string;
  conflictKey?: string;
  title: string;
  description: string;
  statementA: string;
  quoteA: string;
  startOffsetA?: number;
  endOffsetA?: number;
  verificationStatusA: VerificationStatus;
  statementB: string;
  quoteB: string;
  startOffsetB?: number;
  endOffsetB?: number;
  verificationStatusB: VerificationStatus;
  status: 'CONFLICT';
  resolved?: boolean;
  resolutionNote?: string;
  suggestedQuestion: string;
}

export interface RequirementCollection {
  confirmed: ConfirmedRequirement[];
  unclear: UnclearRequirement[];
  missing: MissingRequirement[];
  contradictions: ContradictionItem[];
}

export interface BriefSection {
  id: string;
  key: string;
  heading: string;
  content: string;
  hasPending?: boolean;
  edited?: boolean;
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
  createdAt: string;
  updatedAt: string;
}

export type QuestionPriority = 'CRITICAL' | 'IMPORTANT' | 'OPTIONAL';

export interface ClientQuestion {
  id: string;
  text: string;
  priority: QuestionPriority;
  decisionKey?: string;
  relatedRequirementId?: string;
  reason: string;
  answered: boolean;
  answer?: string;
  userCreated?: boolean;
  userEdited?: boolean;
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
