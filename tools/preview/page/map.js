import { Feed } from './net.js';

const WIDE = 128;
const KEPT = 1500;
const MOST = 4096;

/** The endless map: tiles of 128 x 128 points, coarse ones first and finer ones over them. */
export class MapView {
  constructor(canvas) {
    this.canvas = canvas;
    this.ink = canvas.getContext('2d', { alpha: false });
    this.x = 0; this.z = 0; this.scale = 64;
    this.layer = 'relief';
    this.tiles = new Map();
    this.feed = new Feed('/map', WIDE * WIDE * 4, n => this.wanted(n), (t, b, at) => this.take(t, b, at));
    this.stale = true;
    this.listen();
  }

  get wide() { return this.canvas.clientWidth; }
  get high() { return this.canvas.clientHeight; }

  /** Forgets the land. The old picture stays under the new tiles until they cover it. */
  reset() { this.keep(); this.tiles.clear(); }
  show(layer) { if (layer !== this.layer) { this.layer = layer; this.keep(); } }

  keep() {
    this.feed.reset();
    this.stale = true;
    if (!this.frame) return;
    const pic = new OffscreenCanvas(this.canvas.width, this.canvas.height);
    pic.getContext('2d').drawImage(this.canvas, 0, 0);
    this.before = { pic, ...this.drawn };
  }

