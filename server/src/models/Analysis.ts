import mongoose, { Document, Schema } from 'mongoose';
import {
  ChecklistItem,
  ClientQuestion,
  ProjectBrief,
  ProjectType,
  RequirementCollection,
} from '../types/analysis.js';

export interface AnalysisDoc extends Document {
  originalRequest: string;
  projectType: ProjectType;
  status: 'completed' | 'draft';
  requirements: RequirementCollection;
  brief: ProjectBrief;
  checklist: ChecklistItem[];
  questions: ClientQuestion[];
  createdAt: Date;
  updatedAt: Date;
}

const VERIFICATION_STATUSES = ['VERIFIED', 'INVALID', 'UNVERIFIED'] as const;

const ConfirmedSchema = new Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    category: { type: String, required: true },
    quote: { type: String, required: true },
    startOffset: { type: Number, default: -1 },
    endOffset: { type: Number, default: -1 },
    verificationStatus: { type: String, enum: VERIFICATION_STATUSES, default: 'UNVERIFIED' },
    status: { type: String, enum: ['CONFIRMED'], default: 'CONFIRMED' },
    verified: { type: Boolean, required: true, default: false },
    needsReview: { type: Boolean, default: false },
    templateKey: { type: String },
  },
  { _id: false }
);

const UnclearSchema = new Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    quote: { type: String, required: true },
    startOffset: { type: Number, default: -1 },
    endOffset: { type: Number, default: -1 },
    verificationStatus: { type: String, enum: VERIFICATION_STATUSES, default: 'UNVERIFIED' },
    reason: { type: String, required: true },
    reasonCode: { type: String, required: true },
    suggestedQuestion: { type: String, required: true },
    status: { type: String, enum: ['UNCLEAR'], default: 'UNCLEAR' },
    verified: { type: Boolean, required: true, default: false },
    needsReview: { type: Boolean, default: false },
    templateKey: { type: String },
  },
  { _id: false }
);

const MissingSchema = new Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    quote: { type: String, required: true, default: 'Not mentioned in the original request.' },
    whyItMatters: { type: String, required: true },
    suggestedQuestion: { type: String, required: true },
    status: { type: String, enum: ['MISSING'], default: 'MISSING' },
    templateKey: { type: String },
  },
  { _id: false }
);

const ContradictionSchema = new Schema(
  {
    id: { type: String, required: true },
    conflictKey: { type: String },
    title: { type: String, required: true },
    description: { type: String, required: true },
    statementA: { type: String, required: true },
    quoteA: { type: String, required: true },
    startOffsetA: { type: Number, default: -1 },
    endOffsetA: { type: Number, default: -1 },
    verificationStatusA: { type: String, enum: VERIFICATION_STATUSES, default: 'UNVERIFIED' },
    statementB: { type: String, required: true },
    quoteB: { type: String, required: true },
    startOffsetB: { type: Number, default: -1 },
    endOffsetB: { type: Number, default: -1 },
    verificationStatusB: { type: String, enum: VERIFICATION_STATUSES, default: 'UNVERIFIED' },
    status: { type: String, enum: ['CONFLICT'], default: 'CONFLICT' },
    resolved: { type: Boolean, default: false },
    resolutionNote: { type: String },
    suggestedQuestion: { type: String, required: true },
  },
  { _id: false }
);

const BriefSectionSchema = new Schema(
  {
    id: { type: String, required: true },
    key: { type: String, required: true },
    heading: { type: String, required: true },
    content: { type: String, required: true },
    hasPending: { type: Boolean, default: false },
    edited: { type: Boolean, default: false },
  },
  { _id: false }
);

const BriefSchema = new Schema(
  {
    title: { type: String, required: true },
    clientName: { type: String, required: true, default: 'To be confirmed' },
    statusLabel: { type: String, required: true, default: 'DRAFT' },
    dateLabel: { type: String, required: true },
    sections: { type: [BriefSectionSchema], default: [] },
    userEdited: { type: Boolean, default: false },
    lastCompiledAt: { type: String, required: true },
  },
  { _id: false }
);

const ChecklistItemSchema = new Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    status: { type: String, enum: ['CONFIRMED', 'PENDING'], required: true },
    sourceRequirementId: { type: String },
    completed: { type: Boolean, default: false },
    createdAt: { type: String, required: true, default: () => new Date().toISOString() },
    updatedAt: { type: String, required: true, default: () => new Date().toISOString() },
  },
  { _id: false }
);

const QuestionSchema = new Schema(
  {
    id: { type: String, required: true },
    text: { type: String, required: true },
    priority: { type: String, enum: ['CRITICAL', 'IMPORTANT', 'OPTIONAL'], required: true },
    decisionKey: { type: String },
    relatedRequirementId: { type: String },
    reason: { type: String, required: true },
    answered: { type: Boolean, default: false },
    answer: { type: String },
    userCreated: { type: Boolean, default: false },
    userEdited: { type: Boolean, default: false },
  },
  { _id: false }
);

const AnalysisSchema = new Schema<AnalysisDoc>(
  {
    originalRequest: { type: String, required: true, maxlength: 6000 },
    projectType: {
      type: String,
      enum: ['website', 'mobile', 'ecommerce', 'uiux', 'software', 'general'],
      required: true,
      default: 'website',
    },
    status: { type: String, enum: ['completed', 'draft'], default: 'completed' },
    requirements: {
      confirmed: { type: [ConfirmedSchema], default: [] },
      unclear: { type: [UnclearSchema], default: [] },
      missing: { type: [MissingSchema], default: [] },
      contradictions: { type: [ContradictionSchema], default: [] },
    },
    brief: { type: BriefSchema, required: true },
    checklist: { type: [ChecklistItemSchema], default: [] },
    questions: { type: [QuestionSchema], default: [] },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform: (_doc, ret: Record<string, unknown>) => {
        ret.id = String(ret._id);
        delete ret._id;
        return ret;
      },
    },
  }
);

AnalysisSchema.index({ createdAt: -1 });
AnalysisSchema.index({ projectType: 1, createdAt: -1 });

export const AnalysisModel = mongoose.model<AnalysisDoc>('Analysis', AnalysisSchema);
