import type * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

let sharedKtx2Loader: KTX2Loader | null = null;

/**
 * Creates a GLTFLoader configured for standard GLBs as well as meshopt-compressed
 * and KTX2 Basis Universal textured GLBs (e.g. tevy.dev CC0 assets).
 * Uses local transcoder files in /basis/ — zero external CDN dependency.
 */
export function createConfiguredGltfLoader(renderer?: THREE.WebGLRenderer): GLTFLoader {
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);

    if (typeof window !== 'undefined' && renderer) {
        if (!sharedKtx2Loader) {
            sharedKtx2Loader = new KTX2Loader();
            sharedKtx2Loader.setTranscoderPath('/basis/');
            sharedKtx2Loader.detectSupport(renderer);
        }
        loader.setKTX2Loader(sharedKtx2Loader);
    }
    return loader;
}
