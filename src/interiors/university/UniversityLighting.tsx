import { useMemo } from 'react';
import { useGameStore } from '../../store/useGameStore';
import { getUniversityQualityProfile, type RoomConfig } from './universityConfig';

interface UniversityLightingProps {
  activeRoom: RoomConfig;
  timeOfDay: number;
}

/**
 * Calibrated institutional lighting rig for Open University:
 * - Capped ambient & hemisphere balance so walls (<=0.85 albedo) never overexpose
 * - Day/sunset/night solar progression driving window shafts & artificial corridor dimming
 * - Bounded real Three.js light count scaled by user graphics quality preset
 */
export function UniversityLighting({ activeRoom, timeOfDay }: UniversityLightingProps) {
  const quality = useGameStore((s) => s.quality);
  const profile = getUniversityQualityProfile(quality);

  const solarState = useMemo(() => {
    const h = ((timeOfDay % 24) + 24) % 24;
    const isDay = h >= 6.5 && h <= 18.5;
    const isGolden = (h >= 6 && h < 8.5) || (h > 16.5 && h <= 19.2);
    const isNight = !isDay && !isGolden;

    const sunDirIntensity = isNight ? 0.08 : isGolden ? 0.72 : 1.05;
    const sunColor = isGolden ? '#ffd199' : isNight ? '#7c96c2' : '#f4f7fb';
    const skyColor = isNight ? '#24324d' : isGolden ? '#f6d5a9' : '#d5e4f5';
    const groundColor = '#3f3830';
    const fillDimFactor = isNight ? 0.52 : 1.0;

    return { isNight, sunDirIntensity, sunColor, skyColor, groundColor, fillDimFactor };
  }, [timeOfDay]);

  const roomCenterX = (activeRoom.bounds.xMin + activeRoom.bounds.xMax) * 0.5;
  const roomCenterZ = (activeRoom.bounds.zMin + activeRoom.bounds.zMax) * 0.5;

  // Color temperature by campus space: warm lobby/cafe, neutral-cool classrooms/offices, dimmer cool restroom
  const fixtureColor =
    activeRoom.type === 'lobby' || activeRoom.type === 'cafeteria'
      ? '#ffdfba'
      : activeRoom.type === 'restroom'
        ? '#e2ecff'
        : '#f2f5f7';

  const baseFixtureIntensity =
    activeRoom.type === 'restroom'
      ? 2.2
      : activeRoom.type === 'cafeteria' || activeRoom.type === 'lobby'
        ? 4.6
        : 3.6;

  const wearScale = Math.max(0.75, 1 - activeRoom.wear * 0.25);
  const activeIntensity = baseFixtureIntensity * solarState.fillDimFactor * wearScale;

  return (
    <group>
      {/* Balanced architectural ambient preventing crushed shadows without washing out surfaces */}
      <hemisphereLight
        args={[solarState.skyColor, solarState.groundColor, solarState.isNight ? 0.22 : 0.42]}
      />

      {/* Primary daylight shaft casting crisp institutional shadows bounded by quality profile */}
      <directionalLight
        position={[14, 18, solarState.isNight ? 10 : -16]}
        intensity={solarState.sunDirIntensity * profile.windowBounceIntensity}
        color={solarState.sunColor}
        castShadow
        shadow-mapSize-width={profile.shadowMapSize}
        shadow-mapSize-height={profile.shadowMapSize}
        shadow-camera-left={-32}
        shadow-camera-right={32}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
        shadow-camera-near={1}
        shadow-camera-far={65}
        shadow-bias={-0.0005}
        shadow-normalBias={0.03}
        shadow-radius={2}
      />

      {/* Active room key fill light (follows current explored room cleanly without scene-wide light bloat) */}
      <pointLight
        position={[roomCenterX, Math.max(2.6, activeRoom.ceilingHeight - 0.5), roomCenterZ]}
        intensity={activeIntensity}
        distance={22}
        decay={1.8}
        color={fixtureColor}
      />

      {/* Secondary corridor / opposite wing bounce light allowed on MEDIUM+ presets */}
      {profile.activeLightCount >= 2 && (
        <pointLight
          position={[0, 2.9, 0]}
          intensity={solarState.isNight ? 1.6 : 2.6}
          distance={26}
          decay={1.8}
          color={solarState.isNight ? '#fbbf24' : '#edf2f7'}
        />
      )}

      {/* Lecture hall / library secondary bounce light on HIGH+ presets */}
      {profile.activeLightCount >= 3 && (
        <pointLight
          position={[-20, 3.8, -2]}
          intensity={2.8 * solarState.fillDimFactor}
          distance={24}
          decay={1.8}
          color="#f4f6f8"
        />
      )}
    </group>
  );
}
