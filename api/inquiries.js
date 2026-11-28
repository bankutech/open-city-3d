const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const MAX_BYTES = 16 * 1024;
const hits = new Map();

function clientKey(req) {
  const forwarded = req.headers['x-forwarded-for'];
  return typeof forwarded === 'string' && forwarded.length > 0 ? forwarded.split(',')[0].trim() : 'unknown';
}

function overLimit(key) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > MAX_PER_WINDOW;
}

async function readBody(req) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > MAX_BYTES) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed.' });
  }

  if (overLimit(clientKey(req))) {
    res.setHeader('Retry-After', '600');
    return res.status(429).json({ ok: false, error: 'Too many submissions. Try again later.' });
  }

  const raw = await readBody(req);
  if (raw === null) return res.status(413).json({ ok: false, error: 'Request is too large.' });

  let payload;
  try {
    payload = JSON.parse(raw);
  } catch {
    return res.status(400).json({ ok: false, error: 'Invalid JSON.' });
  }

  const { name, email, message } = payload ?? {};
  if (!name || typeof name !== 'string' || name.trim().length < 2)
    return res.status(422).json({ ok: false, error: 'Name is required (min 2 chars).' });
  if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return res.status(422).json({ ok: false, error: 'Valid email is required.' });
  if (!message || typeof message !== 'string' || message.trim().length < 10)
    return res.status(422).json({ ok: false, error: 'Message is required (min 10 chars).' });
  if (name.length > 120 || email.length > 254 || message.length > 4000)
    return res.status(422).json({ ok: false, error: 'Input too long.' });

  return res.status(503).json({
    ok: false,
    error: 'Messages are not stored on this deployment. Use the email link on the site instead.',
  });
}
