import { BLOCK_COORDS } from '../config/cityLayout';
import { ALL_CITY_PLACES } from '../config/cityPlaces';
import { getCityBlueprint } from './cityData';
import type {ParkPoint} from './parkPlan';

export type Alley={id:string;points:ParkPoint[];width:number};
let cached:Alley[]|undefined;

export function getNeighborhoodAlleys():Alley[]{
    if(cached)return cached;
    const bp=getCityBlueprint();
    const walls=[
        ...ALL_CITY_PLACES.filter(p=>p.solidCollider).map(p=>({x:p.position[0],z:p.position[2],w:p.size[0],d:p.size[2]})),
        ...bp.buildings,
    ];
    const props=bp.props.filter(p=>['oak','palm','crane','container','billboard','gas-station'].includes(p.kind));
    const routes:Alley[]=[];
    for(const bx of BLOCK_COORDS)for(const bz of BLOCK_COORDS){
        if(bz>420||bp.parkBlocks.some(p=>p.x===bx&&p.z===bz)||
            ALL_CITY_PLACES.some(p=>p.source==='landmark'&&p.position[0]===bx&&p.position[2]===bz))continue;
        const nearby=walls.filter(p=>Math.abs(p.x-bx)<100&&Math.abs(p.z-bz)<100);
        const nearProps=props.filter(p=>Math.abs(p.x-bx)<55&&Math.abs(p.z-bz)<55);
        if(nearby.length<2)continue;
        const variant=Math.abs((bx/120)*7+(bz/120)*13)%4;
        const axes=variant%2===0?['x','z']:['z','x'];
        let count=0;
        for(const axis of axes){
            if(count>=1+(variant===3?1:0))break;
            for(const bend of [2.7,-2.7,1.5,-1.5,0]){
                const pts:ParkPoint[]=Array.from({length:65},(_,i)=>{
                    const t=i/64,along=-49+98*t,side=bend*Math.sin(t*Math.PI*2);
                    return axis==='x'?[bx+along,bz+side]:[bx+side,bz+along]
                });
                const width=2.7,pad=width/2+.5;
                const clear=pts.every(([x,z])=>nearby.every(p=>Math.abs(x-p.x)>p.w/2+pad||Math.abs(z-p.z)>p.d/2+pad)
                    && nearProps.every(p=>Math.hypot(x-p.x,z-p.z)>pad+1.0));
                if(!clear)continue;
                routes.push({id:`alley-${bx}-${bz}-${axis}`,points:pts,width});count++;break;
            }
        }
    }
    cached=routes;return routes;
}
