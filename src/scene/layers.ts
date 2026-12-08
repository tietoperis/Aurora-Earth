import * as THREE from 'three';
import commonGlsl from '../shaders/common.glsl?raw';
import sphereVert from '../shaders/sphere.vert.glsl?raw';
import shellVert from '../shaders/shell.vert.glsl?raw';
import earthFrag from '../shaders/earth.frag.glsl?raw';
import cloudsFrag from '../shaders/clouds.frag.glsl?raw';
import atmosphereFrag from '../shaders/atmosphere.frag.glsl?raw';
import auroraFrag from '../shaders/aurora.frag.glsl?raw';
import { starsFragment, starsVertex } from '../shaders/stars.glsl';
import { sunFragment, sunVertex } from '../shaders/sun.glsl';
import { GRID_HEIGHT, GRID_WIDTH } from '../data/ovation';
import { geographicToGeomagneticMatrix } from '../geo/coords';

/** Real aurora altitude band, km. */
export const AURORA_BASE_KM = 100;
export const AURORA_TOP_KM = 300;
/** Vertical scale of the aurora shell. 1 = true altitude (was 2.5 before; documented in README). */
export const AURORA_HEIGHT_EXAGGERATION = 1;
const EARTH_RADIUS_KM = 6371;

/** Latitude (deg) beyond which the bundled cloud map has no data; faded out smoothly. */
const CLOUD_DATA_LAT = 58.5;

export interface EarthTextures {
  day: THREE.Texture;
  lights: THREE.Texture;
  clouds: THREE.Texture;
}

const frag = (src: string) => `${commonGlsl}\n${src}`;

