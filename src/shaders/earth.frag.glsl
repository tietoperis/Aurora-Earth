// Earth surface: day texture, night city lights, ocean glint, cloud shadows, surface haze.
uniform sampler2D uDayMap;
uniform sampler2D uLightsMap;
uniform sampler2D uCloudMap;
uniform vec3 uSunDir;          // Earth-fixed unit vector towards the Sun
uniform float uCloudShadow;    // 0..1 (0 when clouds hidden)
uniform float uCloudFadeLat;   // latitude (deg) where cloud data ends

varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vWorldPos;

float cloudCoverage(vec2 uv, float absLat) {
  float c = texture(uCloudMap, uv).r;
  return c * (1.0 - smoothstep(uCloudFadeLat - 7.0, uCloudFadeLat, absLat));
}

void main() {
  vec3 n = normalize(vNormalW);
  vec3 v = normalize(cameraPosition - vWorldPos);
  float NdotL = dot(n, uSunDir);
  float absLat = abs(asin(clamp(n.y, -1.0, 1.0))) * RAD2DEG;

  vec3 albedo = texture(uDayMap, vUv).rgb; // decoded to linear by three (sRGB texture)

  // Smooth terminator: civil-twilight-width transition (~6-8 deg of solar elevation).
  float dayMix = smoothstep(-0.10, 0.12, NdotL);
  float diffuse = clamp(NdotL * 0.9 + 0.1, 0.0, 1.0) * dayMix;

  // Warm the light near the terminator (low sun through more atmosphere).
  vec3 sunColor = mix(vec3(1.0, 0.62, 0.38), vec3(1.0, 0.98, 0.95), smoothstep(0.0, 0.35, NdotL));

  // Cloud shadow: sample slightly towards the anti-sun direction in UV space (cheap approximation).
  float shadow = 0.0;
  if (uCloudShadow > 0.0) {
    shadow = cloudCoverage(vUv, absLat) * 0.45 * uCloudShadow;
  }

  vec3 color = albedo * sunColor * diffuse * 1.15 * (1.0 - shadow);

  // Ocean mask from the bathymetry-shaded day texture (blue-dominant, darker pixels).
  float ocean = smoothstep(0.015, 0.06, albedo.b - max(albedo.r, albedo.g * 0.85)) *
                (1.0 - smoothstep(0.25, 0.45, albedo.r));
  vec3 h = normalize(uSunDir + v);
  float spec = pow(max(dot(n, h), 0.0), 70.0) * 0.9 + pow(max(dot(n, h), 0.0), 12.0) * 0.06;
  color += sunColor * spec * ocean * dayMix * (1.0 - shadow * 1.6);

  // City lights on the night side, attenuated by clouds.
  float lights = texture(uLightsMap, vUv).r;
  float nightMix = 1.0 - smoothstep(-0.18, 0.04, NdotL);
  float cloudOcclusion = uCloudShadow > 0.0 ? cloudCoverage(vUv, absLat) * 0.75 : 0.0;
  vec3 lightColor = vec3(1.0, 0.70, 0.38);
  color += lightColor * pow(lights, 1.35) * 2.4 * nightMix * (1.0 - cloudOcclusion);

  // Faint ambient so the night hemisphere isn't pure black (earthshine / airglow).
  color += albedo * vec3(0.010, 0.012, 0.020);

  // Surface haze: Rayleigh-blue towards the limb on the lit side.
  float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  float hazeLit = smoothstep(-0.2, 0.35, NdotL);
  vec3 haze = mix(vec3(0.75, 0.50, 0.35), vec3(0.32, 0.52, 0.90), smoothstep(-0.05, 0.3, NdotL));
  color = mix(color, haze * hazeLit * 0.7, rim * 0.38 * hazeLit);
  color += vec3(0.25, 0.45, 1.0) * 0.04 * hazeLit * (1.0 - rim);

  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
