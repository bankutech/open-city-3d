import * as THREE from 'three';
import type { FloorKind } from './surfaces';

const ROOT='/models/blender/interior-surfaces/';
const cache=new Map<string,THREE.Texture>();
const loader=new THREE.TextureLoader();

export function pbrTexture(name:string,repeat:readonly [number,number],color=false):THREE.Texture {
    const r: [number,number]=repeat.map(v=>Math.max(.25,Math.round(v*4)/4)) as [number,number];
    const key=name+':'+r.join(',')+':'+color;
    const old=cache.get(key);if(old)return old;
    const t=loader.load(ROOT+name+'.jpg');
    t.wrapS=t.wrapT=THREE.RepeatWrapping;
    t.repeat.set(...r);t.anisotropy=4;
    t.colorSpace=color?THREE.SRGBColorSpace:THREE.NoColorSpace;
    cache.set(key,t);return t;
}

export function floorPbr(kind:FloorKind,repeat:[number,number]){
    const wood=kind==='oak'||kind==='walnut';
    if(wood||kind==='concrete'){
        const src=wood?'wood_floor':'brushed_concrete';
        return {map:pbrTexture(src+'_diffuse',repeat,true),normalMap:pbrTexture(src+'_nor_gl',repeat),roughnessMap:pbrTexture(src+'_rough',repeat),
            normalScale:new THREE.Vector2(wood ? .32 : .38,wood ? .32 : .38),color:kind==='walnut'?'#a79179':'#ffffff',roughness:wood ? .72 : .92};
    }
    if(kind==='carpet')return {normalMap:pbrTexture('fabric_pattern_05_nor_gl',repeat),roughnessMap:pbrTexture('fabric_pattern_05_rough',repeat),normalScale:new THREE.Vector2(.18,.18)};
    return {};
}

export function wallPbr(){
    return {normalMap:pbrTexture('painted_plaster_wall_nor_gl',[2,2]),roughnessMap:pbrTexture('painted_plaster_wall_rough',[2,2]),normalScale:new THREE.Vector2(.10,.10)};
}

export function upholsteryPbr(){
    return {normalMap:pbrTexture('fabric_pattern_05_nor_gl',[2,2]),roughnessMap:pbrTexture('fabric_pattern_05_rough',[2,2]),normalScale:new THREE.Vector2(.16,.16)};
}
