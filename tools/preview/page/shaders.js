/** Shared by everything drawn: the same light and air as the still camera in tools/render/air.blood. */
const LIGHT = `#version 300 es
precision highp float;
precision highp sampler2DArray;
precision highp sampler2DArrayShadow;
uniform vec3 sun;
uniform float eyeUp, haze, far;
const vec3 SUN = vec3(2.5, 2.2, 1.75), SKY = vec3(0.36, 0.47, 0.68), GROUND = vec3(0.2, 0.18, 0.15);

vec3 sky(vec3 d) {
  float high = min(sqrt(max(d.y, 0.0) * 1.6), 1.0), near = max(dot(d, sun), 0.0);
  return mix(vec3(0.95, 1.35, 1.9), vec3(0.1, 0.36, 1.25), high) + SUN * (pow(near, 8.0) * 0.06 + pow(near, 1500.0) * 6.0);
}

vec3 air(vec3 c, vec3 d, float t) {
  const float thin = 2600.0;
  float rise = d.y * t / thin;
  float mean = abs(rise) < 0.001 ? 1.0 : (1.0 - exp(-rise)) / rise;
  float k = t * mean * exp(-max(eyeUp, 0.0) / thin) * haze / 26000.0;
  vec3 glow = sky(normalize(vec3(d.x, max(d.y, 0.0) * 0.5, d.z))) * vec3(0.88, 0.92, 1.0);
  return mix(c, glow, 1.0 - exp(-k * vec3(0.75, 1.0, 1.5)));
}

/** Land melts into the sky before it ends. */
vec3 edge(vec3 c, vec3 d, float t) { return mix(air(c, d, t), air(sky(d), d, far), smoothstep(0.72, 0.97, t * length(d.xz) / far)); }

vec4 film(vec3 c) {
  vec3 x = max(c, 0.0) * 0.42;
  return vec4(sqrt(min(x * (x * 2.2 + 0.05) / (x * (x * 2.1 + 0.62) + 0.14), 1.0)), 1.0);
}
`;

/** Places a point of a tile. A tile takes on the shape of the coarser one it came from as it gets farther away, and
 *  starts out that way when it arrives, so nothing jumps and edges always meet. */
const PLACE = `
layout(location = 0) in vec3 grid;     // point, and how much it hangs down as a skirt
layout(location = 1) in vec4 place;    // corner from the eye, blocks between points, layer
layout(location = 2) in vec4 parent;   // layer, which quarter, how new
uniform highp sampler2DArray heights;
uniform float detail, up;

vec2 own(ivec2 p) { return texelFetch(heights, ivec3(p + 1, int(place.w)), 0).rg; }
vec2 old(ivec2 p) { return texelFetch(heights, ivec3(p + 1, int(parent.x)), 0).rg; }

float merge(vec2 at) {
  if (parent.x < 0.0) return 0.0;
  float far = length(vec3(at, up)) / (detail * place.z);
  return max(clamp((far - 1.5) / 0.45, 0.0, 1.0), parent.w);
}
`;


export const LAND_VERTEX = LIGHT + PLACE + `
uniform mat4 view;
out vec3 at, normal, ink, inkOld;
out float blend;
vec3 lean(float w, float e, float n, float s, float run) { return normalize(vec3(w - e, 2.0 * run, n - s)); }
void main() {
  ivec2 p = ivec2(grid.xy);
  vec2 flat_ = place.xy + grid.xy * place.z;
  blend = merge(flat_);
  float h = own(p).x;
  normal = lean(own(p + ivec2(-1, 0)).x, own(p + ivec2(1, 0)).x, own(p + ivec2(0, -1)).x, own(p + ivec2(0, 1)).x, place.z);
  ink = vec3((grid.xy + 1.5) / 66.0, place.w);
  inkOld = ink;
  if (blend > 0.0) {
    ivec2 q = p + ivec2(parent.yz) * 64;
    ivec2 a = ivec2((q.x + 1) >> 1, q.y >> 1), b = ivec2(q.x >> 1, (q.y + 1) >> 1);
    h = mix(h, (old(a).x + old(b).x) * 0.5, blend);
    vec3 was = lean(old(a + ivec2(-1, 0)).x + old(b + ivec2(-1, 0)).x, old(a + ivec2(1, 0)).x + old(b + ivec2(1, 0)).x,
                    old(a + ivec2(0, -1)).x + old(b + ivec2(0, -1)).x, old(a + ivec2(0, 1)).x + old(b + ivec2(0, 1)).x, place.z * 4.0);
    normal = normalize(mix(normal, was, blend));
    inkOld = vec3((vec2(q) * 0.5 + 1.5) / 66.0, parent.x);
  }
  at = vec3(flat_.x, h - grid.z * place.z * 6.0, flat_.y);
  gl_Position = view * vec4(at, 1.0);
}`;

