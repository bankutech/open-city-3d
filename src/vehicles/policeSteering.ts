/**
 * Computes steering yaw for police pursuit cruisers using forward + angled whisker
 * probes so units navigate cleanly around building corners instead of wedging on walls.
 */
export function choosePursuitHeading(
  cx: number,
  cz: number,
  targetX: number,
  targetZ: number,
  cy: number,
  currentYaw: number,
  isBlockedAt: (nx: number, nz: number, y: number) => boolean,
): number {
  const directYaw = Math.atan2(targetX - cx, targetZ - cz);
  const probeDist = 7.5;
  const candidates = [0, 0.52, -0.52, 1.05, -1.05, 1.55, -1.55];

  for (let i = 0; i < candidates.length; i++) {
    const testYaw = directYaw + candidates[i];
    const px = cx + Math.sin(testYaw) * probeDist;
    const pz = cz + Math.cos(testYaw) * probeDist;
    if (!isBlockedAt(px, pz, cy)) {
      return testYaw;
    }
  }

  return currentYaw + 0.9;
}
