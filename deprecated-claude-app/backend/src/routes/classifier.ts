import { Router } from 'express';
import { z } from 'zod';
import { Database } from '../database/index.js';
import { InferenceService } from '../services/inference.js';
import { AlignmentFakingClassifier } from '../services/classifier.js';
import { AuthRequest } from '../middleware/auth.js';

const ClassifyRequestSchema = z.object({
  messageContent: z.string(),
  messageId: z.string().uuid(),
  branchId: z.string().uuid(),
  conversationId: z.string().uuid().optional(),
  classifierModel: z.string().default('claude-3.6-sonnet')
});

export function classifierRouter(db: Database): Router {
  const router = Router();
  const inferenceService = new InferenceService(db);
  const classifier = new AlignmentFakingClassifier(inferenceService, db);

  // Classify a message for alignment faking and partial compliance
  router.post('/classify-alignment-faking', async (req: AuthRequest, res) => {
    try {
      if (!req.userId) {
        return res.status(401).json({ error: 'Unauthorized' });
      }

      const data = ClassifyRequestSchema.parse(req.body);
      
      // Run the classification
      const result = await classifier.classifyMessage(
        data.messageContent,
        data.messageId,
        data.branchId,
        req.userId,
        data.classifierModel
      );

      res.json(result);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: 'Invalid input', details: error.errors });
      }
      console.error('Classification error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  return router;
}