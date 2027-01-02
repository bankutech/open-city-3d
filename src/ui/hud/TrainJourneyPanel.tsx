import { EXPRESS } from '../../freecity/expressRuntime';
import { useTrainJourney } from '../../freecity/trainJourney';
import { useGameStore } from '../../store/useGameStore';
export function TrainJourneyPanel() {
  const {origin,destination,seat,view,status,setDestination,setSeat,setView}=useTrainJourney();
  if(origin===null)return null;
  const name=(i:number|null)=>i===null?'In transit':EXPRESS.stations[i]?.name??'Station';
  return <section aria-label="Train passenger journey" className="pointer-events-auto fixed left-1/2 top-24 z-40 w-[min(92vw,29rem)] -translate-x-1/2 border border-slate-500/70 bg-[#101a22]/90 p-3 text-white shadow-xl backdrop-blur-sm sm:top-20">
    <div className="flex items-center justify-between gap-2"><span className="font-mono-hud text-xs tracking-widest text-amber-300">FREECITY EXPRESS</span><span className="text-xs text-slate-200">{status?.speed??0} km/h</span></div>
    <div className="mt-1 flex items-center justify-between gap-3"><div><p className="text-[10px] uppercase text-slate-400">From</p><p className="font-semibold">{name(origin)}</p></div><span aria-hidden>→</span><label className="flex min-w-0 flex-col text-xs text-slate-300">Destination<select aria-label="Choose destination" value={destination??''} onChange={e=>setDestination(Number(e.target.value))} className="max-w-full border border-slate-500 bg-slate-900 p-1 text-sm text-white">{EXPRESS.stations.map((s,i)=>i===origin?null:<option key={s.id} value={i}>{s.name}</option>)}</select></label></div>
    <div className="my-2 border-t border-slate-600 pt-2 text-sm">{status?.arrived?'You have arrived. Doors open.':status?.station!==null&&status?.station!==undefined?`Stopped at ${name(status.station)}`:`Next stop: ${name(status?.next??null)}`} <span className="text-xs text-slate-300">{status?.arrived?'':status?.remaining?` • ${status.remaining} m to destination`:''}</span></div>
    <div className="flex flex-wrap gap-1 text-xs">
      {(['cinematic','window'] as const).map(m=><button key={m} aria-pressed={view===m} onClick={()=>setView(m)} className={`border px-2 py-1 ${view===m?'border-amber-300 bg-amber-300 text-slate-900':'border-slate-500'}`}>{m==='cinematic'?'Cinematic':'Window seat'}</button>)}
      {(['left','right'] as const).map(side=><button key={side} aria-pressed={seat===side} onClick={()=>setSeat(side)} className={`border px-2 py-1 capitalize ${seat===side?'border-cyan-300 text-cyan-300':'border-slate-500'}`}>{side}</button>)}
      <button aria-label="Exit train at current station" disabled={!status?.doorsOpen} onClick={()=>useGameStore.getState().triggerAction()} className="ml-auto border border-slate-500 px-2 py-1 disabled:opacity-40">Exit train</button>
    </div>
  </section>;
}
