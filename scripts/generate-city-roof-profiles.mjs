import fs from 'node:fs';
import {Matrix4,Vector3,Quaternion} from 'three';
const N=40;
const manifest=JSON.parse(fs.readFileSync('public/models/blender/manifest.json','utf8'));
const profiles={},errors=[];
const component={5120:[1,'readInt8'],5121:[1,'readUInt8'],5122:[2,'readInt16LE'],5123:[2,'readUInt16LE'],5125:[4,'readUInt32LE'],5126:[4,'readFloatLE']};
const size={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
function rle(grid){const bytes=[];for(let i=0;i<grid.length;){let n=1;while(i+n<grid.length&&grid[i+n]===grid[i]&&n<255)n++;bytes.push(n,grid[i]);i+=n}return Buffer.from(bytes).toString('base64')}
function readModel(e){
 const b=fs.readFileSync('public'+e.url), jl=b.readUInt32LE(12),j=JSON.parse(b.subarray(20,20+jl)),bin=20+jl+8;
 if(b.toString('ascii',0,4)!=='glTF'||b.readUInt32LE(8)!==b.length)throw Error('invalid header');
 const ac=(index)=>{
   const a=j.accessors[index],v=j.bufferViews[a.bufferView], [step,read]=component[a.componentType]??[],n=size[a.type];
   if(!v||!step||!n||a.sparse||v.extensions?.EXT_meshopt_compression)throw Error('unsupported accessor');
   const offset=bin+(v.byteOffset??0)+(a.byteOffset??0),stride=v.byteStride??step*n;
   return {count:a.count,n,get:(i,k=0)=>b[read](offset+i*stride+k*step)}
 };
 const items=[],min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity];
 const visit=(idx,parent)=>{
   const node=j.nodes[idx],local=node.matrix?new Matrix4().fromArray(node.matrix):new Matrix4().compose(new Vector3(...(node.translation??[0,0,0])),new Quaternion(...(node.rotation??[0,0,0,1])),new Vector3(...(node.scale??[1,1,1])));
   const world=new Matrix4().multiplyMatrices(parent,local);
   if(node.mesh!==undefined)for(const p of j.meshes[node.mesh].primitives){
     if(p.mode!==undefined&&p.mode!==4)continue;
     const a=ac(p.attributes.POSITION),vert=new Float32Array(a.count*3);
     const v=new Vector3();
     for(let i=0;i<a.count;i++){v.set(a.get(i,0),a.get(i,1),a.get(i,2)).applyMatrix4(world);vert.set([v.x,v.y,v.z],i*3);for(let q=0;q<3;q++){min[q]=Math.min(min[q],vert[i*3+q]);max[q]=Math.max(max[q],vert[i*3+q]);}}
     const ia=p.indices!==undefined?ac(p.indices):null;items.push({vert,ia,alpha:j.materials?.[p.material]?.alphaMode==='BLEND'});
   }
   for(const c of node.children??[])visit(c,world);
 };
 for(const idx of j.scenes[j.scene??0].nodes??[])visit(idx,new Matrix4());
 const sx=max[0]-min[0],sy=max[1]-min[1],sz=max[2]-min[2];
 if(!Number.isFinite(sx)||sx<.01||sz<.01||sy<.01)throw Error('invalid bounds');
 const grid=new Uint8Array(N*N),height=new Float32Array(N*N).fill(-Infinity);
 const low=min[1]+Math.min(.7,sy*.12);
 for(const {vert,ia,alpha} of items){
   if(alpha)continue; // transparent glazing is not a roof
   const count=ia?.count??vert.length/3;
   for(let k=0;k+2<count;k+=3){
     const i=(ia?ia.get(k):k)*3,ii=(ia?ia.get(k+1):k+1)*3,iii=(ia?ia.get(k+2):k+2)*3;
     const ax=(vert[i]-min[0])/sx*N,ay=(vert[i+2]-min[2])/sz*N,bx=(vert[ii]-min[0])/sx*N,by=(vert[ii+2]-min[2])/sz*N,cx=(vert[iii]-min[0])/sx*N,cy=(vert[iii+2]-min[2])/sz*N;
     const den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
     if(Math.abs(den)<0.000005||Math.max(vert[i+1],vert[ii+1],vert[iii+1])<=low)continue;
     const x0=Math.max(0,Math.floor(Math.min(ax,bx,cx))),x1=Math.min(N-1,Math.floor(Math.max(ax,bx,cx))),y0=Math.max(0,Math.floor(Math.min(ay,by,cy))),y1=Math.min(N-1,Math.floor(Math.max(ay,by,cy)));
     for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
       const px=x+.5,py=y+.5,u=((by-cy)*(px-cx)+(cx-bx)*(py-cy))/den,v=((cy-ay)*(px-cx)+(ax-cx)*(py-cy))/den,w=1-u-v;
       if(u<-.0001||v<-.0001||w<-.0001)continue;
       const h=u*vert[i+1]+v*vert[ii+1]+w*vert[iii+1],idx=y*N+x;
       if(h>low&&h>height[idx]){height[idx]=h;grid[idx]=Math.max(1,Math.min(255,Math.round((h-min[1])/sy*254)+1))}
     }
   }
 }
 return {bounds:[min[0],min[2],max[0],max[2]].map(n=>Number(n.toFixed(3))),height:Number(sy.toFixed(3)),n:N,rle:rle(grid),covered:grid.filter(x=>x>0).length};
}
for(const e of manifest.entries.filter(x=>x.kind==='location')){
 try{profiles[e.id]=readModel(e)}catch(err){errors.push({id:e.id,error:String(err)})}
}
const result={version:1,source:'Actual GLB triangle projections, opaque top surfaces above ground-level threshold; simplified 40x40 map symbols, not new world geometry.',profiles,errors};
fs.writeFileSync('src/navigation/cityRoofProfiles.json',JSON.stringify(result));
console.log(JSON.stringify({profiles:Object.keys(profiles).length,errors,bytes:fs.statSync('src/navigation/cityRoofProfiles.json').size,samples:['open-university','soundstage','city-grocery'].map(id=>({id,coverage:profiles[id]?.covered,bounds:profiles[id]?.bounds}))},null,2));
if(errors.length)process.exitCode=1;
