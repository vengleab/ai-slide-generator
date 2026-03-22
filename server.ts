import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { createServer } from 'node:http';
import generateSlides from './api/generate-slides.js';

const app = express();
app.use(cors());
app.use(express.json());

// Mount the serverless handler as a regular Express route
app.post('/api/generate-slides', (req, res) => {
  generateSlides(req as any, res as any);
});

const PORT = process.env.API_PORT ?? 3001;
createServer(app).listen(PORT, () => {
  console.log(`[api] Express dev server listening on http://localhost:${PORT}`);
});
