import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBox } from '@react-three/drei';
import {
  TROPHY_TIERS,
  type AchievementAwardConfig,
  type CertificationExhibitConfig,
  type ProjectExhibitConfig,
  type SkillTrophyConfig,
  type TrophyEmblemKind,
  type TrophyLevel,
} from '../config/dreamHouseData';
import { useGameStore } from '../store/useGameStore';
import { Blocker, ContactShadow } from './architecture';

const plaqueCache = new Map<string, THREE.CanvasTexture>();

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let curr = '';
  for (const w of words) {
    const test = curr ? `${curr} ${w}` : w;
    if (ctx.measureText(test).width > maxW && curr) {
      lines.push(curr);
      curr = w;
    } else {
      curr = test;
    }
  }
  if (curr) lines.push(curr);
  return lines.slice(0, 3);
}

function getPlaqueTexture(
  key: string,
  eyebrow: string,
  title: string,
  subtitle: string,
  accent: string,
): THREE.CanvasTexture {
  const hit = plaqueCache.get(key);
  if (hit) return hit;

  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#090e17';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, c.width - 8, c.height - 8);
  ctx.fillStyle = accent;
  ctx.fillRect(4, 4, 10, c.height - 8);

  ctx.fillStyle = accent;
  ctx.font = '700 20px "JetBrains Mono", monospace';
  ctx.fillText(eyebrow.toUpperCase(), 26, 40);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 34px system-ui, -apple-system, "Segoe UI", sans-serif';
  ctx.fillText(title.slice(0, 26), 26, 94);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText(subtitle.slice(0, 38), 26, 146);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  plaqueCache.set(key, tex);
  return tex;
}

function getCertTexture(cert: CertificationExhibitConfig): THREE.CanvasTexture {
  const key = `cert-tex-${cert.id}`;
  const hit = plaqueCache.get(key);
  if (hit) return hit;

  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 384;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 384);
  grad.addColorStop(0, '#0c1322');
  grad.addColorStop(1, '#111d33');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 384);

  ctx.strokeStyle = cert.accentColor;
  ctx.lineWidth = 5;
  ctx.strokeRect(14, 14, 484, 356);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(24, 24, 464, 336);

  ctx.fillStyle = cert.accentColor;
  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillText(`VERIFIED CREDENTIAL · ${cert.year}`, 42, 62);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '800 28px system-ui, -apple-system, "Segoe UI", sans-serif';
  const lines = wrapLines(ctx, cert.title, 420);
  lines.forEach((line, idx) => {
    ctx.fillText(line, 42, 114 + idx * 36);
  });

  ctx.fillStyle = '#cbd5e1';
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText(cert.issuer, 42, 246);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 16px "JetBrains Mono", monospace';
  ctx.fillText(cert.relatedSkills.join(' · ').slice(0, 44), 42, 286);

  // Seal emblem bottom right
  ctx.strokeStyle = cert.accentColor;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(430, 304, 32, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = cert.accentColor;
  ctx.font = '800 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('VER', 430, 310);
  ctx.textAlign = 'left';

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  plaqueCache.set(key, tex);
  return tex;
}

