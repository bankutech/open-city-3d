import * as THREE from 'three';

export interface VegetationUniforms {
    uTime: { value: number };
    uWind: { value: number };
    uSunDir: { value: THREE.Vector3 };
    uSunColor: { value: THREE.Color };
    uTranslucency: { value: number };
}

export interface VegetationShaderOptions {
    windStrength?: number;
    translucency?: number;
    enableSway?: boolean;
    enableTranslucency?: boolean;
}

/**
 * Patches a MeshStandardMaterial for organic foliage:
 * - Two-sided vertex wind sway anchored smoothly above the canopy base
 * - Backlit thin-surface subsurface translucency approximation responding to sunDir
 */
export function applyVegetationShader(
    material: THREE.MeshStandardMaterial,
    options: VegetationShaderOptions = {},
): VegetationUniforms {
    const uniforms: VegetationUniforms = {
        uTime: { value: 0 },
        uWind: { value: options.windStrength ?? 0.14 },
        uSunDir: { value: new THREE.Vector3(-0.6, 0.7, 0.4).normalize() },
        uSunColor: { value: new THREE.Color('#fff2d1') },
        uTranslucency: { value: options.translucency ?? 0.36 },
    };

    const enableSway = options.enableSway !== false;
    const enableTranslucency = options.enableTranslucency !== false;
    material.side = THREE.DoubleSide;
    material.customProgramCacheKey = () => `freecity-foliage-${enableSway ? 1 : 0}-${enableTranslucency ? 1 : 0}`;

    material.onBeforeCompile = (shader) => {
        shader.uniforms.uVegTime = uniforms.uTime;
        shader.uniforms.uVegWind = uniforms.uWind;
        shader.uniforms.uVegSunDir = uniforms.uSunDir;
        shader.uniforms.uVegSunColor = uniforms.uSunColor;
        shader.uniforms.uVegTranslucency = uniforms.uTranslucency;

        shader.vertexShader = shader.vertexShader
            .replace(
                '#include <common>',
                `#include <common>
uniform float uVegTime;
uniform float uVegWind;
varying vec3 vVegWorldPos;`,
            )
            .replace(
                '#include <begin_vertex>',
                `#include <begin_vertex>
${enableSway ? `
float vegWeight = clamp(position.y + 0.4, 0.0, 1.0);
vec4 vegBase = vec4(0.0, 0.0, 0.0, 1.0);
#ifdef USE_INSTANCING
  vegBase = instanceMatrix * vegBase;
#endif
float vegPhase = uVegTime * 1.45 + vegBase.x * 0.23 + vegBase.z * 0.19;
transformed.x += sin(vegPhase) * uVegWind * vegWeight;
transformed.z += cos(vegPhase * 0.82) * uVegWind * 0.72 * vegWeight;` : ''}`,
            )
            .replace(
                '#include <worldpos_vertex>',
                `#include <worldpos_vertex>
vec4 fcVegWP = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  fcVegWP = instanceMatrix * fcVegWP;
#endif
vVegWorldPos = (modelMatrix * fcVegWP).xyz;`,
            );

        if (enableTranslucency) {
            shader.fragmentShader = shader.fragmentShader
                .replace(
                    '#include <common>',
                    `#include <common>
uniform vec3 uVegSunDir;
uniform vec3 uVegSunColor;
uniform float uVegTranslucency;
varying vec3 vVegWorldPos;`,
                )
                .replace(
                    '#include <dithering_fragment>',
                    `vec3 fcVegView = normalize(cameraPosition - vVegWorldPos);
float fcBacklit = pow(clamp(dot(fcVegView, -normalize(uVegSunDir)), 0.0, 1.0), 3.0);
gl_FragColor.rgb += uVegSunColor * gl_FragColor.rgb * fcBacklit * uVegTranslucency;
#include <dithering_fragment>`,
                );
        }
    };
    material.needsUpdate = true;
    return uniforms;
}
