import { useEffect, useState } from 'react';
import { Compass, CreditCard, DoorOpen, MapPin, Navigation, ShieldAlert, ShoppingBag, X } from 'lucide-react';
import { audioEngine } from '../audio/AudioEngine';
import { DISTRICT_INFO } from '../config/cityLayout';
import { getBuildingGuideProfile } from '../config/buildingGuide2060';
import { getVenueRuntimeStatus } from '../config/citySchedule';
import { getCityPlaceById, placeToRouteTarget } from '../config/cityPlaces';
import { ROBBABLE_SUBTYPES, canEnterPlaceInterior, getPlaceActions } from '../config/placeActions';
import { activitiesForSubType, sessionProgress, sessionRemainingSec } from '../economy/recreation';
import { useRecreationStore } from '../store/useRecreationStore';
import { servicesForSubType, type ServiceDef } from '../economy/services';
import { useServicesStore, nearestVehicleId, rideDestinations, ticketIsUsable, todayIso } from '../store/useServicesStore';
import { shopForSubType } from '../economy/shopStock';
import { computeCityRoute } from '../navigation/pathfinder';
import { useGameStore } from '../store/useGameStore';
import { useGroceryStore } from '../store/useGroceryStore';


function RecreationSection({ placeId, subType }: { placeId: string; subType: string }) {
  const active = useRecreationStore((s) => s.active);
  const lastError = useRecreationStore((s) => s.lastError);
  const lastResult = useRecreationStore((s) => s.lastResult);
  const fitness = useRecreationStore((s) => s.fitness);
  const wellbeing = useRecreationStore((s) => s.wellbeing);
  const skill = useRecreationStore((s) => s.skill);
  const sessions = useRecreationStore((s) => s.sessions);
  const startActivity = useRecreationStore((s) => s.startActivity);
  const tick = useRecreationStore((s) => s.tick);
  const clearMessages = useRecreationStore((s) => s.clearMessages);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!active) return;
    const id = window.setInterval(() => {
      setNow(Date.now());
      tick();
    }, 250);
    return () => window.clearInterval(id);
  }, [active, tick]);

  const activities = activitiesForSubType(subType);
  const running = active && active.placeId === placeId ? active : null;
  const busyElsewhere = active && active.placeId !== placeId;

  return (
    <div className="mt-3 rounded-[2px] border border-sky-400/35 bg-sky-950/35 p-2.5">
      <div className="font-mono-hud flex items-center justify-between text-[10px] font-bold tracking-wider text-sky-300 uppercase">
        <span>Recreation</span>
        <span className="text-slate-300">
          Fit {fitness} · Well {wellbeing} · Skill {skill} · {sessions} sessions
        </span>
      </div>
      {running ? (
        <div className="mt-2">
          <div className="font-mono-hud text-[11px] text-white">
            {activities.find((a) => a.id === running.activityId)?.label ?? 'Activity'} · {sessionRemainingSec(running, now)}s left
          </div>
          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-[2px] bg-white/10">
            <div className="h-full bg-sky-400" style={{ width: `${Math.round(sessionProgress(running, now) * 100)}%` }} />
          </div>
        </div>
      ) : (
        <div className="mt-2 grid gap-1.5">
          {activities.map((a) => (
            <button
              key={a.id}
              type="button"
              disabled={Boolean(busyElsewhere)}
              onClick={() => {
                audioEngine.playUiConfirm();
                clearMessages();
                startActivity(placeId, a.id);
              }}
              className="font-mono-hud flex items-center justify-between rounded-[2px] border border-sky-400/40 bg-sky-400/10 px-2.5 py-1.5 text-left text-[10px] font-bold text-sky-100 uppercase hover:bg-sky-400/20 disabled:opacity-40"
            >
              <span>{a.label} · {a.durationSec}s</span>
              <span className="text-slate-300">{a.costDollars === 0 ? 'FREE' : `$${a.costDollars}`} · +{a.gain} {a.stat}</span>
            </button>
          ))}
          {busyElsewhere && <p className="font-mono-hud text-[9px] text-slate-400">Finish your activity at the other place first.</p>}
        </div>
      )}
      {lastError && <p role="alert" className="font-mono-hud mt-1.5 text-[10px] text-rose-300">{lastError}</p>}
      {lastResult && <p className="font-mono-hud mt-1.5 text-[10px] text-emerald-300">{lastResult}</p>}
    </div>
  );
}


