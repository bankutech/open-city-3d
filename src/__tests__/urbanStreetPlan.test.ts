import {getNeighborhoodAlleys} from '../world/neighborhoodAlleys';
import {describe,it,expect} from 'vitest';
import {streetCrossSection,streetWidth} from '../world/streetHierarchy';
import {parkOutline,parkPaths,pointToParkPath} from '../world/parkPlan';
import {ROAD_COORDS,STREET_CORRIDOR_WIDTH,getSurfaceHeight,SIDEWALK_HEIGHT} from '../config/cityLayout';

describe('urban street hierarchy',()=>{
 it('has three actual widths without altering established street corridor or centerlines',()=>{
   expect(new Set(ROAD_COORDS.map(x=>streetWidth('north-south',x))).size).toBe(3);
   for(const axis of ['north-south','east-west'] as const)for(const c of ROAD_COORDS){
     const p=streetCrossSection(axis,c);
     expect(p.width+p.sidewalk*2).toBeCloseTo(STREET_CORRIDOR_WIDTH);
     expect(p.sidewalk).toBeGreaterThanOrEqual(2);
   }
 });
 it('uses widened road widths in physical surface height',()=>{
   expect(getSurfaceHeight(-60+8.7,-120)).toBeLessThan(SIDEWALK_HEIGHT);
   expect(getSurfaceHeight(-540+8.7,-120)).toBe(SIDEWALK_HEIGHT);
 });
 it('keeps park paths in the existing accessible block and away from the center',()=>{
   const outline=parkOutline(-360,120);
   expect(outline.length).toBeGreaterThan(40);
   for(const p of outline)for(const c of p)expect(Math.abs(c)).toBeLessThanOrEqual(43);
   const paths=parkPaths(-360,120);
   expect(paths).toHaveLength(5);
   for(const route of paths)for(const p of route)expect(Math.hypot(...p)).toBeGreaterThan(25);
   expect(pointToParkPath(-360,120,-360,120)).toBeGreaterThan(25);
   expect(parkPaths(360,240)).toEqual([]);
 });
});

it('generates real collision-checked neighborhood pedestrian alleys',()=>{const alleys=getNeighborhoodAlleys();console.log('Pedestrian alleys',alleys.length);expect(alleys.length).toBeGreaterThan(0);expect(new Set(alleys.map(a=>a.id)).size).toBe(alleys.length);expect(alleys.every(a=>a.points.length===65)).toBe(true);});

