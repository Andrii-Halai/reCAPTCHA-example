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

app.post('/verify', async (req, res) => {
  const token = req.body['g-recaptcha-response'] || req.body.token;
  if (!token) {
    return res.status(400).json({ pass: false, error: 'missing-token' });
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
  res.json({ pass: data.success === true, google: data });
});

app.listen(PORT, () => {
  console.log(`Listening on http://localhost:${PORT}`);
});
