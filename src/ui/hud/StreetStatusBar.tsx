import { Camera, Map as MapIcon, Menu, PanelsTopLeft, Compass, Sun, CloudRain, Radio, Briefcase, MessageSquare } from 'lucide-react';
import { useGameStore } from '../../store/useGameStore';
import { DISTRICT_INFO } from '../../config/cityLayout';
import { useMissionStore, getPlayerRankTitle } from '../../store/useMissionStore';
import { useHudLayout } from './HudLayout';
import { BUILDING_DESTINATIONS, DESTINATIONS_URLS } from '../../config/destinations';
import './streetHud.css';

export function StreetStatusBar({ clockWithSec, timeLabel, onToggleComms }: { clockWithSec: string; timeLabel: string; onToggleComms: () => void }) {
    const district = useGameStore(s => s.currentDistrict);
    const street = useGameStore(s => s.currentStreet);
    const cash = useGameStore(s => s.playerCash);
    const wanted = useGameStore(s => s.wantedLevel);
    const pursuit = useGameStore(s => s.policePursuitActive);
    const alert = useGameStore(s => s.pursuitAlert);
    const weather = useGameStore(s => s.weather);
    const visited = useGameStore(s => s.visitedLandmarks.length);
    const camera = useGameStore(s => s.cameraPerspective);
    const setCamera = useGameStore(s => s.setCameraPerspective);
    const setPaused = useGameStore(s => s.setPaused);
    const setMapOpen = useGameStore(s => s.setMapOpen);
    const openWebsite = useGameStore(s => s.openWebsiteOverlay);
    const station = useGameStore(s => s.musicStation);
    const xp = useMissionStore(s => s.xp);
    const rank = getPlayerRankTitle(xp);
    const names = ['third-person','first-person','aerial','cinematic'] as const;
    const showFull = () => useHudLayout.setState({preset:'Standard'});
    return <div className="street-status" aria-label="FreeCity street HUD">
        <section className="street-location">
            <div className="street-wordmark"><span>FREE<span>CITY</span></span><i /> <small>THE OPEN WORLD</small></div>
            <div className="street-location-name">{DISTRICT_INFO[district]?.name ?? district}</div>
            <div className="street-sub"><Compass size={13} aria-hidden="true"/>{street || 'Exploring the city'}</div>
            <div className="street-time"><span>{clockWithSec.slice(0,5)}</span><i /> <span>{String(timeLabel).toUpperCase()}</span>{String(weather).toLowerCase().includes('rain') ? <CloudRain size={14}/> : <Sun size={14}/>}</div>
        </section>
        <section className="street-account">
            <div className="street-account-eyebrow"><span>PLAYER BALANCE</span><span>LVL {rank.level} / {rank.title}</span></div>
            <strong>${cash.toLocaleString('en-US')}</strong>
            <div className="street-account-progress"><span>CITY DISCOVERY</span><b>{visited}/{BUILDING_DESTINATIONS.length}</b></div>
            <div className="street-account-bar" role="progressbar" aria-label="Landmarks discovered" aria-valuemin={0} aria-valuemax={BUILDING_DESTINATIONS.length} aria-valuenow={visited}><i style={{width: `${Math.min(100, visited / BUILDING_DESTINATIONS.length * 100)}%`}}/></div>
            <div className="street-actions">
                <button type="button" aria-label="Open full screen city map" onClick={()=>setMapOpen(true)}><MapIcon size={16}/><span>Map</span></button>
                <button type="button" aria-label="Change camera perspective" onClick={()=>setCamera(names[(names.indexOf(camera)+1)%names.length])}><Camera size={16}/><span>View</span></button>
                <button type="button" aria-label="Toggle city resident dialogue log" onClick={onToggleComms}><MessageSquare size={15}/><span>Log</span></button>
                <button type="button" aria-label="Open portfolio and resume" onClick={()=>openWebsite({title:"Sagnik Mitra - HQ",subtitle:"AI & Full-Stack Engineering Portfolio",url:DESTINATIONS_URLS.personalWebsite,kind:"portfolio-section",section:"about"})}><Briefcase size={15}/><span>Port</span></button>
                <button type="button" aria-label="Switch to full HUD" onClick={showFull}><PanelsTopLeft size={15}/><span>HUD</span></button>
                <button type="button" aria-label="Open settings and world menu" onClick={()=>setPaused(true)}><Menu size={17}/><span>Menu</span></button>
            </div>
            {pursuit ? <div className="street-pursuit" role="status"><span>PD ALERT · LEVEL {wanted}</span><small>{alert ?? 'FreeCity Police in pursuit'}</small><button type="button" onClick={showFull}>See options</button></div> : <div className="street-free"><span><i/> FREE ROAM</span><span><Radio size={12}/>{station === 'off' ? 'RADIO OFF' : 'CITY RADIO'}</span></div>}
        </section>
    </div>;
}

