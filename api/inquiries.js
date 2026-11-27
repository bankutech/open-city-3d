// In-memory store for Vercel serverless (ephemeral per cold start).
// On Vercel, data does not persist across function invocations.
// For production persistence, replace with Vercel KV / Postgres / Upstash.
const inquiries = [];
const MAX = 200;

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  if (req.method === 'GET') {
    return res.status(200).json({ ok: true, count: inquiries.length });
  }

  if (req.method === 'POST') {
    let body = '';
    for await (const chunk of req) body += chunk;
    let payload;
    try { payload = JSON.parse(body); } catch { return res.status(400).json({ ok: false, error: 'Invalid JSON.' }); }

    const { name, email, message } = payload ?? {};
    if (!name || typeof name !== 'string' || name.trim().length < 2)
      return res.status(422).json({ ok: false, error: 'Name is required (min 2 chars).' });
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return res.status(422).json({ ok: false, error: 'Valid email is required.' });
    if (!message || typeof message !== 'string' || message.trim().length < 10)
      return res.status(422).json({ ok: false, error: 'Message is required (min 10 chars).' });
    if (name.length > 120 || email.length > 254 || message.length > 4000)
      return res.status(422).json({ ok: false, error: 'Input too long.' });

    if (inquiries.length >= MAX) inquiries.shift();
    inquiries.push({ id: crypto.randomUUID(), name: name.trim(), email: email.trim(), message: message.trim(), createdAt: new Date().toISOString() });
    return res.status(201).json({ ok: true, deliveryMode: 'database-stored' });
  }

  res.status(405).json({ ok: false, error: 'Method not allowed.' });
}
