import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { regionHeight, type RegionPlan } from '../region/compactRegion';
import { compileSiteMetadata, distanceToSiteLot, querySiteCollision, toWorldXYZ, type AppearanceRegistry, type SiteMetadata } from '../region/siteMetadata';

const registry=JSON.parse(readFileSync('public/models/blender/compact-region/appearance-site-registry.json','utf8')) as AppearanceRegistry;
const plan=JSON.parse(readFileSync('public/models/blender/compact-region/layout.json','utf8')) as RegionPlan;
const ids=['fac-freecity-intl-airport','fac-freecity-drift-circuit'];
function load(id:string) {
  const entry=registry.sites.find(e=>e.id===id)!;
  const meta=JSON.parse(readFileSync('public'+entry.geometryMetadata,'utf8')) as SiteMetadata;
  const terrain=regionHeight(...entry.position);
  return {entry,meta,terrain,compiled:compileSiteMetadata(entry,terrain,meta)};
}
function at(d:ReturnType<typeof load>, x:number,z:number,feet=0){
  const [wx,wy,wz]=toWorldXYZ(d.compiled,[x,feet,z]);
  return querySiteCollision(d.compiled,wx,wy,wz,.42);
}

describe('authored airport and drift circuit realism candidates',()=>{
 it('uses distinct packed original GLBs within budget, with unchanged approved placements',()=>{
  for(const id of ids){
    const {entry,meta}=load(id),site=plan.sites.find(s=>s.id===id)!;
    expect(entry.position).toEqual([site.cx,site.cz]);expect(entry.lot).toEqual([site.w,site.d,site.h]);
    expect(entry.yaw).toBeCloseTo(Math.PI-site.rot,6);
    expect(entry.asset).toContain('-realism-v3.glb');
    const bytes=readFileSync('public'+entry.asset);
    expect(bytes.length).toBe(entry.bytes);
    expect(bytes.length).toBeLessThan(6*1024*1024);
    expect(bytes.toString('ascii',0,4)).toBe('glTF');
    expect(bytes.readUInt32LE(4)).toBe(2);
    expect(bytes.readUInt32LE(8)).toBe(bytes.length);
    const gltf=JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
    expect(gltf.meshes.length).toBeGreaterThan(45);
    expect(gltf.images.length).toBeGreaterThan(8);
    expect(meta.colliderBoxes.length).toBeGreaterThan(100);
    expect(createHash('sha256').update(bytes).digest('hex')).toHaveLength(64);
  }
 });
 it('keeps the airport access and terminal entry clear with solid terminal structure and walkable slab',()=>{
   const d=load(ids[0]);
   expect(distanceToSiteLot(d.entry,...d.entry.entryWorldXZ)).toBeLessThan(.01);
   for(const [x,z] of [[0,379],[0,300],[0,240],[45,232],[89,217],[89,180],[89,146],[89,130],[89,110],[89,45],[89,0]]){
     expect(at(d,x,z).blocked,'airport local entry path '+[x,z]).toBe(false);
   }
   expect(at(d,89,130).floorY).toBeCloseTo(d.terrain+.435,3);
   expect(at(d,300,0).insideLot).toBe(false);
   expect(at(d,40,0).blocked).toBe(true);
   expect(at(d,101,120).blocked).toBe(true);
   expect(at(d,0,116).blocked).toBe(true);
 });
 it('preserves an entirely open closed track centerline and grounded pit entrance',()=>{
   const d=load(ids[1]);
   const track=JSON.parse(readFileSync('blender-assets/compact-special-realism/'+ids[1]+'/race-line.json','utf8'));
   expect(track.closed).toBe(true);
   const pts=track.localGLBYUpXZ as [number,number][];
   expect(pts.length).toBeGreaterThanOrEqual(180);
   let len=0;
   for(let i=0;i<pts.length;i++){
      const [x,z]=pts[i],p=pts[(i+1)%pts.length];len+=Math.hypot(p[0]-x,p[1]-z);
      expect(at(d,x,z).blocked,'track center at '+[i,x,z]).toBe(false);
   }
   expect(len).toBeGreaterThan(500);expect(len).toBeLessThan(850);
   expect(at(d,0,139).blocked).toBe(false);
   expect(at(d,-18,80).blocked).toBe(false);
   expect(at(d,-18,71).blocked).toBe(false);
   expect(at(d,-18,64).blocked).toBe(true);
   const tire=d.meta.colliderBoxes.find(c=>c.role==='Tire barrier')!;
   expect(at(d,tire.center[0],tire.center[2]).blocked).toBe(true);
 });
});
