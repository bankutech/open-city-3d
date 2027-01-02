import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { buildRegionCollision, buildRegionService, GRADED_SITE_LOTS, regionHeight, regionTrainAt, solidSite, validateRegion, type RegionPlan } from '../region/compactRegion';
const plan=JSON.parse(readFileSync('public/models/blender/compact-region/layout.json','utf8')) as RegionPlan;
describe('approved compact region',()=>{
 it('retains the exact 650 site ids and two finite rail services',()=>{const [a,b]=validateRegion(plan);expect(plan.counts).toEqual({freecity:300,harbor:200,hillcrest:150});expect(a.stops).toHaveLength(8);expect(b.stops).toHaveLength(3);});
 it('stops physically at each terminal, reverses, and never moves outside reserved route',()=>{
 for(const id of ['T1','T2'] as const){const s=buildRegionService(plan,id);for(const p of s.phases){const a=regionTrainAt(s,p.start),b=regionTrainAt(s,p.end-1e-5);expect(a.arc).toBeGreaterThanOrEqual(0);expect(b.arc).toBeLessThanOrEqual(s.length+1e-5);if(p.dwell){expect(a.doorsOpen).toBe(true);expect(a.speed).toBe(0);}else expect(b.doorsOpen).toBe(false);}
 expect(s.phases.some(p=>p.endS>p.startS)).toBe(true);expect(s.phases.some(p=>p.endS<p.startS)).toBe(true);}
 });
 it('rejects the sea, outside bounds and solid buildings but permits accessible road sections',()=>{
 const canWalk=buildRegionCollision(plan);expect(canWalk(9999,9999)).toBe(false);
 const solid=plan.sites.filter(solidSite);expect(solid.slice(0,40).every(p=>!canWalk(p.cx,p.cz))).toBe(true);
 expect(plan.roads.some(r=>r.pts.some(([x,z])=>canWalk(x,z)))).toBe(true);
 });
 it('grades only the two approved special-site lots, keeping walking and ground level aligned',()=>{
  for(const graded of GRADED_SITE_LOTS){
   const original=plan.sites.find(p=>p.id===graded.id)!;
   expect([graded.cx,graded.cz,graded.w,graded.d,graded.rot]).toEqual([original.cx,original.cz,original.w,original.d,original.rot]);
   const base=regionHeight(graded.cx,graded.cz),c=Math.cos(graded.rot),t=Math.sin(graded.rot);
   for(const x of [-graded.w/2,0,graded.w/2])for(const z of [-graded.d/2,0,graded.d/2]){
    expect(regionHeight(graded.cx+x*c-z*t,graded.cz+x*t+z*c)).toBeCloseTo(base,5);
   }
  }
 });
 it('has two distinct hill crests with lower terrain between',()=>{expect(regionHeight(-775,-930)).toBeGreaterThan(regionHeight(-100,-850)+10);expect(regionHeight(415,-930)).toBeGreaterThan(regionHeight(-100,-850)+10);});
});
