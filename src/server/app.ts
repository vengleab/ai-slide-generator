import express, { Application } from 'express';
import cors from 'cors';
import slidesRoutes from './routes/slides.routes';

export const createApp = (): Application => {
  const app = express();

  app.use(cors());
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  app.use('/api/generate-slides', slidesRoutes);

  return app;
};
