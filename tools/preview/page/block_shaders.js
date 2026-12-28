/** Shaders of the cut-out: a square of land seen from outside, in soft light. */
const SHARED = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2DArray;
uniform highp sampler2D heights;
uniform float step_, stretch, low;
const int SIDE = 513;
vec2 at(ivec2 p) { return texelFetch(heights, clamp(p, ivec2(0), ivec2(SIDE - 1)), 0).rg; }
vec3 place(ivec2 p, float y) { return vec3(float(p.x) * step_, y * stretch, float(p.y) * step_); }
vec3 lean(ivec2 p, int c) {
  float w = at(p - ivec2(1, 0))[c], e = at(p + ivec2(1, 0))[c], n = at(p - ivec2(0, 1))[c], s = at(p + ivec2(0, 1))[c];
  vec2 run = vec2(p.x == 0 || p.x == SIDE - 1 ? 1.0 : 2.0, p.y == 0 || p.y == SIDE - 1 ? 1.0 : 2.0) * step_;
  return normalize(vec3((w - e) * stretch / run.x, 1.0, (n - s) * stretch / run.y));
}
`;

const INK = `
uniform sampler2D ramp;
uniform vec2 ends;
uniform float lines, sea;
vec3 tone(float y) {
  float last = float(textureSize(ramp, 0).x - 1), t = y < 0.0 ? sea * (1.0 - min(y / ends.x, 1.0)) : sea + (1.0 - sea) * min(y / ends.y, 1.0);
  return texture(ramp, vec2((t * last + 0.5) / (last + 1.0), 0.5)).rgb;
}
/** Contour lines, each fourth one stronger. Those too close together to tell apart fade away. */
float contour(float y) {
  float ink = 0.0;
  for (int i = 0; i < 4; i++) {
    float gap = 16.0 * pow(4.0, float(i)), v = y / gap, w = max(fwidth(v), 1e-5);
    ink = max(ink, (1.0 - smoothstep(0.5, 1.5, abs(fract(v + 0.5) - 0.5) / w)) * (1.0 - smoothstep(0.06, 0.2, w)));
  }
  return ink * lines;
}
`;

export const TOP_VERTEX = SHARED + `
uniform mat4 view;
out vec3 normal;
out vec2 spot;
out float y;
void main() {
  ivec2 p = ivec2(gl_VertexID % SIDE, gl_VertexID / SIDE);
  y = at(p).x;
  normal = lean(p, 0);
  spot = (vec2(p) + 0.5) / float(SIDE);
  gl_Position = view * vec4(place(p, y), 1.0);
}`;

export const TOP_FRAGMENT = SHARED + INK + `
in vec3 normal;
in vec2 spot;
in float y;
uniform sampler2D colors, shadow;
uniform bool real;
uniform vec3 sun;
out vec4 color;
void main() {
  vec4 own = texture(colors, spot);
  vec3 n = normalize(normal), c = real ? own.rgb : tone(y);
  float lit = max(dot(n, sun), 0.0) * texture(shadow, spot).r;
  c = c * c * (vec3(1.0, 0.95, 0.86) * lit * 1.05 + vec3(0.36, 0.42, 0.5) * own.a * (0.6 + 0.4 * n.y));
  color = vec4(sqrt(c) * (1.0 - 0.28 * contour(y)), 1.0);
}`;

/** One of the four cut sides: north, east, south, west. The land wall stands on the base, the water wall on the land. */
export const WALL_VERTEX = SHARED + `
uniform mat4 view;
uniform int side;
uniform bool wet;
out float y, along, deep;
void main() {
  int i = gl_VertexID >> 1, last = SIDE - 1;
  ivec2 p = side == 0 ? ivec2(i, 0) : side == 1 ? ivec2(last, i) : side == 2 ? ivec2(i, last) : ivec2(0, i);
  vec2 v = at(p);
  bool top = (gl_VertexID & 1) == 1;
  y = wet ? (top ? max(v.y, v.x) : v.x) : (top ? v.x : low);
  deep = v.y - y;
  along = float(i) / float(last);
  gl_Position = view * vec4(place(p, y), 1.0);
}`;

export const WALL_FRAGMENT = SHARED + INK + `
in float y, along, deep;
uniform int side;
uniform bool wet, cutReady;
uniform vec2 cutEnds;
uniform vec3 sun;
uniform sampler2DArray cut;
out vec4 color;
void main() {
  vec3 out_ = side == 0 ? vec3(0, 0, -1) : side == 1 ? vec3(1, 0, 0) : side == 2 ? vec3(0, 0, 1) : vec3(-1, 0, 0);
  float light = 0.62 + 0.38 * max(dot(out_, normalize(vec3(sun.x, 0.0, sun.z))), 0.0);
  if (wet) { color = vec4(mix(vec3(0.36, 0.66, 0.86), vec3(0.08, 0.25, 0.5), clamp(deep / 160.0, 0.0, 1.0)) * light, 0.6); return; }
  vec3 c = vec3(0.4, 0.38, 0.36);
  if (cutReady) c = texture(cut, vec3(along, (y - cutEnds.x) / (cutEnds.y - cutEnds.x), float(side))).rgb;
  color = vec4(c * light * (1.0 - 0.22 * contour(y)), 1.0);
}`;

export const WATER_VERTEX = SHARED + `
uniform mat4 view;
out float deep;
out vec2 spot;
void main() {
  ivec2 p = ivec2(gl_VertexID % SIDE, gl_VertexID / SIDE);
  vec2 v = at(p);
  deep = v.y - v.x;
  spot = (vec2(p) + 0.5) / float(SIDE);
  gl_Position = view * vec4(place(p, v.y), 1.0);
}`;

export const WATER_FRAGMENT = SHARED + `
in float deep;
in vec2 spot;
uniform sampler2D shadow;
out vec4 color;
void main() {
  if (deep <= 0.0) discard;
  float pale = exp(-deep / 5.0), dark = 1.0 - exp(-deep / 180.0);
  vec3 c = mix(mix(vec3(0.27, 0.56, 0.8), vec3(0.05, 0.18, 0.42), dark), vec3(0.66, 0.89, 0.95), pale);
  color = vec4(c * (0.72 + 0.28 * texture(shadow, spot).r), mix(0.62, 0.93, dark));
}`;

export const FLAT_VERTEX = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4.0 - 1.0, 0.0, 1.0); }`;

/** How much of the sun each point gets, found by walking towards it over land and water. */
export const SHADOW_FRAGMENT = SHARED + `
uniform vec3 sun;
out vec4 color;
float ground(vec2 p) {
  ivec2 i = ivec2(floor(p)); vec2 f = fract(p);
  return mix(mix(at(i).x, at(i + ivec2(1, 0)).x, f.x), mix(at(i + ivec2(0, 1)).x, at(i + ivec2(1, 1)).x, f.x), f.y);
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec2 v = at(p), way = normalize(sun.xz);
  float y = max(v.x, v.y), rise = sun.y / length(sun.xz) * step_ / stretch, lit = 1.0;
  float t = 1.5;
  for (int i = 0; i < 110; i++) {
    vec2 q = vec2(p) + way * t;
    if (q.x < 0.0 || q.y < 0.0 || q.x > float(SIDE - 1) || q.y > float(SIDE - 1)) break;
    lit = min(lit, 0.5 + (y + rise * t - ground(q)) * stretch / (step_ * (0.6 + t * 0.06)));
    if (lit <= 0.0) break;
    t *= 1.045; t += 0.35;
  }
  color = vec4(clamp(lit, 0.0, 1.0));
}`;
