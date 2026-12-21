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

const ConfirmedSchema = new Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    category: { type: String, required: true },
    quote: { type: String, required: true },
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
    reason: { type: String, required: true },
    reasonCode: { type: String, required: true },
    suggestedQuestion: { type: String, required: true },
    status: { type: String, enum: ['UNCLEAR'], default: 'UNCLEAR' },
    verified: { type: Boolean, required: true, default: false },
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

const BriefSectionSchema = new Schema(
  {
    id: { type: String, required: true },
    key: { type: String, required: true },
    heading: { type: String, required: true },
    content: { type: String, required: true },
    hasPending: { type: Boolean, default: false },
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
  },
  { _id: false }
);

const QuestionSchema = new Schema(
  {
    id: { type: String, required: true },
    text: { type: String, required: true },
    priority: { type: String, enum: ['CRITICAL', 'IMPORTANT', 'OPTIONAL'], required: true },
    relatedRequirementId: { type: String },
    reason: { type: String, required: true },
  },
  { _id: false }
);

const AnalysisSchema = new Schema<AnalysisDoc>(
  {
    originalRequest: { type: String, required: true, maxlength: 6000 },
    projectType: { type: String, enum: ['website', 'general'], required: true, default: 'website' },
    status: { type: String, enum: ['completed', 'draft'], default: 'completed' },
    requirements: {
      confirmed: { type: [ConfirmedSchema], default: [] },
      unclear: { type: [UnclearSchema], default: [] },
      missing: { type: [MissingSchema], default: [] },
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
