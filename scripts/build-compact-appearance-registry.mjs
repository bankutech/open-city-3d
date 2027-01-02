import fs from 'node:fs';
import path from 'node:path';

const root = 'public/models/blender/compact-region';
const source = 'blender-assets/compact-realism-foundation/records';
const baseSource = 'blender-assets/compact-base/records';
const base = JSON.parse(fs.readFileSync(`${root}/base-site-registry.json`, 'utf8'));
const verified = JSON.parse(fs.readFileSync('docs/freecity/compact-masterplan/APPEARANCE_FOUNDATION_VALIDATION.json', 'utf8'));
if (base.count !== 650 || verified.appearanceFoundationValidated !== 650 || verified.errors.length || verified.missing) {
  throw new Error('Complete and validate all 650 appearance exports before publishing registry');
}

const checks = new Map(verified.valid.map(site => [site.id, site]));
const finiteVec = (vector) => Array.isArray(vector) && vector.length === 3 && vector.every(Number.isFinite);
const validBox = (box) => typeof box.role === 'string' && finiteVec(box.center) && finiteVec(box.size) && box.size.every(n => n > 0);
const assets = [];
const metadata = [];
for (const site of base.sites) {
  const review = checks.get(site.id);
  const record = JSON.parse(fs.readFileSync(path.join(source, `${site.id}.json`), 'utf8'));
  const original = JSON.parse(fs.readFileSync(path.join(baseSource, `${site.id}.json`), 'utf8'));
  if (!review || record.id !== site.id || original.id !== site.id || record.asset !== review.asset || record.city !== site.city) {
    throw new Error(`Asset identity mismatch: ${site.id}`);
  }
  const boxes = [...original.colliderBoxes, ...record.extraCollisionBoxes];
  if (!boxes.every(validBox) || !record.interiorLightingAnchors.every(finiteVec)) throw new Error(`Invalid local geometry metadata: ${site.id}`);
  const file = `${site.id}.json`;
  metadata.push({ file, data: { id: site.id, units: 'meters', coordinates: 'GLB local Y-up XYZ, apply registered placement yaw and translation', collisionStatus: 'candidate geometry only; physical gameplay verification pending', colliderBoxes: boxes, interiorLightingAnchors: record.interiorLightingAnchors } });
  assets.push({ id: site.id, city: site.city, name: site.name, position: site.position, yaw: site.yaw, lot: site.lot, entryLocal: site.entryLocal, entryWorldXZ: site.entryWorldXZ, asset: record.asset, bytes: record.bytes, triangles: record.triangles, materialCount: record.texturedMaterials.length, editableBatch: record.editableBatch, editableCollection: record.editableCollection, geometryMetadata: `/models/blender/compact-region/appearance-metadata/${file}`, visualReview: 'pending individual review', collisionStatus: 'pending playable verification' });
}
if (new Set(assets.map(a => a.id)).size !== 650) throw new Error('Duplicate site identity');
fs.mkdirSync(`${root}/appearance-metadata`, { recursive: true });
for (const { file, data } of metadata) fs.writeFileSync(`${root}/appearance-metadata/${file}`, JSON.stringify(data));
const bytes = assets.reduce((sum, a) => sum + a.bytes, 0);
fs.writeFileSync(`${root}/appearance-site-registry.json`, JSON.stringify({ mode: 'validated appearance foundations, not completed real-world realism or playable collision certification', count: assets.length, assetBytes: bytes, loading: 'load individual assets/metadata on demand; do not preload the entire region', sites: assets }, null, 2));
console.log({ count: assets.length, assetBytes: bytes, metadataFiles: metadata.length });
