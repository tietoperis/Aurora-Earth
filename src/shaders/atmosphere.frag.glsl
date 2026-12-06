// Atmospheric limb glow, rendered on the back faces of a shell around the Earth.
// For each view ray we take its closest approach to the Earth's centre and use an exponential
// density profile there: cheap single-scattering look without a full ray march.
uniform vec3 uSunDir;
uniform float uScaleHeight;   // in Earth radii
uniform float uOuterRadius;

varying vec3 vWorldPos;

void main() {
  vec3 ro = cameraPosition;
  vec3 rd = normalize(vWorldPos - ro);
  float tc = -dot(ro, rd);
  vec3 pc = ro + rd * tc;
  float b = length(pc);
  if (b < 1.0) discard; // ray hits the planet; surface shader handles haze there

  float h = b - 1.0;
  float density = exp(-h / uScaleHeight);
  float chord = 2.0 * sqrt(max(uOuterRadius * uOuterRadius - b * b, 0.0));
  float depth = density * chord / (2.0 * sqrt(2.0 * uScaleHeight)); // ~1 at the surface tangent

  vec3 nrm = pc / b;
  float sunElev = dot(nrm, uSunDir);
  float lit = smoothstep(-0.30, 0.20, sunElev);
  float mu = dot(rd, uSunDir);
  float phase = 0.75 * (1.0 + mu * mu) + 0.2 * pow(max(mu, 0.0), 8.0);

  vec3 rayleigh = vec3(0.26, 0.50, 1.0);
  vec3 sunset = vec3(0.85, 0.50, 0.32);
  vec3 col = mix(sunset, rayleigh, smoothstep(-0.12, 0.30, sunElev));
  vec3 glow = col * lit * phase * (1.0 - exp(-depth * 1.6)) * 0.62;

  // Very faint night-side airglow so the dark limb is still perceptible.
  glow += vec3(0.05, 0.12, 0.10) * 0.06 * density * (1.0 - lit);

  gl_FragColor = vec4(glow, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