export function createEarth(tex: EarthTextures, sunDir: THREE.Vector3) {
  const geometry = new THREE.SphereGeometry(1, 256, 128);
  const material = new THREE.ShaderMaterial({
    vertexShader: sphereVert,
    fragmentShader: frag(earthFrag),
    uniforms: {
      uDayMap: { value: tex.day },
      uLightsMap: { value: tex.lights },
      uCloudMap: { value: tex.clouds },
      uSunDir: { value: sunDir },
      uCloudShadow: { value: 1 },
      uCloudFadeLat: { value: CLOUD_DATA_LAT },
    },
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'earth';
  return { mesh, material };
}

export function createClouds(tex: EarthTextures, sunDir: THREE.Vector3) {
  const geometry = new THREE.SphereGeometry(1.007, 192, 96);
  const material = new THREE.ShaderMaterial({
    vertexShader: sphereVert,
    fragmentShader: frag(cloudsFrag),
    uniforms: {
      uCloudMap: { value: tex.clouds },
      uSunDir: { value: sunDir },
      uOpacity: { value: 1 },
      uCloudFadeLat: { value: CLOUD_DATA_LAT },
    },
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'clouds';
  mesh.renderOrder = 1;
  return { mesh, material };
}

export function createAtmosphere(sunDir: THREE.Vector3) {
  const outer = 1.065;
  const geometry = new THREE.SphereGeometry(outer, 128, 64);
  const material = new THREE.ShaderMaterial({
    vertexShader: shellVert,
    fragmentShader: frag(atmosphereFrag),
    uniforms: {
      uSunDir: { value: sunDir },
      uScaleHeight: { value: 0.0072 },
      uOuterRadius: { value: outer },
    },
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'atmosphere';
  mesh.renderOrder = 2;
  return { mesh, material };
}

/** The Sun in the background, at its real direction and angular size (with a faint glare). */
export function createSun(sunDir: THREE.Vector3) {
  const dist = 100; // inside the star sphere (120) and the camera far plane
  const geometry = new THREE.PlaneGeometry(2, 2);
  const material = new THREE.ShaderMaterial({
    vertexShader: sunVertex,
    fragmentShader: sunFragment,
    uniforms: {
      uSunDir: { value: sunDir },
      uDist: { value: dist },
      uSize: { value: dist * 0.3 }, // quad half-size: glare reaches ~17 deg
    },
    transparent: true,
    depthTest: false, // Earth occlusion is analytic in the shader
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'sun';
  mesh.frustumCulled = false; // vertices are placed in the shader
  mesh.renderOrder = 0;
  return { mesh, material };
}

/** Viewer-location marker: a thin ring with a centre dot, lying flat on the globe. */
export function createLocationMarker(): THREE.Group {
  const material = new THREE.MeshBasicMaterial({
    color: 0xf2c94c, // sign yellow, matches the UI's signal colour
    transparent: true,
    opacity: 1,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.014, 0.0185, 48), material);
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.0055, 24), material);
  const group = new THREE.Group();
  group.add(ring, dot);
  group.name = 'location-marker';
  group.renderOrder = 3;
  ring.renderOrder = 3;
  dot.renderOrder = 3;
  group.visible = false;
  return group;
}

function createFieldTexture(): THREE.DataTexture {
  const data = new Uint8Array(GRID_WIDTH * GRID_HEIGHT);
  const tex = new THREE.DataTexture(data, GRID_WIDTH, GRID_HEIGHT, THREE.RedFormat, THREE.UnsignedByteType);
  tex.wrapS = THREE.RepeatWrapping; // longitude wraps 359 -> 0
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createAurora(sunDir: THREE.Vector3) {
  const rBase = 1 + (AURORA_BASE_KM * AURORA_HEIGHT_EXAGGERATION) / EARTH_RADIUS_KM;
  const rTop = 1 + (AURORA_TOP_KM * AURORA_HEIGHT_EXAGGERATION) / EARTH_RADIUS_KM;
  const m = geographicToGeomagneticMatrix();
  const geoToMag = new THREE.Matrix3().set(...(m as [number, number, number, number, number, number, number, number, number]));

  const fieldPrev = createFieldTexture();
  const fieldCurr = createFieldTexture();

  const geometry = new THREE.SphereGeometry(rTop, 128, 64);
  const material = new THREE.ShaderMaterial({
    vertexShader: shellVert,
    fragmentShader: frag(auroraFrag),
    uniforms: {
      uFieldPrev: { value: fieldPrev },
      uFieldCurr: { value: fieldCurr },
      uBlend: { value: 1 },
      uTime: { value: 0 },
      uSunDir: { value: sunDir },
      uGeoToMag: { value: geoToMag },
      uRBase: { value: rBase },
      uRTop: { value: rTop },
      uIntensity: { value: 1 },
      uPixelAngle: { value: 0.001 },
      uGain: { value: 6.5 },
    },
    side: THREE.FrontSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'aurora';
  mesh.renderOrder = 3;
  mesh.visible = false; // shown once data arrives

  let hasData = false;
  /** Upload a new OVATION grid and cross-fade from the currently displayed one. */
  const setGrid = (grid: Uint8Array) => {
    const prevData = fieldPrev.image.data as Uint8Array;
    const currData = fieldCurr.image.data as Uint8Array;
    if (hasData) {
      // Freeze what is on screen now as the "previous" field.
      const blend = material.uniforms.uBlend!.value as number;
      for (let i = 0; i < currData.length; i++) {
        prevData[i] = Math.round((prevData[i] ?? 0) * (1 - blend) + (currData[i] ?? 0) * blend);
      }
    } else {
      prevData.fill(0);
    }
    currData.set(grid);
    fieldPrev.needsUpdate = true;
    fieldCurr.needsUpdate = true;
    material.uniforms.uBlend!.value = 0;
    hasData = true;
  };

  return { mesh, material, setGrid, hasData: () => hasData, rBase, rTop };
}

export function createStars(count = 7000) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const rand = mulberry32(0xa0e1a);
  const tmp = new THREE.Vector3();
  const color = new THREE.Color();
  for (let i = 0; i < count; i++) {
    // Uniform direction on the sphere.
    const u = rand() * 2 - 1;
    const phi = rand() * Math.PI * 2;
    const s = Math.sqrt(1 - u * u);
    tmp.set(s * Math.cos(phi), u, s * Math.sin(phi)).multiplyScalar(120);
    positions.set([tmp.x, tmp.y, tmp.z], i * 3);
    // Magnitude-like distribution: many faint, few bright.
    const m = Math.pow(rand(), 5.5);
    sizes[i] = 0.9 + m * 3.6;
    const temp = rand();
    color.setRGB(
      temp < 0.15 ? 1.0 : temp > 0.8 ? 0.72 : 0.95,
      temp < 0.15 ? 0.82 : temp > 0.8 ? 0.82 : 0.95,
      temp < 0.15 ? 0.66 : 1.0,
    );
    const brightness = 0.25 + m * 1.6;
    colors.set([color.r * brightness, color.g * brightness, color.b * brightness], i * 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  const material = new THREE.ShaderMaterial({
    vertexShader: starsVertex,
    fragmentShader: starsFragment,
    uniforms: { uPixelRatio: { value: 1 }, uTime: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geometry, material);
  points.name = 'stars';
  points.renderOrder = -1;
  points.frustumCulled = false;
  return { points, material };
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