function ServicesSection({ placeId, placeName, subType, entrance }: { placeId: string; placeName: string; subType: string; entrance: [number, number] }) {
  const purchase = useServicesStore((s) => s.purchase);
  const refuelNearest = useServicesStore((s) => s.refuelNearest);
  const washNearest = useServicesStore((s) => s.washNearest);
  const repairNearest = useServicesStore((s) => s.repairNearest);
  const lastError = useServicesStore((s) => s.lastError);
  const lastResult = useServicesStore((s) => s.lastResult);
  const clearMessages = useServicesStore((s) => s.clearMessages);
  const fuel = useServicesStore((s) => s.fuel);
  const condition = useServicesStore((s) => s.condition);
  const dirt = useServicesStore((s) => s.dirt);
  const tickets = useServicesStore((s) => s.tickets);
  const redeemTicket = useServicesStore((s) => s.redeemTicket);
  const today = todayIso();
  const heldHere = tickets.filter((t) => t.placeName === placeName && ticketIsUsable(t, today));
  const checkInAndSleep = useServicesStore((s) => s.checkInAndSleep);
  const hasBooking = useServicesStore((s) => s.bookings.some((b) => b.placeName === placeName));
  const unpaidFines = useGameStore((s) => s.unpaidFines);
  // Subscribe to live vehicle positions so the nearest vehicle updates as cars move.
  const vehicles = useGameStore((s) => s.vehicles);
  const activeVehicleId = useGameStore((s) => s.activeVehicleId);
  const serviceOrigin: [number, number] =
    activeVehicleId &&
    vehicles[activeVehicleId] &&
    Math.hypot(vehicles[activeVehicleId].position[0] - entrance[0], vehicles[activeVehicleId].position[1] - 0) >= 0 &&
    Math.hypot(vehicles[activeVehicleId].position[0] - entrance[0], vehicles[activeVehicleId].position[2] - entrance[1]) <= 30
      ? [vehicles[activeVehicleId].position[0], vehicles[activeVehicleId].position[2]]
      : entrance;
  const services = servicesForSubType(subType);
  const vehicleId = nearestVehicleId(serviceOrigin, undefined, vehicles);

  const run = (svc: ServiceDef) => {
    audioEngine.playUiConfirm();
    clearMessages();
    if (svc.kind === 'fuel') refuelNearest(serviceOrigin, svc);
    else if (svc.kind === 'wash') washNearest(serviceOrigin, svc);
    else if (svc.kind === 'repair') repairNearest(serviceOrigin);
    else purchase(placeId, placeName, svc);
  };

  return (
    <div className="mt-3 rounded-[2px] border border-amber-400/35 bg-amber-950/25 p-2.5">
      <div className="font-mono-hud text-[10px] font-bold tracking-wider text-amber-300 uppercase">Services</div>
      {vehicleId && (
        <div className="font-mono-hud mt-1 text-[9px] text-slate-300">
          Nearest vehicle · Fuel {Math.round(fuel[vehicleId] ?? 100)}% · Condition {Math.round(condition[vehicleId] ?? 100)}% · Dirt {Math.round(dirt[vehicleId] ?? 0)}%
        </div>
      )}
      {services.some((svc) => svc.kind === 'fine') && (
        <div className="font-mono-hud mt-1 text-[9px] text-slate-300">Outstanding fines: ${unpaidFines}</div>
      )}
      <div className="mt-2 grid gap-1.5">
        {heldHere.map((t) => {
          const isVenue = t.network === 'venue';
          const uses = t.usesLeft === null ? 'valid today' : `${t.usesLeft} use left`;
          if (isVenue) {
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  audioEngine.playUiConfirm();
                  clearMessages();
                  redeemTicket(t.id);
                }}
                className="font-mono-hud flex items-center justify-between rounded-[2px] border border-emerald-400/50 bg-emerald-400/15 px-2.5 py-1.5 text-left text-[10px] font-bold text-emerald-100 uppercase hover:bg-emerald-400/25"
              >
                <span>Use {t.label} · {t.reference}</span>
                <span className="text-slate-300">{uses}</span>
              </button>
            );
          }
          return rideDestinations(placeId, t.network ?? '').map((dest) => (
            <button
              key={`${t.id}-${dest.id}`}
              type="button"
              onClick={() => {
                audioEngine.playUiConfirm();
                clearMessages();
                redeemTicket(t.id, dest.id);
              }}
              className="font-mono-hud flex items-center justify-between rounded-[2px] border border-emerald-400/50 bg-emerald-400/15 px-2.5 py-1.5 text-left text-[10px] font-bold text-emerald-100 uppercase hover:bg-emerald-400/25"
            >
              <span>Ride to {dest.name}</span>
              <span className="text-slate-300">{uses}</span>
            </button>
          ));
        })}
        {hasBooking && (
          <button
            type="button"
            onClick={() => {
              audioEngine.playUiConfirm();
              clearMessages();
              checkInAndSleep(placeName);
              const gs = useGameStore.getState();
              if (gs.activeInteriorId) {
                gs.rideFacilityElevatorTo(Math.max(2, gs.facilityFloor));
              }
              gs.setRewardToast(`Checked in at ${placeName} · Suite 2F · Woke refreshed at 07:00 Sunrise`);
            }}
            className="font-mono-hud flex items-center justify-between rounded-[2px] border border-violet-400/70 bg-violet-500/25 px-2.5 py-2 text-left text-[10px] font-bold text-violet-100 uppercase hover:bg-violet-500/40"
          >
            <span>Check in and sleep · Suite 2F</span>
            <span className="text-[#ffc23a]">WAKE 07:00</span>
          </button>
        )}
        {services.map((svc) => (
          <button
            key={svc.id}
            type="button"
            onClick={() => run(svc)}
            className="font-mono-hud flex items-center justify-between rounded-[2px] border border-amber-400/40 bg-amber-400/10 px-2.5 py-1.5 text-left text-[10px] font-bold text-amber-100 uppercase hover:bg-amber-400/20"
          >
            <span>{svc.label}</span>
            <span className="text-slate-300">{svc.kind === 'fuel' || svc.kind === 'repair' ? 'PER USE' : `$${svc.priceDollars}`}</span>
          </button>
        ))}
      </div>
      {lastError && <p role="alert" className="font-mono-hud mt-1.5 text-[10px] text-rose-300">{lastError}</p>}
      {lastResult && <p className="font-mono-hud mt-1.5 text-[10px] text-emerald-300">{lastResult}</p>}
    </div>
  );
}

