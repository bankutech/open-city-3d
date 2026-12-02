const SOFTWARE_RENDERER_RE = /SwiftShader|llvmpipe|softpipe|Software\s*Rasterizer|Microsoft Basic Render|Mesa OffScreen|Apple Software/i;
export function isSoftwareRendererString(renderer: string): boolean {
    return SOFTWARE_RENDERER_RE.test(renderer);
}
let cachedSoftwareGl: boolean | null = null;
export function detectSoftwareGl(): boolean {
    if (cachedSoftwareGl !== null)
        return cachedSoftwareGl;
    if (typeof document === 'undefined') {
        cachedSoftwareGl = false;
        return false;
    }
    try {
        const canvas = document.createElement('canvas');
        const gl = (canvas.getContext('webgl2') as WebGL2RenderingContext | null) ??
            (canvas.getContext('webgl') as WebGLRenderingContext | null);
        if (!gl) {
            cachedSoftwareGl = false;
            return false;
        }
        const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
        const renderer = debugInfo
            ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL) ?? '')
            : String(gl.getParameter(gl.RENDERER) ?? '');
        const vendor = debugInfo
            ? String(gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL) ?? '')
            : String(gl.getParameter(gl.VENDOR) ?? '');
        cachedSoftwareGl =
            isSoftwareRendererString(renderer) || isSoftwareRendererString(vendor);
        const loseCtx = gl.getExtension('WEBGL_lose_context');
        loseCtx?.loseContext();
        return cachedSoftwareGl;
    }
    catch {
        cachedSoftwareGl = false;
        return false;
    }
}
