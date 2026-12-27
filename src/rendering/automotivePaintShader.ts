import * as THREE from 'three';

export interface MetallicFlakeOptions {
    /** Fine micro-flake density in object/world units (default 180). */
    scale?: number;
    /** Subtle sparkle intensity (default 0.22; kept restrained so it reads as paint, not glitter). */
    strength?: number;
    /** Distance (m) where sparkle fades smoothly into smooth clearcoat (default 42). */
    fadeDistance?: number;
}

/**
 * Patches a MeshPhysicalMaterial with a view-dependent metallic flake sparkle
 * term that responds to Fresnel angle and camera distance. Safe to reuse across
 * vehicle meshes via a deterministic customProgramCacheKey.
 */
export function applyMetallicFlakeShader(
    material: THREE.MeshPhysicalMaterial,
    options: MetallicFlakeOptions = {},
): void {
    const scale = options.scale ?? 180.0;
    const strength = options.strength ?? 0.22;
    const fadeDistance = options.fadeDistance ?? 42.0;

    material.customProgramCacheKey = () => `freecity-metallic-flake-${scale}-${strength}`;
    material.onBeforeCompile = (shader) => {
        shader.uniforms.uFlakeScale = { value: scale };
        shader.uniforms.uFlakeStrength = { value: strength };
        shader.uniforms.uFlakeFadeDist = { value: fadeDistance };

        shader.vertexShader = shader.vertexShader
            .replace(
                '#include <common>',
                `#include <common>
varying vec3 vFlakeWorldPos;
varying vec3 vFlakeWorldNormal;`,
            )
            .replace(
                '#include <worldpos_vertex>',
                `#include <worldpos_vertex>
vec4 fcWorldPos = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  fcWorldPos = instanceMatrix * fcWorldPos;
#endif
fcWorldPos = modelMatrix * fcWorldPos;
vFlakeWorldPos = fcWorldPos.xyz;
vFlakeWorldNormal = normalize( mat3( modelMatrix ) * objectNormal );`,
            );

        shader.fragmentShader = shader.fragmentShader
            .replace(
                '#include <common>',
                `#include <common>
uniform float uFlakeScale;
uniform float uFlakeStrength;
uniform float uFlakeFadeDist;
varying vec3 vFlakeWorldPos;
varying vec3 vFlakeWorldNormal;

float fcFlakeHash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}`,
            )
            .replace(
                '#include <dithering_fragment>',
                `float fcCamDist = length(cameraPosition - vFlakeWorldPos);
float fcDistAtten = 1.0 - smoothstep(4.0, uFlakeFadeDist, fcCamDist);
if (fcDistAtten > 0.01) {
  vec3 fcViewDir = normalize(cameraPosition - vFlakeWorldPos);
  vec3 fcCell = floor(vFlakeWorldPos * uFlakeScale);
  float fcRand = fcFlakeHash(fcCell);
  float fcFresnel = pow(1.0 - max(dot(normalize(vFlakeWorldNormal), fcViewDir), 0.0), 2.6);
  float fcSparkle = smoothstep(0.84, 0.99, fcRand) * (0.35 + 0.65 * fcFresnel);
  gl_FragColor.rgb += gl_FragColor.rgb * fcSparkle * uFlakeStrength * fcDistAtten;
}
#include <dithering_fragment>`,
            );
    };
    material.needsUpdate = true;
}
