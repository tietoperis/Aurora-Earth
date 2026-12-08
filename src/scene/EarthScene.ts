import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { subsolarPoint } from '../astro/sun';
import { latLonToVector, vectorToLatLon } from '../geo/coords';
import { AuroraPass } from './AuroraPass';
import { createAtmosphere, createAurora, createClouds, createEarth, createLocationMarker, createStars, createSun, type EarthTextures } from './layers';

/** Initial view: Europe and the North Atlantic. */
const HOME_LAT = 52;
const HOME_LON = -12;
const HOME_DISTANCE = 4.4;
/** Fraction of the viewport height the globe is raised by on portrait screens. */
const PORTRAIT_LIFT = 0.1;

const AURORA_FADE_S = 0.6;
const CLOUD_FADE_S = 0.6;
const DATA_CROSSFADE_S = 4;
const RESET_DURATION_S = 1.6;
/** A pointer press counts as a pick (not a drag) if it moves less than this and ends quickly. */
const PICK_MAX_MOVE_PX = 6;
const PICK_MAX_MS = 600;
/** Aurora animation speed when the user prefers reduced motion. */
const REDUCED_MOTION_SPEED = 0.2;

export type SceneError = 'webgl-unavailable' | 'textures-failed' | 'context-lost';

export interface SceneCallbacks {
  onReady?: () => void;
  onError?: (error: SceneError) => void;
  /** A click/tap (not a drag) on the globe, in geographic degrees. */
  onPick?: (lat: number, lon: number) => void;
}

type TextureRes = '2k' | '4k' | '8k';

interface QualityProfile {
  /** Textures loaded first, so the globe appears quickly. */
  baseRes: TextureRes;
  /** Upgrade to 8K textures in the background after the first render. */
  upgradeTo8k: boolean;
  maxPixelRatio: number;
}

/**
 * Pick texture resolution and render density for this device. 8K needs GPU support for
 * 8192 px textures, a fine pointer (not a phone or tablet) and, where the browser reports it,
 * at least 8 GB of device memory. GPU memory with 8K: ~180 MB day map + 2 x ~45 MB R8 maps.
 */
function detectQuality(renderer: THREE.WebGLRenderer): QualityProfile {
  const maxTex = renderer.capabilities.maxTextureSize;
  const dpr = window.devicePixelRatio || 1;
  const shortSide = Math.min(window.screen.width, window.screen.height) * dpr;
  const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const deviceMemory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  const strongDevice = !coarsePointer && (deviceMemory === undefined || deviceMemory >= 8);
  const baseRes: TextureRes = shortSide >= 900 && maxTex >= 4096 ? '4k' : '2k';
  const upgradeTo8k = baseRes === '4k' && maxTex >= 8192 && strongDevice;
  return { baseRes, upgradeTo8k, maxPixelRatio: upgradeTo8k ? 2 : 1.5 };
}

export function isWebGL2Available(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!canvas.getContext('webgl2');
  } catch {
    return false;
  }
}

/**
 * Owns the three.js scene. Geometry, materials and textures are created once; per frame only
 * uniforms, controls and the camera change. Data arrives through setAuroraGrid() from the
 * separate data layer — nothing here fetches.
 */
export class EarthScene {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;
  private readonly composer: EffectComposer;
  private readonly bloom: UnrealBloomPass;
  private readonly auroraPass: AuroraPass;
  private readonly sunDir = new THREE.Vector3(1, 0, 0);
  private readonly timer = new THREE.Timer();
  private readonly resizeObserver: ResizeObserver;
  private readonly stars = createStars();
  private readonly aurora = createAurora(this.sunDir);
  private readonly atmosphere = createAtmosphere(this.sunDir);
  private readonly sun = createSun(this.sunDir);
  private earth: ReturnType<typeof createEarth> | null = null;
  private clouds: ReturnType<typeof createClouds> | null = null;

  private auroraTarget = 1;
  private cloudsTarget = 1;
  private cloudsLevel = 1;
  private lastSunUpdate = -Infinity;
  private reset: { from: THREE.Vector3; to: THREE.Vector3; t: number } | null = null;
  private readonly marker = createLocationMarker();
  private pointerDown: { id: number; x: number; y: number; t: number } | null = null;
  private activePointers = 0;
  private readonly reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private auroraTime = 0;
  private disposed = false;
  private fpsFrames = 0;
  private fpsTime = 0;
  private slowSeconds = 0;
  private readonly quality: QualityProfile;
  /** Texture resolution currently on the globe (exposed for diagnostics). */
  textureRes: TextureRes | null = null;
  fps = 0;

