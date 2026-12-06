// The Sun: a camera-facing quad placed far along the real sun direction.
// The disc has its true angular size (~0.53 deg) with limb darkening. Around it is a faint glare
// halo that fades out as Earth covers the disc. Earth is occluded analytically (unit sphere),
// so the halo is not clipped hard at the limb.
export const sunVertex = /* glsl */ `
uniform vec3 uSunDir;
uniform float uDist;
uniform float uSize;
varying vec3 vWorld;
varying vec2 vQuad;
varying float vVisible;

float earthCover(vec3 ro, vec3 rd, float soft) {
  float tc = -dot(ro, rd);
  if (tc <= 0.0) return 0.0;
  float b = length(ro + rd * tc);
  return 1.0 - smoothstep(1.0 - soft * tc, 1.0 + soft * tc, b);
}

void main() {
  vec3 center = uSunDir * uDist;
  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vWorld = center + (right * position.x + up * position.y) * uSize;
  vQuad = position.xy;
  // How much of the solar disc is visible past Earth (soft over the disc's angular radius).
  vVisible = 1.0 - earthCover(cameraPosition, normalize(center - cameraPosition), 0.00465);
  gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
}
`;

export const sunFragment = /* glsl */ `
uniform vec3 uSunDir;
uniform float uDist;
uniform float uSize;
varying vec3 vWorld;
varying vec2 vQuad;
varying float vVisible;

const float DISC = 0.00465; // angular radius, rad

void main() {
  vec3 ro = cameraPosition;
  vec3 rd = normalize(vWorld - ro);
  vec3 toSun = normalize(uSunDir * uDist - ro);
  float ang = acos(clamp(dot(rd, toSun), -1.0, 1.0));

  // Per-pixel Earth occlusion for the disc itself (antialiased over ~1 px).
  float tc = -dot(ro, rd);
  float b = length(ro + rd * tc);
  float px = fwidth(b);
  float open = tc > 0.0 ? smoothstep(1.0 - px, 1.0 + px, b) : 1.0;

  float x = clamp(ang / DISC, 0.0, 1.0);
  float mu = sqrt(1.0 - x * x);
  float aa = fwidth(ang) / DISC;
  float disc = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, ang / DISC);
  vec3 discCol = vec3(1.0, 0.97, 0.92) * (0.45 + 0.55 * mu) * 12.0 * disc * open;

  // Restrained glare: a tight core glow plus a very faint wide halo.
  float glare = 0.22 * exp(-ang / 0.010) + 0.035 * exp(-ang / 0.06);
  float edge = 1.0 - smoothstep(0.75, 1.0, length(vQuad));
  vec3 glareCol = vec3(1.0, 0.94, 0.86) * glare * edge * vVisible;

  gl_FragColor = vec4(discCol + glareCol, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
