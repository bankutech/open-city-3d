import {describe,it,expect,vi} from 'vitest';
import * as THREE from 'three';
import {pbrTexture,floorPbr,wallPbr} from '../interiors/pbrSurfaces';

describe('interior physically based materials',()=>{
 it('caches identical scales without sharing room-repeat transforms',()=>{
  const spy=vi.spyOn(THREE.TextureLoader.prototype,'load').mockImplementation(()=>new THREE.Texture());
  try{
    const a=pbrTexture('wood_floor_diffuse',[2,3],true);
    const b=pbrTexture('wood_floor_diffuse',[4,5],true);
    expect(pbrTexture('wood_floor_diffuse',[2,3],true)).toBe(a);
    expect(a).not.toBe(b);expect(a.repeat.toArray()).toEqual([2,3]);expect(b.repeat.toArray()).toEqual([4,5]);
    expect(a.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(floorPbr('concrete',[3,3]).normalMap?.colorSpace).toBe(THREE.NoColorSpace);
    expect(wallPbr().normalScale.toArray()).toEqual([.1,.1]);
    expect(spy).toHaveBeenCalled();
  }finally{spy.mockRestore();}
 });
});
