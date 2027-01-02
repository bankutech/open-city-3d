import { create } from 'zustand';
import type { ExpressSchedule, TrainState } from './expressService';
import type { TrackFrame } from './expressService';

export type TrainView = 'cinematic' | 'window';
export type SeatSide = 'left' | 'right';
export interface JourneyStatus {
  station: number | null;
  next: number | null;
  speed: number;
  remaining: number;
  arrived: boolean;
  doorsOpen: boolean;
}
interface JourneyStore {
  origin: number | null;
  destination: number | null;
  seat: SeatSide;
  view: TrainView;
  status: JourneyStatus | null;
  board: (origin: number, destination: number | null, seat: SeatSide) => void;
  setDestination: (destination: number) => void;
  setView: (view: TrainView) => void;
  setSeat: (seat: SeatSide) => void;
  update: (status: JourneyStatus) => void;
  leave: () => void;
}
export const useTrainJourney = create<JourneyStore>((set) => ({
  origin: null, destination: null, seat: 'right', view: 'cinematic', status: null,
  board: (origin, destination, seat) => set({origin, destination, seat, view: 'cinematic', status: null}),
  setDestination: (destination) => set({destination}),
  setView: (view) => set({view}),
  setSeat: (seat) => set({seat}),
  update: (status) => set({status}),
  leave: () => set({origin: null, destination: null, status: null}),
}));
export function nextStation(schedule: ExpressSchedule, time: number, current: number | null): number | null {
  const t = ((time % schedule.period) + schedule.period) % schedule.period;
  const stations = schedule.phases.filter(p => p.kind === 'dwell' && p.stationIndex !== null && p.stationIndex !== current);
  return stations.find(p => p.t0 > t)?.stationIndex ?? stations[0]?.stationIndex ?? null;
}
export function journeyStatus(schedule: ExpressSchedule, state: TrainState, time: number, destination: number | null): JourneyStatus {
  const next = nextStation(schedule, time, state.atStation);
  const arrived = destination !== null && state.atStation === destination && state.doorsOpen;
  const t = ((time % schedule.period) + schedule.period) % schedule.period;
  const index = schedule.phases.findIndex(p => p.t0 <= t && p.t1 > t);
  let remaining = 0, cursor = state.s;
  if (!arrived && destination !== null && schedule.stations.some(s => s.stationIndex === destination) && index >= 0) {
    for(let i=0;i<schedule.phases.length;i++){
      const p = schedule.phases[(index+i)%schedule.phases.length];
      if(p.kind==='dwell' && p.stationIndex===destination) break;
      if(p.kind==='move'){remaining += Math.abs(p.s1-cursor); cursor=p.s1;}
    }
  }
  return {station:state.atStation,next,speed:Math.round(state.speed*3.6),remaining:Math.round(remaining),arrived,doorsOpen:state.doorsOpen};
}
type Vec3 = [number,number,number];
export function journeyCamera(frame: TrackFrame, time: number, stopped: boolean, view: TrainView, seat: SeatSide, reducedMotion = false): {position: Vec3; look: Vec3} {
  const f=frame, rx=-f.headingZ, rz=f.headingX, side=seat==='right'?1:-1;
  const at=(along:number,height:number,across:number):Vec3=>[f.x+f.headingX*along+rx*across,height,f.z+f.headingZ*along+rz*across];
  if(view==='window') return {position:at(-3.7,2.9,side*.68),look:at(-2.8,2.9,side*30)};
  if(stopped) return {position:at(-20,9,side*18),look:at(0,2.2,0)};
  const angle=reducedMotion?0:Math.sin(time*.14);
  const phase=reducedMotion?0:(1+Math.sin(time*.085))/2;
  return {position:at(-16+angle*15,10+phase*16,side*(18+phase*4)),look:at(2+angle*5,2.2,0)};
}

