import { useMemo } from 'react';
import { useGameStore } from '../../store/useGameStore';
import {
  getRoomAtPosition,
  getUniversityQualityProfile,
  isUniversityRoomVisible,
  UNIVERSITY_FLOORS,
  type UniversityFloorId,
} from './universityConfig';
import { UniversityGeometry } from './UniversityGeometry';
import { UniversityLighting } from './UniversityLighting';
import {
  CafeteriaFactory,
  ClassroomFactory,
  FacultyOfficeFactory,
  LectureHallFactory,
  LibraryFactory,
  LobbyFactory,
  RestroomFactory,
  SeminarRoomFactory,
} from './UniversityRooms';

/**
 * 3-Floor Config-Driven Open University Campus Building (60m x 30m per floor):
 * - Ground Floor: Main Lobby, 120-Seat Tiered Lecture Hall A, Classroom 101, Commons Cafe, Restroom, Stairs/Elevator
 * - First Floor: University Library (instanced books + lamps + carrels), Seminar 201 & 203, Classroom 202, Quiet Study
 * - Second Floor: 5 Faculty Offices (with nameplates & personal props), Senate Boardroom 302, Archive, Classroom 301
 */
export function OpenUniversityBuilding({ playerX, playerZ }: { playerX: number; playerZ: number }) {
  const universityFloor = useGameStore((s) => s.universityFloor) as UniversityFloorId;
  const universityOpenDoors = useGameStore((s) => s.universityOpenDoors);
  const timeOfDay = useGameStore((s) => s.timeOfDay);
  const quality = useGameStore((s) => s.quality);

  const floorCfg = UNIVERSITY_FLOORS[universityFloor];
  const profile = getUniversityQualityProfile(quality);
  const { room: activeRoom } = getRoomAtPosition(universityFloor, playerX, playerZ);
  const ax = (activeRoom.bounds.xMin + activeRoom.bounds.xMax) * 0.5;
  const az = (activeRoom.bounds.zMin + activeRoom.bounds.zMax) * 0.5;

  const h = ((timeOfDay % 24) + 24) % 24;
  const isNight = h < 6 || h > 19.2;

  const visibleRooms = useMemo(
    () => floorCfg.rooms.filter((r) => isUniversityRoomVisible(r, activeRoom, quality)),
    [floorCfg, activeRoom, quality],
  );

  return (
    <group>
      <UniversityLighting activeRoom={activeRoom} timeOfDay={timeOfDay} />
      <UniversityGeometry
        floor={universityFloor}
        visibleRooms={visibleRooms}
        openDoors={universityOpenDoors}
        trofferGlowIntensity={profile.trofferGlowIntensity}
        isNight={isNight}
      />

      {visibleRooms.map((room) => {
        const cx = (room.bounds.xMin + room.bounds.xMax) * 0.5;
        const cz = (room.bounds.zMin + room.bounds.zMax) * 0.5;
        const showDetails =
          room.id === activeRoom.id || Math.hypot(cx - ax, cz - az) <= profile.detailLodDistance;

        switch (room.type) {
          case 'lecture-hall':
            return <LectureHallFactory key={room.id} showDetails={showDetails} />;
          case 'classroom':
            return <ClassroomFactory key={room.id} room={room} showDetails={showDetails} />;
          case 'seminar':
            return <SeminarRoomFactory key={room.id} room={room} />;
          case 'library':
            return <LibraryFactory key={room.id} room={room} showDetails={showDetails} />;
          case 'faculty-office':
            return <FacultyOfficeFactory key={room.id} room={room} showDetails={showDetails} />;
          case 'cafeteria':
            return <CafeteriaFactory key={room.id} room={room} />;
          case 'restroom':
            return <RestroomFactory key={room.id} room={room} />;
          case 'lobby':
            return <LobbyFactory key={room.id} room={room} />;
          case 'corridor':
          case 'core':
          default:
            return null;
        }
      })}
    </group>
  );
}
