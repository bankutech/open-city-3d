import type { CityPlace } from './cityPlaces';
import type { WeatherType } from '../store/useGameStore';

export type VenueOpenState = 'open' | 'closed' | 'outage';

export interface VenueOperatingRule {
  label: string;
  openHour: number;
  closeHour: number;
  is24Hours?: boolean;
  weekdaysOnly?: boolean;
  closeAtDusk?: boolean;
  emergencyOnlyAtNight?: boolean;
}

export interface VenueRuntimeStatus {
  state: VenueOpenState;
  reason: string;
  scheduleLabel: string;
  outageActive: boolean;
  outageKind?: 'power' | 'water';
  repairCrewDispatched: boolean;
}

export const CITY_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export function getOperatingRuleForPlace(place: Pick<CityPlace, 'id' | 'name' | 'category' | 'subType' | 'hours' | 'source'>): VenueOperatingRule {
  const name = place.name;
  const st = place.subType;

  // Courts closed at weekends (weekday civic hours)
  if (st === 'court') {
    return { label: 'Mon–Fri · 09:30 – 17:30', openHour: 9.5, closeHour: 17.5, weekdaysOnly: true };
  }
  // Cemetery daylight hours (gate closes at dusk ~18:30)
  if (st === 'cemetery') {
    return { label: 'Daily · Dawn – Dusk (06:00 – 18:30)', openHour: 6.0, closeHour: 18.5, closeAtDusk: true };
  }
  // Nightclubs licensed hours (20:00 – 03:00, not 04:00)
  if (st === 'club' || name.includes('Night Club') || name === 'Midnight Lounge') {
    return { label: 'Licensed · 20:00 – 03:00', openHour: 20.0, closeHour: 3.0 };
  }
  // Schools, colleges, libraries, training centres: daytime only (closed late night)
  if (place.category === 'education' || st === 'library' || st === 'school' || st === 'preschool' || st === 'international-school') {
    return {
      label: st === 'library' ? 'Mon–Sun · 08:00 – 20:00' : 'Mon–Sat · 07:30 – 18:00',
      openHour: st === 'library' ? 8.0 : 7.5,
      closeHour: st === 'library' ? 20.0 : 18.0,
    };
  }
  // Hospitals vs day clinics & pharmacies:
  if (st === 'government-hospital' || st === 'private-hospital' || st === 'multispeciality-hospital' || st === 'emergency-care') {
    return {
      label: 'Emergency & ICU 24x7 · Day Clinics 08:00 – 20:00',
      openHour: 0,
      closeHour: 24,
      is24Hours: true,
      emergencyOnlyAtNight: true,
    };
  }
  if (st === 'clinic' || st === 'dental-hospital' || st === 'diagnostic-lab' || st === 'blood-bank') {
    return { label: 'Daytime Care · 08:00 – 20:00', openHour: 8.0, closeHour: 20.0 };
  }
  if (st === 'pharmacy') {
    const isEmergency24 = name.includes('24x7') || name.includes('CarePlus');
    return isEmergency24
      ? { label: 'Emergency Pharmacy · 24 Hours', openHour: 0, closeHour: 24, is24Hours: true }
      : { label: '08:00 – 22:00 (Emergency hatch CarePlus 24x7)', openHour: 8.0, closeHour: 22.0 };
  }
  if (st === 'atm') {
    return { label: '24x7 Self-Service Cash & Deposit', openHour: 0, closeHour: 24, is24Hours: true };
  }
  if (st === 'bank' || st === 'financial-institution') {
    return { label: 'Banking Counter · Mon–Fri 09:30 – 17:00', openHour: 9.5, closeHour: 17.0, weekdaysOnly: true };
  }
  if (place.category === 'emergency' || st === 'airport' || st === 'air-traffic-control' || st === 'petrol-pump' || place.category === 'accommodation' || place.category === 'residential') {
    return { label: '24 Hours Open', openHour: 0, closeHour: 24, is24Hours: true };
  }
  if (place.category === 'food-hospitality') {
    if (st === 'cafe' || st === 'tea-stall' || st === 'bakery' || st === 'juice-shop') {
      return { label: '06:30 – 22:00', openHour: 6.5, closeHour: 22.0 };
    }
    return { label: '11:00 – 23:30', openHour: 11.0, closeHour: 23.5 };
  }
  if (place.category === 'commercial' || place.category === 'automotive' || place.category === 'other-services') {
    return { label: '09:00 – 21:30', openHour: 9.0, closeHour: 21.5 };
  }
  if (place.category === 'government') {
    return { label: st === 'police-station' || st === 'police-hq' ? '24 Hours Dispatch' : 'Mon–Fri · 09:30 – 17:30', openHour: 9.5, closeHour: 17.5, is24Hours: st === 'police-station' || st === 'police-hq', weekdaysOnly: st !== 'police-station' && st !== 'police-hq' };
  }
  if (place.source === 'landmark') {
    return { label: '24 Hours Open', openHour: 0, closeHour: 24, is24Hours: true };
  }
  return { label: '08:00 – 22:00', openHour: 8.0, closeHour: 22.0 };
}

function stableHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Deterministic occasional power/water maintenance windows across city zones (~1.5% of facilities
 * at any given simulated hour window, always excluding hospitals, emergency services & 24x7 ATMs),
 * dispatching repair crews clearly indicated in building signage.
 */
