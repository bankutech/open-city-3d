import { useMemo, useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { expressStateAt } from '../freecity/expressRuntime';
const colors={
  shell: '#d6ddd9', roof:'#606f75', skirt:'#202d36', gold:'#c59242', interior:'#ded8c9',
  frame:'#30373a', seat:'#466267', cushion:'#728e8b', light:'#efe8cf', glass:'#b9d2d9',
};
type Category=keyof typeof colors;
export function ExpressCoach({cabin=true}:{cabin?:boolean}) {
  const doors=useRef<(THREE.Group|null)[]>([]);
  const surfaces=useMemo(()=>{
    const lists=new Map<Category,THREE.BufferGeometry[]>();
    const add=(m:Category,x:number,y:number,z:number,w:number,h:number,d:number)=>{
      const g=new THREE.BoxGeometry(w,h,d).translate(x,y,z);
      const ls=lists.get(m)??[];ls.push(g);lists.set(m,ls);
    };
    add('skirt',0,-1.45,0,22,.43,2.94);
    add('interior',0,-1.15,0,21.75,.16,2.9);
    add('roof',0,1.54,0,22,.3,3.04);
    add('interior',0,1.34,0,21.8,.12,2.8);
    for(const side of [-1,1]){
      const z=side*1.48;
      for(const [a,b] of [[-11,-1.05],[1.05,11]]){
        const x=(a+b)/2,w=b-a;
        add('shell',x,-.64,z,w,1.12,.11);
        add('shell',x,1.23,z,w,.48,.11);
        add('gold',x,-.18,z,w,.15,.12);
        for(let p=a+.14;p<b;p+=2.03) add('frame',p,.51,z,.15,1.37,.13);
        add('glass',x,.55,z,w,1.12,.032);
      }
      add('frame',0,1.26,z,2.05,.43,.12);
      for(const x of [-9.4,9.4]) add('shell',x,.56,z,.34,1.35,.12);
      if(cabin){
        add('interior',0,1.2,side*1.18,20,.12,.35);
        for(let x=-8.5;x<=8.5;x+=2.4){
          if(Math.abs(x)<2.0)continue;
          add('seat',x,-.55,side*.82,1.05,.36,.86);
          add('cushion',x,-.29,side*.82,1.06,.19,.9);
          add('seat',x-.46,.15,side*.82,.20,.9,.92);
          add('frame',x,-.88,side*.82,.12,.42,.4);
        }
      }
    }
    for(const x of [-10.97,10.97]){
      add('shell',x,.12,0,.12,2.5,2.87);
      add('frame',x,.34,0,.15,1.95,1.02);
      add('glass',x,.72,0,.16,.65,.72);
      add('roof',x,-1.48,0,.35,.25,.55);
    }
    for(const x of [-7.5,7.5]){
      add('skirt',x,-1.45,0,3.2,.52,2.44);
      for(const dx of [-.9,.9]) for(const z of [-1.05,1.05]){
        const g=new THREE.CylinderGeometry(.42,.42,.22,12).rotateX(Math.PI/2).translate(x+dx,-1.53,z);
        const ls=lists.get('frame')??[];ls.push(g);lists.set('frame',ls);
      }
    }
    if(cabin) { add('light',0,1.235,0,20.4,.065,.10); add('interior',0,-1.05,0,21.6,.025,.7); }
    return [...lists.entries()].map(([m,geos])=>{const g=mergeGeometries(geos);geos.forEach(x=>x.dispose());return {m,g};});
  },[cabin]);
  useEffect(()=>()=>surfaces.forEach(s=>s.g.dispose()),[surfaces]);
  useFrame((state,dt)=>{
    const open=expressStateAt(state.clock.elapsedTime).doorsOpen;
    for(let i=0;i<4;i++){const g=doors.current[i];if(g)g.position.x=THREE.MathUtils.damp(g.position.x,(i%2===0?-1:1)*(open?1.48:.52),8,dt);}
  });
  return <group>
    {surfaces.map(({m,g})=><mesh key={m} geometry={g} castShadow={m!=='glass'} receiveShadow={m!=='glass'}><meshStandardMaterial color={colors[m]} metalness={m==='shell'?.35:m==='frame'?.45:0} roughness={m==='glass'?.15:.62} transparent={m==='glass'} opacity={m==='glass'?.21:1} depthWrite={m!=='glass'} emissive={m==='light'?'#f1d8af':'#000'} emissiveIntensity={m==='light'?.7:0}/></mesh>)}
    {[-1,1].flatMap((side,k)=>[-1,1].map((leaf,i)=><group key={k*2+i} ref={el=>{doors.current[k*2+i]=el}} position={[leaf*.52,0,side*1.49]}>
      <mesh position={[0,-.66,0]}><boxGeometry args={[1.01,1.06,.1]}/><meshStandardMaterial color={colors.shell} metalness={.4} roughness={.5}/></mesh>
      <mesh position={[0,.95,0]}><boxGeometry args={[1.01,.56,.1]}/><meshStandardMaterial color={colors.shell} roughness={.5}/></mesh>
      <mesh position={[0,.28,0]}><boxGeometry args={[.93,.85,.04]}/><meshStandardMaterial color={colors.glass} transparent opacity={.28} depthWrite={false}/></mesh>
    </group>))}
  </group>;
}

