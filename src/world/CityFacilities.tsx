import { useMemo } from 'react';
import * as THREE from 'three';
import { CATEGORY_MAP, SUBTYPE_META } from '../config/cityCatalog';
import { getSurfaceHeight, SIDEWALK_HEIGHT } from '../config/cityLayout';
import { getCityPlaceById } from '../config/cityPlaces';
import { CITY_FACILITIES, type CityFacilitySpec } from '../config/cityPlacesData';
import { useGameStore } from '../store/useGameStore';
import { PlazaFoodCourtScene } from './PlazaFoodCourtScene';

const matCache = new Map<string, THREE.MeshStandardMaterial>();
function mat(
  color: string,
  roughness = 0.78,
  metalness = 0.08,
  emissive?: string,
  emissiveIntensity = 0.35,
  opacity?: number,
): THREE.MeshStandardMaterial {
  const key = `${color}|${roughness}|${metalness}|${emissive ?? ''}|${emissiveIntensity}|${opacity ?? 1}`;
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      emissive: emissive ?? '#000000',
      emissiveIntensity: emissive ? emissiveIntensity : 0,
      transparent: opacity !== undefined && opacity < 1,
      opacity: opacity ?? 1,
    });
    matCache.set(key, m);
  }
  return m;
}

const signTexCache = new Map<string, THREE.CanvasTexture>();
function getSignTex(text: string, bg: string, fg: string): THREE.CanvasTexture {
  const key = `${text}|${bg}|${fg}`;
  let tex = signTexCache.get(key);
  if (!tex) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 96;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.strokeStyle = fg;
      ctx.lineWidth = 3;
      ctx.strokeRect(3, 3, c.width - 6, c.height - 6);
      ctx.fillStyle = fg;
      ctx.font = '700 38px "Oswald", "Arial Narrow", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text.slice(0, 28), c.width / 2, c.height / 2 + 2, c.width - 24);
    }
    tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 2;
    signTexCache.set(key, tex);
  }
  return tex;
}

const GLASS = mat('#1d2d3e', 0.1, 0.45, '#9ec5e8', 0.14, 0.88);
const TRIM = mat('#2c3542', 0.45, 0.25);
const STONE = mat('#ded7c7', 0.85, 0.04);
const WHITE = mat('#f1f5f9', 0.72, 0.06);
const SLATE = mat('#3f4854', 0.7, 0.2);
const GOLD = mat('#eab308', 0.26, 0.78, '#f59e0b', 0.22);
const GREEN = mat('#3b6e3f', 0.9, 0.02);
const POOL_WATER = mat('#1491b2', 0.15, 0.12, '#0ea5e9', 0.18, 0.92);
const ASPHALT = mat('#272c34', 0.94, 0.05);