const SHADE = `
uniform mat4 toSun[3];
uniform vec3 reach;
uniform sampler2DArrayShadow shadows;
float sunlit(vec3 at, vec3 n) {
  float far = length(at.xz);
  int i = far < reach.x ? 0 : far < reach.y ? 1 : 2;
  if (far > reach.z) return 1.0;
  vec3 p = (toSun[i] * vec4(at + n * reach[i] * 0.0022, 1.0)).xyz * 0.5 + 0.5;
  float lit = 0.0, px = 1.0 / 2048.0;
  for (int k = 0; k < 4; k++) lit += texture(shadows, vec4(p.xy + vec2(k & 1, k >> 1) * px - px * 0.5, float(i), p.z));
  return mix(lit * 0.25, 1.0, smoothstep(0.85, 1.0, far / reach.z));
}
`;

export const LAND_FRAGMENT = LIGHT + SHADE + `
in vec3 at, normal, ink, inkOld;
in float blend;
uniform vec3 eye;
uniform sampler2DArray colors;
out vec4 color;
void main() {
  vec4 c = texture(colors, ink);
  if (blend > 0.0) c = mix(c, texture(colors, inkOld), blend);
  vec3 n = normalize(normal), way = at - eye;
  float t = length(way), face = max(dot(n, sun), 0.0);
  if (face > 0.0) face *= sunlit(at, n);
  vec3 light = SUN * face + (SKY * (0.55 + 0.45 * n.y) + GROUND * (0.5 - 0.5 * n.y)) * c.a;
  color = film(edge(c.rgb * c.rgb * light, way / t, t));
}`;

export const WATER_VERTEX = LIGHT + PLACE + `
uniform mat4 view;
out vec3 at;
out float depth;
void main() {
  ivec2 p = ivec2(grid.xy);
  vec2 flat_ = place.xy + grid.xy * place.z;
  float m = merge(flat_);
  vec2 h = own(p);
  if (m > 0.0) {
    ivec2 q = p + ivec2(parent.yz) * 64;
    h = mix(h, (old(ivec2((q.x + 1) >> 1, q.y >> 1)) + old(ivec2(q.x >> 1, (q.y + 1) >> 1))) * 0.5, m);
  }
  at = vec3(flat_.x, h.y, flat_.y);
  depth = h.y - h.x;
  gl_Position = view * vec4(at, 1.0);
}`;

export const WATER_FRAGMENT = LIGHT + SHADE + `
in vec3 at;
in float depth;
uniform vec3 eye;
uniform vec2 drift;
out vec4 color;
float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1131)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float wave(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
uniform vec2 home;
void main() {
  if (depth <= 0.0) discard;
  vec3 way = at - eye; float t = length(way); vec3 d = way / t;
  vec2 p = at.xz + home;
  float calm = 1.0 / (1.0 + t / 250.0), e = 0.35;
  vec2 a = p * 0.35 + drift, b = p * 0.13 - drift * 0.6;
  vec2 tilt = vec2(wave(a + vec2(e, 0)) - wave(a), wave(a + vec2(0, e)) - wave(a)) + vec2(wave(b + vec2(e, 0)) - wave(b), wave(b + vec2(0, e)) - wave(b));
  vec3 n = normalize(vec3(-tilt.x * 0.5 * calm, 1.0, -tilt.y * 0.5 * calm));
  float lit = sunlit(at, vec3(0, 1, 0));
  vec3 body = mix(vec3(0.03, 0.16, 0.2), vec3(0.01, 0.045, 0.13), min(depth / 90.0, 1.0)) * (SUN * lit * sun.y + SKY);
  vec3 r = reflect(d, n); r.y = abs(r.y);
  float glance = min(0.03 + 0.97 * pow(1.0 - max(dot(-d, n), 0.0), 5.0), 0.85);
  float rough = mix(60.0, 400.0, calm);
  vec3 shine = sky(normalize(r)) + SUN * lit * pow(max(dot(r, sun), 0.0), rough) * 2.5;
  float solid = 1.0 - exp(-depth * 0.16);
  vec3 c = edge(mix(body, shine, glance), d, t);
  color = vec4(film(c).rgb, max(solid, glance));
}`;

export const SHADOW_VERTEX = LIGHT + PLACE + `
uniform mat4 view;
void main() {
  ivec2 p = ivec2(grid.xy);
  vec2 flat_ = place.xy + grid.xy * place.z;
  float m = merge(flat_), h = own(p).x;
  if (m > 0.0) {
    ivec2 q = p + ivec2(parent.yz) * 64;
    h = mix(h, (old(ivec2((q.x + 1) >> 1, q.y >> 1)).x + old(ivec2(q.x >> 1, (q.y + 1) >> 1)).x) * 0.5, m);
  }
  gl_Position = view * vec4(flat_.x, h - grid.z * place.z * 6.0, flat_.y, 1.0);
}`;

export const SHADOW_FRAGMENT = `#version 300 es
void main() {}`;

export const SKY_VERTEX = `#version 300 es
uniform mat4 back;
out vec3 way;
void main() {
  vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0;
  way = (back * vec4(p, 1.0, 0.0)).xyz;
  gl_Position = vec4(p, 0.0, 1.0);
}`;

export const SKY_FRAGMENT = LIGHT + `
in vec3 way;
out vec4 color;
void main() {
  vec3 d = normalize(way);
  color = film(air(sky(d), d, far));
}`;