function TechEmblem({ emblem, accent }: { emblem: TrophyEmblemKind; accent: string }) {
  switch (emblem) {
    case 'python':
      return (
        <group>
          <mesh position={[-0.04, 0.05, 0]} rotation={[0.4, 0.3, 0.4]}>
            <torusGeometry args={[0.1, 0.032, 10, 20, Math.PI * 1.4]} />
            <meshStandardMaterial color="#3b82f6" metalness={0.55} roughness={0.25} />
          </mesh>
          <mesh position={[0.04, -0.05, 0]} rotation={[-0.4, 0.3, Math.PI + 0.4]}>
            <torusGeometry args={[0.1, 0.032, 10, 20, Math.PI * 1.4]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.55} roughness={0.25} />
          </mesh>
        </group>
      );
    case 'c':
      return (
        <mesh rotation={[0, 0, Math.PI * 0.25]}>
          <torusGeometry args={[0.11, 0.036, 10, 24, Math.PI * 1.5]} />
          <meshStandardMaterial color={accent} metalness={0.75} roughness={0.2} />
        </mesh>
      );
    case 'cpp':
      return (
        <group>
          <mesh position={[-0.07, 0, 0]}>
            <torusGeometry args={[0.085, 0.026, 8, 20, Math.PI * 1.45]} />
            <meshStandardMaterial color={accent} metalness={0.75} roughness={0.2} />
          </mesh>
          {[0.05, 0.14].map((px) => (
            <group key={px} position={[px, 0, 0]}>
              <mesh>
                <boxGeometry args={[0.06, 0.018, 0.022]} />
                <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.18} />
              </mesh>
              <mesh>
                <boxGeometry args={[0.018, 0.06, 0.022]} />
                <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.18} />
              </mesh>
            </group>
          ))}
        </group>
      );
    case 'javascript':
      return (
        <group>
          <mesh>
            <boxGeometry args={[0.2, 0.2, 0.06]} />
            <meshStandardMaterial color="#eab308" metalness={0.45} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0, 0.038]} rotation={[0, 0, 0.35]}>
            <boxGeometry args={[0.045, 0.14, 0.02]} />
            <meshStandardMaterial color="#111827" />
          </mesh>
        </group>
      );
    case 'typescript':
      return (
        <group>
          <RoundedBox args={[0.2, 0.2, 0.07]} radius={0.02} smoothness={2}>
            <meshStandardMaterial color="#0284c7" metalness={0.5} roughness={0.25} />
          </RoundedBox>
          <mesh position={[0, 0.04, 0.04]}>
            <boxGeometry args={[0.12, 0.028, 0.02]} />
            <meshStandardMaterial color="#f8fafc" emissive="#38bdf8" emissiveIntensity={0.4} />
          </mesh>
          <mesh position={[0, -0.015, 0.04]}>
            <boxGeometry args={[0.03, 0.11, 0.02]} />
            <meshStandardMaterial color="#f8fafc" emissive="#38bdf8" emissiveIntensity={0.4} />
          </mesh>
        </group>
      );
    case 'sql':
    case 'mysql':
    case 'sqlite':
      return (
        <group>
          {[-0.08, 0, 0.08].map((dy, idx) => (
            <group key={dy} position={[0, dy, 0]}>
              <mesh>
                <cylinderGeometry args={[0.11, 0.11, 0.048, 16]} />
                <meshStandardMaterial color={idx === 1 && emblem === 'mysql' ? '#f59e0b' : accent} metalness={0.7} roughness={0.22} />
              </mesh>
            </group>
          ))}
        </group>
      );
    case 'html':
      return (
        <mesh>
          <cylinderGeometry args={[0.13, 0.08, 0.22, 5]} />
          <meshStandardMaterial color="#f97316" metalness={0.5} roughness={0.3} />
        </mesh>
      );
    case 'css':
      return (
        <group>
          {[-0.06, 0, 0.06].map((dz, i) => (
            <mesh key={dz} position={[0, (i - 1) * 0.03, dz]}>
              <boxGeometry args={[0.2 - i * 0.03, 0.14, 0.022]} />
              <meshStandardMaterial color={accent} metalness={0.55} roughness={0.25} />
            </mesh>
          ))}
        </group>
      );
    case 'react':
      return (
        <group>
          <mesh>
            <sphereGeometry args={[0.045, 14, 14]} />
            <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.1} />
          </mesh>
          {[0, Math.PI / 3, -Math.PI / 3].map((rz) => (
            <mesh key={rz} rotation={[0.4, 0, rz]}>
              <torusGeometry args={[0.14, 0.012, 8, 28]} />
              <meshStandardMaterial color="#22d3ee" emissive="#0891b2" emissiveIntensity={0.7} />
            </mesh>
          ))}
        </group>
      );
    case 'nextjs':
      return (
        <group>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.13, 0.13, 0.03, 24]} />
            <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0, 0.02]} rotation={[0, 0, -0.5]}>
            <boxGeometry args={[0.028, 0.18, 0.02]} />
            <meshStandardMaterial color="#f8fafc" emissive="#38bdf8" emissiveIntensity={0.6} />
          </mesh>
        </group>
      );
    case 'nodejs':
      return (
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.13, 0.13, 0.07, 6]} />
          <meshStandardMaterial color="#22c55e" metalness={0.55} roughness={0.28} />
        </mesh>
      );
    case 'express':
      return (
        <group>
          <mesh position={[0, 0.04, 0]}>
            <torusGeometry args={[0.11, 0.018, 8, 20, Math.PI]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh position={[0, -0.04, 0]} rotation={[0, 0, Math.PI]}>
            <torusGeometry args={[0.11, 0.018, 8, 20, Math.PI]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.8} roughness={0.2} />
          </mesh>
        </group>
      );
    case 'tailwind':
      return (
        <group>
          {[-0.045, 0.045].map((dy) => (
            <mesh key={dy} position={[0, dy, 0]} rotation={[0, 0, 0.25]}>
              <torusGeometry args={[0.085, 0.024, 8, 20, Math.PI * 1.1]} />
              <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.5} />
            </mesh>
          ))}
        </group>
      );
    case 'vite':
      return (
        <group>
          <mesh rotation={[0, 0, Math.PI]}>
            <coneGeometry args={[0.13, 0.22, 4]} />
            <meshStandardMaterial color="#8b5cf6" metalness={0.55} roughness={0.25} />
          </mesh>
          <mesh position={[0.02, 0.02, 0.05]} rotation={[0, 0, -0.35]}>
            <boxGeometry args={[0.045, 0.18, 0.025]} />
            <meshStandardMaterial color="#fbbf24" emissive="#fbbf24" emissiveIntensity={0.7} />
          </mesh>
        </group>
      );
    case 'gemini':
      return (
        <group>
          <mesh scale={[0.55, 1.35, 0.45]}>
            <octahedronGeometry args={[0.12, 0]} />
            <meshStandardMaterial color="#38bdf8" emissive="#22d3ee" emissiveIntensity={1.1} metalness={0.4} roughness={0.15} />
          </mesh>
          <mesh scale={[1.35, 0.55, 0.45]}>
            <octahedronGeometry args={[0.12, 0]} />
            <meshStandardMaterial color="#a78bfa" emissive="#8b5cf6" emissiveIntensity={0.9} metalness={0.4} roughness={0.15} />
          </mesh>
        </group>
      );
    case 'llm':
    case 'ml':
      return (
        <group>
          <mesh>
            <icosahedronGeometry args={[0.085, 0]} />
            <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.75} wireframe />
          </mesh>
          {[0, 1, 2, 3].map((k) => {
            const ang = (k / 4) * Math.PI * 2;
            return (
              <mesh key={k} position={[Math.cos(ang) * 0.13, (k % 2 === 0 ? 1 : -1) * 0.04, Math.sin(ang) * 0.13]}>
                <sphereGeometry args={[0.026, 10, 10]} />
                <meshStandardMaterial color="#ffc23a" emissive="#ffc23a" emissiveIntensity={0.9} />
              </mesh>
            );
          })}
        </group>
      );
    case 'pandas':
      return (
        <group>
          {[-0.07, 0, 0.07].map((dx, i) => (
            <mesh key={dx} position={[dx, 0, 0]}>
              <boxGeometry args={[0.042, 0.1 + i * 0.04, 0.042]} />
              <meshStandardMaterial color={i === 1 ? '#ffc23a' : '#22d3ee'} metalness={0.5} roughness={0.25} />
            </mesh>
          ))}
        </group>
      );
    case 'numpy':
      return (
        <group>
          {[-0.055, 0.055].map((dx) =>
            [-0.055, 0.055].map((dy) => (
              <mesh key={`${dx}${dy}`} position={[dx, dy, 0]}>
                <boxGeometry args={[0.065, 0.065, 0.065]} />
                <meshStandardMaterial color="#60a5fa" metalness={0.55} roughness={0.25} />
              </mesh>
            )),
          )}
        </group>
      );
    case 'rest':
      return (
        <group>
          <mesh position={[-0.09, 0, 0]}>
            <sphereGeometry args={[0.045, 10, 10]} />
            <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={0.7} />
          </mesh>
          <mesh position={[0.09, 0, 0]}>
            <sphereGeometry args={[0.045, 10, 10]} />
            <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={0.7} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.018, 0.018, 0.16, 8]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.75} roughness={0.2} />
          </mesh>
        </group>
      );
    case 'jwt':
      return (
        <group>
          <mesh>
            <torusGeometry args={[0.1, 0.022, 8, 24]} />
            <meshStandardMaterial color="#f59e0b" metalness={0.8} roughness={0.2} />
          </mesh>
          <mesh>
            <octahedronGeometry args={[0.058, 0]} />
            <meshStandardMaterial color="#ec4899" emissive="#ec4899" emissiveIntensity={0.8} />
          </mesh>
        </group>
      );
    case 'git':
      return (
        <group>
          <mesh position={[-0.03, 0, 0]}>
            <cylinderGeometry args={[0.016, 0.016, 0.2, 8]} />
            <meshStandardMaterial color="#f97316" />
          </mesh>
          <mesh position={[0.03, 0.02, 0]} rotation={[0, 0, -0.45]}>
            <cylinderGeometry args={[0.016, 0.016, 0.14, 8]} />
            <meshStandardMaterial color="#f97316" />
          </mesh>
          {[
            [-0.03, -0.09],
            [-0.03, 0.09],
            [0.065, 0.075],
          ].map(([nx, ny], idx) => (
            <mesh key={idx} position={[nx, ny, 0]}>
              <sphereGeometry args={[0.03, 10, 10]} />
              <meshStandardMaterial color="#f97316" emissive="#ea580c" emissiveIntensity={0.6} />
            </mesh>
          ))}
        </group>
      );
    case 'actions':
      return (
        <group>
          <mesh>
            <torusGeometry args={[0.1, 0.022, 8, 12]} />
            <meshStandardMaterial color="#818cf8" metalness={0.7} roughness={0.25} />
          </mesh>
          <mesh rotation={[0, 0, -Math.PI / 2]}>
            <coneGeometry args={[0.055, 0.09, 3]} />
            <meshStandardMaterial color="#e2e8f0" emissive="#818cf8" emissiveIntensity={0.5} />
          </mesh>
        </group>
      );
    case 'vercel':
      return (
        <mesh position={[0, -0.02, 0]}>
          <coneGeometry args={[0.13, 0.2, 3]} />
          <meshStandardMaterial color="#f8fafc" metalness={0.85} roughness={0.18} />
        </mesh>
      );
    case 'render':
      return (
        <group>
          <mesh>
            <sphereGeometry args={[0.055, 12, 12]} />
            <meshStandardMaterial color="#34d399" emissive="#10b981" emissiveIntensity={0.8} />
          </mesh>
          <mesh rotation={[0.5, 0.4, 0]}>
            <torusGeometry args={[0.125, 0.014, 8, 24]} />
            <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.2} />
          </mesh>
        </group>
      );
  }
}

