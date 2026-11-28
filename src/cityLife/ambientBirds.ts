export type BirdKind = 'seagull' | 'pigeon' | 'swallow' | 'hawk';

export interface BirdAgent {
  cx: number;
  cz: number;
  r: number;
  y: number;
  speed: number;
  phase: number;
  flapSpeed: number;
  scale: number;
  color: string;
  kind: BirdKind;
  bobAmp: number;
  glideFactor: number;
}

export function createBirds(): BirdAgent[] {
  const out: BirdAgent[] = [];

  // 1. 36 Harbor, Beach, Marina & Bayview Island Seagulls (flocks of 3–4 wheeling along coast)
  const coastalHubs: [number, number, number][] = [
    [-220, 560, 26],
    [-40, 590, 24],
    [140, 575, 22],
    [320, 585, 28],
    [470, 520, 30],
    [180, 740, 32],
    [-120, 680, 28],
    [-300, 810, 34],
    [450, 830, 36],
  ];
  for (let i = 0; i < 36; i++) {
    const [hx, hz, baseY] = coastalHubs[i % coastalHubs.length];
    const flockIdx = Math.floor(i / coastalHubs.length);
    out.push({
      cx: hx + (flockIdx - 1.5) * 18,
      cz: hz + ((i % 3) - 1) * 16,
      r: 20 + (i % 4) * 11,
      y: baseY + (i % 4) * 5.5,
      speed: (i % 2 === 0 ? 1 : -1) * (0.42 + (i % 3) * 0.1),
      phase: i * 0.85,
      flapSpeed: 8.8 + (i % 4) * 0.9,
      scale: 1.08 + (i % 3) * 0.14,
      color: i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? '#f1f5f9' : '#cbd5e1',
      kind: 'seagull',
      bobAmp: 1.35,
      glideFactor: 0.35,
    });
  }

  // 2. 40 Downtown Plaza, Dream House & Midtown Park Pigeons / Swallows
  // Includes low street/park-level birds (y = 4..10m) right around sidewalks & plazas
  const cityParkHubs: [number, number][] = [
    [0, 58],       // Plaza Grand / Dream House plaza (spawn area)
    [0, 145],      // Central Plaza Promenade
    [-120, 120],   // Midtown Park fountain
    [240, 360],    // University Quad Park
    [-360, 120],   // West Residential Park
    [-360, -360],  // Palmwood Pond Park
    [120, 180],    // Neon Mile
    [300, 0],      // Tech Corridor
    [-120, -60],   // Downtown West
    [180, -180],   // Industrial / Harbor edge
  ];
  for (let i = 0; i < 40; i++) {
    const [hx, hz] = cityParkHubs[i % cityParkHubs.length];
    const lowTier = i % 2 === 0;
    out.push({
      cx: hx + ((i % 3) - 1) * 14,
      cz: hz + (((i >> 1) % 3) - 1) * 12,
      r: lowTier ? 9 + (i % 4) * 4 : 18 + (i % 3) * 9,
      y: lowTier ? 5.2 + (i % 3) * 2.4 : 21 + (i % 4) * 5.5,
      speed: (i % 2 === 0 ? 1 : -1) * (lowTier ? 0.62 + (i % 3) * 0.12 : 0.48 + (i % 3) * 0.09),
      phase: i * 0.72,
      flapSpeed: lowTier ? 12.2 + (i % 3) * 1.1 : 10.4 + (i % 3) * 1.0,
      scale: lowTier ? 0.78 + (i % 2) * 0.1 : 0.92 + (i % 2) * 0.12,
      color: i % 3 === 0 ? '#cbd5e1' : i % 3 === 1 ? '#64748b' : '#475569',
      kind: lowTier ? 'pigeon' : 'swallow',
      bobAmp: lowTier ? 0.65 : 1.15,
      glideFactor: 0.15,
    });
  }

  // 3. 32 District Flocks across Suburbs, University, Tech Corridor & Neon Mile
  const districtFlocks: [number, number][] = [
    [-420, -300],
    [-240, -120],
    [360, 300],
    [420, -60],
    [60, 320],
    [-180, 300],
    [240, -300],
    [-420, 240],
  ];
  for (let i = 0; i < 32; i++) {
    const [hx, hz] = districtFlocks[i % districtFlocks.length];
    const member = Math.floor(i / districtFlocks.length);
    out.push({
      cx: hx + member * 7,
      cz: hz - member * 5,
      r: 24 + (i % 3) * 10,
      y: 26 + (i % 4) * 6,
      speed: (i % 2 === 0 ? 1 : -1) * (0.44 + (i % 3) * 0.08),
      phase: (i % districtFlocks.length) * 1.1 + member * 0.28,
      flapSpeed: 9.8 + (i % 3) * 1.0,
      scale: 0.95 + (i % 2) * 0.15,
      color: i % 2 === 0 ? '#e2e8f0' : '#334155',
      kind: 'swallow',
      bobAmp: 1.2,
      glideFactor: 0.25,
    });
  }

  // 4. 28 East Drift Raceway & Airport East Channel Seabirds (clear of airport runways)
  for (let i = 0; i < 28; i++) {
    const onAirportEastSide = i < 14;
    const cx = onAirportEastSide ? -565 + (i % 2) * 32 : 665 + (i % 3) * 45;
    const cz = onAirportEastSide ? -320 + i * 48 : -120 + (i - 14) * 24;
    out.push({
      cx,
      cz,
      r: 22 + (i % 3) * 10,
      y: 30 + (i % 4) * 6.5,
      speed: (i % 2 === 0 ? 1 : -1) * (0.38 + (i % 3) * 0.07),
      phase: i * 0.9,
      flapSpeed: 8.4 + (i % 3) * 0.9,
      scale: 1.12 + (i % 2) * 0.12,
      color: i % 2 === 0 ? '#f8fafc' : '#e2e8f0',
      kind: 'seagull',
      bobAmp: 1.4,
      glideFactor: 0.45,
    });
  }

  // 5. 20 High Skyline Soaring V-Formation Hawks/Eagles across the city skyline
  for (let f = 0; f < 4; f++) {
    const fcx = -240 + f * 170;
    const fcz = -180 + (f % 2) * 340;
    const fy = 62 + f * 9;
    const fPhase = f * 1.6;
    for (let m = 0; m < 5; m++) {
      const vRow = Math.ceil(m / 2);
      const vSide = m % 2 === 0 ? 1 : -1;
      out.push({
        cx: fcx + vSide * vRow * 5.5,
        cz: fcz + vRow * 4.5,
        r: 58 + vRow * 4,
        y: fy + vRow * 0.9,
        speed: 0.34,
        phase: fPhase - vRow * 0.09,
        flapSpeed: 6.4 + (m % 2) * 0.5,
        scale: 1.45,
        color: m === 0 ? '#78350f' : '#92400e',
        kind: 'hawk',
        bobAmp: 1.5,
        glideFactor: 0.6,
      });
    }
  }

  return out;
}
