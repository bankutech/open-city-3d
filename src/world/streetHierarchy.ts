export const BASE_ROAD_WIDTH=15;
export const CORE_STREET_CORRIDOR_WIDTH=22;

export type StreetAxis='north-south'|'east-west';
export type StreetClass='local'|'avenue'|'boulevard';

// Keep centerlines and navigation graph unchanged. Width variation takes only
// space within the existing 22m street corridor, preserving all building lots.
export function streetClass(axis:StreetAxis,coordinate:number):StreetClass {
    if(axis==='north-south'){
        if(coordinate===-60||coordinate===60)return 'boulevard';
        if(coordinate===-420||coordinate===180||coordinate===420)return 'avenue';
    }else{
        if(coordinate===60||coordinate===180)return 'boulevard';
        if(coordinate===-420||coordinate===300||coordinate===420)return 'avenue';
    }
    return 'local';
}
export function streetWidth(axis:StreetAxis,coordinate:number):number {
    const cls=streetClass(axis,coordinate);
    return cls==='boulevard'?18:cls==='avenue'?16.5:BASE_ROAD_WIDTH;
}
export function streetCrossSection(axis:StreetAxis,coordinate:number){
    const width=streetWidth(axis,coordinate),half=width/2;
    const sidewalk=CORE_STREET_CORRIDOR_WIDTH/2-half;
    return {width,half,sidewalk,walkCenter:half+sidewalk/2,curbCenter:half+.15};
}

