const profiles = new Map();

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,PUT,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Cookie');
}

function getClientId(req) {
  const raw = req.headers.cookie ?? '';
  const match = raw.match(/oc_session=([^;]+)/);
  if (match) return match[1].slice(0, 64);
  return null;
}

export default async function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  const clientId = getClientId(req) ?? ('anon-' + Math.random().toString(36).slice(2));

  if (req.method === 'GET') {
    const p = profiles.get(clientId) ?? { mayaMeetings: 0, lastHour: -1, visitedBuildings: [] };
    return res.status(200).json({ ok: true, profile: p });
  }

  if (req.method === 'PUT') {
    const MAX_BYTES = 16 * 1024;
    let body = '';
    let tooLarge = false;
    for await (const chunk of req) {
      body += chunk;
      if (body.length > MAX_BYTES) { tooLarge = true; break; }
    }
    if (tooLarge) return res.status(413).json({ ok: false, error: 'Request body exceeds 16 KB limit.' });
    let payload;
    try { payload = JSON.parse(body); } catch { return res.status(400).json({ ok: false, error: 'Invalid JSON.' }); }
    // JSON "null", numbers, strings and arrays are not valid profile patches.
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return res.status(400).json({ ok: false, error: 'Profile payload must be a JSON object.' });
    }

    const existing = profiles.get(clientId) ?? { mayaMeetings: 0, lastHour: -1, visitedBuildings: [] };
    const updated = {
      mayaMeetings: typeof payload.mayaMeetings === 'number' ? Math.max(0, Math.min(9999, payload.mayaMeetings)) : existing.mayaMeetings,
      lastHour: typeof payload.lastHour === 'number' ? payload.lastHour : existing.lastHour,
      visitedBuildings: Array.isArray(payload.visitedBuildings)
        ? payload.visitedBuildings.filter(v => typeof v === 'string').slice(0, 50)
        : existing.visitedBuildings,
      updatedAt: new Date().toISOString(),
    };
    profiles.set(clientId, updated);
    return res.status(200).json({ ok: true });
  }

  res.status(405).json({ ok: false, error: 'Method not allowed.' });
}
