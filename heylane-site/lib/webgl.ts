/**
 * Can this device draw the 3D scene smoothly? False when WebGL is missing or blocked, or when the browser
 * is rendering it in software (SwiftShader, llvmpipe), which cannot keep up. The page then keeps the flat
 * logo and the 2D pin it already ships (docs/04-MOTION.md → Fallback). `?webgl=force` skips the software
 * check, for QA on machines without a GPU.
 */
export function canRenderWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = (canvas.getContext('webgl2') ?? canvas.getContext('webgl')) as WebGLRenderingContext | null;
    if (!gl) return false;
    let software = false;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    if (info) {
      const renderer = String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
      software = /swiftshader|llvmpipe|software|softpipe/i.test(renderer);
    }
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    if (software && new URLSearchParams(window.location.search).get('webgl') !== 'force') return false;
    return true;
  } catch {
    return false;
  }
}
