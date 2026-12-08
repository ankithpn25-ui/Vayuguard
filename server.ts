import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { fetchAqiData } from './server/aqiService.ts';
import {
  generateDoseVerdict,
  generateHealthAdvisory,
  sendAdvisoryChat,
} from './server/geminiService.ts';
import type {
  AqiDashboardData,
  ChatMessage,
  DataMode,
  LungDoseResult,
  UserHealthProfile,
} from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // 1. Hyperlocal AQI & Pollutant Data Endpoint (Demo + Live Open-Meteo)
  app.get('/api/aqi', async (req, res) => {
    try {
      const modeParam = req.query.mode === 'live' ? 'live' : 'demo';
      const presetId =
        typeof req.query.presetId === 'string' ? req.query.presetId : undefined;
      const query = typeof req.query.query === 'string' ? req.query.query : undefined;

      const data = await fetchAqiData({
        presetId,
        query,
        mode: modeParam as DataMode,
      });
      res.json(data);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to retrieve air quality telemetry.';
      const status = message.includes('Could not locate') ? 404 : 502;
      res.status(status).json({ error: message });
    }
  });

  // 2. Gemini 3.5 Flash-Lite Personalized Health & Activity Advisory
  app.post('/api/advisory', async (req, res) => {
    try {
      const body = req.body as {
        aqiData?: AqiDashboardData;
        profile?: UserHealthProfile;
      };
      if (!body?.aqiData || !body?.profile) {
        res.status(400).json({ error: 'aqiData and profile are required.' });
        return;
      }

      const advisory = await generateHealthAdvisory(body.aqiData, body.profile);
      res.json(advisory);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to generate health advisory.';
      const status = message.includes('not configured') ? 503 : 500;
      res.status(status).json({ error: message });
    }
  });

  // 3. Gemini 3.5 Flash-Lite 1-Sentence Lung Dose Micro-Verdict
  app.post('/api/dose-verdict', async (req, res) => {
    try {
      const body = req.body as {
        cityName?: string;
        aqi?: number;
        severity?: string;
        durationMinutes?: number;
        dose?: LungDoseResult;
        profile?: UserHealthProfile;
      };
      if (
        !body?.cityName ||
        typeof body.aqi !== 'number' ||
        !body.severity ||
        typeof body.durationMinutes !== 'number' ||
        !body.dose ||
        !body.profile
      ) {
        res.status(400).json({ error: 'Invalid lung dose verdict payload.' });
        return;
      }

      const verdict = await generateDoseVerdict({
        cityName: body.cityName,
        aqi: body.aqi,
        severity: body.severity,
        durationMinutes: body.durationMinutes,
        dose: body.dose,
        profile: body.profile,
      });
      res.json({ verdict });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to generate lung dose verdict.';
      const status = message.includes('not configured') ? 503 : 500;
      res.status(status).json({ error: message });
    }
  });

  // 4. Gemini 3.5 Flash-Lite "Ask VayuGuard" Interactive Q&A Chat
  app.post('/api/chat', async (req, res) => {
    try {
      const body = req.body as {
        messages?: ChatMessage[];
        aqiData?: AqiDashboardData;
        profile?: UserHealthProfile;
      };
      if (!Array.isArray(body?.messages) || !body?.aqiData || !body?.profile) {
        res.status(400).json({ error: 'messages, aqiData, and profile are required.' });
        return;
      }

      const reply = await sendAdvisoryChat({
        messages: body.messages,
        aqi: body.aqiData,
        profile: body.profile,
      });
      res.json({ reply });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to process chat message.';
      const status = message.includes('not configured') ? 503 : 500;
      res.status(status).json({ error: message });
    }
  });

  // Vite dev middleware or static production assets
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VayuGuard AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
