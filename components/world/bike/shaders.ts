/** The scooter's light and materials. The room: one large soft lamp from the upper left in front, a narrow one behind on the right, sand below. */
export const BIKE_V = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=1) in vec2 aN; layout(location=2) in vec2 aB; layout(location=3) in float aA; layout(location=4) in float aM;
uniform mat4 uEye, uPart; uniform vec4 uBox;
out vec3 vW, vN, vB, vO; out float vA; flat out int vM;
vec3 un(vec2 e) { vec3 v = vec3(e, 1. - abs(e.x) - abs(e.y)); if (v.z < 0.) v.xy = (1. - abs(v.yx)) * vec2(v.x >= 0. ? 1. : -1., v.y >= 0. ? 1. : -1.); return normalize(v); }
void main() { vO = aP * uBox.w + uBox.xyz; vec4 w = uPart * vec4(vO, 1.); vW = w.xyz; mat3 r = mat3(uPart); vN = r * un(aN); vB = r * un(aB); vA = aA; vM = int(aM + .5); gl_Position = uEye * w; }`;

export const BIKE_F = `#version 300 es
precision highp float; precision highp int;
in vec3 vW, vN, vB, vO; in float vA; flat in int vM; out vec4 o;
uniform vec3 uCam; uniform mat3 uRoom; uniform vec4 uCol[21], uFin[21]; uniform float uLamp, uShow; uniform vec2 uAxle; uniform float uFine;
const vec3 KEY = vec3(-.50, -.58, .645);
float slab(vec3 d, vec3 c, vec3 u, vec3 v, vec2 half_, float soft) { float k = dot(d, c); if (k <= .02) return 0.; vec2 p = abs(vec2(dot(d, u), dot(d, v)) / k) - half_; vec2 s = smoothstep(vec2(soft), vec2(-soft), p); return s.x * s.y; }
/** what a ray leaving the scooter meets, blurred by how rough the surface is */
vec3 room(vec3 d, float r) {
  float s = .02 + r * .9;
  vec3 wall = mix(vec3(.50, .435, .365), vec3(.86, .80, .72), smoothstep(-.05, .75, d.z)), sand = mix(vec3(.60, .515, .42), vec3(.36, .295, .235), smoothstep(-.75, .0, d.z));
  vec3 c = mix(sand, wall, smoothstep(-.03 - s * .5, .03 + s * .5, d.z)) * mix(.74, 1., smoothstep(-1., .9, -d.x * .6 - d.y * .5 + .2));
  float w = 1. / (1. + r * 2.2);
  c += vec3(1., .965, .91) * 4.6 * w * slab(d, KEY, vec3(.757, -.653, 0.), vec3(.421, .488, .764), vec2(.42, .60), s);
  c += vec3(1., .97, .93) * 1.5 * w * slab(d, vec3(.80, .46, .385), vec3(-.498, .867, 0.), vec3(-.334, -.192, .923), vec2(.13, .85), s * .8);
  c += vec3(1., .985, .96) * .9 * w * slab(d, vec3(.10, .22, .97), vec3(1., 0., -.1), vec3(0., .975, -.22), vec2(1.3, .30), s);
  return c;
}
float grain(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float aa(float d, float w) { return clamp(.5 - d / max(w, 1e-5), 0., 1.); }
void main() {
  int m = vM; vec4 col = uCol[m], fin = uFin[m]; vec3 base = col.rgb; float metal = col.a, rough = fin.x, coat = fin.y, spec = fin.z;
  vec3 n = normalize(vN), v = normalize(uCam - vW), b = normalize(vB); if (dot(n, v) < 0. && fin.w > .5) n = -n;
  vec3 dx = dFdx(vO), dy = dFdy(vO); float px = max(length(dx), length(dy)), ao = vA, cut = 1.;
  if (m == 7) { // the tyre: grooves cut across the tread, a line round the middle, letters left out
    vec2 q = vec2(vO.x - (vO.x > .6 ? uAxle.x : uAxle.y), vO.z - .2); float rr = length(q), a = atan(q.y, q.x), y = vO.y, k = 2.0 * 3.14159265 / 34., sw = abs(y) * 7.5, t = (fract((a + (sw * sw * 1.1 - sw * .55) + (y > 0. ? 0. : k * .5)) / k) - .5) * k * .2, on = smoothstep(.0085, .012, abs(y)) * smoothstep(.0365, .031, abs(y)) * smoothstep(.176, .183, rr);
    float g = aa(abs(t) - .0030, px * 1.5) * on; g = max(g, aa(abs(abs(y) - .0062) - .0011, px * 1.5) * step(.19, rr) * .8); g *= smoothstep(.006, .0018, px); ao *= 1. - g * .82; rough = mix(rough, .9, g);
    float ring = aa(abs(rr - .160) - .0006, px) + aa(abs(rr - .149) - .0005, px); base *= 1. + .5 * ring * step(rr, .18);
  } else if (m == 8) { // the disc: three rows of holes
    vec2 q = vec2(vO.x - uAxle.x, vO.z - .2); float rr = length(q), a = atan(q.y, q.x); float hole = 0.;
    for (int i = 0; i < 3; i++) { float ro = .0535 + float(i) * .0095, k = 2. * 3.14159265 / 18., t = (fract((a + float(i) * k * .33) / k) - .5) * k; hole = max(hole, aa(length(vec2(rr - ro, t * ro)) - .0024, px * 1.4)); }
    ao *= 1. - .88 * hole; spec *= 1. - hole; metal *= 1. - hole; rough = mix(rough, .34 + .05 * sin(rr * 5200.) * smoothstep(.0008, .0003, px), 1. - hole); base = mix(base, vec3(.02), hole);
  } else if (m == 9) { // the pod: the red band and the thin line over it
    float z = vO.z + .018 * (vO.x - .2) - .06 * (vO.x - .2) * (vO.x - .2), e = px * 1.1; float band = aa(abs(z - .4445) - .0195, e) + aa(abs(z - .4735) - .0042, e); band = min(1., band); base = mix(base, uCol[19].rgb, band); coat *= 1. - .55 * band; spec *= 1. - .6 * band;
  } else if (m == 15) { ao *= .72 + .28 * smoothstep(-.4, .5, sin(vO.y * 1150.) * smoothstep(.004, .0012, px)); }
  if (fin.x > .45 && metal < .5 && m != 7) { float g = grain(floor(vO * 900.)); base *= 1. + (g - .5) * .05 * smoothstep(.002, .0005, px); }
  vec3 dn = fwidth(n); rough = clamp(sqrt(rough * rough + min(dot(dn, dn) * .35, .12)), .02, 1.); float crough = clamp(sqrt(.0016 + min(dot(dn, dn) * .35, .10)), .02, 1.);
  float nv = clamp(dot(n, v), .0, 1.); vec3 r = reflect(-v, n), N = uRoom * n, B = uRoom * b, Rm = uRoom * r;
  float cone = 1. - ao, open = smoothstep(cone - .55, cone + .30, dot(B, KEY) + .12), seen = mix(1., smoothstep(cone - .62, cone + .22, dot(b, r)), .92) * smoothstep(0., .25, ao);
  float kd = max(0., (dot(N, KEY) + .22) / 1.22); kd *= kd * .35 + .65;
  vec3 low = vec3(.50, .435, .365), high = vec3(.70, .685, .66), amb = mix(low, high, .5 + .5 * N.z) * (.18 + .82 * ao) * ao;
  float back = max(0., dot(N, vec3(.80, .46, .385))); vec3 bounce = base * ao * (1. - ao) * .55;
  vec3 light = amb * .72 + vec3(1., .972, .935) * 1.10 * kd * open + vec3(1., .97, .92) * .16 * back * ao + bounce;
  vec3 c = base * (1. - metal) * light;
  float f = pow(1. - nv, 5.); vec3 f0 = mix(vec3(.045 * spec), base, metal);
  c += room(Rm, rough) * (f0 + (max(vec3(1. - rough), f0) - f0) * f) * seen;
  if (coat > 0.) { float F = (.045 + .955 * f) * coat; c = c * (1. - F * .8) + room(Rm, crough) * F * seen; }
  float alpha = 1.;
  if (m == 10 || m == 11) { float F = .05 + .95 * f; vec3 g = room(Rm, .02) * F; alpha = clamp(F * .9 + (m == 11 ? .10 : .03), 0., 1.); c = g + (m == 11 ? vec3(.80, .83, .82) * .10 : vec3(.03)); }
  if (m == 12) { c = c * .5 + vec3(1., .93, .78) * (.35 + 2.6 * uLamp); }
  if (m == 18) { c += vec3(1., .90, .70) * uLamp * (.55 + .5 * nv); }
  if (m == 16) c *= mix(.62, 1.5, smoothstep(1.185, 1.32, vO.z + vO.y * .12)); // the sky in the mirrors
  if (m == 13 || m == 14) { c += base * base * .55 * (.4 + .6 * (1. - nv)) + base * (m == 13 ? uLamp * .5 : 0.); }
  c = c * (1. + c * .10) / (1. + c * .22); c = pow(max(c, 0.), vec3(1. / 2.2));
  if (uShow > .5) c = vec3(ao);
  o = vec4(m == 10 || m == 11 ? c * min(1., alpha * 1.05) : c, alpha) ;
}`;

export const FLOOR_V = `#version 300 es
precision highp float; layout(location=0) in vec2 aQ; uniform mat4 uEye, uPart; uniform vec4 uRect; out vec2 vU; out vec2 vL;
void main() { vU = aQ; vL = mix(uRect.xy, uRect.zw, aQ); gl_Position = uEye * uPart * vec4(vL, .0008, 1.); }`;
/** the shadow on the ground: what the scooter hides of the sky, and of the lamp from the side it stands on now */
export const FLOOR_F = `#version 300 es
precision highp float; in vec2 vU, vL; out vec4 o; uniform sampler2D uTex; uniform float uTurn, uDark; uniform vec2 uSlide; uniform vec3 uInk;
float tile(float i, vec2 u) { u = clamp(u, vec2(.006), vec2(.994)); vec2 c = vec2(mod(i, 5.), floor(i / 5.)); return texture(uTex, (c + u) / vec2(5., 4.)).r; }
void main() { float k = mod(uTurn, 16.), a = floor(k), f = k - a; vec2 u = vU + uSlide; float lamp = mix(tile(a, u), tile(mod(a + 1., 16.), u), f), sky = tile(16., u);
  vec2 e = smoothstep(vec2(0.), vec2(.14), vU) * smoothstep(vec2(0.), vec2(.14), 1. - vU); float s = 1. - (1. - (1. - lamp) * .50) * (1. - (1. - sky) * .72); s = s * e.x * e.y * uDark; o = vec4(uInk * s, s); }`;
