import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export function createArchitecturalBoxGeometry(w: number, h: number, d: number, tileMetersW = 14, tileMetersH = 26, uvOffsetX = 0): THREE.BoxGeometry {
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
            uv.setXY(i, 0.008, 0.008);
        }
        else if (nx > 0.5) {
            uv.setXY(i, (z + d * 0.5) / tileMetersW + uvOffsetX, (y + h * 0.5) / tileMetersH);
        }
        else {
            uv.setXY(i, (x + w * 0.5) / tileMetersW + uvOffsetX, (y + h * 0.5) / tileMetersH);
        }
    }
    uv.needsUpdate = true;
    return geo;
}
export function paintAndTransformGeometry(geo: THREE.BufferGeometry, x: number, y: number, z: number, hexColor: string): THREE.BufferGeometry {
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
export interface ColoredGeoPart {
    geo: THREE.BufferGeometry;
    x?: number;
    y?: number;
    z?: number;
    rx?: number;
    ry?: number;
    rz?: number;
    color: string;
}
const _partEuler = new THREE.Euler();
const _partMat = new THREE.Matrix4();
const _partQuat = new THREE.Quaternion();
export function buildMergedVertexColorGeo(parts: ColoredGeoPart[]): THREE.BufferGeometry {
    const ready: THREE.BufferGeometry[] = [];
    for (const p of parts) {
        const g = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
        if (g.attributes.uv)
            g.deleteAttribute('uv');
        if (p.rx || p.ry || p.rz) {
            _partQuat.setFromEuler(_partEuler.set(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0));
            _partMat.makeRotationFromQuaternion(_partQuat);
            g.applyMatrix4(_partMat);
        }
        paintAndTransformGeometry(g, p.x ?? 0, p.y ?? 0, p.z ?? 0, p.color);
        ready.push(g);
    }
    const merged = mergeGeometries(ready, false);
    for (const r of ready)
        r.dispose();
    return merged ?? new THREE.BufferGeometry();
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
    }
    else {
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
export function createRoundedCornerApronGeometry(radius = 3.5, height = 0.2, segments = 8): THREE.BufferGeometry {
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(-radius, 0);
    shape.absarc(-radius, -radius, radius, Math.PI * 0.5, 0, true);
    shape.lineTo(0, 0);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: segments });
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
        uv.setXY(i, (pos.getX(i) + radius) / radius, (pos.getZ(i) + radius) / radius);
    }
    uv.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
}
export function createCurvedCornerCurbGeometry(outerR = 3.5, curbW = 0.3, height = 0.24, segments = 8): THREE.BufferGeometry {
    const innerR = Math.max(0.2, outerR - curbW);
    const shape = new THREE.Shape();
    shape.absarc(-outerR, -outerR, outerR, Math.PI * 0.5, 0, true);
    shape.lineTo(-outerR + innerR, -outerR);
    shape.absarc(-outerR, -outerR, innerR, 0, Math.PI * 0.5, false);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false, curveSegments: segments });
    geo.rotateX(-Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
}
export function createCornerAsphaltSpandrelGeometry(radius = 3.5, thickness = 0.08, segments = 8): THREE.BufferGeometry {
    const shape = new THREE.Shape();
    shape.moveTo(-radius, 0);
    shape.lineTo(-radius, -radius);
    shape.lineTo(0, -radius);
    shape.absarc(-radius, -radius, radius, 0, Math.PI * 0.5, false);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: segments });
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, -thickness * 0.5, 0);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
        uv.setXY(i, (pos.getX(i) + radius) * 0.1, (pos.getZ(i) + radius) * 0.1);
    }
    uv.needsUpdate = true;
    geo.computeVertexNormals();
    return geo;
}
export function createStreetLampPoleGeometry(): THREE.BufferGeometry {
    const parts: THREE.BufferGeometry[] = [];
    const basePlinth = new THREE.CylinderGeometry(0.2, 0.28, 0.75, 8);
    parts.push(paintAndTransformGeometry(basePlinth, 0, 0.375, 0, '#1f2937'));
    basePlinth.dispose();
    const shaft = new THREE.CylinderGeometry(0.09, 0.15, 6.45, 8);
    parts.push(paintAndTransformGeometry(shaft, 0, 3.85, 0, '#2c3440'));
    shaft.dispose();
    const arm = new THREE.CylinderGeometry(0.06, 0.08, 1.45, 6);
    arm.rotateX(Math.PI * 0.42);
    parts.push(paintAndTransformGeometry(arm, 0, 7.02, 0.62, '#2c3440'));
    arm.dispose();
    const collar = new THREE.BoxGeometry(0.45, 0.12, 0.85);
    parts.push(paintAndTransformGeometry(collar, 0, 7.12, 1.18, '#1e293b'));
    collar.dispose();
    const merged = mergeGeometries(parts, false);
    parts.forEach((p) => p.dispose());
    return merged;
}
export function createHydrantGeometry(): THREE.BufferGeometry {
    const parts: THREE.BufferGeometry[] = [];
    const base = new THREE.CylinderGeometry(0.2, 0.23, 0.14, 8);
    parts.push(paintAndTransformGeometry(base, 0, 0.07, 0, '#991b1b'));
    base.dispose();
    const body = new THREE.CylinderGeometry(0.16, 0.17, 0.62, 8);
    parts.push(paintAndTransformGeometry(body, 0, 0.45, 0, '#dc2626'));
    body.dispose();
    const cap = new THREE.SphereGeometry(0.16, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.55);
    parts.push(paintAndTransformGeometry(cap, 0, 0.75, 0, '#e2e8f0'));
    cap.dispose();
    const nozzle = new THREE.CylinderGeometry(0.065, 0.065, 0.46, 6);
    nozzle.rotateZ(Math.PI / 2);
    parts.push(paintAndTransformGeometry(nozzle, 0, 0.56, 0, '#cbd5e1'));
    nozzle.dispose();
    const merged = mergeGeometries(parts, false);
    parts.forEach((p) => p.dispose());
    return merged;
}
export function createTrashBinGeometry(): THREE.BufferGeometry {
    const parts: THREE.BufferGeometry[] = [];
    const drum = new THREE.CylinderGeometry(0.25, 0.22, 0.78, 10);
    parts.push(paintAndTransformGeometry(drum, 0, 0.39, 0, '#1f2937'));
    drum.dispose();
    const lid = new THREE.CylinderGeometry(0.18, 0.27, 0.18, 10);
    parts.push(paintAndTransformGeometry(lid, 0, 0.87, 0, '#475569'));
    lid.dispose();
    const merged = mergeGeometries(parts, false);
    parts.forEach((p) => p.dispose());
    return merged;
}
export function createBenchGeometry(): THREE.BufferGeometry {
    const parts: THREE.BufferGeometry[] = [];
    for (const lx of [-0.72, 0.72]) {
        const leg = new THREE.BoxGeometry(0.09, 0.48, 0.52);
        parts.push(paintAndTransformGeometry(leg, lx, 0.24, 0, '#1e293b'));
        leg.dispose();
        const backPost = new THREE.BoxGeometry(0.08, 0.48, 0.08);
        backPost.rotateX(-0.18);
        parts.push(paintAndTransformGeometry(backPost, lx, 0.68, -0.24, '#1e293b'));
        backPost.dispose();
    }
    const seat = new THREE.BoxGeometry(1.72, 0.08, 0.5);
    parts.push(paintAndTransformGeometry(seat, 0, 0.48, 0.02, '#785134'));
    seat.dispose();
    const backrest = new THREE.BoxGeometry(1.72, 0.32, 0.07);
    backrest.rotateX(-0.18);
    parts.push(paintAndTransformGeometry(backrest, 0, 0.78, -0.22, '#785134'));
    backrest.dispose();
    const merged = mergeGeometries(parts, false);
    parts.forEach((p) => p.dispose());
    return merged;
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
            positions.push(cx0, y0, cz0, cx0 - perpX * w0, y0 + droopEdge0, cz0 - perpZ * w0, cx1 - perpX * w1, y1 + droopEdge1, cz1 - perpZ * w1);
            positions.push(cx0, y0, cz0, cx1 - perpX * w1, y1 + droopEdge1, cz1 - perpZ * w1, cx1, y1, cz1);
            positions.push(cx0, y0, cz0, cx1, y1, cz1, cx1 + perpX * w1, y1 + droopEdge1, cz1 + perpZ * w1);
            positions.push(cx0, y0, cz0, cx1 + perpX * w1, y1 + droopEdge1, cz1 + perpZ * w1, cx0 + perpX * w0, y0 + droopEdge0, cz0 + perpZ * w0);
            for (let k = 0; k < 12; k++)
                uvs.push(t0, k % 2);
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.computeVertexNormals();
    return geo;
}
export function createOakCanopyGeometry(): THREE.BufferGeometry {
    const clusters: [
        number,
        number,
        number,
        number,
        string,
        number,
        number
    ][] = [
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
    for (let idx = 0; idx < clusters.length; idx++) {
        const [cx, cy, cz, r, col, sx, sy] = clusters[idx];
        const g = new THREE.SphereGeometry(r, 12, 9);
        const pos = g.attributes.position;
        for (let vi = 0; vi < pos.count; vi++) {
            const vx = pos.getX(vi);
            const vy = pos.getY(vi);
            const vz = pos.getZ(vi);
            const wobble = 1 + 0.08 * Math.sin(vx * 2.1 + idx) * Math.cos(vz * 2.3 + vy * 1.4);
            pos.setXYZ(vi, vx * wobble, vy * wobble, vz * wobble);
        }
        g.scale(sx, sy, (sx + 1) * 0.5);
        g.computeVertexNormals();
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
    const branches: [
        number,
        number,
        number,
        number,
        number
    ][] = [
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
export function finalizeInstancedMesh(mesh: THREE.InstancedMesh | null, matrices: THREE.Matrix4[]) {
    if (!mesh || matrices.length === 0)
        return;
    for (let i = 0; i < matrices.length; i++) {
        mesh.setMatrixAt(i, matrices[i]);
    }
    mesh.count = matrices.length;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
}
