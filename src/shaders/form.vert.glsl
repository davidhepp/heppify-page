uniform float uTime;
uniform vec4 uFrame;
uniform float uPart;
uniform float uSplit;
uniform float uDissolve;
uniform float uReveal;
uniform float uPinch;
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
vec3 original(vec2 param, float taper) {
  float u = param.x, v = param.y;
  float t = uTime * 0.155;
  float wave = sin(3.0*u + t);
  float folds = 1.0 + 0.118*cos(3.0*v + 2.0*u + t) + 0.045*sin(4.0*v - 3.0*u - t);
  float flow = 6.0*v + 3.0*u + 1.7*wave - t;
  folds += 0.021*sin(flow);
  vec3 p = vec3(0.);
  if (uReveal < 1.0) {
    float sweep = cos(2.0*u - t*0.83);
    float radius = 0.87 + 0.094*wave + 0.12*sweep;
    float twist = u + 0.68*sin(2.0*u + t*0.8) + t*0.72;
    float width = 0.53 + 0.082*sin(3.0*u - t) + 0.048*cos(5.0*u + t*0.7);
    vec2 section = turn(twist) * (width*folds*vec2(cos(v), 0.67*sin(v)));

    p = vec3((radius + section.x)*vec2(cos(u),sin(u)), section.y);
    p.y *= 1.05;
    p.z += 0.51*sin(2.0*u + 0.65*t + 0.5) + 0.12*wave;
    p.yz = turn(0.55 + 0.14*sin(t) - uPointer.y*0.1) * p.yz;
    p.xy = turn(0.82 + 0.31*sin(t*0.65)) * p.xy;
    p.xz = turn(-0.15 + 0.21*sin(t*0.75) + uPointer.x*0.13) * p.xz;
    p.xy += vec2(0.085, 0.07) * cos(t - 0.32);
  }
  if (uReveal > 0.0) {
    // Unwind the loop into a tall figure eight. Rotate the two halves in
    // opposite directions so the crossover has real depth.
    float bend = 1.65*sin(u) + 0.18*sin(t);
    vec2 ribbon = turn(1.0*u + 0.63*sin(3.0*u + t) + 0.5*t)
        * vec2(0.39*cos(v), 0.22*sin(v)) * folds * taper;
    vec3 loop = vec3((0.72+ribbon.x)*cos(u), (1.13+ribbon.x)*sin(u), ribbon.y);
    loop.xz = turn(bend + 1.48) * loop.xz;
    loop.xy = turn(-0.41 + 0.13*sin(t*0.7)) * loop.xy;
    loop.yz = turn(0.16*sin(t) - uPointer.y*0.15) * loop.yz;
    loop.xz = turn(uPointer.x*0.22) * loop.xz;
    p = mix(p, loop, uReveal);
  }

  vec2 d = p.xy - uPointer*1.65;
  p.z += 0.16 * exp(-4.0 * dot(d,d));
  // Ease the most extreme folds back into the frame.
  vec2 excess = max(abs(p.xy) - 1.18, 0.0);
  p.xy += sign(p.xy) * (0.46*tanh(excess/0.46) - excess);
  return p;
}

// A soft, breathing fold of pearl silver.
vec3 petal(float u, float v, float t, float taper) {
  float wave = 3.0*u + t;
  float radius = 0.9 + 0.12*cos(wave);
  vec2 section = turn(u + 0.55*sin(wave) + t*0.4) * vec2(.63*cos(v),.36*sin(v));
  section *= taper * (1.0 + .11*cos(3.0*v + 2.0*u - t));
  vec3 p = vec3((radius + section.x)*vec2(cos(u),sin(u)), section.y + .44*sin(wave));
  p.yz = turn(.55 + .22*sin(t)) * p.yz;
  p.xy = turn(.42 + .17*t) * p.xy;
  return p;
}

