import 'dotenv/config';
import { createApp } from './app';
import { config } from './config';

const app = createApp();

// Export for Vercel serverless handler
export default app;

// Only start a local listener when not running in Vercel
if (!process.env.VERCEL && !process.env.VERCEL_DEV) {
  app.listen(config.port, () => {
    console.log(`[api] Dev server listening on http://localhost:${config.port}`);
    console.log(`[api] Health check: http://localhost:${config.port}/health`);
    console.log(`[api] Slides API:   http://localhost:${config.port}/api/generate-slides`);
  });
}
