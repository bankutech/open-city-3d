import * as THREE from 'three';

export interface PomOptions {
    heightMap: THREE.Texture;
    /** Depth scale in UV space (typical 0.015–0.045). */
    heightScale?: number;
    /** Ray-march sample count (0 disables POM). */
    layers?: number;
    /** World distance (m) where POM smoothly falls back to flat UV. */
    maxDistance?: number;
}

/**
 * Applies screen-space tangent-frame Parallax Occlusion Mapping (no precomputed
 * vertex tangent attribute required) onto a MeshStandardMaterial. Distance-gated
 * so distant surfaces pay zero ray-march cost.
 */
export function applyParallaxOcclusionShader(
    material: THREE.MeshStandardMaterial,
    options: PomOptions,
): void {
    const layers = Math.max(0, Math.min(16, Math.round(options.layers ?? 6)));
    if (layers <= 0) return;

    const heightScale = options.heightScale ?? 0.025;
    const maxDistance = options.maxDistance ?? 48.0;

    material.customProgramCacheKey = () => `freecity-pom-${layers}-${heightScale}`;
    material.onBeforeCompile = (shader) => {
        shader.uniforms.uPomHeightMap = { value: options.heightMap };
        shader.uniforms.uPomScale = { value: heightScale };
        shader.uniforms.uPomMaxDist = { value: maxDistance };

        shader.vertexShader = shader.vertexShader
            .replace(
                '#include <common>',
                `#include <common>
varying vec3 vPomWorldPos;
varying vec3 vPomNormal;`,
            )
            .replace(
                '#include <worldpos_vertex>',
                `#include <worldpos_vertex>
vec4 fcPomWp = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  fcPomWp = instanceMatrix * fcPomWp;
#endif
vPomWorldPos = (modelMatrix * fcPomWp).xyz;
vPomNormal = normalize(mat3(modelMatrix) * objectNormal);`,
            );

        shader.fragmentShader = shader.fragmentShader
            .replace(
                '#include <common>',
                `#include <common>
uniform sampler2D uPomHeightMap;
uniform float uPomScale;
uniform float uPomMaxDist;
varying vec3 vPomWorldPos;
varying vec3 vPomNormal;

vec2 fcPomOffset(vec2 uv, vec3 viewDir) {
  float layerDepth = 1.0 / ${layers}.0;
  float curLayerDepth = 0.0;
  vec2 deltaUv = (viewDir.xy / max(abs(viewDir.z), 0.25)) * uPomScale / ${layers}.0;
  vec2 curUv = uv;
  float curMap = 1.0 - texture2D(uPomHeightMap, curUv).r;
  for (int i = 0; i < ${layers}; i++) {
    if (curLayerDepth >= curMap) break;
    curUv -= deltaUv;
    curMap = 1.0 - texture2D(uPomHeightMap, curUv).r;
    curLayerDepth += layerDepth;
  }
  return curUv - uv;
}`,
            )
            .replace(
                '#include <map_fragment>',
                `#ifdef USE_MAP
  float fcPomDist = length(cameraPosition - vPomWorldPos);
  vec2 fcUvShift = vec2(0.0);
  if (fcPomDist < uPomMaxDist) {
    vec3 fcV = normalize(cameraPosition - vPomWorldPos);
    vec3 fcN = normalize(vPomNormal);
    vec3 fcDp1 = dFdx(-fcV);
    vec3 fcDp2 = dFdy(-fcV);
    vec2 fcDuv1 = dFdx(vMapUv);
    vec2 fcDuv2 = dFdy(vMapUv);
    vec3 fcDp2p = cross(fcDp2, fcN);
    vec3 fcDp1p = cross(fcN, fcDp1);
    vec3 fcT = fcDp2p * fcDuv1.x + fcDp1p * fcDuv2.x;
    vec3 fcB = fcDp2p * fcDuv1.y + fcDp1p * fcDuv2.y;
    float fcInv = inversesqrt(max(dot(fcT, fcT), dot(fcB, fcB)) + 1e-6);
    mat3 fcTbn = mat3(fcT * fcInv, fcB * fcInv, fcN);
    vec3 fcTanView = normalize(fcV * fcTbn);
    float fcAtten = 1.0 - smoothstep(uPomMaxDist * 0.45, uPomMaxDist, fcPomDist);
    fcUvShift = fcPomOffset(vMapUv, fcTanView) * fcAtten;
  }
  vec4 sampledDiffuseColor = texture2D( map, vMapUv + fcUvShift );
  diffuseColor *= sampledDiffuseColor;
#endif`,
            );
    };
    material.needsUpdate = true;
}
