// Aurora: volumetric ray march through a spherical shell (aurora altitude band, exaggerated).
//
// DATA-DRIVEN: where aurora appears and how bright it is comes from the NOAA OVATION grid
//   (uFieldPrev/uFieldCurr: 360x181 probability %, bilinear-filtered on the GPU, cross-faded).
// SYNTHESIZED: the curtain folds, vertical rays and their motion are procedural, purely visual,
//   and oriented along geomagnetic latitude so they follow the auroral oval.

uniform sampler2D uFieldPrev;
uniform sampler2D uFieldCurr;
uniform float uBlend;          // 0 -> prev, 1 -> curr
uniform float uTime;           // seconds
uniform vec3 uSunDir;
uniform mat3 uGeoToMag;        // geographic -> geomagnetic rotation
uniform float uRBase;          // shell inner radius (aurora lower edge)
uniform float uRTop;           // shell outer radius (aurora top)
uniform float uIntensity;      // visibility fade 0..1
uniform float uPixelAngle;     // radians per pixel (for anti-aliasing the thin sheets)
uniform float uGain;           // overall emission scale

varying vec3 vWorldPos;

const int MAX_STEPS = 64;

// Forecast probability (0..1) at a direction n (unit vector), bilinear on the GPU.
float forecast(vec3 n) {
  vec2 ll = latLonDeg(n);
  float lonE = ll.y < 0.0 ? ll.y + 360.0 : ll.y;      // 0..360 E
  vec2 uv = vec2((lonE + 0.5) / 360.0, (ll.x + 90.5) / 181.0);
  float a = texture(uFieldPrev, uv).r;
  float b = texture(uFieldCurr, uv).r;
  return mix(a, b, uBlend) * (255.0 / 100.0);            // R8 stores percent
}

void main() {
  vec3 ro = cameraPosition;
  vec3 rd = normalize(vWorldPos - ro);

  vec2 top = raySphere(ro, rd, uRTop);
  if (top.x > top.y || top.y < 0.0) discard;
  float t0 = max(top.x, 0.0);
  float t1 = top.y;
  vec2 earth = raySphere(ro, rd, 1.0);
  if (earth.x < earth.y && earth.x > 0.0) t1 = min(t1, earth.x);

  // Skip the empty gap below the aurora base when the ray dips under it.
  vec2 base = raySphere(ro, rd, uRBase);
  bool crossesBase = base.x < base.y && base.x > t0 && base.x < t1;
  float tEnterLow = crossesBase ? base.x : t1;
  float tExitLow = crossesBase ? min(base.y, t1) : t1;
  float seg1 = max(tEnterLow - t0, 0.0);
  float seg2 = max(t1 - tExitLow, 0.0);
  float total = seg1 + seg2;
  if (total <= 1e-5) discard;

  float thickness = uRTop - uRBase;
  // Adaptive step count: ~22 samples per shell thickness traversed, capped.
  int steps = int(clamp(total / thickness * 22.0, 14.0, float(MAX_STEPS)));
  float dt = total / float(steps);
  float jitter = ign(gl_FragCoord.xy + fract(uTime * 7.31) * 37.0);

  vec3 acc = vec3(0.0);
  for (int i = 0; i < MAX_STEPS; i++) {
    if (i >= steps) break;
    float s = (float(i) + jitter) * dt;
    float t = s < seg1 ? t0 + s : tExitLow + (s - seg1);
    vec3 p = ro + rd * t;
    float r = length(p);
    float a = (r - uRBase) / thickness;   // 0 = lower edge (~100 km), 1 = top (~300 km)
    if (a < 0.0 || a > 1.0) continue;
    vec3 n = p / r;

    float F = forecast(n);
    if (F < 0.02) continue;
    // Map probability to emission strength: visible from a few %, saturating towards ~60 %.
    float I = smoothstep(0.02, 0.07, F) * (1.0 - exp(-F * 3.2));

    // --- synthetic curtain structure in geomagnetic coordinates ---
    vec3 m = uGeoToMag * n;
    float mlat = asin(clamp(m.y, -1.0, 1.0)) * RAD2DEG;
    float along = atan(m.z, m.x) * RAD2DEG;             // geomagnetic longitude, deg
    float hemi = mlat >= 0.0 ? 0.0 : 1.0;
    float am = abs(mlat);

    float slowT = uTime * 0.6;
    // Large slow folds + smaller curls displace the arcs in latitude.
    float warp = (fbm2(vec2(along * 0.040 + hemi * 31.0, slowT * 0.018)) - 0.5) * 7.0
               + (valueNoise2(vec2(along * 0.16 + hemi * 7.0, slowT * 0.05)) - 0.5) * 1.6
               + sin(along * 0.09 + slowT * 0.06 + hemi * 2.0) * 0.9;
    const float ARC_FREQ = 0.42;                         // ~2.4 deg between candidate arcs
    float x = (am + warp) * ARC_FREQ;
    float cell = floor(x);
    // Each arc is fragmentary: present only in some stretches along the oval.
    float presence = smoothstep(0.52, 0.86,
        valueNoise2(vec2(along * 0.035 + cell * 5.31 + hemi * 50.0, cell * 1.73 + slowT * 0.012)));
    float structure = 0.0;
    if (presence > 0.002) {
      float fx = fract(x) - 0.5;
      // Sheet width (in cell units) grows with pixel footprint to avoid shimmering when zoomed out.
      float footprint = t * uPixelAngle * RAD2DEG * ARC_FREQ;
      float sigma = max(0.045, footprint * 1.2);
      // Partial energy normalisation keeps distant arcs readable instead of fading out.
      float sheet = exp(-(fx * fx) / (2.0 * sigma * sigma)) * sqrt(0.045 / sigma);
      float arcStrength = presence * mix(0.35, 1.0, hash11(cell * 7.13 + hemi * 101.0));
      float rays = valueNoise1(along * 1.9 + slowT * 0.10 + cell * 13.7);
      rays = 0.30 + 1.0 * rays * rays;
      float flicker = 0.88 + 0.12 * sin(slowT * 1.3 + along * 0.6 + cell * 2.1);
      structure = sheet * arcStrength * rays * flicker;
    }

    float dens = I * (0.14 * I + structure * 3.2);

    // --- altitude profile and emission colours (approximate O I 557.7 nm / N2+ / O I 630 nm) ---
    float lower = smoothstep(0.0, 0.05, a);
    float green = lower * (exp(-a * 7.0) + 0.12 * exp(-a * 2.0));
    float upper = smoothstep(0.30, 0.65, a) * exp(-pow((a - 0.70) / 0.28, 2.0));
    float edge = smoothstep(0.0, 0.015, a) * (1.0 - smoothstep(0.015, 0.06, a));

    vec3 cGreen = vec3(0.10, 1.00, 0.36);
    vec3 cCyan = vec3(0.05, 0.80, 0.95);
    vec3 cViolet = vec3(0.50, 0.26, 1.00);
    vec3 col = mix(cGreen, cCyan, smoothstep(0.08, 0.35, a) * 0.30) * green
             + cViolet * upper * 0.10
             + vec3(0.75, 0.30, 0.95) * edge * structure * 0.35;

    // Real aurora is invisible against the sunlit sky: fade it on the day side.
    float night = mix(0.10, 1.0, 1.0 - smoothstep(-0.12, 0.22, dot(n, uSunDir)));

    acc += col * dens * night * dt;
  }

  vec3 color = acc * (uGain / thickness) * uIntensity;
  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