  listen() {
    const c = this.canvas;
    let from = null;
    c.addEventListener('pointerdown', e => { from = { x: e.clientX, y: e.clientY, far: 0 }; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', e => {
      if (!from) { this.onhover?.(this.at(e)); return; }
      from.far += Math.abs(e.clientX - from.x) + Math.abs(e.clientY - from.y);
      this.x -= (e.clientX - from.x) * this.scale;
      this.z -= (e.clientY - from.y) * this.scale;
      from.x = e.clientX; from.y = e.clientY;
      this.moved();
    });
    c.addEventListener('pointerup', e => {
      if (from && from.far < 4) { this.mark = this.at(e); this.onpick?.(this.mark.x, this.mark.z); }
      from = null;
      this.stale = true;
    });
    c.addEventListener('pointerleave', () => this.onhover?.(null));
    c.addEventListener('wheel', e => {
      e.preventDefault();
      this.zoom(Math.exp(Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY), 120) * 0.0022), e);
    }, { passive: false });
    c.addEventListener('keydown', e => {
      const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (step) { this.x += step[0] * 120 * this.scale; this.z += step[1] * 120 * this.scale; this.moved(); }
      if (e.key === '+' || e.key === '=') this.zoom(0.7);
      if (e.key === '-') this.zoom(1 / 0.7);
    });
  }

  at(e) {
    return {
      x: Math.floor(this.x + (e.offsetX - this.wide / 2) * this.scale),
      z: Math.floor(this.z + (e.offsetY - this.high / 2) * this.scale),
    };
  }

  /** Where a place is on the canvas. */
  spot(p) { return [(p.x + 0.5 - this.x) / this.scale + this.wide / 2, (p.z + 0.5 - this.z) / this.scale + this.high / 2]; }

  zoom(by, e = { offsetX: this.wide / 2, offsetY: this.high / 2 }) {
    const dx = e.offsetX - this.wide / 2, dz = e.offsetY - this.high / 2;
    const scale = Math.min(Math.max(this.scale * by, 1 / 16), MOST);
    this.x += dx * (this.scale - scale);
    this.z += dz * (this.scale - scale);
    this.scale = scale;
    this.moved();
  }

  moved() { this.stale = true; this.onmove?.(); }

  step() { return Math.min(MOST, 2 ** Math.max(0, Math.round(Math.log2(this.scale / devicePixelRatio)))); }

  /** Tiles of one step that touch the window, nearest the middle first. */
  *inView(step) {
    const wide = WIDE * step, w = this.wide / 2 * this.scale, h = this.high / 2 * this.scale;
    const out = [];
    for (let z = Math.floor((this.z - h) / wide); z * wide < this.z + h; z++)
      for (let x = Math.floor((this.x - w) / wide); x * wide < this.x + w; x++)
        out.push({ step, x, z, gap: Math.hypot((x + 0.5) * wide - this.x, (z + 0.5) * wide - this.z) });
    yield* out.sort((a, b) => a.gap - b.gap);
  }

  tile(step, x, z) { return this.tiles.get(`${this.layer},${step},${x},${z}`); }

  wanted(count) {
    const fine = this.step();
    for (const step of new Set([Math.min(fine * 8, MOST), fine])) {
      const out = [];
      for (const t of this.inView(step)) {
        const key = `${this.layer},${step},${t.x},${t.z}`;
        let mine = this.tiles.get(key);
        if (!mine) this.tiles.set(key, mine = { step, x: t.x, z: t.z });
        if (!mine.pic && !mine.asked && out.push(mine) === count) break;
      }
      if (out.length) return out;
    }
    return [];
  }

  take(t, bytes, at) {
    t.pic = new OffscreenCanvas(WIDE, WIDE);
    t.pic.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(bytes, at, WIDE * WIDE * 4), WIDE), 0, 0);
    this.stale = true;
    if (this.tiles.size > KEPT) {
      for (const [key, old] of this.tiles) {
        if (this.tiles.size <= KEPT * 0.8) break;
        if (old.pic && old.seen !== this.frame) this.tiles.delete(key);
      }
    }
  }

  draw() {
    this.feed.pump({ layer: this.layer });
    const wide = Math.round(this.wide * devicePixelRatio), tall = Math.round(this.high * devicePixelRatio);
    if (this.canvas.width !== wide || this.canvas.height !== tall) {
      this.canvas.width = wide; this.canvas.height = tall; this.stale = true;
    }
    if (!this.stale) return;
    this.stale = false;
    this.frame = (this.frame ?? 0) + 1;
    const g = this.ink;
    g.fillStyle = '#1b2a3a';
    g.fillRect(0, 0, wide, tall);
    const step = this.step();
    g.imageSmoothingEnabled = this.scale / devicePixelRatio > step;
    if (this.before) this.backdrop();
    let whole = true;
    for (const t of this.inView(step)) if (!this.put(step, t.x, t.z)) whole = this.standIn(step, t.x, t.z) && whole;
    if (whole && this.before) { this.before = null; this.stale = true; }
    this.drawn = { x: this.x, z: this.z, scale: this.scale };
    this.ondraw?.();
  }

  px(v, middle, half) { return Math.round((v - middle) / this.scale * devicePixelRatio + half * devicePixelRatio); }

  put(step, x, z, from = this.tile(step, x, z), sx = 0, sz = 0, side = WIDE) {
    if (!from?.pic) return false;
    from.seen = this.frame;
    const wide = WIDE * step;
    const l = this.px(x * wide, this.x, this.wide / 2), r = this.px((x + 1) * wide, this.x, this.wide / 2);
    const t = this.px(z * wide, this.z, this.high / 2), b = this.px((z + 1) * wide, this.z, this.high / 2);
    this.ink.drawImage(from.pic, sx, sz, side, side, l, t, r - l, b - t);
    return true;
  }

  backdrop() {
    const { pic, x, z, scale } = this.before, by = scale / this.scale, w = this.canvas.width, h = this.canvas.height;
    const at = (v, middle, half) => (v - middle) / this.scale * devicePixelRatio + half;
    this.ink.drawImage(pic, at(x, this.x, w / 2) - pic.width * by / 2, at(z, this.z, h / 2) - pic.height * by / 2, pic.width * by, pic.height * by);
  }

  /** Whatever is there already for a tile on its way: part of a coarser one, then finer ones over it. Says if the whole tile is covered. */
  standIn(step, x, z) {
    let whole = false;
    for (let up = 2; up <= 64; up *= 2) {
      const X = Math.floor(x / up), Z = Math.floor(z / up), side = WIDE / up;
      if (this.put(step, x, z, this.tile(step * up, X, Z), (x - X * up) * side, (z - Z * up) * side, side)) { whole = true; break; }
    }
    for (const down of [2, 4]) {
      if (step / down < 1) break;
      for (let k = 0; k < down * down; k++) this.put(step / down, x * down + k % down, z * down + Math.floor(k / down));
    }
    return whole;
  }
}
