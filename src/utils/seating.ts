import type { CityPropSpec } from '../world/cityData';
import { getCityPlaceById } from '../config/cityPlaces';
import { getFacilityInteriorTheme, getFacilityThemeSeats } from '../interiors/facilityInteriorTheme';
import { CINEMA_ROWS, isPatronOccupiedSeat } from '../interiors/cinemaLayout';
import { buildUniversitySeats, type UniversityFloorId } from '../interiors/university/universityConfig';

export interface SeatSpot {
  id: string;
  label: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  seatHeight: number;
  standX: number;
  standZ: number;
}

export const SIDEWALK_SEAT_BASE_Y = 0.16;

function makeTransformedSpot(
  id: string,
  label: string,
  baseX: number,
  baseZ: number,
  rotY: number,
  localX: number,
  localSeatZ: number,
  localStandX: number,
  localStandZ: number,
  seatHeight = 0.5,
  groundY = 0,
  localYawOffset = 0,
): SeatSpot {
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  return {
    id,
    label,
    x: baseX + localX * cos + localSeatZ * sin,
    y: groundY,
    z: baseZ - localX * sin + localSeatZ * cos,
    yaw: rotY + localYawOffset,
    seatHeight,
    standX: baseX + localStandX * cos + localStandZ * sin,
    standZ: baseZ - localStandX * sin + localStandZ * cos,
  };
}

function addSofaSpots(
  out: SeatSpot[],
  prefix: string,
  label: string,
  x: number,
  z: number,
  rotY: number,
  width = 2.8,
  standForward = 1.08,
) {
  const offsets = width >= 2.2 ? [-0.78, 0, 0.78] : [0];
  offsets.forEach((lx, idx) => {
    out.push(
      makeTransformedSpot(
        `${prefix}-${idx}`,
        label,
        x,
        z,
        rotY,
        lx,
        0.1,
        lx,
        standForward,
        0.5,
        0,
      ),
    );
  });
}

