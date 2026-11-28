import { describe, expect, it } from 'vitest';
import { isSoftwareRendererString } from '../utils/glCaps';

describe('glCaps software renderer detection', () => {
  it('flags SwiftShader, llvmpipe, and software rasterizers', () => {
    expect(
      isSoftwareRendererString(
        'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)',
      ),
    ).toBe(true);
    expect(isSoftwareRendererString('llvmpipe (LLVM 15.0.7, 256 bits)')).toBe(true);
    expect(isSoftwareRendererString('Microsoft Basic Render Driver')).toBe(true);
  });

  it('does not flag hardware GPUs', () => {
    expect(
      isSoftwareRendererString('ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Direct3D11 vs_5_0 ps_5_0, D3D11)'),
    ).toBe(false);
    expect(isSoftwareRendererString('Apple M3 Pro')).toBe(false);
    expect(isSoftwareRendererString('Mesa Intel(R) Iris(R) Xe Graphics (ADL GT2)')).toBe(false);
  });
});
