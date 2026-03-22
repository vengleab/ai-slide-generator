import { Router, Request, Response } from 'express';
import { generateSlides } from '../services/gemini.service';
import type { TemplateLayout } from '../../shared/types';

const router = Router();

router.post('/', async (req: Request, res: Response) => {
  const { topic, layouts = [] }: { topic: string; layouts: TemplateLayout[] } = req.body;

  if (!topic || typeof topic !== 'string') {
    return res.status(400).json({ error: 'Missing or invalid "topic" in request body.' });
  }

  try {
    const slides = await generateSlides(topic, layouts);
    return res.status(200).json({ slides });
  } catch (error) {
    console.error('[generate-slides] Error:', error);
    return res.status(500).json({ error: 'Failed to generate slide content.' });
  }
});

export default router;
