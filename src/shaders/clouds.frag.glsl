// Cloud shell. Coverage from a static satellite-derived map (illustrative, not current weather).
uniform sampler2D uCloudMap;
uniform vec3 uSunDir;
uniform float uOpacity;
uniform float uCloudFadeLat;

varying vec2 vUv;
varying vec3 vNormalW;
varying vec3 vWorldPos;

void main() {
  vec3 n = normalize(vNormalW);
  vec3 v = normalize(cameraPosition - vWorldPos);
  float absLat = abs(asin(clamp(n.y, -1.0, 1.0))) * RAD2DEG;

  float c = texture(uCloudMap, vUv).r;
  c *= 1.0 - smoothstep(uCloudFadeLat - 7.0, uCloudFadeLat, absLat);
  c = smoothstep(0.02, 0.95, c);

  float NdotL = dot(n, uSunDir);
  float day = smoothstep(-0.12, 0.16, NdotL);
  vec3 sunColor = mix(vec3(1.0, 0.55, 0.32), vec3(1.0), smoothstep(0.0, 0.3, NdotL));
  vec3 lit = sunColor * (0.18 + 0.82 * clamp(NdotL * 1.1 + 0.05, 0.0, 1.0));
  vec3 color = lit * day + vec3(0.012, 0.015, 0.022) * (1.0 - day);

  // Thin out towards the limb so the atmosphere rim stays clean.
  float limb = smoothstep(0.0, 0.25, dot(n, v));
  float alpha = c * uOpacity * mix(0.55, 1.0, limb);

  gl_FragColor = vec4(color, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