export function evaluateCityOutage(
  place: Pick<CityPlace, 'id' | 'category' | 'subType' | 'source'>,
  timeOfDay: number,
  dayIndex = 2,
): { active: boolean; kind?: 'power' | 'water'; repairCrewDispatched: boolean } {
  if (
    place.category === 'healthcare' ||
    place.category === 'emergency' ||
    place.subType === 'atm' ||
    place.subType === 'airport' ||
    place.source === 'landmark'
  ) {
    return { active: false, repairCrewDispatched: false };
  }
  const slot = Math.floor(((timeOfDay % 24) + 24) % 24 / 3) + dayIndex * 8;
  const h = stableHash(`${place.id}:${slot}`);
  // ~1.8% maintenance/outage probability outside critical services
  if (h % 59 !== 0) {
    return { active: false, repairCrewDispatched: false };
  }
  return {
    active: true,
    kind: h % 2 === 0 ? 'power' : 'water',
    repairCrewDispatched: true,
  };
}

export function getVenueRuntimeStatus(
  place: CityPlace,
  timeOfDay: number,
  dayIndex = 2, // 0=Mon..6=Sun; default Wed
): VenueRuntimeStatus {
  const rule = getOperatingRuleForPlace(place);
  const h = ((timeOfDay % 24) + 24) % 24;
  const isWeekend = dayIndex === 5 || dayIndex === 6;

  // Outage check (landmarks & hospitals protected)
  const outage =
    place.source === 'landmark'
      ? { active: false, repairCrewDispatched: false }
      : evaluateCityOutage(place, h, dayIndex);
  if (outage.active) {
    return {
      state: 'outage',
      reason: `MAINTENANCE · ${outage.kind === 'water' ? 'Water main valve service' : 'Power grid repair'} crew on site`,
      scheduleLabel: rule.label,
      outageActive: true,
      outageKind: outage.kind,
      repairCrewDispatched: true,
    };
  }

  if (rule.weekdaysOnly && isWeekend) {
    return {
      state: 'closed',
      reason: 'CLOSED TODAY · Weekend civic closure (Reopens Mon)',
      scheduleLabel: rule.label,
      outageActive: false,
      repairCrewDispatched: false,
    };
  }

  if (rule.is24Hours) {
    if (rule.emergencyOnlyAtNight && (h < 8 || h >= 20)) {
      return {
        state: 'open',
        reason: 'ER & ICU OPEN 24x7 · Daytime Clinics Closed until 08:00',
        scheduleLabel: rule.label,
        outageActive: false,
        repairCrewDispatched: false,
      };
    }
    return {
      state: 'open',
      reason: 'OPEN 24 HOURS',
      scheduleLabel: rule.label,
      outageActive: false,
      repairCrewDispatched: false,
    };
  }

  const isOpen =
    rule.closeHour > rule.openHour
      ? h >= rule.openHour && h < rule.closeHour
      : h >= rule.openHour || h < rule.closeHour;

  if (!isOpen) {
    return {
      state: 'closed',
      reason: rule.closeAtDusk
        ? 'GATE CLOSED AT DUSK · Reopens at Dawn (06:00)'
        : `CLOSED NOW · Opens at ${String(Math.floor(rule.openHour)).padStart(2, '0')}:${String(Math.round((rule.openHour % 1) * 60)).padStart(2, '0')}`,
      scheduleLabel: rule.label,
      outageActive: false,
      repairCrewDispatched: false,
    };
  }

  return {
    state: 'open',
    reason: 'OPEN NOW',
    scheduleLabel: rule.label,
    outageActive: false,
    repairCrewDispatched: false,
  };
}

/**
 * Hour & weather crowd modulation:
 * - Commute waves (08–10, 17–19) & lunch plaza peaks (12–14) increase outdoor NPC ratios.
 * - Late night (00–05) drops street pedestrians sharply outside nightlife zones.
 * - Rain / heavy-rain / storm trims outdoor walkers & accelerates hurry speed.
 */
export function computeCrowdWeatherFactor(
  timeOfDay: number,
  weather: WeatherType,
): { activeRatio: number; speedMultiplier: number; preferredDistrictGoal: 'work' | 'lunch' | 'evening' | 'home' } {
  const h = ((timeOfDay % 24) + 24) % 24;
  let baseRatio = 0.72;
  let goal: 'work' | 'lunch' | 'evening' | 'home' = 'work';

  if (h >= 7.5 && h < 10.5) {
    baseRatio = 0.92;
    goal = 'work';
  } else if (h >= 12.0 && h < 14.5) {
    baseRatio = 1.0;
    goal = 'lunch';
  } else if (h >= 17.0 && h < 21.5) {
    baseRatio = 0.94;
    goal = 'evening';
  } else if (h >= 21.5 || h < 5.5) {
    baseRatio = 0.34;
    goal = 'home';
  }

  let weatherFactor = 1.0;
  let speedMultiplier = 1.0;
  if (weather === 'rain') {
    weatherFactor = 0.65;
    speedMultiplier = 1.24;
  } else if (weather === 'heavy-rain' || weather === 'storm') {
    weatherFactor = 0.42;
    speedMultiplier = 1.38;
  } else if (weather === 'fog') {
    weatherFactor = 0.78;
    speedMultiplier = 0.95;
  }

  return {
    activeRatio: Math.max(0.18, Math.min(1.0, baseRatio * weatherFactor)),
    speedMultiplier,
    preferredDistrictGoal: goal,
  };
}
