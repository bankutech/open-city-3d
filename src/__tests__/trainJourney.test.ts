import { describe, expect, it } from 'vitest';
import { buildExpressFromCore, frameAt, trainStateAt } from '../freecity/expressService';
import { journeyCamera, journeyStatus, nextStation, useTrainJourney } from '../freecity/trainJourney';
const {schedule,track}=buildExpressFromCore(17);
describe('train passenger journey',()=>{
  it('chooses a service stop distinct from the boarding station',()=>{
    const p=schedule.phases.find(p=>p.kind==='dwell'&&p.stationIndex!==null)!;
    expect(nextStation(schedule,p.t0+1,p.stationIndex)).not.toBe(p.stationIndex);
    const state=trainStateAt(schedule,p.t0+1);
    expect(journeyStatus(schedule,state,p.t0+1,p.stationIndex).arrived).toBe(true);
  });
  it('anchors the cabin and cinematic cameras to the live track frame',()=>{
    const a=frameAt(track.pts,schedule.length*.25),b=frameAt(track.pts,schedule.length*.55);
    const w=journeyCamera(a,0,false,'window','right');
    const e=journeyCamera(a,0,false,'cinematic','right');
    expect(Math.hypot(w.position[0]-a.x,w.position[2]-a.z)).toBeLessThan(5);
    expect(Math.hypot(e.position[0]-a.x,e.position[2]-a.z)).toBeGreaterThan(15);
    expect(journeyCamera(b,0,false,'cinematic','right').position).not.toEqual(e.position);
  });
  it('keeps the passenger destination and view independent of service motion',()=>{
    const store=useTrainJourney.getState();
    store.board(0,1,'right'); store.setView('window'); store.setDestination(3);
    expect(useTrainJourney.getState()).toMatchObject({origin:0,destination:3,view:'window'});
    store.leave(); expect(useTrainJourney.getState().origin).toBeNull();
  });
});
