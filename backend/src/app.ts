import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import routes from './routes';
import { errorHandler } from './middleware/auth';
import { config } from './config';

dotenv.config();

const app = express();

// CORS: em desenvolvimento aceita localhost e IPs da rede local (Wi-Fi)
const isLocalNetworkOrigin = (origin: string): boolean =>
  /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d{1,3}\.\d{1,3}|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3})(:\d+)?$/.test(
    origin
  );

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (config.nodeEnv === 'development' && isLocalNetworkOrigin(origin)) {
        return callback(null, true);
      }
      if (origin === config.frontendUrl) return callback(null, true);
      callback(new Error('Não permitido por CORS'));
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', app: 'SmokeControl API', version: '1.0.0' });
});

// Rotas da API
app.use('/api', routes);

// Tratamento de erros
app.use(errorHandler);

export default app;
