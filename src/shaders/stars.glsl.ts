// Decorative procedural star field (not a star catalogue).
export const starsVertex = /* glsl */ `
attribute float aSize;
attribute vec3 aColor;
uniform float uPixelRatio;
uniform float uTime;
varying vec3 vColor;
varying float vTwinkle;
void main() {
  vColor = aColor;
  vTwinkle = 0.85 + 0.15 * sin(uTime * (0.6 + fract(aSize * 13.7) * 1.4) + aSize * 91.0);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aSize * uPixelRatio;
}
`;

export const starsFragment = /* glsl */ `
varying vec3 vColor;
varying float vTwinkle;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = length(c);
  float core = smoothstep(0.5, 0.0, d);
  float a = core * core;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vColor * a * vTwinkle, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;
