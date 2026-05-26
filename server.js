import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
const PORT = process.env.PORT || 3000;
const SITE_KEY = process.env.RECAPTCHA_SITE_KEY;
const SECRET_KEY = process.env.RECAPTCHA_SECRET_KEY;

if (!SITE_KEY || !SECRET_KEY) {
  console.error('Missing RECAPTCHA_SITE_KEY or RECAPTCHA_SECRET_KEY in .env');
  process.exit(1);
}

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/config', (_req, res) => {
  res.json({ siteKey: SITE_KEY });
});

const MIN_SCORE = Number(process.env.RECAPTCHA_MIN_SCORE ?? 0.5);

app.post('/verify', async (req, res) => {
  const token = req.body['g-recaptcha-response'] || req.body.token;
  const expectedAction = req.body.expectedAction;
  if (!token) {
    return res.status(400).json({ success: false, error: 'missing-token' });
  }

  const params = new URLSearchParams({
    secret: SECRET_KEY,
    response: token,
    remoteip: req.ip,
  });

  const googleRes = await fetch('https://www.google.com/recaptcha/api/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params,
  });

  const data = await googleRes.json();

  const actionOk = !expectedAction || data.action === expectedAction;
  const scoreOk = typeof data.score === 'number' && data.score >= MIN_SCORE;
  const pass = data.success === true && actionOk && scoreOk;

  res.json({ pass, minScore: MIN_SCORE, actionOk, scoreOk, google: data });
});

app.listen(PORT, () => {
  console.log(`Listening on http://localhost:${PORT}`);
});
