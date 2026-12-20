import crypto from 'node:crypto';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({limit: '1mb'}));

// Ephemeral in-memory signing secret if env var is unset (never hardcoded)
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const USERNAME_KEY_REGEX = /^[a-z0-9_]{3,40}$/;

function createSessionToken(usernameKey: string): string {
  const payload = JSON.stringify({
    sub: usernameKey,
    iat: Date.now(),
    exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
  });
  const encoded = Buffer.from(payload, 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string): string | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (typeof payload.sub !== 'string' || typeof payload.exp !== 'number') return null;
    if (Date.now() > payload.exp) return null;
    return payload.sub;
  } catch {
    return null;
  }
}

app.post('/api/auth/hash-password', (req, res) => {
  const {usernameKey, password} = req.body ?? {};
  if (typeof usernameKey !== 'string' || !USERNAME_KEY_REGEX.test(usernameKey)) {
    res.status(400).json({error: 'Tên đăng nhập không hợp lệ (3–40 ký tự: a-z, 0-9, _).'});
    return;
  }
  if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
    res.status(400).json({error: 'Mật khẩu phải từ 6 đến 128 ký tự.'});
    return;
  }
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  const token = createSessionToken(usernameKey);
  res.json({salt, passwordHash: derived, token});
});

app.post('/api/auth/verify-password', (req, res) => {
  const {usernameKey, password, salt, passwordHash} = req.body ?? {};
  if (
    typeof usernameKey !== 'string' ||
    !USERNAME_KEY_REGEX.test(usernameKey) ||
    typeof password !== 'string' ||
    typeof salt !== 'string' ||
    typeof passwordHash !== 'string' ||
    salt.length < 8 ||
    passwordHash.length < 32
  ) {
    res.status(400).json({error: 'Thông tin đăng nhập không hợp lệ.'});
    return;
  }
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const stored = Buffer.from(passwordHash, 'hex');
    if (derived.length !== stored.length || !crypto.timingSafeEqual(derived, stored)) {
      res.status(401).json({error: 'Tên đăng nhập hoặc mật khẩu không đúng.'});
      return;
    }
    const token = createSessionToken(usernameKey);
    res.json({verified: true, token});
  } catch {
    res.status(401).json({error: 'Không thể xác thực mật khẩu.'});
  }
});

app.get('/api/auth/session', (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({valid: false});
    return;
  }
  const sub = verifySessionToken(authHeader.slice(7));
  if (!sub) {
    res.status(401).json({valid: false});
    return;
  }
  res.json({valid: true, usernameKey: sub});
});

async function startServer() {
  const port = Number(process.env.PORT || 3000);
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const {createServer} = await import('vite');
    const vite = await createServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
