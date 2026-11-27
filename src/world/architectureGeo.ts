import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export function createArchitecturalBoxGeometry(
  w: number,
  h: number,
  d: number,
  tileMetersW = 14,
  tileMetersH = 26,
): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(w, h, d);
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uv = geo.attributes.uv;

  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    if (ny > 0.5) {
      uv.setXY(i, 0.01, 0.99);
    } else if (nx > 0.5) {
      uv.setXY(i, (z + d * 0.5) / tileMetersW, (y + h * 0.5) / tileMetersH);
    } else {
      uv.setXY(i, (x + w * 0.5) / tileMetersW, (y + h * 0.5) / tileMetersH);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

export function paintAndTransformGeometry(
  geo: THREE.BufferGeometry,
  x: number,
  y: number,
  z: number,
  hexColor: string,
): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.translate(x, y, z);
  const count = g.attributes.position.count;
  const col = new THREE.Color(hexColor);
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

export function createGableRoofGeometry(w: number, roofH: number, d: number): THREE.BufferGeometry {
  const hw = w * 0.54;
  const hd = d * 0.54;
  const ridgeAlongZ = d >= w;
  const positions: number[] = [];
  const uvs: number[] = [];

  if (ridgeAlongZ) {
    positions.push(-hw, 0, -hd, -hw, 0, hd, 0, roofH, hd);
    positions.push(-hw, 0, -hd, 0, roofH, hd, 0, roofH, -hd);
    positions.push(hw, 0, hd, hw, 0, -hd, 0, roofH, -hd);
    positions.push(hw, 0, hd, 0, roofH, -hd, 0, roofH, hd);
    positions.push(-hw, 0, hd, hw, 0, hd, 0, roofH, hd);
    positions.push(hw, 0, -hd, -hw, 0, -hd, 0, roofH, -hd);
  } else {
    positions.push(-hw, 0, hd, hw, 0, hd, hw, roofH, 0);
    positions.push(-hw, 0, hd, hw, roofH, 0, -hw, roofH, 0);
    positions.push(hw, 0, -hd, -hw, 0, -hd, -hw, roofH, 0);
    positions.push(hw, 0, -hd, -hw, roofH, 0, hw, roofH, 0);
    positions.push(-hw, 0, -hd, -hw, 0, hd, -hw, roofH, 0);
    positions.push(hw, 0, hd, hw, 0, -hd, hw, roofH, 0);
  }

  for (let i = 0; i < positions.length / 3; i++) {
    uvs.push((positions[i * 3] + hw) / (2 * hw), (positions[i * 3 + 2] + hd) / (2 * hd));
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

export function createPalmCanopyGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const frondCount = 7;
  const segments = 5;

  for (let f = 0; f < frondCount; f++) {
    const yaw = (f / frondCount) * Math.PI * 2 + (f % 2) * 0.14;
    const pitchLift = f % 2 === 0 ? 0.55 : 0.25;
    const frondLen = 3.4 + (f % 3) * 0.35;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);

    for (let s = 0; s < segments; s++) {
      const t0 = s / segments;
      const t1 = (s + 1) / segments;
      const r0 = t0 * frondLen;
      const r1 = t1 * frondLen;
      const y0 = pitchLift * Math.sin(t0 * Math.PI * 0.85) - t0 * t0 * 1.45;
      const y1 = pitchLift * Math.sin(t1 * Math.PI * 0.85) - t1 * t1 * 1.45;

      const w0 = 0.52 * Math.sin((t0 * 0.85 + 0.1) * Math.PI);
      const w1 = 0.52 * Math.sin((t1 * 0.85 + 0.1) * Math.PI);
      const droopEdge0 = -0.14 * t0;
      const droopEdge1 = -0.14 * t1;

      const cx0 = sinY * r0;
      const cz0 = cosY * r0;
      const cx1 = sinY * r1;
      const cz1 = cosY * r1;
      const perpX = cosY;
      const perpZ = -sinY;

      positions.push(
        cx0, y0, cz0,
        cx0 - perpX * w0, y0 + droopEdge0, cz0 - perpZ * w0,
        cx1 - perpX * w1, y1 + droopEdge1, cz1 - perpZ * w1,
      );
      positions.push(
        cx0, y0, cz0,
        cx1 - perpX * w1, y1 + droopEdge1, cz1 - perpZ * w1,
        cx1, y1, cz1,
      );
      positions.push(
        cx0, y0, cz0,
        cx1, y1, cz1,
        cx1 + perpX * w1, y1 + droopEdge1, cz1 + perpZ * w1,
      );
      positions.push(
        cx0, y0, cz0,
        cx1 + perpX * w1, y1 + droopEdge1, cz1 + perpZ * w1,
        cx0 + perpX * w0, y0 + droopEdge0, cz0 + perpZ * w0,
      );

      for (let k = 0; k < 12; k++) uvs.push(t0, k % 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

export function createOakCanopyGeometry(): THREE.BufferGeometry {
  const clusters: [number, number, number, number, string, number, number][] = [
    [0, 0.2, 0, 1.9, '#346636', 1.25, 0.78],
    [-1.45, -0.25, 0.8, 1.45, '#2d5930', 1.15, 0.82],
    [1.4, -0.15, -0.75, 1.5, '#3b723d', 1.2, 0.8],
    [0.55, 0.35, 1.35, 1.35, '#3f7842', 1.1, 0.85],
    [-0.65, 0.45, -1.25, 1.4, '#2f5e32', 1.15, 0.82],
    [0.12, 1.2, 0.15, 1.38, '#468249', 1.1, 0.76],
    [-1.1, 0.85, -0.3, 1.18, '#3a6e3c', 1.05, 0.82],
    [1.15, 0.75, 0.45, 1.22, '#417a44', 1.05, 0.8],
    [0, -0.5, 0, 1.55, '#274d2a', 1.3, 0.72],
  ];
  const parts: THREE.BufferGeometry[] = [];
  for (const [cx, cy, cz, r, col, sx, sy] of clusters) {
    const g = new THREE.IcosahedronGeometry(r, 1);
    g.scale(sx, sy, (sx + 1) * 0.5);
    parts.push(paintAndTransformGeometry(g, cx, cy, cz, col));
    g.dispose();
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

export function createForkedTrunkGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const mainStem = new THREE.CylinderGeometry(0.24, 0.42, 3.2, 7);
  parts.push(paintAndTransformGeometry(mainStem, 0, 1.6, 0, '#523e2d'));
  mainStem.dispose();

  const branches: [number, number, number, number, number][] = [
    [0.35, 0.3, 0, 0.45, 0],
    [-0.3, 0.25, 0.3, -0.42, 0.35],
    [0.05, 0.25, -0.35, 0.15, -0.45],
  ];
  for (const [bx, by, bz, rz, rx] of branches) {
    const br = new THREE.CylinderGeometry(0.1, 0.2, 1.8, 6);
    br.rotateZ(rz);
    br.rotateX(rx);
    parts.push(paintAndTransformGeometry(br, bx, 3.2 + by, bz, '#4a3728'));
    br.dispose();
  }
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}
