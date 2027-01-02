import { minimapZoom, tripSummary } from '../../navigation/tripDisplay';
import { useEffect, useRef } from 'react';
import { Compass } from 'lucide-react';
import { audioEngine } from '../../audio/AudioEngine';
import { ALL_CITY_PLACES, getCityPlaceById } from '../../config/cityPlaces';
import { BUILDING_DESTINATIONS } from '../../config/destinations';
import { getSatelliteCityMap, MAP_WORLD_SPAN, worldToMapPx } from '../../navigation/mapRenderer';
import { RESIDENT_INDEX } from '../../social/persona';
import { useGameStore } from '../../store/useGameStore';
import { livePedestrians } from '../../vehicles/liveMotion';

export function MiniMap({ street = false }: { street?: boolean }) {
    const introPlaying = useGameStore((s) => s.introPlaying);
    const activeInteriorId = useGameStore((s) => s.activeInteriorId);
    const gpsDestinationId = useGameStore((s) => s.gpsDestinationId);
    const gpsDistanceMeters = useGameStore((s) => s.gpsDistanceMeters);
    const gpsEtaSeconds = useGameStore((s) => s.gpsEtaSeconds);
    const setMapOpen = useGameStore((s) => s.setMapOpen);
    const setGpsDestination = useGameStore((s) => s.setGpsDestination);

    const minimapRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        if (introPlaying || activeInteriorId) return;
        const mapCanvas = getSatelliteCityMap();
        let raf = 0;
        let lastDrawMs = 0;
        let zoom = minimapZoom(0);
        const renderMinimap = (now = 0) => {
            if (now - lastDrawMs < 65) {
                raf = requestAnimationFrame(renderMinimap);
                return;
            }
            lastDrawMs = now;
            const canvas = minimapRef.current;
            if (canvas) {
                const ctx = canvas.getContext('2d');
                if (ctx) {
                    const s = useGameStore.getState();
                    const W = canvas.width;
                    const H = canvas.height;
                    const [px, , pz] = s.playerPos;
                    const target = minimapZoom(s.activeVehicleId ? s.vehicleSpeedKmh : 0);
                    zoom += (target - zoom) * 0.12;
                    const mapPxPerMeter = mapCanvas.width / MAP_WORLD_SPAN;
                    const [pMapX, pMapY] = worldToMapPx(px, pz);
                    ctx.clearRect(0, 0, W, H);
                    ctx.fillStyle = '#071422';
                    ctx.fillRect(0, 0, W, H);
                    const halfViewMapPx = (W / 2 / zoom) * mapPxPerMeter;
                    if (street) ctx.filter = 'grayscale(1) brightness(.82) contrast(1.1)';
                    ctx.drawImage(
                        mapCanvas,
                        pMapX - halfViewMapPx,
                        pMapY - halfViewMapPx,
                        halfViewMapPx * 2,
                        halfViewMapPx * 2,
                        0,
                        0,
                        W,
                        H,
                    );
                    ctx.filter = 'none';
                    ctx.save();
                    ctx.translate(W / 2, H / 2);
                    const toMapX = (wx: number) => (wx - px) * zoom;
                    const toMapY = (wz: number) => (wz - pz) * zoom;
                    if (s.gpsRoutePoints.length > 1) {
                        ctx.strokeStyle = '#e1c391';
                        ctx.lineWidth = 3;
                        ctx.beginPath();
                        s.gpsRoutePoints.forEach(([rx, rz], idx) => {
                            const mx = toMapX(rx);
                            const my = toMapY(rz);
                            if (idx === 0) ctx.moveTo(mx, my);
                            else ctx.lineTo(mx, my);
                        });
                        ctx.stroke();
                    }
                    for (const p of ALL_CITY_PLACES) {
                        if (p.source === 'landmark') continue;
                        const mx = toMapX(p.position[0]);
                        const my = toMapY(p.position[2]);
                        if (Math.abs(mx) > W * 0.6 || Math.abs(my) > H * 0.6) continue;
                        ctx.fillStyle = p.accentColor;
                        ctx.beginPath();
                        ctx.arc(mx, my, p.id === s.gpsDestinationId ? 4.8 : 2.1, 0, Math.PI * 2);
                        ctx.fill();
                    }
                    for (const d of BUILDING_DESTINATIONS) {
                        const mx = toMapX(d.position[0]);
                        const my = toMapY(d.position[2]);
                        if (Math.abs(mx) > W * 0.65 || Math.abs(my) > H * 0.65) continue;
                        ctx.fillStyle = d.accentColor;
                        ctx.beginPath();
                        ctx.arc(mx, my, d.id === s.gpsDestinationId ? 5 : 3.5, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.strokeStyle = '#0b1018';
                        ctx.lineWidth = 1.5;
                        ctx.stroke();
                    }
                    ctx.fillStyle = '#94a3b8';
                    for (const v of Object.values(s.vehicles)) {
                        if (v.occupied) continue;
                        const vx = toMapX(v.position[0]);
                        const vy = toMapY(v.position[2]);
                        if (Math.abs(vx) > W * 0.55 || Math.abs(vy) > H * 0.55) continue;
                        ctx.fillRect(vx - 1.5, vy - 1.5, 3, 3);
                    }
                    if (livePedestrians.count > RESIDENT_INDEX) {
                        const rx = livePedestrians.x[RESIDENT_INDEX];
                        const rz = livePedestrians.z[RESIDENT_INDEX];
                        if (Number.isFinite(rx) && Number.isFinite(rz)) {
                            const mx = toMapX(rx);
                            const my = toMapY(rz);
                            if (Math.abs(mx) <= W * 0.6 && Math.abs(my) <= H * 0.6) {
                                ctx.fillStyle = '#34d399';
                                ctx.beginPath();
                                ctx.arc(mx, my, 3.6, 0, Math.PI * 2);
                                ctx.fill();
                                ctx.strokeStyle = '#0b1018';
                                ctx.lineWidth = 1.2;
                                ctx.stroke();
                            }
                        }
                    }
                    ctx.rotate(-s.playerYaw + Math.PI);
                    ctx.fillStyle = '#ffffff';
                    ctx.strokeStyle = '#0b1018';
                    ctx.lineWidth = 1.4;
                    ctx.beginPath();
                    ctx.moveTo(0, -7.5);
                    ctx.lineTo(5, 5.5);
                    ctx.lineTo(0, 2.5);
                    ctx.lineTo(-5, 5.5);
                    ctx.closePath();
                    ctx.fill();
                    ctx.stroke();
                    ctx.restore();
                }
            }
            raf = requestAnimationFrame(renderMinimap);
        };
        raf = requestAnimationFrame(renderMinimap);
        return () => cancelAnimationFrame(raf);
    }, [introPlaying, activeInteriorId, street]);

    const gpsPlace = getCityPlaceById(gpsDestinationId);
    const gpsDestLabel = gpsPlace?.landmarkDest?.signText ?? gpsPlace?.name;

    return (
        <button
            type="button"
            onClick={() => setMapOpen(true)}
            aria-label="Open full screen city map"
            className={street ? "street-radar hud-landscape-hide pointer-events-auto fixed bottom-32 left-3 z-20 md:static" : "hud-arch hud-landscape-hide pointer-events-auto fixed bottom-32 left-3 z-20 p-1 text-left transition hover:border-[#e1c391] md:static md:p-1.5"}
        >
            <div className={street ? "street-radar-map relative overflow-hidden" : "relative h-[74px] w-[74px] overflow-hidden rounded-[2px] border border-white/10 sm:h-24 sm:w-24 md:h-36 md:w-36"}>
                <canvas ref={minimapRef} width={160} height={160} className="h-full w-full" />
                <div className="font-mono-hud pointer-events-none absolute top-1 left-1 bg-black/75 px-1 py-0.5 text-[10px] font-bold tracking-widest text-[#e1c391]">
                    N
                </div>
                <div className="font-mono-hud pointer-events-none absolute top-1 right-1 bg-black/75 px-1 py-0.5 text-[10px] font-bold text-slate-200">
                    M
                </div>
            </div>
            {street && <span className="street-radar-label">M <span>·</span> CITY MAP</span>}
            {gpsPlace && gpsDestLabel && (
                <div className="font-mono-hud mt-1.5 hidden items-center justify-between gap-2 border-t border-white/10 px-1 pt-1 text-xs md:flex">
                    <span className="flex items-center gap-1 truncate font-semibold text-[#e1c391]">
                        <Compass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="max-w-[84px] truncate">{gpsDestLabel}</span>
                    </span>
                    <span className="tabular-nums text-slate-300">
                        {tripSummary(gpsDistanceMeters, gpsEtaSeconds)}
                    </span>
                    <span
                        role="button"
                        tabIndex={0}
                        aria-label={`Cancel navigation to ${gpsDestLabel}`}
                        title="Cancel navigation"
                        onClick={(e) => {
                            e.stopPropagation();
                            audioEngine.playUiConfirm();
                            setGpsDestination(null);
                        }}
                        onKeyDown={(e) => {
                            if (e.key !== 'Enter' && e.key !== ' ') return;
                            e.preventDefault();
                            e.stopPropagation();
                            setGpsDestination(null);
                        }}
                        className="pointer-events-auto ml-1 rounded-[2px] border border-white/15 px-1.5 text-xs font-bold text-slate-300 hover:border-[#f87171] hover:text-white"
                    >
                        ✕
                    </span>
                </div>
            )}
        </button>
    );
}