// A machined corrugation with a slow axial rotation.
vec3 turbine(float u, float v, float t, float taper) {
  float ribs = cos(16.0*u + 2.0*v - t);
  float thickness = taper * (.53 + .067*ribs);
  vec3 p = vec3((1.01 + thickness*cos(v))*vec2(cos(u),sin(u)), thickness*sin(v));
  p.xz = turn(.84 + .21*sin(t*.58)) * p.xz;
  p.xy = turn(-.58 + .25*sin(t*.67)) * p.xy;
  return p;
}

vec3 path(float u) {
  return vec3((.84 + .45*cos(3.0*u))*vec2(cos(2.0*u), sin(2.0*u)), .48*sin(3.0*u));
}

// A champagne-metal trefoil rotating on two axes.
vec3 knot(float u, float v, float t, float taper) {
  vec3 tangent = normalize(path(u+.01) - path(u-.01));
  vec3 side = normalize(cross(tangent, vec3(0.,0.,1.)));
  vec3 normal = cross(side, tangent);
  vec3 p = path(u) + taper * (.36+.04*sin(3.0*u+t)) * (side*cos(v) + normal*sin(v));
  p.yz = turn(.48*sin(t*.81)) * p.yz;
  p.xy = turn(-.51*t) * p.xy;
  return p;
}

vec3 ring(float u, float v, float t, float taper) {
  float glint = cos(2.0*u + t + uPointer.x*1.6);
  float radius = 1.62 + .034*sin(3.0*u - t);
  float thickness = taper * (.034 + .015*glint);
  vec3 p = vec3((radius + thickness*cos(v))*cos(u),
                (radius + thickness*2.35*cos(v))*sin(u), thickness*sin(v));
  p.y += p.x * (-.18 + .21*uPointer.y + .08*sin(t));
  vec2 cursor = (uPointer - uFrame.xy) / uFrame.zw;
  vec2 pull = cursor - p.xy / 1.89;
  p.xy += .52 * pull * exp(-2.2 * dot(pull,pull));
  p.z += .4*cos(u + t) + .25*uPointer.x*sin(2.0*u);
  return p;
}

vec3 surface(vec2 uv) {
  float t = uTime*.24;
  float v = uv.y*TAU;
  float arc = (uPart + uv.x)*TAU/3.0;
  // Narrow the surface at the seams before the pieces separate, and
  // open the cross-sections again only once both ends coincide.
  float edge = min(uv.x, 1.0-uv.x);
  float tip = clamp(edge * 8.0, 0.0, 1.0);
  float taper = mix(1.0, max(.002,sqrt(tip*(2.0-tip))), uPinch);
  if (uDissolve >= 1.0) return ring(arc,v,t,taper);
  vec3 p = vec3(0.);
  if (uSplit < 1.0) p = original(vec2(arc,v),taper);
  if (uSplit > 0.0) {
    float u = uv.x * TAU;
    vec3 part;
    if (uPart < .5) part = petal(u,v,t,taper);
    else if (uPart < 1.5) part = turbine(u,v,t,taper);
    else part = knot(u,v,t,taper);
    part.xz = turn(.19*uPointer.x) * part.xz;
    part.yz = turn(-.14*uPointer.y) * part.yz;
    part.y += .058*sin(t*1.6 + uPart*2.1);
    p = mix(p,part,uSplit);
  }
  if (uDissolve > 0.0) p = mix(p,ring(arc,v,t,taper),uDissolve);
  return p;
}

void main() {
  vec3 p = surface(uv);
  // Symmetric differences avoid a visible change of normal across the
  // patch midpoint. A wider baseline also keeps the thin ring stable.
  vec2 du = vec2(.0006, 0.);
  vec2 dv = vec2(0., .001);
  vec3 tangent = surface(uv + du) - surface(uv - du);
  vec3 bitangent = surface(uv + dv) - surface(uv - dv);
  vNormalView = normalMatrix * normalize(cross(tangent, bitangent));
  vec4 view = modelViewMatrix * vec4(p,1.0);
  vPositionView = view.xyz;
  vExposure = smoothstep(0.25, 1.15, length(p.xy) + 0.34*p.z);
  p.xy += uPointer * .065 * (1.0 - uDissolve);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0);
  gl_Position.xy = uFrame.xy + gl_Position.xy * uFrame.zw;
}
