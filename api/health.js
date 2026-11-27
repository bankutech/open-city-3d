export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({ ok: true, service: 'open-city-api', env: 'vercel', ts: Date.now() });
}
