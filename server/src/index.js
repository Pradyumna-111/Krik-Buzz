import 'dotenv/config';
import http from 'node:http';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { router as authRouter } from './routes/auth.js';
import { router as matchesRouter } from './routes/matches.js';
import { seed } from './seed.js';
import { attachWs } from './ws.js';
import { startSimulator } from './simulator.js';

const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(',') ?? '*' }));
app.use(express.json());

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRouter);
app.use('/api/matches', matchesRouter);

app.use((err, _req, res, _next) => {
  const status = err.status ?? 500;
  res.status(status).json({ error: err.message ?? 'server_error' });
});

const port = Number(process.env.PORT ?? 4000);
const uri = process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/krikbuzz';

await mongoose.connect(uri);
await seed();

const server = http.createServer(app);
attachWs(server);
server.listen(port, () => console.log(`[krikbuzz] api + ws on :${port}`));

startSimulator('demo');
