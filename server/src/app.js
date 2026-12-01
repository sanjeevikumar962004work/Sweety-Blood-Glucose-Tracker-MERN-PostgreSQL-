import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import authRoutes from './routes/authRoutes.js';
import readingsRoutes from './routes/readingsRoutes.js';
import reportsRoutes from './routes/reportsRoutes.js';
import doctorRoutes from './routes/doctorRoutes.js';
import patientRoutes from './routes/patientRoutes.js';
import { errorHandler } from './middleware/errorHandler.js';
import { config } from './config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();

  const allowedOrigins = config.clientOrigin
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || config.nodeEnv !== 'production' || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        const corsErr = new Error('Not allowed by CORS');
        corsErr.status = 403;
        return callback(corsErr);
      },
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'x-timezone-offset'],
    })
  );

  app.use(express.json());

  // Health check
  app.get('/api/health', (req, res) => {
    res.status(200).json({ status: 'ok', app: 'Sweety API', timestamp: new Date().toISOString() });
  });

  // API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/readings', readingsRoutes);
  app.use('/api/reports', reportsRoutes);
  app.use('/api/doctor', doctorRoutes);
  app.use('/api/patient', patientRoutes);

  // Serve static client bundle if built
  const clientDistPath = path.resolve(__dirname, '../../client/dist');
  if (fs.existsSync(clientDistPath)) {
    app.use(express.static(clientDistPath));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        return next();
      }
      res.sendFile(path.join(clientDistPath, 'index.html'));
    });
  }

  // 404 Handler for API endpoints
  app.use((req, res) => {
    res.status(404).json({ error: 'Endpoint not found.' });
  });

  // Global Error Handler
  app.use(errorHandler);

  return app;
}
