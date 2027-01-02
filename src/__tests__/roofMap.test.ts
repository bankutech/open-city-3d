import { describe,expect,it } from 'vitest';
import { decodeRoof,roofProfileCount,type RoofProfile } from '../navigation/roofMap';
import raw from '../navigation/cityRoofProfiles.json?raw';
const data=JSON.parse(raw) as {errors:unknown[];profiles:Record<string,RoofProfile>};

describe('real city cartography',()=>{
    it('has a projected profile for every registered location without parse failures',()=>{
        expect(roofProfileCount).toBe(300);
        expect(data.errors).toEqual([]);
        for(const p of Object.values(data.profiles)){
            const profile=p as RoofProfile;
            const grid=decodeRoof(profile);
            expect(grid.length).toBe(profile.n*profile.n);
            expect(grid.filter(v=>v>0).length).toBe(profile.covered);
            expect(profile.bounds[2]).toBeGreaterThan(profile.bounds[0]);
            expect(profile.bounds[3]).toBeGreaterThan(profile.bounds[1]);
        }
    });
    it('preserves different architectural roof shapes and an open university courtyard',()=>{
        const u=data.profiles['open-university'];
        const g=data.profiles['city-grocery'];
        const s=data.profiles.soundstage;
        expect(u.covered).toBeLessThan(u.n*u.n*.90);
        expect(new Set([u.rle,g.rle,s.rle]).size).toBe(3);
    });
    it('rejects malformed runs instead of drawing a fake footprint',()=>{
        expect(()=>decodeRoof({n:2,rle:btoa(String.fromCharCode(5,1)),covered:4,height:1,bounds:[0,0,1,1]})).toThrow();
    });
});

