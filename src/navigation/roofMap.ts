import { ALL_CITY_PLACES } from '../config/cityPlaces';
import fitJson from '../world/blenderFitOverrides.json';
import roofRaw from './cityRoofProfiles.json?raw';

export type RoofProfile = {bounds: number[]; height:number; n:number; rle:string; covered:number};
const profiles=(JSON.parse(roofRaw) as {profiles:Record<string,RoofProfile>}).profiles;
const fits=fitJson as Record<string,{sx:number;sy:number;sz:number;rotOffset:number}>;
const places=new Map(ALL_CITY_PLACES.map(place=>[place.id,place]));
const gridCache=new Map<string,Uint8Array>();

export function decodeRoof(profile:RoofProfile): Uint8Array {
    const bytes=atob(profile.rle),grid=new Uint8Array(profile.n*profile.n);
    let offset=0;
    for(let i=0;i<bytes.length;i+=2){
        const count=bytes.charCodeAt(i),val=bytes.charCodeAt(i+1);
        if(count<1||offset+count>grid.length)throw new Error('Invalid roof profile run');
        grid.fill(val,offset,offset+count);offset+=count;
    }
    if(offset!==grid.length)throw new Error('Incomplete roof profile');
    return grid;
}

type RoofColor = readonly [number,number,number];
function palette(id:string):RoofColor {
    const kind=places.get(id)?.subType??'';
    if(/hospital|clinic|school|university|library|bank|municipal|police|research/.test(kind))return [166,164,150];
    if(/residential|apartment|villa|hostel|house|hotel|restaurant|cafe|bakery/.test(kind))return [166,139,116];
    if(/warehouse|industrial|logistics|factory|depot|station|market|terminal|supermarket/.test(kind))return [127,138,141];
    return [151,157,155];
}
function getGrid(id:string, p:RoofProfile){
    let g=gridCache.get(id);
    if(!g){g=decodeRoof(p);gridCache.set(id,g);}
    return g;
}

export function drawActualRoof(ctx:CanvasRenderingContext2D,id:string,project:(x:number,z:number)=>[number,number],scale:number):boolean {
    const p=profiles[id],f=fits[id],place=places.get(id);
    if(!p||!f||!place||p.covered<2)return false;
    const grid=getGrid(id,p),n=p.n;
    const [minX,minZ,maxX,maxZ]=p.bounds;
    const x0=minX*f.sx*scale,z0=minZ*f.sz*scale,dx=(maxX-minX)*f.sx*scale/n,dz=(maxZ-minZ)*f.sz*scale/n;
    const [cx,cy]=project(place.position[0],place.position[2]);
    const yaw=Math.atan2(place.entrance[0]-place.position[0],place.entrance[1]-place.position[2])+f.rotOffset;
    const color=palette(id);
    const shadow=Math.min(11,Math.max(1,place.size[1]*scale*.17));
    // The silhouette comes from the actual GLB triangles, not the lot bounding square.
    const paint=(shadowPass:boolean)=>{
        ctx.save();
        ctx.translate(cx+(shadowPass?shadow*.82:0),cy+(shadowPass?shadow:0));
        // Three.js positive yaw maps local X toward negative world Z.
        ctx.rotate(-yaw);
        for(let y=0;y<n;y++){
            for(let x=0;x<n;){
                const h=grid[y*n+x];
                if(!h){x++;continue;}
                const band=Math.round(h/24);
                let end=x+1;
                while(end<n&&grid[y*n+end]>0&&(shadowPass||Math.round(grid[y*n+end]/24)===band))end++;
                const light=0.83+band*.021;
                ctx.fillStyle=shadowPass?'rgba(24,31,30,.24)':`rgb(${color.map(v=>Math.min(242,Math.round(v*light))).join(',')})`;
                ctx.fillRect(x0+x*dx,z0+y*dz,(end-x)*dx+.12,dz+.12);
                x=end;
            }
        }
        ctx.restore();
    };
    paint(true);paint(false);
    return true;
}

export const roofProfileCount=Object.keys(profiles).length;

