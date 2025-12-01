try { require('dotenv').config(); } catch (e) {}
const http = require('http');
const path = require('path');
const https = require('https');
const express = require('express');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const { WebSocketServer } = require('ws');
const { v4: uuidv4 } = require('uuid');

const PORT = process.env.PORT || 3001;
const AUTH_TOKEN = process.env.DANMAKU_TOKEN || '';

const app = express();
app.use(helmet({
  contentSecurityPolicy: {
    useDefaults: true,
    directives: {
      "default-src": ["'self'"],
      "script-src": ["'self'", "'unsafe-inline'"],
      "style-src": ["'self'", "'unsafe-inline'"],
      "connect-src": ["'self'", `ws://localhost:${PORT}`, 'ws:', 'wss:']
    }
  }
}));
app.use(compression());
app.use(express.json({ limit: '10kb' }));

const httpServer = http.createServer(app);

const wss = new WebSocketServer({
  server: httpServer,
  perMessageDeflate: {
    zlibDeflateOptions: { level: 6 },
    zlibInflateOptions: {},
    clientNoContextTakeover: true,
    serverNoContextTakeover: true,
    serverMaxWindowBits: 10,
    concurrencyLimit: 10,
    threshold: 1024
  }
});

const clients = new Map();
const history = [];
const HISTORY_LIMIT = 100;
let onlineCount = 0;

function sanitizeContent(str) {
  if (typeof str !== 'string') return '';
  let s = str.slice(0, 100);
  s = s.replace(/[\u0000-\u001F\u007F]/g, '');
  s = s.replace(/[\r\n\t]+/g, ' ');
  s = s.replace(/[<>"'&]/g, c => ({ '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '&': '&amp;' }[c]));
  const banned = ["fuck", "shit", "操", "傻逼"];
  if (banned.some(w => s.toLowerCase().includes(w))) return '';
  return s.trim();
}

function broadcast(type, payload) {
  const msg = JSON.stringify({ type, payload, ts: Date.now() });
  for (const [, ws] of clients) {
    if (ws.readyState === ws.OPEN) {
      ws.send(msg);
    }
  }
}

function authOk(req) {
  if (!AUTH_TOKEN) return true;
  const token = req.headers['x-auth-token'] || req.query.token || '';
  return token === AUTH_TOKEN;
}

wss.on('connection', (ws, req) => {
  if (!authOk(req)) {
    ws.close(4001, 'unauthorized');
    return;
  }
  const id = uuidv4();
  ws.id = id;
  ws.lastMsgTs = 0;
  ws.msgCountWindow = { start: Date.now(), count: 0 };
  clients.set(id, ws);
  onlineCount = clients.size;
  broadcast('user_count', { count: onlineCount });

  ws.on('message', (data) => {
    let text, nick, ts;
    try {
      const parsed = JSON.parse(data.toString());
      if (typeof parsed === 'string') { text = parsed; }
      else { text = parsed.text; nick = parsed.nick; ts = parsed.ts; }
    } catch {
      text = data.toString();
    }

    const now = Date.now();
    if (now - ws.lastMsgTs < 300) return;
    if (now - ws.msgCountWindow.start > 5000) ws.msgCountWindow = { start: now, count: 0 };
    ws.msgCountWindow.count++;
    if (ws.msgCountWindow.count > 20) return;
    ws.lastMsgTs = now;

    const safe = sanitizeContent(text);
    const safeNick = sanitizeContent((nick || '').slice(0, 20));
    if (!safe) return;
    const item = { id: uuidv4(), text: safe, nick: safeNick, ts: ts || Date.now() };
    history.push(item);
    if (history.length > HISTORY_LIMIT) history.shift();
    broadcast('danmaku', item);
  });

  ws.on('close', () => {
    clients.delete(id);
    onlineCount = clients.size;
    broadcast('user_count', { count: onlineCount });
  });

  ws.on('error', () => {});

  ws.send(JSON.stringify({ type: 'hello', payload: { id } }));
  ws.send(JSON.stringify({ type: 'history', payload: { list: history } }));
});

const apiLimiter = rateLimit({ windowMs: 15 * 1000, max: 30 });
app.use('/api/', apiLimiter);

app.get('/health', (_req, res) => res.json({ ok: true }));

app.get('/api/users/count', (req, res) => {
  if (!authOk(req)) return res.status(401).json({ error: 'unauthorized' });
  res.json({ count: onlineCount });
});

app.post('/api/danmaku', (req, res) => {
  if (!authOk(req)) return res.status(401).json({ error: 'unauthorized' });
  const { text, nick } = req.body || {};
  const safe = sanitizeContent(text || '');
  const safeNick = sanitizeContent((nick || '').slice(0, 20));
  if (!safe) return res.status(400).json({ error: 'invalid_text' });
  const item = { id: uuidv4(), text: safe, nick: safeNick, ts: Date.now() };
  history.push(item);
  if (history.length > HISTORY_LIMIT) history.shift();
  broadcast('danmaku', item);
  res.json({ ok: true });
});

// Static hosting for homepage
app.use(express.static(path.join(__dirname, '..')));

// QR code generator
app.get('/api/qr', (req, res) => {
  let { url, size } = req.query || {};
  size = parseInt(size || '400', 10);
  if (!url) {
    const origin = `${req.protocol}://${req.get('host')}`;
    url = `${origin}/love_heart.html`;
  }
  if (!/^https?:\/\//i.test(url)) return res.status(400).json({ error: 'invalid_url' });
  const api = `https://api.qrserver.com/v1/create-qr-code/?size=${Math.max(300, size)}x${Math.max(300, size)}&ecc=H&format=png&data=${encodeURIComponent(url)}`;
  https.get(api, (qrRes) => {
    if (qrRes.statusCode !== 200) {
      res.status(500).json({ error: 'qr_failed' });
      return;
    }
    res.setHeader('Content-Type', 'image/png');
    qrRes.pipe(res);
  }).on('error', () => res.status(500).json({ error: 'qr_failed' }));
});

httpServer.listen(PORT, () => {
  console.log(`Danmaku server listening on http://localhost:${PORT}`);
});

module.exports = { sanitizeContent };
