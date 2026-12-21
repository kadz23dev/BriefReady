import { Router } from 'express';
import { AnalysisController } from '../controllers/analysisController.js';
import { aiRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.post('/', aiRateLimiter, AnalysisController.create);
router.get('/:id', AnalysisController.getById);
router.patch('/:id', AnalysisController.update);
router.delete('/:id', AnalysisController.remove);
router.post('/:id/reanalyze', aiRateLimiter, AnalysisController.reanalyze);

router.patch('/:id/requirements/:requirementId', AnalysisController.updateRequirement);
router.delete('/:id/requirements/:requirementId', AnalysisController.deleteRequirement);

router.post('/:id/checklist', AnalysisController.createChecklistItem);
router.patch('/:id/checklist/:itemId', AnalysisController.updateChecklistItem);
router.delete('/:id/checklist/:itemId', AnalysisController.deleteChecklistItem);

router.post('/:id/questions', AnalysisController.createQuestion);
router.patch('/:id/questions/:questionId', AnalysisController.updateQuestion);
router.delete('/:id/questions/:questionId', AnalysisController.deleteQuestion);

export default router;
