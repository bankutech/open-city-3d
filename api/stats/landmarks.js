// Landmark IDs mirrored from server/validation.ts (inlined for Vercel serverless).
const VALID_LANDMARK_IDS = new Set([
  'personal-hq', 'youtube-studio', 'ai-research-center', 'project-lab',
  'tech-campus', 'gaming-center', 'grand-cinema', 'social-hub',
  'soundstage', 'open-university', 'harbor-commerce',
]);

// Ephemeral landmark visit counters for Vercel (resets on cold start).
const visitCounts = new Map();

function cors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

export default function handler(req, res) {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  if (req.method === 'GET') {
    const stats = Array.from(VALID_LANDMARK_IDS).map(id => ({
      buildingId: id,
      visitCount: visitCounts.get(id) ?? 0,
      lastVisitedAt: null,
    }));
    return res.status(200).json({ ok: true, stats });
  }

  if (req.method === 'POST') {
    const { buildingId } = req.body ?? {};
    if (!buildingId || !VALID_LANDMARK_IDS.has(buildingId))
      return res.status(422).json({ ok: false, error: 'Invalid buildingId.' });
    visitCounts.set(buildingId, (visitCounts.get(buildingId) ?? 0) + 1);
    return res.status(200).json({ ok: true });
  }

  res.status(405).json({ ok: false, error: 'Method not allowed.' });
}