export function SkillTrophyPedestal({
  skill,
  effectiveLevel,
}: {
  skill: SkillTrophyConfig;
  effectiveLevel: TrophyLevel;
}) {
  const crownRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const tier = TROPHY_TIERS[effectiveLevel];
  const plaqueTex = useMemo(
    () =>
      getPlaqueTexture(
        `skill-${skill.id}-l${effectiveLevel}`,
        tier.shortLabel,
        skill.name,
        skill.progressPct !== undefined ? `${skill.category} · ${skill.progressPct}%` : skill.category,
        tier.glowHex,
      ),
    [skill.id, skill.name, skill.category, skill.progressPct, effectiveLevel, tier.shortLabel, tier.glowHex],
  );

  useFrame((state, delta) => {
    const highlighted = useGameStore.getState().activePrompt?.targetId === skill.id;
    if (crownRef.current) {
      crownRef.current.rotation.y += delta * (highlighted ? 2.1 : 0.75);
      crownRef.current.position.y = 2.04 + Math.sin(state.clock.elapsedTime * 2.2 + skill.position[0]) * 0.025;
    }
    if (ringRef.current) {
      const mat = ringRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = highlighted ? 0.95 : 0.35;
    }
  });

  const handleScale = effectiveLevel >= 3 ? 1.05 : 0.9;
  const bowlTopRadius = effectiveLevel === 4 ? 0.24 : effectiveLevel === 3 ? 0.22 : effectiveLevel === 2 ? 0.19 : 0.17;
  const bowlH = effectiveLevel >= 3 ? 0.36 : 0.3;

  return (
    <group position={skill.position} rotation={[0, skill.rotationY ?? 0, 0]}>
      <ContactShadow x={0} z={0} w={1.15} d={1.15} opacity={0.48} />
      <Blocker x={skill.position[0]} z={skill.position[2]} w={0.98} d={0.98} />

      {/* Interactive selection floor halo */}
      <mesh ref={ringRef} position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.52, 0.64, 28]} />
        <meshBasicMaterial color={tier.glowHex} transparent opacity={0.35} side={THREE.DoubleSide} />
      </mesh>

      {/* Architectural Pedestal */}
      <RoundedBox args={[0.76, 0.14, 0.76]} radius={0.02} smoothness={2} position={[0, 0.07, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#111827" roughness={0.4} metalness={0.45} />
      </RoundedBox>
      <RoundedBox args={[0.62, 0.94, 0.62]} radius={0.02} smoothness={2} position={[0, 0.61, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={tier.plinthHex} roughness={0.35} metalness={0.3} />
      </RoundedBox>
      {/* Pedestal accent collar */}
      <mesh position={[0, 1.09, 0]}>
        <boxGeometry args={[0.66, 0.04, 0.66]} />
        <meshStandardMaterial color={tier.glowHex} emissive={tier.glowHex} emissiveIntensity={0.7} />
      </mesh>

      {/* Front angled nameplate plaque */}
      <mesh position={[0, 0.68, 0.32]} rotation={[-0.14, 0, 0]}>
        <planeGeometry args={[0.54, 0.2]} />
        <meshStandardMaterial map={plaqueTex} emissive="#ffffff" emissiveMap={plaqueTex} emissiveIntensity={0.48} roughness={0.3} />
      </mesh>

      {/* Multi-tiered Trophy Plinth (steps increase with Level 1..4) */}
      <group position={[0, 1.11, 0]}>
        <mesh position={[0, 0.04, 0]} castShadow>
          <cylinderGeometry args={[0.24, 0.27, 0.08, 8]} />
          <meshStandardMaterial color="#0f172a" roughness={0.3} metalness={0.6} />
        </mesh>
        {effectiveLevel >= 2 && (
          <mesh position={[0, 0.11, 0]} castShadow>
            <cylinderGeometry args={[0.19, 0.22, 0.06, 8]} />
            <meshStandardMaterial color={tier.trimHex} metalness={0.85} roughness={0.22} />
          </mesh>
        )}
        {effectiveLevel >= 4 && (
          <mesh position={[0, 0.16, 0]} castShadow>
            <cylinderGeometry args={[0.16, 0.18, 0.045, 16]} />
            <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={0.85} />
          </mesh>
        )}

        {/* Stem + Tier Indicator Rings (1..4 rings matching level) */}
        <mesh position={[0, 0.24, 0]} castShadow>
          <cylinderGeometry args={[0.045, 0.075, 0.24, 14]} />
          <meshStandardMaterial color={tier.metalHex} metalness={0.88} roughness={0.18} />
        </mesh>
        {Array.from({ length: effectiveLevel }).map((_, ringIdx) => (
          <mesh key={ringIdx} position={[0, 0.17 + ringIdx * 0.042, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.068, 0.011, 8, 18]} />
            <meshStandardMaterial
              color={effectiveLevel === 4 ? '#38bdf8' : tier.trimHex}
              emissive={effectiveLevel >= 3 ? tier.glowHex : '#000000'}
              emissiveIntensity={effectiveLevel === 4 ? 0.9 : 0.35}
              metalness={0.85}
              roughness={0.18}
            />
          </mesh>
        ))}

        {/* Fluted Trophy Cup Bowl */}
        <mesh position={[0, 0.36 + bowlH * 0.5, 0]} castShadow>
          <cylinderGeometry args={[bowlTopRadius, 0.065, bowlH, 16]} />
          <meshStandardMaterial
            color={tier.metalHex}
            metalness={effectiveLevel >= 3 ? 0.92 : 0.84}
            roughness={effectiveLevel === 4 ? 0.1 : effectiveLevel === 3 ? 0.16 : 0.24}
          />
        </mesh>
        {/* Cup rim collar */}
        <mesh position={[0, 0.36 + bowlH, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[bowlTopRadius, 0.018, 8, 24]} />
          <meshStandardMaterial color={tier.trimHex} metalness={0.88} roughness={0.16} />
        </mesh>

        {/* Level 2+: Twin Sculpted Trophy Handles */}
        {effectiveLevel >= 2 &&
          [-1, 1].map((side) => (
            <mesh
              key={side}
              position={[side * (bowlTopRadius + 0.025), 0.36 + bowlH * 0.58, 0]}
              rotation={[0, 0, side * 0.25]}
              scale={handleScale}
              castShadow
            >
              <torusGeometry args={[0.085, 0.016, 8, 16, Math.PI * 1.25]} />
              <meshStandardMaterial color={tier.metalHex} metalness={0.88} roughness={0.18} />
            </mesh>
          ))}

        {/* Level 3+: Golden Crown / Wing Collar */}
        {effectiveLevel >= 3 && (
          <mesh position={[0, 0.36 + bowlH + 0.035, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[bowlTopRadius * 0.82, 0.014, 8, 20]} />
            <meshStandardMaterial color={tier.glowHex} emissive={tier.glowHex} emissiveIntensity={0.6} metalness={0.8} roughness={0.2} />
          </mesh>
        )}

        {/* Level 4: Floating Iridescent Platinum Halo Ring */}
        {effectiveLevel === 4 && (
          <mesh position={[0, 0.92, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.25, 0.012, 8, 32]} />
            <meshStandardMaterial color="#38bdf8" emissive="#22d3ee" emissiveIntensity={1.25} />
          </mesh>
        )}
      </group>

      {/* Floating 3D Technology Symbol Emblem */}
      <group ref={crownRef} position={[0, 2.04, 0]}>
        <TechEmblem emblem={skill.emblem} accent={skill.accentColor} />
      </group>
    </group>
  );
}

export function ProjectDioramaPedestal({ project }: { project: ProjectExhibitConfig }) {
  const modelRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const barsRef = useRef<THREE.Group>(null);
  const scanRef = useRef<THREE.Mesh>(null);

  const plaqueTex = useMemo(
    () =>
      getPlaqueTexture(
        `proj-${project.id}`,
        `PROJECT · ${project.year}`,
        project.title,
        project.technologies.slice(0, 3).join(' · '),
        project.accentColor,
      ),
    [project],
  );

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const highlighted = useGameStore.getState().activePrompt?.targetId === project.id;
    if (modelRef.current) {
      modelRef.current.rotation.y += delta * (highlighted ? 1.4 : 0.48);
    }
    if (ringRef.current) {
      const mat = ringRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = highlighted ? 0.95 : 0.4;
    }
    if (barsRef.current) {
      barsRef.current.children.forEach((child, idx) => {
        const s = 0.45 + 0.65 * Math.abs(Math.sin(t * 3.4 + idx * 0.7));
        child.scale.y = s;
      });
    }
    if (scanRef.current) {
      scanRef.current.position.y = 0.25 + Math.sin(t * 2.5) * 0.16;
    }
  });

  return (
    <group position={project.position}>
      <ContactShadow x={0} z={0} w={1.9} d={1.9} opacity={0.5} />
      <Blocker x={project.position[0]} z={project.position[2]} w={1.55} d={1.55} />

      <mesh ref={ringRef} position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.85, 0.98, 32]} />
        <meshBasicMaterial color={project.accentColor} transparent opacity={0.4} side={THREE.DoubleSide} />
      </mesh>

      <RoundedBox args={[1.35, 0.92, 1.35]} radius={0.03} smoothness={3} position={[0, 0.46, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#141b28" roughness={0.35} metalness={0.45} />
      </RoundedBox>
      <mesh position={[0, 0.94, 0]}>
        <boxGeometry args={[1.4, 0.05, 1.4]} />
        <meshStandardMaterial color={project.accentColor} emissive={project.accentColor} emissiveIntensity={0.65} />
      </mesh>
      <mesh position={[0, 0.56, 0.69]} rotation={[-0.12, 0, 0]}>
        <planeGeometry args={[1.05, 0.38]} />
        <meshStandardMaterial map={plaqueTex} emissive="#ffffff" emissiveMap={plaqueTex} emissiveIntensity={0.55} roughness={0.25} />
      </mesh>

      {/* Miniature Project 3D Sculpture */}
      <group ref={modelRef} position={[0, 1.35, 0]}>
        {project.diorama === 'bodha' && (
          <group>
            <mesh>
              <octahedronGeometry args={[0.2, 0]} />
              <meshStandardMaterial color="#ffc23a" emissive="#f59e0b" emissiveIntensity={0.8} metalness={0.5} roughness={0.2} />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.42, 0.018, 8, 28]} />
              <meshStandardMaterial color="#38bdf8" emissive="#22d3ee" emissiveIntensity={0.7} />
            </mesh>
            {[
              { ang: 0, col: '#f97316' },
              { ang: (Math.PI * 2) / 3, col: '#2563eb' },
              { ang: (Math.PI * 4) / 3, col: '#ef4444' },
            ].map((node, idx) => (
              <mesh key={idx} position={[Math.cos(node.ang) * 0.42, 0.08, Math.sin(node.ang) * 0.42]}>
                <boxGeometry args={[0.14, 0.14, 0.14]} />
                <meshStandardMaterial color={node.col} roughness={0.35} metalness={0.3} />
              </mesh>
            ))}
          </group>
        )}

        {project.diorama === 'clauseguard' && (
          <group>
            {[-0.08, 0, 0.08].map((dz, i) => (
              <mesh key={dz} position={[0, 0.12 + i * 0.04, dz]} rotation={[-0.15, 0, 0]}>
                <boxGeometry args={[0.38, 0.48, 0.02]} />
                <meshStandardMaterial color="#e2e8f0" roughness={0.25} transparent opacity={0.88} />
              </mesh>
            ))}
            <mesh ref={scanRef} position={[0, 0.25, 0.14]}>
              <boxGeometry args={[0.46, 0.025, 0.04]} />
              <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={1.6} />
            </mesh>
            <mesh position={[0, 0.14, 0]} rotation={[0.2, 0, 0]}>
              <torusGeometry args={[0.36, 0.02, 8, 28]} />
              <meshStandardMaterial color="#0ea5e9" metalness={0.75} roughness={0.2} />
            </mesh>
          </group>
        )}

        {project.diorama === 'memory' && (
          <group>
            <mesh position={[0, 0.16, 0]}>
              <icosahedronGeometry args={[0.18, 1]} />
              <meshStandardMaterial color="#fb7185" emissive="#e11d48" emissiveIntensity={0.85} roughness={0.25} />
            </mesh>
            {[0, 1, 2, 3].map((idx) => {
              const ang = (idx / 4) * Math.PI * 2;
              return (
                <mesh key={idx} position={[Math.cos(ang) * 0.36, 0.16 + (idx % 2 === 0 ? 0.08 : -0.06), Math.sin(ang) * 0.36]} rotation={[0, -ang, 0]}>
                  <boxGeometry args={[0.02, 0.18, 0.14]} />
                  <meshStandardMaterial color="#fef08a" emissive="#fb7185" emissiveIntensity={0.4} />
                </mesh>
              );
            })}
            <mesh position={[0, 0.16, 0]} rotation={[Math.PI / 2, 0.25, 0]}>
              <torusGeometry args={[0.38, 0.015, 8, 28]} />
              <meshStandardMaterial color="#fda4af" emissive="#fb7185" emissiveIntensity={0.7} />
            </mesh>
          </group>
        )}

        {project.diorama === 'moodwave' && (
          <group>
            <group ref={barsRef} position={[-0.08, 0.02, 0]}>
              {[-0.24, -0.14, -0.04, 0.06, 0.16, 0.26].map((bx, i) => (
                <mesh key={bx} position={[bx, 0.18, 0]}>
                  <boxGeometry args={[0.065, 0.36, 0.065]} />
                  <meshStandardMaterial color={i % 2 === 0 ? '#34d399' : '#22d3ee'} emissive={i % 2 === 0 ? '#10b981' : '#06b6d4'} emissiveIntensity={0.7} />
                </mesh>
              ))}
            </group>
            <mesh position={[0, 0.2, -0.16]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.24, 0.24, 0.03, 24]} />
              <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.2} />
            </mesh>
          </group>
        )}

        {project.diorama === 'researcx' && (
          <group>
            <mesh position={[0, 0.18, 0]}>
              <octahedronGeometry args={[0.18, 0]} />
              <meshStandardMaterial color="#a78bfa" emissive="#8b5cf6" emissiveIntensity={1.0} metalness={0.4} roughness={0.2} />
            </mesh>
            <mesh position={[0, 0.18, 0]} rotation={[0.55, 0, 0.45]}>
              <torusGeometry args={[0.38, 0.014, 8, 32]} />
              <meshStandardMaterial color="#22d3ee" emissive="#22d3ee" emissiveIntensity={0.7} />
            </mesh>
            <mesh position={[0, 0.18, 0]} rotation={[-0.55, 0, -0.45]}>
              <torusGeometry args={[0.38, 0.014, 8, 32]} />
              <meshStandardMaterial color="#ffc23a" emissive="#f59e0b" emissiveIntensity={0.7} />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
}

export function CompetitionTrophyPedestal({ award }: { award: AchievementAwardConfig }) {
  const cupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const isFirst = award.tier === 1;
  const cupColor = isFirst ? '#fbbf24' : '#e2e8f0';
  const trimColor = isFirst ? '#d97706' : '#94a3b8';

  const plaqueTex = useMemo(
    () => getPlaqueTexture(`award-${award.id}`, award.placement, award.title, award.subtitle, award.accentColor),
    [award],
  );

  useFrame((_, delta) => {
    const highlighted = useGameStore.getState().activePrompt?.targetId === award.id;
    if (cupRef.current) {
      cupRef.current.rotation.y += delta * (highlighted ? 1.5 : 0.4);
    }
    if (ringRef.current) {
      const mat = ringRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = highlighted ? 0.95 : 0.4;
    }
  });

  return (
    <group position={award.position} rotation={[0, -Math.PI / 2, 0]}>
      <ContactShadow x={0} z={0} w={1.6} d={1.6} opacity={0.5} />
      <Blocker x={award.position[0]} z={award.position[2]} w={1.3} d={1.3} />

      <mesh ref={ringRef} position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.72, 0.86, 32]} />
        <meshBasicMaterial color={award.accentColor} transparent opacity={0.4} side={THREE.DoubleSide} />
      </mesh>

      {/* Grand Marble & Steel Pedestal */}
      <RoundedBox args={[1.15, 0.18, 1.15]} radius={0.03} smoothness={2} position={[0, 0.09, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.5} />
      </RoundedBox>
      <RoundedBox args={[0.92, 0.88, 0.92]} radius={0.03} smoothness={2} position={[0, 0.62, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#1e293b" roughness={0.28} metalness={0.35} />
      </RoundedBox>
      <mesh position={[0, 1.07, 0]}>
        <boxGeometry args={[0.96, 0.05, 0.96]} />
        <meshStandardMaterial color={award.accentColor} emissive={award.accentColor} emissiveIntensity={0.7} />
      </mesh>
      <mesh position={[0, 0.64, 0.47]} rotation={[-0.12, 0, 0]}>
        <planeGeometry args={[0.78, 0.28]} />
        <meshStandardMaterial map={plaqueTex} emissive="#ffffff" emissiveMap={plaqueTex} emissiveIntensity={0.52} roughness={0.25} />
      </mesh>

      {/* Realistic Championship Trophy Sculpture */}
      <group ref={cupRef} position={[0, 1.1, 0]}>
        <mesh position={[0, 0.08, 0]} castShadow>
          <cylinderGeometry args={[0.28, 0.34, 0.16, 12]} />
          <meshStandardMaterial color="#0b1018" roughness={0.25} metalness={0.65} />
        </mesh>
        <mesh position={[0, 0.2, 0]} castShadow>
          <cylinderGeometry args={[0.22, 0.26, 0.08, 16]} />
          <meshStandardMaterial color={trimColor} metalness={0.9} roughness={0.18} />
        </mesh>
        <mesh position={[0, 0.4, 0]} castShadow>
          <cylinderGeometry args={[0.075, 0.12, 0.34, 16]} />
          <meshStandardMaterial color={cupColor} metalness={0.92} roughness={0.14} />
        </mesh>
        <mesh position={[0, 0.78, 0]} castShadow>
          <cylinderGeometry args={[0.32, 0.1, 0.46, 20]} />
          <meshStandardMaterial color={cupColor} metalness={0.94} roughness={0.12} />
        </mesh>
        <mesh position={[0, 1.01, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.32, 0.025, 10, 28]} />
          <meshStandardMaterial color={trimColor} metalness={0.9} roughness={0.15} />
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.34, 0.78, 0]} rotation={[0, 0, side * 0.25]} castShadow>
            <torusGeometry args={[0.13, 0.024, 10, 20, Math.PI * 1.3]} />
            <meshStandardMaterial color={cupColor} metalness={0.92} roughness={0.15} />
          </mesh>
        ))}
        {/* Crown finial */}
        <mesh position={[0, 1.14, 0]}>
          <octahedronGeometry args={[0.1, 0]} />
          <meshStandardMaterial color={award.accentColor} emissive={award.accentColor} emissiveIntensity={0.85} metalness={0.5} roughness={0.15} />
        </mesh>
      </group>
    </group>
  );
}

