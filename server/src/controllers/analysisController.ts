import { NextFunction, Request, Response } from 'express';
import { AnalysisService } from '../services/AnalysisService.js';
import {
  createAnalysisSchema,
  createChecklistItemSchema,
  createQuestionSchema,
  PROJECT_TYPES,
  updateAnalysisSchema,
  updateChecklistItemSchema,
  updateQuestionSchema,
  updateRequirementSchema,
} from '../validators/analysisValidator.js';
import { ProjectType } from '../types/analysis.js';

function paramStr(val: string | string[] | undefined): string {
  return Array.isArray(val) ? val[0] : (val ?? '');
}

export class AnalysisController {
  static async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = createAnalysisSchema.parse(req.body);
      const doc = await AnalysisService.createAnalysis(parsed.originalRequest, parsed.projectType);
      res.status(201).json(doc);
    } catch (err) {
      next(err);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const doc = await AnalysisService.getAnalysisById(paramStr(req.params.id));
      res.json(doc);
    } catch (err) {
      next(err);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = updateAnalysisSchema.parse(req.body);
      const doc = await AnalysisService.updateAnalysis(paramStr(req.params.id), parsed);
      res.json(doc);
    } catch (err) {
      next(err);
    }
  }

  static async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await AnalysisService.deleteAnalysis(paramStr(req.params.id));
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  }

  static async reanalyze(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const rawType = req.body?.projectType;
      const projectType = (PROJECT_TYPES as readonly string[]).includes(rawType)
        ? (rawType as ProjectType)
        : undefined;
      const doc = await AnalysisService.reanalyze(paramStr(req.params.id), projectType);
      res.json(doc);
    } catch (err) {
      next(err);
    }
  }

  static async updateRequirement(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = updateRequirementSchema.parse(req.body);
      const doc = await AnalysisService.updateRequirement(
        paramStr(req.params.id),
        paramStr(req.params.requirementId),
        parsed
      );
      res.json(doc);
    } catch (err) {
      next(err);
    }
  }

  static async deleteRequirement(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const doc = await AnalysisService.deleteRequirement(
        paramStr(req.params.id),
        paramStr(req.params.requirementId)
      );
      res.json(doc);
    } catch (err) {
      next(err);
    }
  }

  static async createChecklistItem(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = createChecklistItemSchema.parse(req.body);
      const doc = await AnalysisService.createChecklistItem(paramStr(req.params.id), parsed);
      res.status(201).json(doc);
    } catch (err) {
      next(err);
    }
  }

  static async updateChecklistItem(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = updateChecklistItemSchema.parse(req.body);
      const doc = await AnalysisService.updateChecklistItem(
        paramStr(req.params.id),
        paramStr(req.params.itemId),
        parsed
      );
      res.json(doc);
    } catch (err) {
      next(err);
    }
  }

  static async deleteChecklistItem(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const doc = await AnalysisService.deleteChecklistItem(
        paramStr(req.params.id),
        paramStr(req.params.itemId)
      );
      res.json(doc);
    } catch (err) {
      next(err);
    }
  }

  static async createQuestion(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = createQuestionSchema.parse(req.body);
      const doc = await AnalysisService.createQuestion(paramStr(req.params.id), parsed);
      res.status(201).json(doc);
    } catch (err) {
      next(err);
    }
  }

  static async updateQuestion(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = updateQuestionSchema.parse(req.body);
      const doc = await AnalysisService.updateQuestion(
        paramStr(req.params.id),
        paramStr(req.params.questionId),
        parsed
      );
      res.json(doc);
    } catch (err) {
      next(err);
    }
  }

  static async deleteQuestion(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const doc = await AnalysisService.deleteQuestion(
        paramStr(req.params.id),
        paramStr(req.params.questionId)
      );
      res.json(doc);
    } catch (err) {
      next(err);
    }
  }
}
