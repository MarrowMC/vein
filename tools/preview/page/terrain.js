import { Feed } from './net.js';

export const CELLS = 64;
export const HEIGHTS = CELLS + 3, COLORS = CELLS + 2;
export const BYTES = HEIGHTS * HEIGHTS * 8 + COLORS * COLORS * 4;
export const DRY = -100000;
/** How long a new tile takes to grow out of the coarser one, in milliseconds. */
const GROW = 350;
/** Land outside the picture is this much less sharp. It still casts shadows, and is there when the eye turns. */
const UNSEEN = 0.35;

/** Dry ground beside water takes its level, so the shore is where the land comes through it. */
export function shore(water, i) {
  const x = i % HEIGHTS, z = (i - x) / HEIGHTS;
  for (let k = -1; k <= 1; k++) for (let j = -1; j <= 1; j++) {
    if (x + j < 0 || z + k < 0 || x + j >= HEIGHTS || z + k >= HEIGHTS) continue;
    const w = water[i + k * HEIGHTS + j];
    if (w > DRY) return w;
  }
}

/** The land round the eye as a tree of tiles: fine near, coarse far. Coarse ones load first and stay under the finer ones. */
export class Terrain {
  constructor(gl) {
    this.gl = gl;
    this.room = Math.min(2048, gl.getParameter(gl.MAX_ARRAY_TEXTURE_LAYERS));
    this.heights = this.texture(gl.RG32F, HEIGHTS, gl.NEAREST);
    this.colors = this.texture(gl.RGBA8, COLORS, gl.LINEAR);
    this.both = new Float32Array(HEIGHTS * HEIGHTS * 2);
    this.feed = new Feed('/land', BYTES, n => this.wanted(n), (t, b, at) => this.take(t, b, at));
    this.reset();
  }

