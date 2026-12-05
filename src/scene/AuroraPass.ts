import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

/**
 * Renders the ray-marched aurora into a reduced-resolution target and adds it onto the main
 * image. The aurora is soft and later bloomed, so half resolution costs little visually but
 * cuts the ray-march work by ~4x.
 */
export class AuroraPass extends Pass {
  private readonly target: THREE.WebGLRenderTarget;
  private readonly auroraScene = new THREE.Scene();
  private readonly quad: FullScreenQuad;
  private readonly compositeMaterial: THREE.ShaderMaterial;

  constructor(
    private readonly mesh: THREE.Object3D,
    private readonly camera: THREE.Camera,
    private readonly scale = 0.5,
  ) {
    super();
    this.needsSwap = false;
    this.target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
    this.target.texture.minFilter = THREE.LinearFilter;
    this.target.texture.magFilter = THREE.LinearFilter;
    this.auroraScene.add(mesh);

    this.compositeMaterial = new THREE.ShaderMaterial({
      uniforms: { tAurora: { value: this.target.texture } },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D tAurora;
        varying vec2 vUv;
        void main() { gl_FragColor = vec4(texture2D(tAurora, vUv).rgb, 1.0); }
      `,
      blending: THREE.AdditiveBlending,
      depthTest: false,
      depthWrite: false,
      transparent: true,
    });
    this.quad = new FullScreenQuad(this.compositeMaterial);
  }

  override setSize(width: number, height: number): void {
    this.target.setSize(Math.max(1, Math.round(width * this.scale)), Math.max(1, Math.round(height * this.scale)));
  }

  /** Drawing-buffer height of the aurora target (for pixel-footprint anti-aliasing). */
  get targetHeight(): number {
    return this.target.height;
  }

  override render(
    renderer: THREE.WebGLRenderer,
    _writeBuffer: THREE.WebGLRenderTarget,
    readBuffer: THREE.WebGLRenderTarget,
  ): void {
    if (!this.mesh.visible) return;
    const prevClear = renderer.getClearColor(new THREE.Color());
    const prevAlpha = renderer.getClearAlpha();
    const prevAutoClear = renderer.autoClear;

    renderer.setRenderTarget(this.target);
    renderer.setClearColor(0x000000, 0);
    renderer.clear(true, false, false);
    renderer.render(this.auroraScene, this.camera);

    renderer.autoClear = false;
    renderer.setRenderTarget(this.renderToScreen ? null : readBuffer);
    this.quad.render(renderer);

    renderer.autoClear = prevAutoClear;
    renderer.setClearColor(prevClear, prevAlpha);
  }

  override dispose(): void {
    this.target.dispose();
    this.compositeMaterial.dispose();
    this.quad.dispose();
  }
}
