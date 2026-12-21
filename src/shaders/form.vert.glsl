uniform float uTime;
uniform float uReveal;
uniform vec2 uPointer;
varying vec3 vNormalView;
varying vec3 vPositionView;
varying float vExposure;

const float TAU = 6.28318530718;

mat2 turn(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, s, -s, c);
}

// Sweep an asymmetric, twisting cross-section around a closed spatial curve.
vec3 surface(vec2 param) {
  float u = param.x, v = param.y;
  float t = uTime * 0.155;
  float wave = sin(3.0*u + t);
  float sweep = cos(2.0*u - t*0.83);
  float radius = 0.87 + 0.094*wave + 0.12*sweep;
  float twist = u + 0.68*sin(2.0*u + t*0.8) + t*0.72;
  float width = 0.53 + 0.082*sin(3.0*u - t) + 0.048*cos(5.0*u + t*0.7);
  float folds = 1.0 + 0.118*cos(3.0*v + 2.0*u + t) + 0.045*sin(4.0*v - 3.0*u - t);
  float flow = 6.0*v + 3.0*u + 1.7*wave - t;
  folds += 0.021*sin(flow);
  vec2 section = turn(twist) * (width*folds*vec2(cos(v), 0.67*sin(v)));

  vec3 p = vec3((radius + section.x)*vec2(cos(u),sin(u)), section.y);
  p.y *= 1.05;
  p.z += 0.51*sin(2.0*u + 0.65*t + 0.5) + 0.12*wave;
  p.yz = turn(0.55 + 0.14*sin(t) - uPointer.y*0.1) * p.yz;
  p.xy = turn(0.82 + 0.31*sin(t*0.65)) * p.xy;
  p.xz = turn(-0.15 + 0.21*sin(t*0.75) + uPointer.x*0.13) * p.xz;
  p.xy += vec2(0.085, 0.07) * cos(t - 0.32);
  // Unwind the loop into a tall figure eight. Rotate the two halves in
  // opposite directions so the crossover has real depth.
  float bend = 1.65*sin(u) + 0.18*sin(t);
  vec2 ribbon = turn(1.0*u + 0.63*sin(3.0*u + t) + 0.5*t)
      * vec2(0.39*cos(v), 0.22*sin(v)) * folds;
  vec3 loop = vec3((0.72+ribbon.x)*cos(u), (1.13+ribbon.x)*sin(u), ribbon.y);
  loop.xz = turn(bend + 1.48) * loop.xz;
  loop.xy = turn(-0.41 + 0.13*sin(t*0.7)) * loop.xy;
  loop.yz = turn(0.16*sin(t) - uPointer.y*0.15) * loop.yz;
  loop.xz = turn(uPointer.x*0.22) * loop.xz;
  p = mix(p, loop, uReveal);

  vec2 d = p.xy - uPointer*1.65;
  p.z += 0.16 * exp(-4.0 * dot(d,d));
  // Ease the most extreme folds back into the frame.
  vec2 excess = max(abs(p.xy) - 1.18, 0.0);
  p.xy += sign(p.xy) * (0.46*tanh(excess/0.46) - excess);
  return p;
}

void main() {
  vec2 param = uv * TAU;
  vec3 p = surface(param);
  vec3 tangent = surface(param + vec2(0.002,0.0)) - p;
  vec3 bitangent = surface(param + vec2(0.0,0.002)) - p;
  vNormalView = normalMatrix * normalize(cross(tangent, bitangent));
  vec4 view = modelViewMatrix * vec4(p,1.0);
  vPositionView = view.xyz;
  vExposure = smoothstep(0.25, 1.15, length(p.xy) + 0.34*p.z);
  gl_Position = projectionMatrix * view;
}