export function PlaceDetailsPanel() {
  const selectedPlaceId = useGameStore((s) => s.selectedPlaceId);
  const setSelectedPlaceId = useGameStore((s) => s.setSelectedPlaceId);
  const introPlaying = useGameStore((s) => s.introPlaying);
  const isMapOpen = useGameStore((s) => s.isMapOpen);
  const isPaused = useGameStore((s) => s.isPaused);
  const activeInteriorId = useGameStore((s) => s.activeInteriorId);
  const playerPos = useGameStore((s) => s.playerPos);
  const activeVehicleId = useGameStore((s) => s.activeVehicleId);
  const setGpsDestination = useGameStore((s) => s.setGpsDestination);
  const setGpsRoute = useGameStore((s) => s.setGpsRoute);
  const setRewardToast = useGameStore((s) => s.setRewardToast);
  const fastTravelTo = useGameStore((s) => s.fastTravelTo);
  const fastTravelToCoords = useGameStore((s) => s.fastTravelToCoords);
  const enterBuilding = useGameStore((s) => s.enterBuilding);
  const exitBuilding = useGameStore((s) => s.exitBuilding);
  const openShop = useGroceryStore((s) => s.openShop);
  const playerCash = useGameStore((s) => s.playerCash);
  const bankBalance = useGameStore((s) => s.bankBalance);
  const bankLog = useGameStore((s) => s.bankLog);
  const depositCash = useGameStore((s) => s.depositCash);
  const withdrawCash = useGameStore((s) => s.withdrawCash);
  const robBank = useGameStore((s) => s.robBank);
  const timeOfDay = useGameStore((s) => s.timeOfDay);

  const insideThisPlace = Boolean(activeInteriorId && activeInteriorId === selectedPlaceId);
  if (introPlaying || isMapOpen || isPaused || !selectedPlaceId || (activeInteriorId && !insideThisPlace)) return null;
  const place = getCityPlaceById(selectedPlaceId);
  if (!place) return null;

  const guide = getBuildingGuideProfile(place.id);
  const runtimeStatus = getVenueRuntimeStatus(place, timeOfDay);

  const route = computeCityRoute(
    playerPos[0],
    playerPos[2],
    placeToRouteTarget(place),
    Boolean(activeVehicleId),
  );
  const districtName = DISTRICT_INFO[place.district].name;

  const handleSetGps = () => {
    audioEngine.playUiConfirm();
    if (route.distanceMeters <= 12) {
      setGpsDestination(null);
      setRewardToast(`ARRIVED · ${place.name.toUpperCase()}`);
      setSelectedPlaceId(null);
      return;
    }
    setGpsDestination(place.id);
    setGpsRoute(route.points, route.distanceMeters, route.etaSeconds);
    setSelectedPlaceId(null);
  };

  const handleFastTravel = () => {
    audioEngine.playUiConfirm();
    setSelectedPlaceId(null);
    if (place.landmarkDest) {
      fastTravelTo(place.landmarkDest);
      return;
    }
    const dx = place.position[0] - place.entrance[0];
    const dz = place.position[2] - place.entrance[1];
    fastTravelToCoords([place.entrance[0], 0.25, place.entrance[1]], Math.atan2(dx, dz));
  };

  return (
    <aside
      role="dialog"
      aria-label={`${place.name} location details`}
      className="hud-arch pointer-events-auto fixed right-3 bottom-16 z-40 max-h-[calc(100dvh-108px)] w-[calc(100vw-24px)] max-w-sm overflow-y-auto border border-white/15 bg-[#070a10]/96 p-4 text-slate-100 shadow-2xl sm:top-20 sm:right-5 sm:bottom-auto"
    >
      <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-2.5">
        <div className="min-w-0">
          <div className="font-mono-hud flex flex-wrap items-center gap-1.5 text-[10px] font-bold tracking-[0.14em] uppercase">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ backgroundColor: place.accentColor }}
            />
            <span className="text-[#ffc23a]">{place.categoryLabel}</span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-300">{place.subTypeLabel}</span>
          </div>
          <h2 className="font-display mt-1 text-base font-bold tracking-wide text-white uppercase sm:text-lg">
            {place.name}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setSelectedPlaceId(null)}
          aria-label="Close location details"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[2px] border border-white/15 bg-white/5 text-slate-200 hover:border-[#ffc23a]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="font-mono-hud mt-2.5 space-y-1 text-[10px] text-slate-300">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-cyan-300">
            <MapPin className="h-3 w-3 shrink-0" />
            <span>{place.geo.formatted}</span>
          </div>
          <span
            className={`rounded-[2px] border px-1.5 py-0.5 text-[9px] font-bold uppercase ${
              runtimeStatus.state === 'open'
                ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
                : runtimeStatus.state === 'outage'
                  ? 'border-amber-400/50 bg-amber-500/15 text-amber-300'
                  : 'border-rose-400/50 bg-rose-500/15 text-rose-300'
            }`}
          >
            {runtimeStatus.state === 'open' ? 'OPEN' : runtimeStatus.state === 'outage' ? 'MAINTENANCE' : 'CLOSED'}
          </span>
        </div>
        <div className="text-slate-400">
          {districtName} · {place.street}
        </div>
        <div className="text-slate-300">Hours: {runtimeStatus.scheduleLabel}</div>
        {runtimeStatus.reason !== 'OPEN NOW' && (
          <div className="text-[9px] font-semibold text-amber-300 uppercase">{runtimeStatus.reason}</div>
        )}
      </div>

      <p className="mt-2 text-xs leading-relaxed text-slate-300">{guide?.whoComesAndWants ?? place.description}</p>

      {guide && (
        <div className="mt-2.5 space-y-1.5 rounded-[2px] border border-cyan-400/20 bg-cyan-950/20 p-2 text-[10px]">
          <div className="font-mono-hud flex flex-wrap items-center justify-between gap-1 text-[9px] font-bold tracking-wider text-cyan-300 uppercase">
            <span>2060 Guide · {guide.floors.length} Floor{guide.floors.length > 1 ? 's' : ''}</span>
            <span className="text-slate-300">
              {guide.acousticLevel} audio · {guide.rooms.length} Zones
            </span>
          </div>
          <div className="text-slate-300 leading-snug">
            <strong className="text-slate-100">Interior Rooms:</strong>{' '}
            {guide.rooms.map((r) => r.name).join(' · ')}
          </div>
          <div className="italic text-[#fde68a]">Hi-Fi Touch: {guide.hifiNostalgia}</div>
        </div>
      )}

      <div className="mt-2.5 flex flex-wrap gap-1">
        {place.services.slice(0, 4).map((srv) => (
          <span
            key={srv}
            className="font-mono-hud rounded-[2px] border border-white/10 bg-white/5 px-1.5 py-0.5 text-[9px] text-slate-200 uppercase"
          >
            {srv}
          </span>
        ))}
      </div>

      {!insideThisPlace && (
        <>
          <div className="font-mono-hud mt-3 flex items-center justify-between rounded-[2px] border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px]">
            <span className="text-slate-400">GPS ROUTE</span>
            <span className="font-bold text-[#ffc23a]">
              {route.distanceMeters} m · ~{route.etaSeconds} s
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleSetGps}
              className="font-mono-hud inline-flex items-center justify-center gap-1.5 rounded-[2px] bg-[#ffc23a] px-3 py-2 text-[11px] font-bold text-[#070a10] uppercase hover:brightness-110"
            >
              <Navigation className="h-3.5 w-3.5" />
              Set GPS Route
            </button>
            <button
              type="button"
              onClick={handleFastTravel}
              className="font-mono-hud inline-flex items-center justify-center gap-1.5 rounded-[2px] border border-white/15 bg-white/5 px-3 py-2 text-[11px] font-bold text-white uppercase hover:border-[#ffc23a]"
            >
              <Compass className="h-3.5 w-3.5 text-[#ffc23a]" />
              Fast Travel
            </button>
          </div>
        </>
      )}

      {getPlaceActions(place).includes('bank-services') && (
        <div className="mt-3 rounded-[2px] border border-emerald-400/35 bg-emerald-950/35 p-2.5">
          <div className="font-mono-hud flex items-center justify-between text-[10px] font-bold tracking-wider text-emerald-300 uppercase">
            <span className="inline-flex items-center gap-1.5">
              <CreditCard className="h-3.5 w-3.5" />
              ATM Terminal · Online
            </span>
            <span className="text-white">Bank: ${bankBalance.toLocaleString()}</span>
          </div>
          <div className="font-mono-hud mt-1 flex items-center justify-between text-[10px] text-slate-300">
            <span>Pocket Cash: ${playerCash.toLocaleString()}</span>
            <span className="text-emerald-400">24x7 Active</span>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => {
                audioEngine.playUiConfirm();
                withdrawCash(100);
              }}
              className="font-mono-hud rounded-[2px] border border-emerald-400/40 bg-emerald-400/15 px-2 py-1.5 text-[10px] font-bold text-emerald-200 uppercase hover:bg-emerald-400/25"
            >
              -$100 Out
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.playUiConfirm();
                withdrawCash(500);
              }}
              className="font-mono-hud rounded-[2px] border border-emerald-400/40 bg-emerald-400/15 px-2 py-1.5 text-[10px] font-bold text-emerald-200 uppercase hover:bg-emerald-400/25"
            >
              -$500 Out
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.playUiConfirm();
                depositCash(500);
              }}
              className="font-mono-hud rounded-[2px] border border-cyan-400/40 bg-cyan-400/15 px-2 py-1.5 text-[10px] font-bold text-cyan-200 uppercase hover:bg-cyan-400/25"
            >
              +$500 In
            </button>
          </div>
          {bankLog[0] && (
            <div className="font-mono-hud mt-1.5 truncate text-[9px] text-slate-400">
              Receipt: {bankLog[0]}
            </div>
          )}
          {ROBBABLE_SUBTYPES.has(place.subType) && (
            <button
              type="button"
              data-testid="rob-bank-btn"
              onClick={() => {
                audioEngine.playSirenPulse();
                robBank(place.name);
              }}
              className="font-mono-hud mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-[2px] border border-rose-500/60 bg-rose-600/25 px-3 py-2 text-[11px] font-bold text-rose-200 uppercase hover:bg-rose-600/40"
            >
              <ShieldAlert className="h-3.5 w-3.5 text-rose-400" />
              Attempt Bank Robbery (+$2,500)
            </button>
          )}
        </div>
      )}

      {getPlaceActions(place).includes('services') && (
        <ServicesSection placeId={place.id} placeName={place.name} subType={place.subType} entrance={place.entrance} />
      )}

      {getPlaceActions(place).includes('recreation') && (
        <RecreationSection placeId={place.id} subType={place.subType} />
      )}

      {!insideThisPlace && canEnterPlaceInterior(place) && (
        <button
          type="button"
          onClick={() => {
            audioEngine.playDoorTransition();
            setSelectedPlaceId(null);
            enterBuilding(place.landmarkDest ? place.landmarkDest.id : place.id);
          }}
          className="font-mono-hud mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-[2px] border border-cyan-400/50 bg-cyan-400/10 px-3 py-2 text-[11px] font-bold text-cyan-200 uppercase hover:bg-cyan-400/20"
        >
          <DoorOpen className="h-3.5 w-3.5" />
          Enter {place.name}
        </button>
      )}

      {insideThisPlace && (
        <button
          type="button"
          onClick={() => {
            audioEngine.playDoorTransition();
            setSelectedPlaceId(null);
            exitBuilding();
          }}
          className="font-mono-hud mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-[2px] border border-white/20 bg-white/5 px-3 py-2 text-[11px] font-bold text-slate-200 uppercase hover:border-[#ffc23a]"
        >
          <DoorOpen className="h-3.5 w-3.5" />
          Exit to Open City
        </button>
      )}

      {getPlaceActions(place).includes('open-shop') && shopForSubType(place.subType) && (
        <button
          type="button"
          onClick={() => {
            audioEngine.playUiConfirm();
            setSelectedPlaceId(null);
            openShop(shopForSubType(place.subType)!, place.name);
          }}
          className="font-mono-hud mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-[2px] border border-emerald-400/50 bg-emerald-400/10 px-3 py-2 text-[11px] font-bold text-emerald-200 uppercase hover:bg-emerald-400/20"
        >
          <ShoppingBag className="h-3.5 w-3.5" />
          Shop at {place.name}
        </button>
      )}
    </aside>
  );
}
