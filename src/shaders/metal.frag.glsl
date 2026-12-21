uniform float uReveal;
varying vec3 vNormalView;
varying vec3 vPositionView;
varying float vExposure;

// A softbox with a feathered falloff on one edge and a sharp flag on the other.
float strip(float x, float width, float focus) {
  float aa = max(fwidth(x), 0.002);
  return smoothstep(-aa, focus + aa, x) * (1.0 - smoothstep(focus, width + aa, x));
}

void main() {
  vec3 n = normalize(vNormalView);
  vec3 eye = normalize(-vPositionView);
  float rim = pow(1.0 - clamp(dot(eye,n),0.0,1.0), 3.0);
  vec3 r = reflect(-eye,n);
  float a = r.y + 0.32*r.x + 0.15*r.z;
  float b = 0.75*r.x - 0.42*r.z - 0.3*r.y;
  float c = r.z + 0.46*r.y;

  float key = strip(a - 0.34, 0.75, 0.026);
  float edge = strip(-a - 0.63, 0.43, 0.012);
  float kicker = strip(b - 0.54, 0.24, 0.012);
  float line = strip(-b - 0.23, 0.065, 0.012);
  float fill = strip(-c - 0.47, 0.49, 0.24);
  vec3 steel = vec3(0.85,0.89,0.98);
  float phase = 0.5 + 0.5*cos(6.0*r.x + 4.0*r.y + 4.0*rim);
  vec3 film = mix(vec3(0.48,0.64,1.0), vec3(1.0,0.81,0.63), phase);
  film.b += 0.23 * sin(phase*3.14);
  vec3 color = steel*(0.021 + 0.25*fill + 1.06*key*key + 1.08*edge*edge);
  color += mix(film,steel,0.33)*(0.92*kicker*kicker + 0.46*line + 0.62*rim);
  color += film*strip(a-0.26, 0.047, 0.017)*0.6;
  color += steel*strip(b-0.78, 0.08, 0.03)*0.6;

  color += vec3(0.65,0.75,0.93) * strip(-a - 0.56,0.048,0.01);
  color += vec3(0.34,0.33,0.34) * strip(c - 0.36,0.22,0.025);
  float bands = 90.0*a + 4.0*b;
  float comb = (0.5 + 0.5*cos(bands)) * (1.0 - smoothstep(0.8,3.0,fwidth(bands)));
  color += film*comb*comb*strip(a-0.01,0.24,0.20)*0.4;
  color += steel*strip(a-0.83,0.21,0.028)*0.37;
  // Screen-space dithering keeps the shadows smooth on 8-bit displays.
  vec3 hash = fract(gl_FragCoord.xyx * 0.1031);
  hash += dot(hash, hash.yzx + 33.33);
  float grain = fract((hash.x + hash.y)*hash.z);
  color *= 0.3 + 0.7*vExposure;
  // Keep specular peaks behind the lettering below paper white.
  float clearance = smoothstep(0.19, 0.62, abs(vPositionView.y));
  clearance = mix(clearance, 1.0, uReveal);
  color = min(color * mix(0.45, 1.0, clearance), vec3(0.54 + 0.6*clearance));
  color += 0.018*(grain-0.5)*smoothstep(0.01,0.3,color.b);
  gl_FragColor = vec4(color,1.0);
}
