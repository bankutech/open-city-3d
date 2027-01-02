import type { Pt } from './geom';
import type { CoreStation } from './coreNetwork';
import { frameAt } from './expressService';

export const PLATFORM_OFFSET_M = 4.7;
export const PLATFORM_LENGTH_M = 120;
export const PLATFORM_WIDTH_M = 6;

export interface PlatformPlacement {
  stationIndex: number;
  name: string;
  cx: number;
  cz: number;
  rot: number;
  side: 'right' | 'left';
}

export function platformPlacements(track: readonly Pt[], stations: readonly CoreStation[], arc: readonly number[]): PlatformPlacement[] {
  const out: PlatformPlacement[] = [];
  stations.forEach((st, i) => {
    const f = frameAt(track as Pt[], arc[i]);
    const rx = -f.headingZ;
    const rz = f.headingX;
    const rot = Math.atan2(f.headingZ, f.headingX);
    out.push({ stationIndex: i, name: st.name, cx: f.x + rx * PLATFORM_OFFSET_M, cz: f.z + rz * PLATFORM_OFFSET_M, rot, side: 'right' });
    out.push({ stationIndex: i, name: st.name, cx: f.x - rx * PLATFORM_OFFSET_M, cz: f.z - rz * PLATFORM_OFFSET_M, rot, side: 'left' });
  });
  return out;
}

