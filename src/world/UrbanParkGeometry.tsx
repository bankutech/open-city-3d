import {getNeighborhoodAlleys} from './neighborhoodAlleys';
import {useEffect,useMemo} from 'react';
import * as THREE from 'three';
import { SIDEWALK_HEIGHT } from '../config/cityLayout';
import { parkOutline,parkPaths, type ParkPoint } from './parkPlan';

function lawnGeometry(points:ParkPoint[]){
    const shape=new THREE.Shape();
    for(const [i,p] of points.entries())i===0?shape.moveTo(p[0],-p[1]):shape.lineTo(p[0],-p[1]);
    shape.closePath();
    const geo=new THREE.ShapeGeometry(shape);
    geo.rotateX(-Math.PI/2);
    const uv=geo.getAttribute('uv'),position=geo.getAttribute('position');
    for(let i=0;i<uv.count;i++)uv.setXY(i,(position.getX(i)+43)/86,(position.getZ(i)+43)/86);
    return geo;
}

function pathGeometry(route:ParkPoint[],width=3.1){
    const p:number[]=[],uv:number[]=[],indices:number[]=[];
    for(let i=0;i<route.length;i++){
        const a=route[Math.max(0,i-1)],b=route[Math.min(route.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1;
        for(const side of [-1,1]){
            p.push(route[i][0]-dz/len*width*.5*side,0,route[i][1]+dx/len*width*.5*side);
            uv.push(side<0?0:1,i/5);
        }
        if(i>0){const j=i*2;indices.push(j-2,j,j-1,j-1,j,j+1);}
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);geo.computeVertexNormals();return geo;
}

export function UrbanParkGeometry({x,z,grass,normal}:{x:number;z:number;grass:THREE.Texture;normal:THREE.Texture}){
    const lawn=useMemo(()=>lawnGeometry(parkOutline(x,z)),[x,z]);
    const routes=useMemo(()=>parkPaths(x,z).map(r=>pathGeometry(r)),[x,z]);
    useEffect(()=>()=>{lawn.dispose();routes.forEach(g=>g.dispose());},[lawn,routes]);
    return <group position={[x,SIDEWALK_HEIGHT+.051,z]}>
        <mesh geometry={lawn} receiveShadow>
            <meshStandardMaterial color="#8eae79" map={grass} normalMap={normal} normalScale={new THREE.Vector2(.35,.35)} roughness={.96} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2}/>
        </mesh>
        {routes.map((geometry,i)=><mesh key={i} geometry={geometry} position={[0,.023,0]} receiveShadow><meshStandardMaterial color="#bab099" roughness={.93} side={THREE.DoubleSide} polygonOffset polygonOffsetFactor={-3} polygonOffsetUnits={-3}/></mesh>)}
    </group>;
}

export function NeighborhoodAlleys(){
    const geometries=useMemo(()=>getNeighborhoodAlleys().map(a=>({id:a.id,geo:pathGeometry(a.points,a.width)})),[]);
    useEffect(()=>()=>geometries.forEach(a=>a.geo.dispose()),[geometries]);
    return <group position={[0,SIDEWALK_HEIGHT+.025,0]}>
        {geometries.map(a=><mesh key={a.id} geometry={a.geo} receiveShadow><meshStandardMaterial color="#a59c88" roughness={.93} side={THREE.DoubleSide} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2}/></mesh>)}
    </group>;
}