export function getBuildingSeats(buildingId: string, floor: number): SeatSpot[] {
  const seats: SeatSpot[] = [];

  if (buildingId === 'personal-hq') {
    if (floor === 1) {
      addSofaSpots(seats, 'hq1-sofa-gallery', 'SOFA', -8.8, 2.0, -Math.PI / 2, 2.8, 0.92);
      addSofaSpots(seats, 'hq1-sofa-l', 'FOYER SOFA', -5.2, 7.5, Math.PI / 2, 2.6, 0.92);
      addSofaSpots(seats, 'hq1-sofa-r', 'FOYER SOFA', 5.2, 7.5, -Math.PI / 2, 2.6, 0.92);
      seats.push(
        makeTransformedSpot('hq1-chair-l', 'ATRIUM ARMCHAIR', -4.4, -8.5, Math.PI / 4, 0, 0.08, 0, 1.05, 0.5),
        makeTransformedSpot('hq1-chair-r', 'ATRIUM ARMCHAIR', 4.4, -8.5, -Math.PI / 4, 0, 0.08, 0, 1.05, 0.5),
      );
    } else if (floor === 25) {
      seats.push(
        makeTransformedSpot('hq25-exec-chair', 'COMMAND CHAIR', 0, -14.5, 0, 0, 0, -1.1, 0, 0.5),
        makeTransformedSpot('hq25-prog-chair', 'DEV CHAIR', -18.4, -9.0, -Math.PI / 2, 0, 0, 0, -0.95, 0.5),
        makeTransformedSpot('hq25-web-chair', 'WEB STUDIO CHAIR', 18.4, -9.0, Math.PI / 2, 0, 0, 0, -0.95, 0.5),
      );
      addSofaSpots(seats, 'hq25-sofa', 'ATRIUM SOFA', 0, 3.0, Math.PI, 3.0, 1.15);
    } else if (floor === 30 || floor === 144) {
      addSofaSpots(seats, `hq${floor}-sofa`, 'SKY TERRACE SOFA', 12.5, 4.0, -Math.PI / 2, 3.4, 1.1);
      seats.push(
        makeTransformedSpot(`hq${floor}-chair-1`, 'TERRACE LOUNGER', -13.5, 1.5, Math.PI / 2, 0, 0.08, 0, 1.08, 0.45),
        makeTransformedSpot(`hq${floor}-chair-2`, 'TERRACE LOUNGER', -13.5, 5.2, Math.PI / 2, 0, 0.08, 0, 1.08, 0.45),
      );
    } else {
      addSofaSpots(seats, `hq${floor}-sofa`, `FL ${floor} LOUNGE SOFA`, 0, 2.8, Math.PI, 2.8, 1.1);
      seats.push(
        makeTransformedSpot(`hq${floor}-desk-l`, `FL ${floor} WORKSTATION`, -12.6, -4.6, 0, 0, 0, -0.95, 0, 0.45),
        makeTransformedSpot(`hq${floor}-desk-r`, `FL ${floor} WORKSTATION`, 12.6, -4.6, Math.PI, 0, 0, 0.95, 0, 0.45),
      );
    }
    return seats;
  }

  switch (buildingId) {
    case 'youtube-studio':
      seats.push(
        makeTransformedSpot('studio-chair', 'STUDIO CHAIR', -7.5, 0.2, 0, 0, 0, 0, -0.95, 0.5),
      );
      break;
    case 'project-lab':
      [-7.5, 7.5].forEach((x, idx) => {
        seats.push(
          makeTransformedSpot(`lab-chair-${idx}`, 'OFFICE CHAIR', x, -3.5, Math.PI, 0, 0, 0, -1.0, 0.5),
        );
      });
      break;
    case 'harbor-commerce':
      [-7.2, 7.2].forEach((x, idx) => {
        seats.push(
          makeTransformedSpot(`commerce-chair-${idx}`, 'DISPATCH CHAIR', x, -3.4, Math.PI, 0, 0, 0, -1.0, 0.5),
        );
      });
      addSofaSpots(seats, 'commerce-lounge', 'COMMERCE SOFA', -9.2, 4.5, Math.PI / 2, 2.8, 0.95);
      break;
    case 'gaming-center':
      addSofaSpots(seats, 'game-sofa-w', 'LOUNGE SOFA', -8, 5, Math.PI / 2, 2.6, 1.05);
      addSofaSpots(seats, 'game-sofa-s', 'LOUNGE SOFA', -4.5, 7.2, Math.PI, 2.2, 1.05);
      break;
    case 'grand-cinema': {
      for (const row of CINEMA_ROWS) {
        row.seatXs.forEach((x, col) => {
          if (isPatronOccupiedSeat(row.index, col)) return;
          const seatLabel = row.vip ? `VIP RECLINER ${row.label.replace('VIP ', '')}-${col + 1}` : `CINEMA ${row.label}-${col + 1}`;
          seats.push(
            makeTransformedSpot(
              `cinema-${row.index}-${col}`,
              seatLabel,
              x,
              row.seatZ,
              Math.PI,
              0,
              row.vip ? 0.06 : 0.04,
              0,
              row.seatZ - row.standZ,
              row.vip ? 0.44 : 0.48,
              row.y,
            ),
          );
        });
      }
      addSofaSpots(seats, 'cinema-foyer-sofa', 'LOBBY LOUNGE SOFA', 15.4, 18.8, -Math.PI / 2, 2.6, 1.0);
      break;
    }
    case 'open-university': {
      const uniFloor: UniversityFloorId = floor === 1 || floor === 2 ? floor : 0;
      seats.push(...buildUniversitySeats(uniFloor));
      break;
    }
    case 'tech-campus':
      for (const [x, z] of [
        [-7, -3],
        [7, -3],
        [-7, 4],
        [7, 4],
      ]) {
        seats.push(
          makeTransformedSpot(`campus-l-${x}-${z}`, 'WORKSTATION CHAIR', x - 0.9, z + 1.0, Math.PI, 0, 0, -0.85, -0.2, 0.5),
          makeTransformedSpot(`campus-r-${x}-${z}`, 'WORKSTATION CHAIR', x + 0.9, z + 1.0, Math.PI, 0, 0, 0.85, -0.2, 0.5),
        );
      }
      break;
    case 'social-hub':
      for (const z of [-6, 2]) {
        addSofaSpots(seats, `social-sofa-${z}`, 'CAFE SOFA', -10, z, Math.PI / 2, 2.6, 0.9);
      }
      for (const z of [-3, -1.5, 0, 1.5, 3]) {
        seats.push(
          makeTransformedSpot(`social-stool-${z}`, 'CAFE BARSTOOL', 10.1, z, Math.PI / 2, 0, 0, 0, -0.85, 0.78),
        );
      }
      break;
    case 'soundstage':
      seats.push(
        makeTransformedSpot('sound-mixer-chair', 'PRODUCER CHAIR', 0, -9.2, Math.PI, 0, 0, 0, -0.95, 0.5),
      );
      addSofaSpots(seats, 'sound-sofa', 'ACOUSTIC SOFA', -7.5, 2.5, Math.PI / 2, 3.0, 0.92);
      break;
    default: {
      const place = getCityPlaceById(buildingId);
      if (place && place.source !== 'landmark') {
        seats.push(...getFacilityThemeSeats(getFacilityInteriorTheme(place), place.id));
      }
      break;
    }
  }

  return seats;
}

export function getOutdoorSeats(props: CityPropSpec[]): SeatSpot[] {
  const seats: SeatSpot[] = [];

  for (const p of props) {
    if (p.kind === 'park-bench') {
      [-0.52, 0.52].forEach((lx, idx) => {
        seats.push(
          makeTransformedSpot(
            `${p.id}-s${idx}`,
            'PARK BENCH',
            p.x,
            p.z,
            p.rotY,
            lx,
            0.05,
            lx,
            0.95,
            0.5,
            SIDEWALK_SEAT_BASE_Y,
          ),
        );
      });
    } else if (p.kind === 'cafe-patio') {
      const groundY = SIDEWALK_SEAT_BASE_Y + (p.z > 500 ? 0.205 : 0);
      for (const tx of [-1.5, 1.5]) {
        for (const cx of [-0.85, 0.85]) {
          const localYaw = cx < 0 ? Math.PI / 2 : -Math.PI / 2;
          const standLx = tx + cx + (cx < 0 ? -0.78 : 0.78);
          seats.push(
            makeTransformedSpot(
              `${p.id}-t${tx}-c${cx}`,
              'CAFE CHAIR',
              p.x,
              p.z,
              p.rotY,
              tx + cx,
              0,
              standLx,
              0,
              0.52,
              groundY,
              localYaw,
            ),
          );
        }
      }
    }
  }

  return seats;
}

export function findNearestSeat(
  px: number,
  pz: number,
  seats: SeatSpot[],
  maxDist = 2.35,
): SeatSpot | null {
  let best: SeatSpot | null = null;
  let bestD = maxDist;
  for (const seat of seats) {
    const d = Math.hypot(px - seat.x, pz - seat.z);
    if (d < bestD) {
      bestD = d;
      best = seat;
    }
  }
  return best;
}