export function AirplaneModel({
  scale = 1,
  livery = '#0284c7',
  withGear = true,
  widebody = true,
  cabinDoorOpen = false,
  boardingActive = false,
}: {
  scale?: number;
  livery?: string;
  withGear?: boolean;
  widebody?: boolean;
  cabinDoorOpen?: boolean;
  boardingActive?: boolean;
}) {
  const liveryMat = mat(livery, 0.34, 0.28);
  const darkFanMat = mat('#1e293b', 0.4, 0.72);
  const chromeMat = mat('#e2e8f0', 0.22, 0.85);
  const wingMat = mat('#dce3ec', 0.38, 0.48);
  const flapMat = mat('#94a3b8', 0.45, 0.5);
  const windowStripMat = mat('#bae6fd', 0.12, 0.2, '#7dd3fc', 0.75);
  const beaconRed = mat('#ef4444', 0.2, 0.1, '#ef4444', boardingActive ? 2.2 : 1.15);
  const beaconGreen = mat('#22c55e', 0.2, 0.1, '#22c55e', boardingActive ? 2.0 : 1.15);
  const cabinGlow = mat('#fef3c7', 0.25, 0.1, '#fde68a', boardingActive ? 1.5 : 0.85);
  const hullRadius = widebody ? 2.02 : 1.68;
  const fuseLen = widebody ? 23.2 : 20.4;
  const wingY = withGear ? (widebody ? 2.68 : 2.25) : 0;

  return (
    <group scale={scale}>
      {/* Main Pressurized Fuselage */}
      <mesh position={[0, wingY, 0]} rotation={[0, 0, Math.PI / 2]} material={WHITE} castShadow receiveShadow>
        <cylinderGeometry args={[hullRadius, hullRadius * 0.92, fuseLen, 22]} />
      </mesh>

      {/* Belly Center Wing Box Fairing */}
      <mesh position={[-0.2, wingY - hullRadius * 0.52, 0]} material={wingMat} castShadow>
        <boxGeometry args={[9.2, hullRadius * 0.95, hullRadius * 1.9]} />
      </mesh>

      {/* Swept Nose Radome + Cockpit Section */}
      <mesh position={[fuseLen * 0.5 + 2.6, wingY - 0.14, 0]} rotation={[0, 0, -Math.PI / 2]} material={WHITE} castShadow>
        <coneGeometry args={[hullRadius, 5.4, 22]} />
      </mesh>
      <mesh position={[fuseLen * 0.5 + 4.85, wingY - 0.22, 0]} rotation={[0, 0, -Math.PI / 2]} material={darkFanMat}>
        <coneGeometry args={[hullRadius * 0.28, 1.1, 14]} />
      </mesh>

      {/* Tapered Tail Cone & APU Exhaust */}
      <mesh position={[-fuseLen * 0.5 - 2.35, wingY + 0.18, 0]} rotation={[0, 0, Math.PI / 2]} material={liveryMat} castShadow>
        <coneGeometry args={[hullRadius * 0.92, 4.9, 20]} />
      </mesh>

      {/* Wrap-Around Multi-Pane Cockpit Windshield */}
      <mesh position={[fuseLen * 0.5 + 0.55, wingY + hullRadius * 0.42, 0]} material={GLASS}>
        <boxGeometry args={[2.1, hullRadius * 0.44, hullRadius * 1.12]} />
      </mesh>

      {/* Dual-Side Airline Livery Cheatline & Illuminated Passenger Windows */}
      <mesh position={[-0.4, wingY + 0.08, 0]} material={liveryMat}>
        <boxGeometry args={[fuseLen * 0.88, 0.42, hullRadius * 2.02]} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={`cabin-${side}`}>
          <mesh position={[0.2, wingY + 0.46, side * (hullRadius * 0.995)]} material={windowStripMat}>
            <boxGeometry args={[fuseLen * 0.78, 0.34, 0.06]} />
          </mesh>
          {/* Forward L1 & Rear L2 Door Frames */}
          <mesh position={[fuseLen * 0.36, wingY + 0.15, side * (hullRadius * 1.0)]} material={flapMat}>
            <boxGeometry args={[1.05, 1.85, 0.08]} />
          </mesh>
          <mesh position={[-fuseLen * 0.34, wingY + 0.15, side * (hullRadius * 1.0)]} material={flapMat}>
            <boxGeometry args={[0.98, 1.75, 0.08]} />
          </mesh>
        </group>
      ))}

      {/* Glowing Open Port-Side L1 Boarding Cabin Vestibule when docked at gate */}
      {cabinDoorOpen && (
        <group position={[fuseLen * 0.36, wingY + 0.18, -(hullRadius * 1.01)]}>
          <mesh material={cabinGlow}>
            <boxGeometry args={[1.15, 1.92, 0.14]} />
          </mesh>
          <mesh position={[-0.78, 0, -0.35]} rotation={[0, -0.45, 0]} material={WHITE} castShadow>
            <boxGeometry args={[0.16, 1.88, 0.95]} />
          </mesh>
        </group>
      )}

      {/* Main Swept Wings, Winglets & High-Bypass Twin/Quad Turbofans */}
      {[-1, 1].map((side) => (
        <group key={`wing-${side}`}>
          <mesh
            position={[-0.9, wingY - 0.32, side * 6.0]}
            rotation={[0, side * -0.3, 0]}
            material={wingMat}
            castShadow
            receiveShadow
          >
            <boxGeometry args={[4.2, 0.34, 11.0]} />
          </mesh>
          {/* Winglet */}
          <mesh position={[-2.9, wingY + 0.45, side * 11.2]} rotation={[side * 0.24, side * -0.15, 0]} material={liveryMat} castShadow>
            <boxGeometry args={[1.55, 1.65, 0.28]} />
          </mesh>
          {/* Navigation Wingtip Strobe */}
          <mesh position={[-3.05, wingY + 1.28, side * 11.4]} material={side < 0 ? beaconRed : beaconGreen}>
            <sphereGeometry args={[0.26, 10, 10]} />
          </mesh>
          {/* Inner Large High-Bypass Turbofan */}
          <group position={[0.7, wingY - 1.25, side * 4.55]}>
            <mesh rotation={[0, 0, Math.PI / 2]} material={WHITE} castShadow>
              <cylinderGeometry args={[0.92, 0.82, 3.3, 16]} />
            </mesh>
            <mesh position={[1.66, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={chromeMat}>
              <cylinderGeometry args={[0.94, 0.92, 0.18, 16]} />
            </mesh>
            <mesh position={[1.76, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={darkFanMat}>
              <cylinderGeometry args={[0.74, 0.74, 0.14, 14]} />
            </mesh>
          </group>
          {/* Outer Engine for Heavy Widebody Jets */}
          {widebody && (
            <group position={[-0.75, wingY - 1.15, side * 7.8]}>
              <mesh rotation={[0, 0, Math.PI / 2]} material={WHITE} castShadow>
                <cylinderGeometry args={[0.76, 0.68, 2.75, 14]} />
              </mesh>
              <mesh position={[1.38, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={chromeMat}>
                <cylinderGeometry args={[0.78, 0.76, 0.16, 14]} />
              </mesh>
              <mesh position={[1.46, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={darkFanMat}>
                <cylinderGeometry args={[0.6, 0.6, 0.12, 12]} />
              </mesh>
            </group>
          )}
        </group>
      ))}

      {/* Tall Vertical Tail Stabilizer + Beacon + Horizontal Tailplanes */}
      <mesh position={[-fuseLen * 0.5 - 1.05, wingY + 3.85, 0]} rotation={[0, 0, 0.34]} material={liveryMat} castShadow>
        <boxGeometry args={[4.2, 6.2, 0.4]} />
      </mesh>
      <mesh position={[-fuseLen * 0.5 - 2.1, wingY + 6.9, 0]} material={beaconRed}>
        <sphereGeometry args={[0.24, 10, 10]} />
      </mesh>
      <mesh position={[-fuseLen * 0.5 - 1.5, wingY + 0.55, 0]} material={wingMat} castShadow>
        <boxGeometry args={[2.5, 0.28, 8.8]} />
      </mesh>

      {/* Landing Gear: Dual Nose Gear + Twin/Quad Main Bogies */}
      {withGear && (
        <group>
          {[
            [fuseLen * 0.42, 0, false],
            [-1.1, -2.55, true],
            [-1.1, 2.55, true],
          ].map(([gx, gz, isMain], idx) => (
            <group key={idx} position={[Number(gx), 0.52, Number(gz)]}>
              <mesh position={[0, 0.62, 0]} material={chromeMat}>
                <cylinderGeometry args={[0.17, 0.17, widebody ? 1.55 : 1.25, 10]} />
              </mesh>
              <mesh position={[isMain ? -0.35 : 0, 0, -0.22]} rotation={[Math.PI / 2, 0, 0]} material={darkFanMat} castShadow>
                <cylinderGeometry args={[0.48, 0.48, 0.34, 12]} />
              </mesh>
              <mesh position={[isMain ? -0.35 : 0, 0, 0.22]} rotation={[Math.PI / 2, 0, 0]} material={darkFanMat} castShadow>
                <cylinderGeometry args={[0.48, 0.48, 0.34, 12]} />
              </mesh>
              {isMain && (
                <>
                  <mesh position={[0.42, 0, -0.22]} rotation={[Math.PI / 2, 0, 0]} material={darkFanMat} castShadow>
                    <cylinderGeometry args={[0.48, 0.48, 0.34, 12]} />
                  </mesh>
                  <mesh position={[0.42, 0, 0.22]} rotation={[Math.PI / 2, 0, 0]} material={darkFanMat} castShadow>
                    <cylinderGeometry args={[0.48, 0.48, 0.34, 12]} />
                  </mesh>
                </>
              )}
            </group>
          ))}
        </group>
      )}
    </group>
  );
}

function facingYaw(facing: CityFacilitySpec['facing']): number {
  switch (facing) {
    case 'south':
      return 0;
    case 'north':
      return Math.PI;
    case 'east':
      return Math.PI * 0.5;
    case 'west':
      return -Math.PI * 0.5;
  }
}

function FacilitySign({
  text,
  bg,
  fg,
  w,
  h,
  y,
  z,
}: {
  text: string;
  bg: string;
  fg: string;
  w: number;
  h: number;
  y: number;
  z: number;
}) {
  const tex = useMemo(() => getSignTex(text.toUpperCase(), bg, fg), [text, bg, fg]);
  return (
    <mesh position={[0, y, z]}>
      <planeGeometry args={[w, h]} />
      <meshStandardMaterial map={tex} emissive={fg} emissiveMap={tex} emissiveIntensity={0.28} />
    </mesh>
  );
}

function IlluminatedDoorway({
  width = 4.6,
  height = 3.5,
  z,
  accent,
  withCanopy = true,
}: {
  width?: number;
  height?: number;
  z: number;
  accent: string;
  withCanopy?: boolean;
}) {
  const frameMat = TRIM;
  const glowMat = mat('#fef3c7', 0.2, 0.05, '#fbbf24', 0.72);
  const doorGlassMat = mat('#0b1626', 0.08, 0.55, accent, 0.42);
  const barMat = mat('#e2e8f0', 0.22, 0.85);
  const matWelcome = mat(accent, 0.45, 0.25, accent, 0.9);
  return (
    <group position={[0, 0, z]}>
      {/* Warm lit vestibule backdrop visible through glass doors */}
      <mesh position={[0, height * 0.5, 0]} material={glowMat}>
        <planeGeometry args={[width, height]} />
      </mesh>
      <mesh position={[0, height * 0.5, 0.04]} material={doorGlassMat}>
        <planeGeometry args={[width - 0.28, height - 0.16]} />
      </mesh>
      {/* Door perimeter mullions + center seam + pull handles */}
      {[-width * 0.5, 0, width * 0.5].map((mx, idx) => (
        <mesh key={idx} position={[mx, height * 0.5, 0.08]} material={frameMat}>
          <boxGeometry args={[0.16, height + 0.12, 0.18]} />
        </mesh>
      ))}
      <mesh position={[0, height + 0.04, 0.08]} material={frameMat}>
        <boxGeometry args={[width + 0.3, 0.18, 0.2]} />
      </mesh>
      {[-0.24, 0.24].map((hx, idx) => (
        <mesh key={idx} position={[hx, 1.35, 0.14]} material={barMat}>
          <boxGeometry args={[0.06, 0.75, 0.08]} />
        </mesh>
      ))}
      {/* Glowing entry threshold runner outside doors */}
      <mesh position={[0, 0.04, 0.55]} rotation={[-Math.PI / 2, 0, 0]} material={matWelcome}>
        <planeGeometry args={[width + 0.8, 1.1]} />
      </mesh>
      {withCanopy && (
        <group>
          <mesh position={[0, height + 0.35, 0.9]} material={frameMat} castShadow>
            <boxGeometry args={[width + 1.8, 0.28, 2.0]} />
          </mesh>
          <mesh position={[0, height + 0.21, 1.88]} material={mat(accent, 0.35, 0.2, accent)}>
            <boxGeometry args={[width + 1.8, 0.08, 0.08]} />
          </mesh>
        </group>
      )}
    </group>
  );
}

function FacilityArchitecture({ fac }: { fac: CityFacilitySpec }) {
  const subMeta = SUBTYPE_META[fac.subType];
  const catMeta = CATEGORY_MAP[subMeta.category];
  const arch = subMeta.archKind;
  const yaw = facingYaw(fac.facing);
  const localW = fac.facing === 'east' || fac.facing === 'west' ? fac.d : fac.w;
  const localD = fac.facing === 'east' || fac.facing === 'west' ? fac.w : fac.d;
  const h = fac.h;
  const wallColor = fac.color ?? '#dce2e8';
  const accent = fac.trimColor ?? catMeta.color;
  const wallMat = mat(wallColor, 0.78, 0.08);
  const accentMat = mat(accent, 0.48, 0.25);
  const roofMat = mat('#475569', 0.65, 0.25);
  const frontZ = localD * 0.5;
  const signW = Math.min(localW - 2, 18);
  const signH = Math.max(1.4, Math.min(2.6, signW * 0.18));

  const groundY = fac.z > 650 ? getSurfaceHeight(fac.x, fac.z) : fac.z > 430 ? 0.16 : SIDEWALK_HEIGHT;

  if (
    fac.isBuildingShell ||
    fac.id === 'fac-palmwood-house-1' ||
    fac.id === 'fac-palmwood-house-2' ||
    fac.id === 'fac-palmwood-house-3' ||
    fac.id === 'fac-palmwood-house-4'
  ) {
    const signY = fac.id.startsWith('fac-palmwood-house-') ? 1.8 : 4.9;
    const signW = fac.id.startsWith('fac-palmwood-house-') ? 6.5 : Math.min(localW - 3, 20);
    const signH = fac.id.startsWith('fac-palmwood-house-') ? 1.05 : 2.2;
    const signZ = fac.id.startsWith('fac-palmwood-house-') ? frontZ + 0.35 : frontZ + 0.16;
    return (
      <group position={[fac.x, groundY, fac.z]} rotation={[0, yaw, 0]}>
        <FacilitySign
          text={fac.name}
          bg="#0b1320"
          fg={accent}
          w={signW}
          h={signH}
          y={signY}
          z={signZ}
        />
      </group>
    );
  }

  if (
    fac.id === 'fac-central-plaza-park' ||
    fac.id === 'fac-midtown-botanical-garden' ||
    fac.id === 'fac-university-quad-park' ||
    fac.id === 'fac-palmwood-pond-park' ||
    fac.id === 'fac-university-stadium' ||
    fac.id === 'fac-harbor-warehouse' ||
    fac.id === 'fac-east-industrial-estate'
  ) {
    return (
      <group position={[fac.x, groundY, fac.z]} rotation={[0, yaw, 0]}>
        <FacilitySign
          text={fac.name}
          bg="#0b1320"
          fg={accent}
          w={14}
          h={1.9}
          y={2.4}
          z={frontZ - 1.5}
        />
        <mesh position={[-6.4, 1.2, frontZ - 1.5]} material={TRIM} castShadow>
          <cylinderGeometry args={[0.14, 0.14, 2.4, 8]} />
        </mesh>
        <mesh position={[6.4, 1.2, frontZ - 1.5]} material={TRIM} castShadow>
          <cylinderGeometry args={[0.14, 0.14, 2.4, 8]} />
        </mesh>
      </group>
    );
  }

  if (fac.id === 'fac-eclipse-vip-plaza') {
    return (
      <group position={[fac.x, groundY, fac.z]} rotation={[0, yaw, 0]}>
        <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} material={ASPHALT} receiveShadow>
          <planeGeometry args={[localW, localD]} />
        </mesh>
        <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mat('#831843', 0.82)}>
          <planeGeometry args={[8, localD - 2]} />
        </mesh>
        {[-16, 16].map((lx) => (
          <group key={lx} position={[lx, 0, 0]}>
            <mesh position={[0, 0.45, 0]} material={SLATE} castShadow>
              <boxGeometry args={[12, 0.9, 6]} />
            </mesh>
            <mesh position={[0, 3.4, 0]} material={mat('#18181b', 0.4, 0.3)} castShadow>
              <boxGeometry args={[13, 0.35, 7]} />
            </mesh>
            <mesh position={[0, 3.25, 3.55]} material={mat('#ec4899', 0.25, 0.3, '#ec4899')}>
              <boxGeometry args={[13, 0.14, 0.14]} />
            </mesh>
            {[-5.5, 5.5].map((px) => (
              <mesh key={px} position={[px, 1.7, 2.8]} material={GOLD} castShadow>
                <cylinderGeometry args={[0.16, 0.18, 3.4, 8]} />
              </mesh>
            ))}
          </group>
        ))}
        <mesh position={[-5.2, 2.4, frontZ - 1.5]} material={GOLD} castShadow>
          <boxGeometry args={[0.35, 4.8, 0.35]} />
        </mesh>
        <mesh position={[5.2, 2.4, frontZ - 1.5]} material={GOLD} castShadow>
          <boxGeometry args={[0.35, 4.8, 0.35]} />
        </mesh>
        <mesh position={[0, 4.8, frontZ - 1.5]} material={mat('#141824', 0.35, 0.4)} castShadow>
          <boxGeometry args={[11.6, 0.45, 1.2]} />
        </mesh>
        <FacilitySign text="ECLIPSE VIP LOUNGE" bg="#090b12" fg="#f472b6" w={10.8} h={1.55} y={4.0} z={frontZ - 0.85} />
      </group>
    );
  }

  if (fac.id === 'fac-freecity-drift-circuit' || fac.id === 'fac-freecity-intl-airport') {
    return <group />;
  }

  if (fac.id === 'fac-plaza-food-court') {
    return <PlazaFoodCourtScene fac={fac} />;
  }

  if (fac.subType === 'residential-street') {
    return (
      <group position={[fac.x, groundY, fac.z]} rotation={[0, yaw, 0]}>
        <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} material={STONE} receiveShadow>
          <planeGeometry args={[localW, localD]} />
        </mesh>
        <mesh position={[-localW * 0.42, 2.2, 0]} material={TRIM} castShadow>
          <cylinderGeometry args={[0.14, 0.16, 4.4, 8]} />
        </mesh>
        <mesh position={[localW * 0.42, 2.2, 0]} material={TRIM} castShadow>
          <cylinderGeometry args={[0.14, 0.16, 4.4, 8]} />
        </mesh>
        <FacilitySign text={fac.name} bg="#052e16" fg="#86efac" w={5.6} h={1.25} y={3.8} z={0.12} />
      </group>
    );
  }

  let body: React.ReactNode = null;

  switch (arch) {
    case 'hospital-tower':
      body = (
        <group>
          <mesh position={[0, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 2, h, localD - 4]} />
          </mesh>
          <mesh position={[0, h * 0.5, (localD - 4) * 0.5 + 0.08]} material={GLASS}>
            <planeGeometry args={[localW - 6, h - 5]} />
          </mesh>
          
          <mesh position={[0, 4.4, frontZ - 0.5]} material={WHITE} castShadow>
            <boxGeometry args={[14, 0.6, 6]} />
          </mesh>
          <mesh position={[-6, 2.2, frontZ + 2.2]} material={accentMat} castShadow>
            <boxGeometry args={[0.7, 4.4, 0.7]} />
          </mesh>
          <mesh position={[6, 2.2, frontZ + 2.2]} material={accentMat} castShadow>
            <boxGeometry args={[0.7, 4.4, 0.7]} />
          </mesh>
          
          <mesh position={[0, h - 3.6, (localD - 4) * 0.5 + 0.22]} material={mat('#ef4444', 0.3, 0.1, '#ef4444', 0.8)}>
            <boxGeometry args={[4.4, 1.3, 0.3]} />
          </mesh>
          <mesh position={[0, h - 3.6, (localD - 4) * 0.5 + 0.22]} material={mat('#ef4444', 0.3, 0.1, '#ef4444', 0.8)}>
            <boxGeometry args={[1.3, 4.4, 0.3]} />
          </mesh>
          <FacilitySign text={fac.name} bg="#ffffff" fg="#b91c1c" w={signW} h={signH} y={6.4} z={(localD - 4) * 0.5 + 0.2} />
        </group>
      );
      break;

    case 'airport-hub':
      body = (
        <group>
          <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} material={ASPHALT} receiveShadow>
            <planeGeometry args={[localW, localD]} />
          </mesh>
          <FacilitySign text={fac.name} bg="#0f172a" fg="#22d3ee" w={signW} h={signH} y={3.4} z={frontZ - 0.3} />
        </group>
      );
      break;

    case 'rail-station':
      body = (
        <group>
          
          <mesh position={[0, 0.05, 0]} material={mat('#475569', 0.95)} receiveShadow>
            <boxGeometry args={[localW, 0.1, localD]} />
          </mesh>
          {[-3.2, -1.6, 1.6, 3.2].map((rz) => (
            <mesh key={rz} position={[0, 0.16, rz]} material={mat('#94a3b8', 0.35, 0.8)}>
              <boxGeometry args={[localW - 2, 0.14, 0.16]} />
            </mesh>
          ))}
          
          <mesh position={[0, 4.8, -5.5]} material={SLATE} castShadow>
            <boxGeometry args={[localW - 4, 0.35, 4.5]} />
          </mesh>
          
          {[-17, 17].map((cx) => (
            <group key={cx} position={[cx, 2.2, 2.4]}>
              <mesh material={mat('#e2e8f0', 0.35, 0.35)} castShadow>
                <boxGeometry args={[28, 3.4, 3.0]} />
              </mesh>
              <mesh position={[0, 0.2, 1.54]} material={accentMat}>
                <boxGeometry args={[27, 0.45, 0.08]} />
              </mesh>
            </group>
          ))}
          <FacilitySign text={fac.name} bg="#0f172a" fg="#f59e0b" w={18} h={2.0} y={5.6} z={frontZ - 2} />
        </group>
      );
      break;

    case 'metro-station':
      body = (
        <group>
          <mesh position={[0, 2.8, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 4, 5.6, localD - 6]} />
          </mesh>
          <mesh position={[0, 7.6, 0]} material={GLASS} castShadow>
            <boxGeometry args={[localW - 1, 2.6, localD - 2]} />
          </mesh>
          <mesh position={[0, 9.2, 0]} material={accentMat} castShadow>
            <boxGeometry args={[localW + 1, 0.65, localD - 1]} />
          </mesh>
          
          <mesh position={[-localW * 0.4, 5.2, frontZ - 1]} material={TRIM} castShadow>
            <boxGeometry args={[1.4, 10.4, 1.4]} />
          </mesh>
          <FacilitySign text="M · METRO" bg="#0284c7" fg="#ffffff" w={5.2} h={2.2} y={9.2} z={frontZ - 0.1} />
          <FacilitySign text={fac.name} bg="#0f172a" fg="#22d3ee" w={signW} h={signH} y={6.2} z={frontZ - 0.6} />
        </group>
      );
      break;

    case 'transit-bay':
      body = (
        <group>
          <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} material={ASPHALT} receiveShadow>
            <planeGeometry args={[localW - 2, localD - 2]} />
          </mesh>
          <mesh position={[0, 4.4, -2]} material={accentMat} castShadow>
            <boxGeometry args={[localW - 4, 0.5, localD * 0.55]} />
          </mesh>
          {[-localW * 0.34, 0, localW * 0.34].map((px) => (
            <mesh key={px} position={[px, 2.2, -2]} material={TRIM} castShadow>
              <cylinderGeometry args={[0.25, 0.25, 4.4, 10]} />
            </mesh>
          ))}
          <FacilitySign text={fac.name} bg="#111827" fg="#facc15" w={signW} h={signH} y={4.8} z={frontZ * 0.45} />
        </group>
      );
      break;

    case 'fuel-ev-canopy':
      body = (
        <group>
          <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} material={ASPHALT} receiveShadow>
            <planeGeometry args={[localW - 2, localD - 2]} />
          </mesh>
          <mesh position={[0, 5.4, 2]} material={WHITE} castShadow>
            <boxGeometry args={[localW - 4, 0.7, localD * 0.48]} />
          </mesh>
          <mesh position={[0, 5.9, 2]} material={accentMat}>
            <boxGeometry args={[localW - 3.6, 0.35, localD * 0.49]} />
          </mesh>
          {[-7, 7].map((px) => (
            <group key={px} position={[px, 0, 2]}>
              <mesh position={[0, 2.7, 0]} material={TRIM} castShadow>
                <boxGeometry args={[0.6, 5.4, 0.6]} />
              </mesh>
              <mesh position={[2.2, 1.1, 0]} material={accentMat} castShadow>
                <boxGeometry args={[1.1, 2.1, 0.8]} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 2.5, -localD * 0.32]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW * 0.55, 5.0, localD * 0.26]} />
          </mesh>
          <FacilitySign text={fac.name} bg="#0f172a" fg="#4ade80" w={signW} h={signH} y={6.2} z={2 + localD * 0.25} />
        </group>
      );
      break;

    case 'water-tower':
      body = (
        <group>
          {Array.from({ length: 6 }, (_, i) => {
            const ang = (i / 6) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.cos(ang) * 5.2, 9.5, Math.sin(ang) * 5.2]} material={TRIM} castShadow>
                <cylinderGeometry args={[0.45, 0.6, 19, 10]} />
              </mesh>
            );
          })}
          <mesh position={[0, 22, 0]} material={wallMat} castShadow receiveShadow>
            <cylinderGeometry args={[8.5, 7.6, 8.2, 20]} />
          </mesh>
          <mesh position={[0, 26.8, 0]} material={accentMat} castShadow>
            <coneGeometry args={[8.8, 2.4, 20]} />
          </mesh>
          <FacilitySign text={fac.name} bg="#0f172a" fg="#38bdf8" w={12} h={1.8} y={22} z={8.6} />
        </group>
      );
      break;

    case 'substation-yard':
      body = (
        <group>
          <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mat('#525862', 0.95)} receiveShadow>
            <planeGeometry args={[localW - 2, localD - 2]} />
          </mesh>
          {[-8, 0, 8].map((tx) => (
            <group key={tx} position={[tx, 0, -3]}>
              <mesh position={[0, 2.4, 0]} material={SLATE} castShadow>
                <boxGeometry args={[5.2, 4.8, 6.2]} />
              </mesh>
              <mesh position={[-1.4, 5.8, 0]} material={mat('#cbd5e1', 0.3, 0.5)}>
                <cylinderGeometry args={[0.3, 0.45, 2.2, 10]} />
              </mesh>
              <mesh position={[1.4, 5.8, 0]} material={mat('#cbd5e1', 0.3, 0.5)}>
                <cylinderGeometry args={[0.3, 0.45, 2.2, 10]} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 7.5, 7]} material={TRIM} castShadow>
            <cylinderGeometry args={[0.5, 2.0, 15, 4]} />
          </mesh>
          <FacilitySign text={fac.name} bg="#422006" fg="#facc15" w={signW} h={signH} y={2.4} z={frontZ - 1.2} />
        </group>
      );
      break;

    case 'water-plant':
      body = (
        <group>
          <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} material={SLATE} receiveShadow>
            <planeGeometry args={[localW - 2, localD - 2]} />
          </mesh>
          {[-17, 17].map((cx) => (
            <group key={cx} position={[cx, 0, 1]}>
              <mesh position={[0, 1.4, 0]} material={STONE} castShadow>
                <cylinderGeometry args={[12.5, 12.8, 2.8, 28]} />
              </mesh>
              <mesh position={[0, 2.65, 0]} rotation={[-Math.PI / 2, 0, 0]} material={POOL_WATER}>
                <circleGeometry args={[11.6, 28]} />
              </mesh>
              <mesh position={[0, 3.0, 0]} material={TRIM}>
                <boxGeometry args={[23.2, 0.45, 1.1]} />
              </mesh>
            </group>
          ))}
          <mesh position={[0, 3.4, -localD * 0.3]} material={wallMat} castShadow>
            <boxGeometry args={[14, 6.8, 8]} />
          </mesh>
          <FacilitySign text={fac.name} bg="#082f49" fg="#38bdf8" w={18} h={2.0} y={5.4} z={frontZ - 1} />
        </group>
      );
      break;

    case 'memorial-cemetery':
      body = (
        <group>
          <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} material={GREEN} receiveShadow>
            <planeGeometry args={[localW - 2, localD - 2]} />
          </mesh>
          
          <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]} material={STONE}>
            <planeGeometry args={[localW - 4, 2.8]} />
          </mesh>
          <mesh position={[0, 0.09, 0]} rotation={[-Math.PI / 2, 0, 0]} material={STONE}>
            <planeGeometry args={[2.8, localD - 4]} />
          </mesh>
          
          <mesh position={[-24, 3.2, 0]} material={STONE} castShadow>
            <boxGeometry args={[10, 6.4, 9]} />
          </mesh>
          
          {[-12, -4, 4, 12, 20, 28].map((hx) =>
            [-8, 8].map((hz) => (
              <mesh key={`${hx}-${hz}`} position={[hx, 0.65, hz]} material={mat('#cbd5e1', 0.7)} castShadow>
                <boxGeometry args={[0.9, 1.3, 0.35]} />
              </mesh>
            )),
          )}
          <FacilitySign text={fac.name} bg="#1f2937" fg="#e2e8f0" w={18} h={2.0} y={2.4} z={frontZ - 1.2} />
        </group>
      );
      break;

    case 'aquatic-pool':
      body = (
        <group>
          <mesh position={[0, 0.25, 0]} material={STONE} receiveShadow>
            <boxGeometry args={[localW - 2, 0.5, localD - 2]} />
          </mesh>
          <mesh position={[0, 0.54, 1.5]} rotation={[-Math.PI / 2, 0, 0]} material={POOL_WATER}>
            <planeGeometry args={[localW - 10, localD - 14]} />
          </mesh>
          <mesh position={[0, 3.2, -localD * 0.36]} material={wallMat} castShadow>
            <boxGeometry args={[localW - 4, 6.4, 6]} />
          </mesh>
          <FacilitySign text={fac.name} bg="#083344" fg="#22d3ee" w={signW} h={signH} y={5.2} z={frontZ - 1} />
        </group>
      );
      break;

    case 'playground-park':
      body = (
        <group>
          <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} material={GREEN} receiveShadow>
            <planeGeometry args={[localW - 2, localD - 2]} />
          </mesh>
          <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mat('#d97706', 0.9)}>
            <planeGeometry args={[localW * 0.55, localD * 0.55]} />
          </mesh>
          
          <mesh position={[-4, 2.1, -1]} material={mat('#ef4444', 0.5)} castShadow>
            <boxGeometry args={[3.2, 4.2, 3.2]} />
          </mesh>
          <mesh position={[0, 1.4, -1]} rotation={[0, 0, -0.55]} material={mat('#facc15', 0.35)} castShadow>
            <boxGeometry args={[5.4, 0.25, 1.4]} />
          </mesh>
          
          <mesh position={[7, 2.0, 2]} material={mat('#2563eb', 0.4, 0.3)} castShadow>
            <boxGeometry args={[6, 0.25, 0.25]} />
          </mesh>
          <FacilitySign text={fac.name} bg="#14532d" fg="#fde047" w={signW} h={signH} y={2.4} z={frontZ - 1.2} />
        </group>
      );
      break;

    case 'park-plaza':
      body = (
        <group>
          <mesh position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} material={GREEN} receiveShadow>
            <planeGeometry args={[localW - 2, localD - 2]} />
          </mesh>
          <mesh position={[0, 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]} material={POOL_WATER}>
            <circleGeometry args={[Math.min(localW, localD) * 0.24, 24]} />
          </mesh>
          <FacilitySign text={fac.name} bg="#064e3b" fg="#a7f3d0" w={signW} h={signH} y={2.4} z={frontZ - 1.2} />
        </group>
      );
      break;

    case 'gated-enclave':
      if (localW < 52 || localD < 52) {
        body = (
          <group>
            <mesh position={[0, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
              <boxGeometry args={[localW - 2.4, h, localD - 2.4]} />
            </mesh>
            <mesh position={[0, h + 0.45, 0]} material={accentMat} castShadow>
              <boxGeometry args={[localW - 1.6, 0.9, localD - 1.6]} />
            </mesh>
            <mesh position={[0, 3.0, frontZ - 1.15]} material={GLASS}>
              <planeGeometry args={[localW - 6, 4.6]} />
            </mesh>
            <FacilitySign text={fac.name} bg="#052e16" fg="#86efac" w={signW} h={signH} y={6.6} z={frontZ - 0.9} />
          </group>
        );
      } else {
        body = (
          <group>
            <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} material={GREEN} receiveShadow>
              <planeGeometry args={[localW - 2, localD - 2]} />
            </mesh>
            <mesh position={[-5, 2.4, frontZ - 3]} material={wallMat} castShadow>
              <boxGeometry args={[6, 4.8, 5]} />
            </mesh>
            <mesh position={[2, 1.3, frontZ - 2.5]} material={mat('#ef4444', 0.4)}>
              <boxGeometry args={[8.5, 0.2, 0.2]} />
            </mesh>
            {[
              [-18, -16],
              [18, -16],
              [-18, 12],
              [18, 12],
            ].map(([vx, vz], i) => (
              <group key={i} position={[vx, 0, vz]}>
                <mesh position={[0, 3.6, 0]} material={wallMat} castShadow receiveShadow>
                  <boxGeometry args={[20, 7.2, 18]} />
                </mesh>
                <mesh position={[0, 8.6, 0]} rotation={[0, Math.PI / 4, 0]} material={mat('#7c2d12', 0.75)} castShadow>
                  <coneGeometry args={[14.5, 3.2, 4]} />
                </mesh>
              </group>
            ))}
            <FacilitySign text={fac.name} bg="#052e16" fg="#86efac" w={18} h={2.2} y={5.4} z={frontZ - 0.3} />
          </group>
        );
      }
      break;

    case 'coastal-resort':
      body = (
        <group>
          <mesh position={[0, h * 0.45, -localD * 0.14]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 4, h * 0.9, localD * 0.56]} />
          </mesh>
          <mesh position={[0, h * 0.9 + 1.8, -localD * 0.14]} rotation={[0, Math.PI / 4, 0]} material={accentMat} castShadow>
            <coneGeometry args={[localW * 0.35, 3.6, 4]} />
          </mesh>
          
          <mesh position={[0, 0.24, localD * 0.24]} rotation={[-Math.PI / 2, 0, 0]} material={POOL_WATER}>
            <planeGeometry args={[localW * 0.62, localD * 0.26]} />
          </mesh>
          <FacilitySign text={fac.name} bg="#0f172a" fg="#22d3ee" w={signW} h={signH} y={6.2} z={frontZ - 2} />
        </group>
      );
      break;

    case 'it-campus':
      body = (
        <group>
          <mesh position={[0, Math.min(h * 0.25, 10) * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 2, Math.min(h * 0.25, 10), localD - 3]} />
          </mesh>
          <mesh position={[-localW * 0.27, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW * 0.4, h, localD - 4]} />
          </mesh>
          <mesh position={[localW * 0.27, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW * 0.4, h, localD - 4]} />
          </mesh>
          <mesh position={[0, h * 0.5, 0]} material={GLASS} castShadow receiveShadow>
            <boxGeometry args={[localW * 0.36, h, localD - 5.2]} />
          </mesh>
          <mesh position={[0, h + 0.4, 0]} material={accentMat} castShadow>
            <boxGeometry args={[localW - 2.2, 0.8, localD - 3.6]} />
          </mesh>
          <FacilitySign text={fac.name} bg="#082f49" fg="#38bdf8" w={signW} h={signH} y={6.2} z={frontZ - 1.4} />
        </group>
      );
      break;

    case 'industrial-factory':
      body = (
        <group>
          <mesh position={[0, 5.2, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 4, 10.4, localD - 4]} />
          </mesh>
          {[-18, -6, 6, 18].map((sx) => (
            <mesh key={sx} position={[sx, 11.8, 0]} material={SLATE} castShadow>
              <boxGeometry args={[7, 3.0, localD - 6]} />
            </mesh>
          ))}
          {[-localW * 0.28, localW * 0.28].map((cx) => (
            <mesh key={cx} position={[cx, 12, -localD * 0.25]} material={TRIM} castShadow>
              <cylinderGeometry args={[1.4, 1.8, 24, 14]} />
            </mesh>
          ))}
          <FacilitySign text={fac.name} bg="#18181b" fg="#fb923c" w={signW} h={signH} y={7.4} z={frontZ - 1.8} />
        </group>
      );
      break;

    case 'waste-depot':
      body = (
        <group>
          <mesh position={[0, 4.8, -6]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 6, 9.6, localD * 0.54]} />
          </mesh>
          {[
            [-14, '#2563eb'],
            [0, '#16a34a'],
            [14, '#eab308'],
          ].map(([bx, col]) => (
            <mesh key={String(bx)} position={[Number(bx), 1.6, localD * 0.24]} material={mat(String(col), 0.6)} castShadow>
              <boxGeometry args={[9, 3.2, 6]} />
            </mesh>
          ))}
          <FacilitySign text={fac.name} bg="#052e16" fg="#4ade80" w={signW} h={signH} y={6.8} z={frontZ - 1.8} />
        </group>
      );
      break;

    case 'civic-colonnade': {
      const colSpan = Math.max(2.6, (localW - 6) * 0.45);
      const colOffsets = [-colSpan, -colSpan * 0.5, 0, colSpan * 0.5, colSpan];
      body = (
        <group>
          <mesh position={[0, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 3, h, localD - 6]} />
          </mesh>
          {colOffsets.map((px, idx) => (
            <mesh key={idx} position={[px, h * 0.45, frontZ - 2.2]} material={WHITE} castShadow>
              <cylinderGeometry args={[0.38, 0.44, h * 0.9, 12]} />
            </mesh>
          ))}
          <mesh position={[0, h + 0.8, 0]} material={accentMat} castShadow>
            <boxGeometry args={[localW - 2, 1.6, localD - 3]} />
          </mesh>
          <FacilitySign text={fac.name} bg="#0f172a" fg="#facc15" w={signW} h={signH} y={h - 2.5} z={frontZ - 2.8} />
        </group>
      );
      break;
    }

    case 'theatre-hall':
      body = (
        <group>
          <mesh position={[0, h * 0.46, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 2, h * 0.88, localD - 3]} />
          </mesh>
          <mesh position={[0, h * 0.96, -4]} material={roofMat} castShadow>
            <boxGeometry args={[localW * 0.72, h * 0.24, localD * 0.42]} />
          </mesh>
          <mesh position={[0, 3.8, frontZ - 0.5]} material={mat('#fbbf24', 0.3, 0.4, '#f59e0b', 0.5)} castShadow>
            <boxGeometry args={[localW - 2.6, 1.1, 2.6]} />
          </mesh>
          <FacilitySign text={fac.name} bg="#450a0a" fg="#fde047" w={signW} h={signH} y={h * 0.62} z={frontZ - 1.3} />
        </group>
      );
      break;

    case 'club-lounge':
      body = (
        <group>
          <mesh position={[0, h * 0.48, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 2, h * 0.92, localD - 3]} />
          </mesh>
          <mesh position={[0, h - 0.6, 0]} material={mat('#c026d3', 0.2, 0.2, '#e879f9', 0.8)}>
            <boxGeometry args={[localW - 1.6, 0.55, localD - 2.6]} />
          </mesh>
          <mesh position={[0, 3.1, frontZ - 0.8]} material={mat('#7e22ce', 0.2, 0.3, '#e879f9', 0.7)}>
            <boxGeometry args={[localW - 3.6, 0.5, 2.2]} />
          </mesh>
          <FacilitySign text={fac.name} bg="#090d16" fg="#f0abfc" w={signW} h={signH} y={6.5} z={frontZ - 1.3} />
        </group>
      );
      break;

    case 'amusement-ride':
      body = (
        <group>
          <mesh position={[0, 0.14, 0]} rotation={[-Math.PI / 2, 0, 0]} material={STONE} receiveShadow>
            <planeGeometry args={[localW - 1.5, localD - 1.5]} />
          </mesh>
          
          <group position={[-localW * 0.18, 10.5, -3]}>
            <mesh material={mat('#f43f5e', 0.3, 0.4, '#f43f5e', 0.45)} castShadow>
              <torusGeometry args={[7.2, 0.45, 10, 24]} />
            </mesh>
            <mesh material={GOLD}>
              <torusGeometry args={[4.4, 0.2, 8, 16]} />
            </mesh>
            {[-2.2, 2.2].map((ax, idx) => (
              <mesh key={idx} position={[0, -5.2, ax]} rotation={[0, 0, idx === 0 ? 0.22 : -0.22]} material={WHITE} castShadow>
                <cylinderGeometry args={[0.32, 0.48, 11.2, 8]} />
              </mesh>
            ))}
          </group>
          
          <group position={[localW * 0.2, 0, 4]}>
            <mesh position={[0, 2.4, 0]} material={mat('#38bdf8', 0.4, 0.2)} castShadow>
              <cylinderGeometry args={[5.2, 5.2, 4.8, 14]} />
            </mesh>
            <mesh position={[0, 6.2, 0]} material={mat('#facc15', 0.35, 0.2)} castShadow>
              <coneGeometry args={[5.8, 3.2, 14]} />
            </mesh>
          </group>
          <FacilitySign text={fac.name} bg="#3b0764" fg="#fde047" w={signW} h={signH} y={3.4} z={frontZ - 1.2} />
        </group>
      );
      break;

    case 'car-wash-bay':
      body = (
        <group>
          <mesh position={[0, 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]} material={SLATE} receiveShadow>
            <planeGeometry args={[localW - 1, localD - 1]} />
          </mesh>
          <mesh position={[0, h * 0.85, 0]} material={accentMat} castShadow>
            <boxGeometry args={[localW - 2, 0.9, localD - 2]} />
          </mesh>
          {[-localW * 0.36, 0, localW * 0.36].map((bx, i) => (
            <mesh key={i} position={[bx, h * 0.44, 0]} material={mat('#38bdf8', 0.2, 0.4, '#06b6d4', 0.35)} castShadow>
              <boxGeometry args={[1.4, h * 0.78, 1.4]} />
            </mesh>
          ))}
          <FacilitySign text={fac.name} bg="#083344" fg="#22d3ee" w={signW} h={signH} y={h * 0.86} z={frontZ - 0.8} />
        </group>
      );
      break;

    case 'monument-obelisk':
      body = (
        <group>
          <mesh position={[0, 1.0, 0]} material={STONE} castShadow receiveShadow>
            <boxGeometry args={[localW * 0.65, 2.0, localD * 0.65]} />
          </mesh>
          <mesh position={[0, 2.5, 0]} material={TRIM} castShadow>
            <boxGeometry args={[localW * 0.46, 1.2, localD * 0.46]} />
          </mesh>
          <mesh position={[0, h * 0.56, 0]} material={wallMat} castShadow>
            <cylinderGeometry args={[1.1, 2.2, h * 0.74, 4]} />
          </mesh>
          <mesh position={[0, h * 0.97, 0]} material={GOLD}>
            <coneGeometry args={[1.15, 2.0, 4]} />
          </mesh>
          <FacilitySign text={fac.name} bg="#1c1917" fg="#fde047" w={Math.min(localW - 2, 14)} h={1.5} y={3.1} z={frontZ - 1.5} />
        </group>
      );
      break;

    case 'museum-heritage':
      body = (
        <group>
          <mesh position={[0, 0.6, 0]} material={STONE} receiveShadow>
            <boxGeometry args={[localW - 1.6, 1.2, localD - 2]} />
          </mesh>
          <mesh position={[0, h * 0.48, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 2.6, h * 0.82, localD - 4]} />
          </mesh>
          <mesh position={[0, h * 0.92, 0]} material={GOLD} castShadow>
            <sphereGeometry args={[Math.min(4.8, localW * 0.34), 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
          </mesh>
          <mesh position={[0, 2.6, frontZ - 1.8]} material={mat('#92400e', 0.6)}>
            <boxGeometry args={[Math.min(6.4, localW * 0.44), 3.6, 0.6]} />
          </mesh>
          <FacilitySign text={fac.name} bg="#1c1917" fg="#fcd34d" w={signW} h={signH} y={h * 0.72} z={frontZ - 1.8} />
        </group>
      );
      break;

    case 'viewpoint-deck':
      body = (
        <group>
          <mesh position={[0, 0.7, 0]} material={mat('#78350f', 0.8, 0.05)} castShadow receiveShadow>
            <boxGeometry args={[localW - 1, 1.4, localD - 1]} />
          </mesh>
          <mesh position={[0, 2.2, -localD * 0.36]} material={accentMat} castShadow>
            <boxGeometry args={[localW * 0.6, 0.4, 2.4]} />
          </mesh>
          {[-localW * 0.24, localW * 0.24].map((tx, idx) => (
            <group key={idx} position={[tx, 2.1, frontZ - 2]}>
              <mesh material={TRIM} castShadow>
                <cylinderGeometry args={[0.14, 0.18, 1.4, 8]} />
              </mesh>
              <mesh position={[0, 0.75, 0.25]} rotation={[Math.PI * 0.46, 0, 0]} material={SLATE}>
                <cylinderGeometry args={[0.18, 0.14, 0.7, 8]} />
              </mesh>
            </group>
          ))}
          <FacilitySign text={fac.name} bg="#1e293b" fg="#fcd34d" w={signW} h={signH} y={3.1} z={-localD * 0.25} />
        </group>
      );
      break;

    case 'street-kiosk':
      body = (
        <group>
          <mesh position={[0, h * 0.48, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 0.8, h * 0.92, localD - 0.8]} />
          </mesh>
          <mesh position={[0, h * 0.96, 0.4]} material={accentMat} castShadow>
            <boxGeometry args={[localW, 0.45, localD + 0.8]} />
          </mesh>
          <mesh position={[0, h * 0.5, frontZ - 0.35]} material={GLASS}>
            <planeGeometry args={[localW - 2, h * 0.55]} />
          </mesh>
          <FacilitySign text={fac.name} bg="#0f172a" fg={accent} w={Math.min(localW - 0.6, 10)} h={1.2} y={h - 0.6} z={frontZ + 0.25} />
        </group>
      );
      break;

    case 'library-rotunda':
      body = (
        <group>
          <mesh position={[0, h * 0.42, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 3, h * 0.84, localD - 4]} />
          </mesh>
          <mesh position={[0, h * 0.92, 0]} material={roofMat} castShadow>
            <cylinderGeometry args={[localW * 0.28, localW * 0.3, h * 0.24, 24]} />
          </mesh>
          <mesh position={[0, h * 1.04, 0]} material={mat('#4b7b6b', 0.45, 0.35)} castShadow>
            <sphereGeometry args={[localW * 0.26, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
          </mesh>
          {[-7, -3.5, 3.5, 7].map((px) => (
            <mesh key={px} position={[px, h * 0.4, frontZ - 1.5]} material={WHITE} castShadow>
              <cylinderGeometry args={[0.38, 0.42, h * 0.8, 10]} />
            </mesh>
          ))}
          <FacilitySign text={fac.name} bg="#1f2937" fg="#fde68a" w={signW} h={signH} y={h * 0.82} z={frontZ - 1.8} />
        </group>
      );
      break;

    case 'parking-deck': {
      const levels = Math.max(4, Math.round(h / 3.4));
      const deckH = h / levels;
      body = (
        <group>
          <mesh position={[0, 0.15, 0]} material={ASPHALT} receiveShadow>
            <boxGeometry args={[localW - 2, 0.3, localD - 2]} />
          </mesh>
          {Array.from({ length: levels }, (_, lvl) => {
            const ly = (lvl + 1) * deckH;
            return (
              <group key={lvl}>
                <mesh position={[0, ly - 0.2, 0]} material={STONE} castShadow receiveShadow>
                  <boxGeometry args={[localW - 2.6, 0.4, localD - 2.6]} />
                </mesh>
                <mesh position={[0, ly + 0.45, (localD - 3.2) * 0.5]} material={wallMat} castShadow>
                  <boxGeometry args={[localW - 2.6, 1.0, 0.42]} />
                </mesh>
                <mesh position={[0, ly + 0.45, -(localD - 3.2) * 0.5]} material={wallMat} castShadow>
                  <boxGeometry args={[localW - 2.6, 1.0, 0.42]} />
                </mesh>
              </group>
            );
          })}
          {[
            [-localW * 0.43, -localD * 0.43],
            [localW * 0.43, -localD * 0.43],
            [-localW * 0.43, localD * 0.43],
            [localW * 0.43, localD * 0.43],
          ].map(([cx, cz], ci) => (
            <mesh key={ci} position={[cx, h * 0.52, cz]} material={TRIM} castShadow>
              <boxGeometry args={[1.3, h + 0.6, 1.3]} />
            </mesh>
          ))}
          {[-localW * 0.43, localW * 0.43].map((px, i) => (
            <mesh key={i} position={[px, h * 0.5, 0]} material={TRIM} castShadow>
              <boxGeometry args={[0.9, h, localD - 3]} />
            </mesh>
          ))}
          <mesh position={[-localW * 0.25, h * 0.54, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[5.4, h + 1.6, 5.4]} />
          </mesh>
          <FacilitySign text={`P · ${fac.name}`} bg="#1d4ed8" fg="#ffffff" w={signW} h={signH} y={h - 0.8} z={frontZ - 0.9} />
        </group>
      );
      break;
    }

    case 'bank-classical':
      body = (
        <group>
          <mesh position={[0, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 3, h, localD - 4]} />
          </mesh>
          {[-10, -5, 0, 5, 10].map((px) => (
            <mesh key={px} position={[px, h * 0.46, frontZ - 1.4]} material={WHITE} castShadow>
              <cylinderGeometry args={[0.42, 0.46, h * 0.9, 12]} />
            </mesh>
          ))}
          <mesh position={[0, h + 0.6, 0]} material={TRIM} castShadow>
            <boxGeometry args={[localW - 2, 1.2, localD - 2]} />
          </mesh>
          <FacilitySign text={fac.name} bg="#0f172a" fg="#e9d28a" w={signW} h={signH} y={h - 2.0} z={frontZ - 1.8} />
        </group>
      );
      break;

    case 'police-fort':
      body = (
        <group>
          <mesh position={[0, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 3, h, localD - 3]} />
          </mesh>
          <mesh position={[0, h + 0.5, 0]} material={accentMat} castShadow>
            <boxGeometry args={[localW - 2, 1.0, localD - 2]} />
          </mesh>
          <mesh position={[0, h + 1.5, frontZ - 4]} material={mat('#2563eb', 0.2, 0.3, '#3b82f6', 0.9)}>
            <boxGeometry args={[4.8, 0.8, 1.2]} />
          </mesh>
          <mesh position={[localW * 0.3, h + 5, 0]} material={TRIM}>
            <cylinderGeometry args={[0.16, 0.3, 10, 8]} />
          </mesh>
          <FacilitySign text={fac.name} bg="#1e3a8a" fg="#f8fafc" w={signW} h={signH} y={6.2} z={frontZ - 1.3} />
        </group>
      );
      break;

    case 'fire-hall':
      body = (
        <group>
          <mesh position={[0, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 3, h, localD - 3]} />
          </mesh>
          {[-8, 0, 8].map((bx) => (
            <mesh key={bx} position={[bx, 2.6, frontZ - 1.4]} material={SLATE}>
              <boxGeometry args={[5.5, 5.2, 0.3]} />
            </mesh>
          ))}
          <mesh position={[localW * 0.3, h + 3.2, 0]} material={accentMat} castShadow>
            <boxGeometry args={[5, 6.4, 5]} />
          </mesh>
          <FacilitySign text={fac.name} bg="#991b1b" fg="#fef2f2" w={signW} h={signH} y={h - 1.6} z={frontZ - 1.3} />
        </group>
      );
      break;

    case 'suburban-villa':
      body = (
        <group>
          <mesh position={[0, h * 0.42, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 3, h * 0.72, localD - 3]} />
          </mesh>
          <mesh position={[0, h * 0.92, 0]} rotation={[0, Math.PI / 4, 0]} material={accentMat} castShadow>
            <coneGeometry args={[Math.max(localW, localD) * 0.52, h * 0.42, 4]} />
          </mesh>
          <mesh position={[0, 1.4, frontZ - 0.8]} material={GLASS}>
            <planeGeometry args={[localW * 0.48, 2.4]} />
          </mesh>
          <FacilitySign text={fac.name} bg="#1f2937" fg="#fde68a" w={Math.min(localW - 4, 14)} h={1.5} y={4.2} z={frontZ - 1.3} />
        </group>
      );
      break;

    case 'apartment-midrise':
      body = (
        <group>
          <mesh position={[0, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 3, h, localD - 3]} />
          </mesh>
          {Array.from({ length: Math.min(6, Math.floor(h / 3.4)) }, (_, fl) => (
            <mesh key={fl} position={[0, 3.2 + fl * 3.4, frontZ - 1.1]} material={STONE} castShadow>
              <boxGeometry args={[localW - 5, 0.35, 1.3]} />
            </mesh>
          ))}
          <mesh position={[0, h + 1.2, -3]} material={roofMat} castShadow>
            <cylinderGeometry args={[2.2, 2.2, 2.4, 14]} />
          </mesh>
          <FacilitySign text={fac.name} bg="#0f172a" fg="#86efac" w={signW} h={signH} y={4.4} z={frontZ - 1.2} />
        </group>
      );
      break;

    case 'cinema-marquee':
    case 'mall-atrium':
      body = (
        <group>
          <mesh position={[0, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 2, h, localD - 2]} />
          </mesh>
          <mesh position={[0, h + 0.9, 0]} material={GLASS} castShadow>
            <boxGeometry args={[localW * 0.65, 1.8, localD * 0.55]} />
          </mesh>
          <mesh position={[0, 4.4, frontZ - 0.2]} material={accentMat} castShadow>
            <boxGeometry args={[localW - 4, 1.0, 2.8]} />
          </mesh>
          <mesh position={[0, 2.4, frontZ - 0.9]} material={GLASS}>
            <planeGeometry args={[localW - 6, 4.2]} />
          </mesh>
          {/* Warm lit entrance lobby & double doorway frame */}
          <mesh position={[0, 1.8, frontZ - 0.85]} material={mat('#fde68a', 0.25, 0.1, '#f59e0b', 0.45)}>
            <planeGeometry args={[4.6, 3.3]} />
          </mesh>
          {[-2.4, 0, 2.4].map((mx) => (
            <mesh key={`atrium-mull-${mx}`} position={[mx, 1.8, frontZ - 0.78]} material={TRIM}>
              <boxGeometry args={[0.18, 3.5, 0.18]} />
            </mesh>
          ))}
          <FacilitySign text={fac.name} bg="#090d16" fg={accent} w={signW} h={signH} y={Math.min(h - 2, 10.5)} z={frontZ - 0.85} />
        </group>
      );
      break;

    case 'stadium-arena':
    case 'convention-hall':
      body = (
        <group>
          <mesh position={[0, h * 0.45, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 3, h * 0.85, localD - 3]} />
          </mesh>
          <mesh position={[0, h * 0.92, 0]} material={roofMat} castShadow>
            <cylinderGeometry args={[localW * 0.42, localW * 0.46, h * 0.25, 20]} />
          </mesh>
          <mesh position={[0, 3.0, frontZ - 1.3]} material={GLASS}>
            <planeGeometry args={[localW - 8, 5.2]} />
          </mesh>
          <FacilitySign text={fac.name} bg="#0b1320" fg={accent} w={signW} h={signH} y={7.4} z={frontZ - 1.2} />
        </group>
      );
      break;

    case 'corporate-glass':
      body = (
        <group>
          <mesh position={[0, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 2, h, localD - 2]} />
          </mesh>
          <mesh position={[0, h + 0.35, 0]} material={accentMat} castShadow>
            <boxGeometry args={[localW - 1.2, 0.7, localD - 1.2]} />
          </mesh>
          {/* Curtain-wall glass bays with vertical mullions and floor transoms */}
          <mesh position={[0, Math.min(3.4, h * 0.45), frontZ - 0.94]} material={GLASS}>
            <planeGeometry args={[localW - 4.4, Math.min(5.2, h * 0.7)]} />
          </mesh>
          {Array.from({ length: 7 }, (_, i) => -localW * 0.5 + 2.4 + (i * (localW - 4.8)) / 6).map((mx) => (
            <mesh key={`cg-mull-${mx}`} position={[mx, Math.min(3.4, h * 0.45), frontZ - 0.88]} material={TRIM}>
              <boxGeometry args={[0.18, Math.min(5.25, h * 0.7), 0.16]} />
            </mesh>
          ))}
          <mesh position={[0, 4.35, frontZ - 0.86]} material={accentMat}>
            <boxGeometry args={[localW - 4.0, 0.22, 0.2]} />
          </mesh>
          <IlluminatedDoorway width={4.8} height={3.5} z={frontZ - 0.84} accent={accent} />
          <FacilitySign text={fac.name} bg="#090d16" fg={accent} w={signW} h={signH} y={Math.min(h - 1.4, 8.2)} z={frontZ - 0.72} />
        </group>
      );
      break;

    case 'dining-bistro':
    case 'retail-shop':
      body = (
        <group>
          <mesh position={[0, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 2, h, localD - 2]} />
          </mesh>
          <mesh position={[0, h + 0.28, 0]} material={TRIM} castShadow>
            <boxGeometry args={[localW - 1.4, 0.56, localD - 1.4]} />
          </mesh>
          <mesh position={[0, 2.5, frontZ - 0.94]} material={mat('#fef3c7', 0.2, 0.05, '#fbbf24', 0.35)}>
            <planeGeometry args={[localW - 4.8, 3.8]} />
          </mesh>
          {Array.from({ length: 5 }, (_, i) => -localW * 0.5 + 2.8 + (i * (localW - 5.6)) / 4).map((mx) => (
            <mesh key={`shop-mull-${mx}`} position={[mx, 2.5, frontZ - 0.88]} material={TRIM}>
              <boxGeometry args={[0.16, 3.85, 0.16]} />
            </mesh>
          ))}
          <mesh position={[0, 4.65, frontZ - 0.15]} rotation={[0.22, 0, 0]} material={accentMat} castShadow>
            <boxGeometry args={[localW - 3.6, 0.22, 2.3]} />
          </mesh>
          <IlluminatedDoorway width={4.2} height={3.3} z={frontZ - 0.84} accent={accent} withCanopy={false} />
          <FacilitySign text={fac.name} bg="#0f172a" fg={accent} w={signW} h={signH} y={Math.min(h - 1.2, 6.8)} z={frontZ - 0.72} />
        </group>
      );
      break;

    case 'clinic-pavilion':
      body = (
        <group>
          <mesh position={[0, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 2, h, localD - 2]} />
          </mesh>
          <mesh position={[0, 2.6, frontZ - 0.94]} material={GLASS}>
            <planeGeometry args={[localW - 5.2, 3.8]} />
          </mesh>
          <mesh position={[0, 4.3, frontZ + 0.1]} material={WHITE} castShadow>
            <boxGeometry args={[10.5, 0.45, 3.6]} />
          </mesh>
          {[-4.4, 4.4].map((cx) => (
            <mesh key={cx} position={[cx, 2.1, frontZ + 1.5]} material={accentMat} castShadow>
              <cylinderGeometry args={[0.22, 0.25, 4.2, 10]} />
            </mesh>
          ))}
          <IlluminatedDoorway width={4.4} height={3.3} z={frontZ - 0.84} accent={accent} withCanopy={false} />
          <FacilitySign text={fac.name} bg="#ffffff" fg="#0284c7" w={signW} h={signH} y={Math.min(h - 1.2, 6.6)} z={frontZ - 0.82} />
        </group>
      );
      break;

    case 'hotel-tower':
    case 'highrise-tower':
      body = (
        <group>
          <mesh position={[0, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 2, h, localD - 2]} />
          </mesh>
          <mesh position={[0, h + 0.6, 0]} material={accentMat} castShadow>
            <boxGeometry args={[localW * 0.68, 1.2, localD * 0.68]} />
          </mesh>
          {Array.from({ length: Math.min(8, Math.max(2, Math.floor((h - 5) / 5))) }, (_, fl) => (
            <mesh key={fl} position={[0, 6.8 + fl * 5.0, frontZ - 0.92]} material={GLASS}>
              <planeGeometry args={[localW - 4.4, 2.4]} />
            </mesh>
          ))}
          <mesh position={[0, 4.4, frontZ + 0.35]} material={TRIM} castShadow>
            <boxGeometry args={[10.0, 0.5, 4.2]} />
          </mesh>
          {[-4.2, 4.2].map((cx) => (
            <mesh key={cx} position={[cx, 2.1, frontZ + 2.0]} material={WHITE} castShadow>
              <cylinderGeometry args={[0.24, 0.28, 4.2, 12]} />
            </mesh>
          ))}
          <IlluminatedDoorway width={4.8} height={3.6} z={frontZ - 0.84} accent={accent} withCanopy={false} />
          <FacilitySign text={fac.name} bg="#0f172a" fg={accent} w={signW} h={signH} y={5.6} z={frontZ - 0.82} />
        </group>
      );
      break;

    case 'academic-hall':
      body = (
        <group>
          <mesh position={[0, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 2, h, localD - 2]} />
          </mesh>
          <mesh position={[0, h + 0.35, 0]} material={STONE} castShadow>
            <boxGeometry args={[localW - 1.2, 0.7, localD - 1.2]} />
          </mesh>
          {[-localW * 0.34, -localW * 0.16, localW * 0.16, localW * 0.34].map((cx, i) => (
            <mesh key={i} position={[cx, h * 0.5, frontZ - 0.8]} material={STONE} castShadow>
              <boxGeometry args={[0.7, h, 0.6]} />
            </mesh>
          ))}
          <IlluminatedDoorway width={4.6} height={3.5} z={frontZ - 0.84} accent={accent} />
          <FacilitySign text={fac.name} bg="#1e293b" fg={accent} w={signW} h={signH} y={Math.min(h - 1.4, 7.4)} z={frontZ - 0.44} />
        </group>
      );
      break;

    case 'auto-service':
      body = (
        <group>
          <mesh position={[0, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 2, h, localD - 2]} />
          </mesh>
          <mesh position={[0, h + 0.25, 0]} material={accentMat} castShadow>
            <boxGeometry args={[localW - 1.4, 0.5, localD - 1.4]} />
          </mesh>
          {[-localW * 0.28, localW * 0.28].map((bx, idx) => (
            <mesh key={idx} position={[bx, 2.2, frontZ - 0.92]} material={mat('#1e293b', 0.45, 0.55)}>
              <boxGeometry args={[localW * 0.26, 4.2, 0.14]} />
            </mesh>
          ))}
          <IlluminatedDoorway width={3.6} height={3.2} z={frontZ - 0.84} accent={accent} />
          <FacilitySign text={fac.name} bg="#0b1320" fg={accent} w={signW} h={signH} y={Math.min(h - 1.2, 6.2)} z={frontZ - 0.82} />
        </group>
      );
      break;

    case 'local-market':
      body = (
        <group>
          <mesh position={[0, 0.08, 0]} material={STONE} receiveShadow>
            <boxGeometry args={[localW - 1, 0.16, localD - 1]} />
          </mesh>
          <mesh position={[0, 4.8, 0]} material={accentMat} castShadow>
            <boxGeometry args={[localW - 2, 0.4, localD - 3]} />
          </mesh>
          {[-localW * 0.36, 0, localW * 0.36].map((sx, idx) => (
            <mesh key={idx} position={[sx, 1.0, 0]} material={mat(idx === 1 ? '#16a34a' : '#f59e0b', 0.7)} castShadow>
              <boxGeometry args={[localW * 0.22, 1.8, localD * 0.6]} />
            </mesh>
          ))}
          <FacilitySign text={fac.name} bg="#14202c" fg="#fde047" w={signW} h={signH} y={5.8} z={frontZ - 1.4} />
        </group>
      );
      break;

    default:
      body = (
        <group>
          <mesh position={[0, h * 0.5, 0]} material={wallMat} castShadow receiveShadow>
            <boxGeometry args={[localW - 2, h, localD - 2]} />
          </mesh>
          <mesh position={[0, h + 0.3, 0]} material={accentMat} castShadow>
            <boxGeometry args={[localW - 1.2, 0.6, localD - 1.2]} />
          </mesh>
          <mesh position={[0, Math.min(3.0, h * 0.45), frontZ - 0.95]} material={GLASS}>
            <planeGeometry args={[localW - 5, Math.min(4.2, h * 0.65)]} />
          </mesh>
          <IlluminatedDoorway width={4.4} height={3.3} z={frontZ - 0.84} accent={accent} />
          <FacilitySign
            text={fac.name}
            bg="#0b1320"
            fg={accent}
            w={signW}
            h={signH}
            y={Math.min(h - 1.4, 7.2)}
            z={frontZ - 0.82}
          />
        </group>
      );
  }

  return (
    <group position={[fac.x, groundY, fac.z]} rotation={[0, yaw, 0]}>
      {body}
    </group>
  );
}

export function CityFacilities() {
  const selectedPlaceId = useGameStore((s) => s.selectedPlaceId);
  const gpsDestinationId = useGameStore((s) => s.gpsDestinationId);
  const selectedPlace = selectedPlaceId ? getCityPlaceById(selectedPlaceId) : undefined;
  const gpsPlace =
    gpsDestinationId && !getCityPlaceById(gpsDestinationId)?.landmarkDest
      ? getCityPlaceById(gpsDestinationId)
      : undefined;

  return (
    <group>
      {CITY_FACILITIES.map((fac) => (
        <FacilityArchitecture key={fac.id} fac={fac} />
      ))}

      {selectedPlace && (
        <group position={[selectedPlace.position[0], 0.28, selectedPlace.position[2]]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry
              args={[
                Math.max(selectedPlace.size[0], selectedPlace.size[2]) * 0.54,
                Math.max(selectedPlace.size[0], selectedPlace.size[2]) * 0.6,
                32,
              ]}
            />
            <meshBasicMaterial color="#ffc23a" transparent opacity={0.85} side={THREE.DoubleSide} />
          </mesh>
        </group>
      )}

      {gpsPlace && (
        <mesh position={[gpsPlace.position[0], gpsPlace.size[1] + 24, gpsPlace.position[2]]}>
          <cylinderGeometry args={[0.35, 0.9, 44, 10]} />
          <meshBasicMaterial color={gpsPlace.accentColor} transparent opacity={0.34} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}