export function CertificateWallStand({ cert }: { cert: CertificationExhibitConfig }) {
  const ringRef = useRef<THREE.Mesh>(null);
  const sealRef = useRef<THREE.Mesh>(null);
  const certTex = useMemo(() => getCertTexture(cert), [cert]);

  useFrame((_, delta) => {
    const highlighted = useGameStore.getState().activePrompt?.targetId === cert.id;
    if (sealRef.current) {
      sealRef.current.rotation.y += delta * (highlighted ? 2.2 : 0.6);
    }
    if (ringRef.current) {
      const mat = ringRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = highlighted ? 0.95 : 0.38;
    }
  });

  return (
    <group position={cert.position} rotation={[0, cert.rotationY ?? 0, 0]}>
      <ContactShadow x={0} z={0} w={1.6} d={0.9} opacity={0.45} />
      <Blocker x={cert.position[0]} z={cert.position[2]} w={1.4} d={0.9} />

      <mesh ref={ringRef} position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.72, 0.84, 28]} />
        <meshBasicMaterial color={cert.accentColor} transparent opacity={0.38} side={THREE.DoubleSide} />
      </mesh>

      {/* Gallery Stand Frame */}
      <RoundedBox args={[1.38, 0.16, 0.68]} radius={0.02} smoothness={2} position={[0, 0.08, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#111827" roughness={0.35} metalness={0.5} />
      </RoundedBox>
      <mesh position={[-0.58, 1.05, 0]} castShadow>
        <cylinderGeometry args={[0.03, 0.03, 1.9, 10]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.2} />
      </mesh>
      <mesh position={[0.58, 1.05, 0]} castShadow>
        <cylinderGeometry args={[0.03, 0.03, 1.9, 10]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.85} roughness={0.2} />
      </mesh>

      {/* Illuminated Framed Diploma Display */}
      <group position={[0, 1.42, 0.02]} rotation={[-0.12, 0, 0]}>
        <RoundedBox args={[1.32, 1.02, 0.08]} radius={0.02} smoothness={2} castShadow>
          <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.25} />
        </RoundedBox>
        <mesh position={[0, 0, 0.045]}>
          <planeGeometry args={[1.2, 0.9]} />
          <meshStandardMaterial map={certTex} emissive="#ffffff" emissiveMap={certTex} emissiveIntensity={0.62} roughness={0.2} />
        </mesh>
      </group>

      {/* 3D Embossed Credential Seal */}
      <mesh ref={sealRef} position={[0, 2.08, 0]}>
        <cylinderGeometry args={[0.12, 0.12, 0.03, 16]} />
        <meshStandardMaterial color={cert.accentColor} emissive={cert.accentColor} emissiveIntensity={0.55} metalness={0.85} roughness={0.2} />
      </mesh>
    </group>
  );
}