  constructor(private readonly container: HTMLElement, private readonly callbacks: SceneCallbacks = {}) {
    this.renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', alpha: false });
    this.quality = detectQuality(this.renderer);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.quality.maxPixelRatio));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.setClearColor(0x000000, 1);
    this.renderer.domElement.className = 'earth-canvas';
    this.renderer.domElement.setAttribute('aria-label', 'Interactive 3D Earth with aurora forecast');
    this.renderer.domElement.setAttribute('role', 'img');
    container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.addEventListener('pointercancel', this.onPointerCancel);

    const { width, height } = this.size();
    this.camera = new THREE.PerspectiveCamera(32, width / height, 0.01, 500);
    this.camera.position.copy(this.homePosition(width / height));

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 1.45;
    this.controls.maxDistance = 9;
    this.controls.rotateSpeed = 0.55;
    this.controls.zoomSpeed = 0.7;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.22; // camera orbit; Earth and sunlight stay Earth-fixed
    this.controls.addEventListener('start', () => {
      this.reset = null;
    });

    this.scene.add(this.stars.points, this.sun.mesh, this.atmosphere.mesh, this.marker);

    const rt = new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, samples: 4 });
    this.composer = new EffectComposer(this.renderer, rt);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    // Aurora is ray-marched at half resolution in its own pass, then added on top.
    this.auroraPass = new AuroraPass(this.aurora.mesh, this.camera, 0.5);
    this.composer.addPass(this.auroraPass);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(width, height), 0.32, 0.45, 0.72);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(container);
    this.resize();
    this.updateSun(true);

    void this.loadTextures();
    this.renderer.setAnimationLoop(this.frame);
  }

  // ---------- public API ----------

  setAuroraGrid(grid: Uint8Array): void {
    this.aurora.setGrid(grid);
  }

  setAuroraVisible(visible: boolean): void {
    this.auroraTarget = visible ? 1 : 0;
  }

  setCloudsVisible(visible: boolean): void {
    this.cloudsTarget = visible ? 1 : 0;
  }

  /** Show the viewer-location marker at a geographic position, or hide it (null). */
  setMarker(location: { lat: number; lon: number } | null): void {
    if (!location) {
      this.marker.visible = false;
      return;
    }
    const [x, y, z] = latLonToVector(location.lat, location.lon);
    const n = new THREE.Vector3(x, y, z);
    this.marker.position.copy(n).multiplyScalar(1.012); // just above the cloud shell
    this.marker.lookAt(n.multiplyScalar(2));
    this.marker.visible = true;
  }

  setAutoRotate(enabled: boolean): void {
    this.controls.autoRotate = enabled;
  }

  resetCamera(): void {
    const { width, height } = this.size();
    this.reset = { from: this.camera.position.clone(), to: this.homePosition(width / height), t: 0 };
  }

  dispose(): void {
    this.disposed = true;
    this.renderer.setAnimationLoop(null);
    this.resizeObserver.disconnect();
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.removeEventListener('pointercancel', this.onPointerCancel);
    this.controls.dispose();
    this.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      mesh.geometry?.dispose();
      const mat = mesh.material as THREE.ShaderMaterial | undefined;
      if (mat?.uniforms) {
        for (const u of Object.values(mat.uniforms)) {
          if (u.value instanceof THREE.Texture) u.value.dispose();
        }
      }
      mat?.dispose?.();
    });
    this.aurora.mesh.geometry.dispose();
    (this.aurora.material.uniforms.uFieldPrev!.value as THREE.Texture).dispose();
    (this.aurora.material.uniforms.uFieldCurr!.value as THREE.Texture).dispose();
    this.aurora.material.dispose();
    this.auroraPass.dispose();
    this.composer.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  // ---------- internals ----------

  private size() {
    return {
      width: Math.max(1, this.container.clientWidth),
      height: Math.max(1, this.container.clientHeight),
    };
  }

  /** Fit the globe on narrow/portrait screens by backing the camera off. */
  private homePosition(aspect: number): THREE.Vector3 {
    const distance = HOME_DISTANCE / Math.min(1, Math.max(aspect, 0.45) * 1.05);
    const [x, y, z] = latLonToVector(HOME_LAT, HOME_LON, distance);
    return new THREE.Vector3(x, y, z);
  }

  private resize(): void {
    const { width, height } = this.size();
    this.camera.aspect = width / height;
    // Portrait phones: the forecast sheet and controls occupy the bottom, so lift the globe
    // into the free space above them (shifts the projection only; picking stays consistent).
    if (width / height < 0.8) this.camera.setViewOffset(width, height, 0, Math.round(height * PORTRAIT_LIFT), width, height);
    else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    this.renderer.domElement.style.width = `${width}px`;
    this.renderer.domElement.style.height = `${height}px`;
    this.composer.setPixelRatio(this.renderer.getPixelRatio());
    this.composer.setSize(width, height);
    this.bloom.resolution.set(width / 2, height / 2);
    this.aurora.material.uniforms.uPixelAngle!.value =
      (2 * Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2))) / this.auroraPass.targetHeight;
    this.stars.material.uniforms.uPixelRatio!.value = this.renderer.getPixelRatio();
  }

  private async loadTextureSet(res: TextureRes): Promise<EarthTextures> {
    const loader = new THREE.TextureLoader();
    const anisotropy = Math.min(16, this.renderer.capabilities.getMaxAnisotropy());
    const load = async (name: string, kind: 'color' | 'mask') => {
      const tex = await loader.loadAsync(`/textures/earth_${name}_${res}.jpg`);
      if (kind === 'color') {
        tex.colorSpace = THREE.SRGBColorSpace;
      } else {
        // Single-channel data: store as R8 on the GPU (4x less memory than RGBA).
        tex.colorSpace = THREE.NoColorSpace;
        tex.format = THREE.RedFormat;
      }
      tex.anisotropy = anisotropy;
      tex.wrapS = THREE.RepeatWrapping;
      return tex;
    };
    const [day, lights, clouds] = await Promise.all([load('day', 'color'), load('lights', 'mask'), load('clouds', 'mask')]);
    return { day, lights, clouds };
  }

  private async loadTextures(): Promise<void> {
    try {
      const textures = await this.loadTextureSet(this.quality.baseRes);
      if (this.disposed) {
        disposeTextures(textures);
        return;
      }
      this.earth = createEarth(textures, this.sunDir);
      this.clouds = createClouds(textures, this.sunDir);
      this.scene.add(this.earth.mesh, this.clouds.mesh);
      // Upload textures / compile shaders before the first visible frame.
      await this.renderer.compileAsync(this.scene, this.camera);
      this.textureRes = this.quality.baseRes;
      this.callbacks.onReady?.();
    } catch {
      if (!this.disposed) this.callbacks.onError?.('textures-failed');
      return;
    }
    if (this.quality.upgradeTo8k) void this.upgradeTextures('8k');
  }

  /** Swap in sharper textures in the background; on any failure keep the current ones. */
  private async upgradeTextures(res: TextureRes): Promise<void> {
    let next: EarthTextures;
    try {
      next = await this.loadTextureSet(res);
    } catch {
      return;
    }
    if (this.disposed || !this.earth || !this.clouds) {
      disposeTextures(next);
      return;
    }
    // Upload one texture per frame to spread the main-thread cost.
    for (const tex of [next.day, next.lights, next.clouds]) {
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      if (this.disposed) {
        disposeTextures(next);
        return;
      }
      this.renderer.initTexture(tex);
    }
    const eu = this.earth.material.uniforms;
    const previous: EarthTextures = {
      day: eu.uDayMap!.value as THREE.Texture,
      lights: eu.uLightsMap!.value as THREE.Texture,
      clouds: eu.uCloudMap!.value as THREE.Texture,
    };
    eu.uDayMap!.value = next.day;
    eu.uLightsMap!.value = next.lights;
    eu.uCloudMap!.value = next.clouds;
    this.clouds.material.uniforms.uCloudMap!.value = next.clouds;
    this.textureRes = res;
    disposeTextures(previous);
  }

  private updateSun(force = false): void {
    const now = performance.now();
    if (!force && now - this.lastSunUpdate < 1000) return;
    this.lastSunUpdate = now;
    const { lat, lon } = subsolarPoint(new Date());
    const [x, y, z] = latLonToVector(lat, lon);
    this.sunDir.set(x, y, z);
  }

  private frame = (timestamp: number): void => {
    this.timer.update(timestamp);
    const dt = Math.min(this.timer.getDelta(), 0.1);
    const t = this.timer.getElapsed();

    this.updateSun();

    // Aurora visibility fade and data cross-fade.
    const au = this.aurora.material.uniforms;
    const intensity = au.uIntensity!.value as number;
    au.uIntensity!.value = approach(intensity, this.auroraTarget, dt / AURORA_FADE_S);
    au.uBlend!.value = Math.min(1, (au.uBlend!.value as number) + dt / DATA_CROSSFADE_S);
    this.auroraTime += dt * (this.reducedMotion.matches ? REDUCED_MOTION_SPEED : 1);
    au.uTime!.value = this.auroraTime;
    this.aurora.mesh.visible = this.aurora.hasData() && (au.uIntensity!.value as number) > 0.001;

    // Cloud fade (also fades cloud shadows / light occlusion on the surface).
    this.cloudsLevel = approach(this.cloudsLevel, this.cloudsTarget, dt / CLOUD_FADE_S);
    if (this.clouds && this.earth) {
      this.clouds.material.uniforms.uOpacity!.value = this.cloudsLevel;
      this.clouds.mesh.visible = this.cloudsLevel > 0.001;
      this.earth.material.uniforms.uCloudShadow!.value = this.cloudsLevel;
    }

    this.stars.material.uniforms.uTime!.value = t;

    if (this.reset) {
      this.reset.t = Math.min(1, this.reset.t + dt / RESET_DURATION_S);
      const k = easeInOutCubic(this.reset.t);
      const fromLen = this.reset.from.length();
      const toLen = this.reset.to.length();
      const dir = slerpDirections(this.reset.from, this.reset.to, k);
      this.camera.position.copy(dir.multiplyScalar(THREE.MathUtils.lerp(fromLen, toLen, k)));
      this.camera.lookAt(0, 0, 0);
      if (this.reset.t >= 1) this.reset = null;
    } else {
      this.controls.update(dt);
    }

    this.composer.render(dt);

    this.fpsFrames++;
    this.fpsTime += dt;
    if (this.fpsTime >= 1) {
      this.fps = Math.round(this.fpsFrames / this.fpsTime);
      this.fpsFrames = 0;
      this.fpsTime = 0;
      this.adaptResolution();
    }
  };

  /**
   * Dynamic resolution: if the frame rate stays below target for a few seconds, lower the
   * pixel ratio in steps (never below 1). Only ever steps down, so it cannot oscillate.
   */
  private adaptResolution(): void {
    if (document.visibilityState !== 'visible') return;
    this.slowSeconds = this.fps > 0 && this.fps < 48 ? this.slowSeconds + 1 : 0;
    const pr = this.renderer.getPixelRatio();
    if (this.slowSeconds >= 3 && pr > 1) {
      this.renderer.setPixelRatio(Math.max(1, pr - 0.25));
      this.slowSeconds = 0;
      this.resize();
    }
  }

  // ---------- picking ----------

  private onPointerDown = (e: PointerEvent): void => {
    this.activePointers++;
    // A second finger means pinch/rotate, never a pick.
    this.pointerDown =
      this.activePointers === 1 && e.isPrimary && e.button === 0
        ? { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }
        : null;
  };

  private onPointerCancel = (): void => {
    this.activePointers = Math.max(0, this.activePointers - 1);
    this.pointerDown = null;
  };

  private onPointerUp = (e: PointerEvent): void => {
    this.activePointers = Math.max(0, this.activePointers - 1);
    const down = this.pointerDown;
    this.pointerDown = null;
    if (!down || down.id !== e.pointerId || !this.callbacks.onPick) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    if (moved > PICK_MAX_MOVE_PX || performance.now() - down.t > PICK_MAX_MS) return;
    const hit = this.pickGlobe(e.clientX, e.clientY);
    if (hit) this.callbacks.onPick(hit.lat, hit.lon);
  };

  /** Geographic position under a screen point, or null if the ray misses the globe. */
  private pickGlobe(clientX: number, clientY: number): { lat: number; lon: number } | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(ndc, this.camera);
    const point = raycaster.ray.intersectSphere(new THREE.Sphere(new THREE.Vector3(), 1), new THREE.Vector3());
    return point ? vectorToLatLon([point.x, point.y, point.z]) : null;
  }

  private onContextLost = (event: Event): void => {
    event.preventDefault();
    this.callbacks.onError?.('context-lost');
  };
}

function disposeTextures(t: EarthTextures): void {
  t.day.dispose();
  t.lights.dispose();
  t.clouds.dispose();
}

function approach(current: number, target: number, step: number): number {
  if (current < target) return Math.min(target, current + step);
  if (current > target) return Math.max(target, current - step);
  return current;
}

function easeInOutCubic(x: number): number {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function slerpDirections(a: THREE.Vector3, b: THREE.Vector3, t: number): THREE.Vector3 {
  const qa = new THREE.Quaternion();
  const qb = new THREE.Quaternion().setFromUnitVectors(a.clone().normalize(), b.clone().normalize());
  qa.slerp(qb, t);
  return a.clone().normalize().applyQuaternion(qa);
}
