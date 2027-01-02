export type ParkPoint = readonly [number,number];

const curved=(from:ParkPoint,c1:ParkPoint,c2:ParkPoint,to:ParkPoint,steps=20):ParkPoint[] =>
    Array.from({length:steps+1},(_,i)=>{
        const t=i/steps,u=1-t;
        return [
            u*u*u*from[0]+3*u*u*t*c1[0]+3*u*t*t*c2[0]+t*t*t*to[0],
            u*u*u*from[1]+3*u*u*t*c1[1]+3*u*t*t*c2[1]+t*t*t*to[1],
        ];
    });

export function isSportsPark(x:number,z:number){
    return x===360&&z===240;
}

// Gentle rounded irregular lawns fitted within the existing pedestrian block.
// No street network or registered place was moved.
export function parkOutline(x:number,z:number):ParkPoint[] {
    if(isSportsPark(x,z))return [[-43,-43],[43,-43],[43,43],[-43,43]];
    const phase=(x+2*z)*.019;
    return Array.from({length:72},(_,i)=>{
        const a=i/72*Math.PI*2,ca=Math.cos(a),sa=Math.sin(a);
        const rx=39.5+2.0*Math.sin(a*3+phase),rz=39.5+1.9*Math.cos(a*2+phase);
        return [Math.sign(ca)*Math.pow(Math.abs(ca),.64)*rx,Math.sign(sa)*Math.pow(Math.abs(sa),.64)*rz];
    });
}

export function parkPaths(x:number,z:number):ParkPoint[][] {
    if(isSportsPark(x,z))return [];
    // Meandering loop and clearly accessible entrances; central fountain/pond remains untouched.
    const phase=(x-z)*.015;
    const loop:ParkPoint[]=Array.from({length:65},(_,i)=>{
        const a=i/64*Math.PI*2,r=32.5+2*Math.sin(a*3+phase);
        return [Math.cos(a)*r,Math.sin(a)*r*.92];
    });
    return [loop,
        curved([-43,-7],[-37,-7],[-37,1],[-32,2]),
        curved([43,8],[39,8],[36,-1],[32,0]),
        curved([-5,-43],[-5,-37],[2,-35],[0,-30]),
        curved([7,43],[7,37],[-3,35],[0,30]),
    ];
}

export function pointToParkPath(x:number,z:number,px:number,pz:number):number{
    let best=Infinity;
    for(const route of parkPaths(x,z))for(let i=1;i<route.length;i++){
        const [ax,az]=route[i-1],[bx,bz]=route[i],dx=bx-ax,dz=bz-az;
        const t=Math.max(0,Math.min(1,((px-x-ax)*dx+(pz-z-az)*dz)/(dx*dx+dz*dz||1)));
        best=Math.min(best,Math.hypot(px-x-ax-t*dx,pz-z-az-t*dz));
    }
    return best;
}