  texture(kind, side, filter) {
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, kind, side, side, this.room);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]])
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
    return t;
  }

  /** Forgets the land. With `keep`, the old land stays in sight until the new land can take its place. */
  reset(keep = false) {
    this.feed.reset();
    if (keep && this.old) this.drop(this.tiles);
    else if (keep) this.old = this.tiles;
    else this.old = null;
    if (keep) this.unload(this.old);
    else this.free = Array.from({ length: this.room }, (_, i) => i);
    this.tiles = new Map();
    this.queue = [];
    this.changes = 0;
    this.since = performance.now();
    this.first = this.sharp = 0;
  }

  tile(tiles, step, x, z, parent) {
    const key = `${step},${x},${z}`;
    let t = tiles.get(key);
    if (!t) tiles.set(key, t = { step, x, z, parent, layer: -1, wide: step * CELLS, seen: 0, asked: false, height: null });
    return t;
  }

  /** Chooses what to draw for an eye. `sees(x, z, r, low, high)` says whether a square with half width r is in the picture. */
  plan(eye, sees) {
    this.eye = eye;
    this.sees = sees;
    this.now = performance.now();
    this.frame = (this.frame ?? 0) + 1;
    this.queue = [];
    this.drawn = [];
    const from = this.walk(this.tiles, true);
    if (from) this.old = this.drop(this.old);
    else if (this.old) { this.drawn = []; this.walk(this.old, false); }
    if (from && !this.first) this.first = this.now - this.since;
    if (from && !this.sharp && !this.queue.length && !this.feed.busy) this.sharp = this.now - this.since;
    this.queue.sort((a, b) => b.want - a.want);
    this.feed.pump();
  }

  walk(tiles, asking) {
    const { eye } = this, step = 2 ** Math.ceil(Math.log2(eye.far / CELLS)), wide = step * CELLS;
    let whole = true;
    for (let z = Math.floor((eye.z - eye.far) / wide); z * wide < eye.z + eye.far; z++)
      for (let x = Math.floor((eye.x - eye.far) / wide); x * wide < eye.x + eye.far; x++) {
        const t = this.tile(tiles, step, x, z, null);
        if (this.gap(t) > eye.far) continue;
        if (this.ready(t, asking)) this.visit(tiles, t, asking); else whole = false;
      }
    return whole;
  }

  gap(t) {
    const { eye } = this;
    const dx = Math.max(t.x * t.wide - eye.x, eye.x - (t.x + 1) * t.wide, 0), dz = Math.max(t.z * t.wide - eye.z, eye.z - (t.z + 1) * t.wide, 0);
    return Math.hypot(dx, dz, eye.up);
  }

  ready(t, asking) {
    t.seen = this.frame;
    if (t.layer >= 0) return true;
    if (asking && !t.asked) {
      t.want = t.step / (this.gap(t) + t.step) * (t.parent?.shown === false ? 0.2 : 1);
      this.queue.push(t);
    }
    return false;
  }

  visit(tiles, t, asking) {
    const { eye } = this, half = t.wide / 2;
    t.shown = this.sees(t.x * t.wide + half - eye.x, t.z * t.wide + half - eye.z, half, t.low, t.high);
    if (t.step > 1 && this.gap(t) < t.step * eye.detail * (t.shown ? 1 : UNSEEN)) {
      const kids = [];
      let whole = true;
      for (let q = 0; q < 4; q++) {
        const kid = this.tile(tiles, t.step / 2, t.x * 2 + (q & 1), t.z * 2 + (q >> 1), t);
        if (this.gap(kid) > eye.far) continue;
        if (!this.ready(kid, asking)) whole = false;
        kids.push(kid);
      }
      if (whole) {
        for (const kid of kids) this.visit(tiles, kid, asking);
        return;
      }
    }
    t.born ??= this.now;
    this.drawn.push(t);
  }

  wanted(count) {
    const first = this.queue.findIndex(t => !t.asked);
    if (first < 0) return [];
    const { step } = this.queue[first], out = [];
    for (let i = first; i < this.queue.length && out.length < count; i++)
      if (this.queue[i].step === step && !this.queue[i].asked) out.push(this.queue[i]);
    return out;
  }

  take(t, bytes, at) {
    const layer = this.free.pop() ?? this.evict();
    if (layer === undefined) { t.asked = false; return; }
    const n = HEIGHTS * HEIGHTS, both = this.both;
    const height = new Float32Array(bytes, at, n), water = new Float32Array(bytes, at + n * 4, n);
    t.low = Infinity; t.high = -Infinity; t.wet = false;
    for (let i = 0; i < n; i++) {
      const h = height[i];
      let w = water[i];
      if (w < DRY) w = shore(water, i) ?? h - 1; else if (w > h) t.wet = true;
      both[i * 2] = h; both[i * 2 + 1] = w;
      if (h < t.low) t.low = h;
      if (Math.max(h, w) > t.high) t.high = Math.max(h, w);
    }
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.heights);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, HEIGHTS, HEIGHTS, 1, gl.RG, gl.FLOAT, both);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.colors);
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, COLORS, COLORS, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(bytes, at + n * 8, COLORS * COLORS * 4));
    t.layer = layer;
    t.height = height.slice();
    this.changes++;
  }

  evict() {
    let worst = null;
    for (const t of this.tiles.values()) if (t.layer >= 0 && t.seen < this.frame - 1 && (!worst || t.seen < worst.seen)) worst = t;
    if (!worst) { if (this.old) { this.old = this.drop(this.old); return this.free.pop(); } return undefined; }
    this.tiles.delete(`${worst.step},${worst.x},${worst.z}`);
    return worst.layer;
  }

  /** Makes room by letting go of the old tiles that are not on screen. */
  unload(tiles) {
    for (const [key, t] of tiles) if (t.layer >= 0 && t.seen < this.frame) { this.free.push(t.layer); tiles.delete(key); }
  }

  drop(tiles) {
    if (tiles) for (const t of tiles.values()) if (t.layer >= 0) this.free.push(t.layer);
    return null;
  }

  /** Height of the ground or the water under a place, from the finest tile there is. */
  top(x, z) {
    for (let step = 1; step <= 4096; step *= 2) {
      const wide = step * CELLS, t = this.tiles.get(`${step},${Math.floor(x / wide)},${Math.floor(z / wide)}`) ?? this.old?.get(`${step},${Math.floor(x / wide)},${Math.floor(z / wide)}`);
      if (!t?.height) continue;
      const u = (x - t.x * wide) / step, v = (z - t.z * wide) / step, i = Math.floor(u), k = Math.floor(v), a = u - i, b = v - k;
      const at = (k + 1) * HEIGHTS + i + 1, h = t.height;
      return Math.max((h[at] * (1 - a) + h[at + 1] * a) * (1 - b) + (h[at + HEIGHTS] * (1 - a) + h[at + HEIGHTS + 1] * a) * b, 0);
    }
    return 0;
  }

  /** Fills `out` with what the shaders need for each tile that `takes` lets through, and says how many there are. */
  list(out, takes) {
    let n = 0;
    for (const t of this.drawn) {
      if (!takes(t)) continue;
      const p = t.parent, young = p && t.born ? Math.max(0, 1 - (this.now - t.born) / GROW) : 0;
      out.set([t.x * t.wide - this.eye.x, t.z * t.wide - this.eye.z, t.step, t.layer, p ? p.layer : -1, t.x & 1, t.z & 1, young], n++ * 8);
      if (n * 8 === out.length) break;
    }
    return n;
  }
}
