import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { handleApiRequest } from './src/server/handlers.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Express JSON middleware (with limit for image uploads/base64)
app.use(express.json({ limit: '10mb' }));

// Forward all API requests to the unified handlers
app.all('/api/*', async (req: any, res: any) => {
  try {
    await handleApiRequest(req, res);
  } catch (err: any) {
    console.error('Express API route error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: err.message || 'Internal Server Error' });
    }
  }
});

// Serve static assets from dist
app.use(express.static(path.join(__dirname, 'dist')));

// Serve index.html for all other routes (Single Page Application fallback)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

const PORT = 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`[Production Server] running on http://0.0.0.0:${PORT}`);
});
