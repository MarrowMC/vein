import { program, times, lens, turn } from './gl.js';
import * as glsl from './block_shaders.js';
import { latest } from './make.js';
import { Feed, ask, world } from './net.js';
import { BYTES, COLORS, DRY, HEIGHTS, shore } from './terrain.js';

const CELLS = 512, SIDE = CELLS + 1, TILE = 64;
/** The first picture has points this many times farther apart. */
const ROUGH = 8;
const FOV = 30 * Math.PI / 180;
/** The sun stands in the north-west. */
const SUN = [-0.62, 0.6, -0.5];
export const SIZES = [512, 1024, 2048, 4096, 8192, 16384];

/** A square of land cut out of the world, seen from outside. It is drawn only when something changes. */
export class BlockView {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = this.gl = canvas.getContext('webgl2', { alpha: true, antialias: true });
    if (!gl) throw new Error('This browser has no WebGL2, which the 3D view needs.');
    gl.getExtension('EXT_color_buffer_float');
    gl.getExtension('OES_texture_float_linear');
    Object.assign(this, { x: 0, z: 0, size: 2048, stretch: 1, look: 35, tilt: -32, zoom: 1, real: false, lines: true, stale: true });
    this.top = program(gl, glsl.TOP_VERTEX, glsl.TOP_FRAGMENT);
    this.wall = program(gl, glsl.WALL_VERTEX, glsl.WALL_FRAGMENT);
    this.water = program(gl, glsl.WATER_VERTEX, glsl.WATER_FRAGMENT);
    this.shade = program(gl, glsl.FLAT_VERTEX, glsl.SHADOW_FRAGMENT);
    this.heights = this.texture(gl.RG32F, gl.NEAREST);
    this.colors = this.texture(gl.RGBA8, gl.LINEAR);
    this.shadow = this.texture(gl.R8, gl.LINEAR);
    this.ramp = gl.createTexture();
    this.cut = gl.createTexture();
    this.dark = gl.createFramebuffer();
    this.mesh();
    this.both = new Float32Array(SIDE * SIDE * 2);
    this.ink = new Uint8Array(SIDE * SIDE * 4);
    this.feed = new Feed('/land', BYTES, n => this.wanted(n), (t, b, at) => this.take(t, b, at));
    this.open = latest(() => this.fetchCut());
    this.listen();
  }

  texture(kind, filter) {
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, kind, SIDE, SIDE);
    this.filter(gl.TEXTURE_2D, filter, filter);
    return t;
  }

  filter(kind, small, large) {
    const gl = this.gl;
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, small], [gl.TEXTURE_MAG_FILTER, large], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(kind, k, v);
  }

  mesh() {
    const gl = this.gl, corners = new Uint32Array(CELLS * CELLS * 6);
    for (let k = 0, n = 0; k < CELLS; k++) for (let i = 0; i < CELLS; i++) {
      const a = k * SIDE + i;
      corners.set([a, a + SIDE, a + 1, a + 1, a + SIDE, a + SIDE + 1], n);
      n += 6;
    }
    this.shape = gl.createVertexArray();
    gl.bindVertexArray(this.shape);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, corners, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    this.none = gl.createVertexArray();
  }

  listen() {
    const c = this.canvas, held = new Map();
    c.addEventListener('contextmenu', e => { e.preventDefault(); this.point(e); });
    c.addEventListener('pointerdown', e => { c.focus(); if (!e.button) { held.set(e.pointerId, e); c.setPointerCapture(e.pointerId); } });
    for (const name of ['pointerup', 'pointercancel']) c.addEventListener(name, e => held.delete(e.pointerId));
    c.addEventListener('pointermove', e => {
      if (!held.has(e.pointerId)) return;
      this.look = (this.look - e.movementX * 0.3 + 360) % 360;
      this.tilt = Math.max(-89, Math.min(-3, this.tilt - e.movementY * 0.25));
      this.moved();
    });
    c.addEventListener('wheel', e => {
      e.preventDefault();
      this.zoom = Math.min(12, Math.max(0.5, this.zoom * Math.exp(-e.deltaY * 0.0012)));
      this.moved();
    }, { passive: false });
    c.addEventListener('keydown', e => {
      const by = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.code];
      if (!by) return;
      e.preventDefault();
      const l = this.look * Math.PI / 180, quarter = Math.round(l / (Math.PI / 2)) * Math.PI / 2;
      const [cos, sin] = [Math.round(Math.cos(quarter)), Math.round(Math.sin(quarter))];
      this.go(this.x + (by[0] * cos - by[1] * sin) * this.size / 8, this.z + (by[0] * sin + by[1] * cos) * this.size / 8);
    });
  }

  /** Changes how the block is drawn, which needs no new land. */
  set(change) { Object.assign(this, change); this.dim = this.high !== undefined; this.moved(); }

  moved() { this.stale = true; this.onmove?.(); }

  /** Shows the square round another place. */
  go(x, z) { this.x = x; this.z = z; this.reset(); this.onmove?.(); }

  /** Works the square out again. What is there stays in sight until the new land comes. */
  reset() {
    this.feed.reset();
    const step = this.step = this.size / CELLS, wide = step * TILE;
    this.left = Math.round((this.x - this.size / 2) / wide) * wide;
    this.near = Math.round((this.z - this.size / 2) / wide) * wide;
    this.tiles = [...this.over(step * ROUGH), ...this.over(step)];
    this.fine = new Set();
    this.since = performance.now();
    this.first = this.sharp = 0;
    this.cutReady = false;
  }

  /** The tiles of one step that lie over the square, the middle ones first. */
  over(step) {
    const wide = step * TILE, out = [];
    for (let z = Math.floor(this.near / wide); z * wide < this.near + this.size; z++)
      for (let x = Math.floor(this.left / wide); x * wide < this.left + this.size; x++) out.push({ step, x, z, asked: false });
    const far = t => Math.hypot((t.x + 0.5) * wide - this.left - this.size / 2, (t.z + 0.5) * wide - this.near - this.size / 2);
    return out.sort((a, b) => far(a) - far(b));
  }

  wanted(count) {
    const open = this.tiles.filter(t => !t.asked && !t.done);
    return open.filter(t => t.step === open[0].step).slice(0, count);
  }

  take(t, bytes, at) {
    const n = HEIGHTS * HEIGHTS, height = new Float32Array(bytes, at, n), water = new Float32Array(bytes, at + n * 4, n);
    const color = new Uint8Array(bytes, at + n * 8, COLORS * COLORS * 4);
    const level = water.map((w, i) => w < DRY ? shore(water, i) ?? height[i] - 1 : w);
    const ratio = t.step / this.step, i0 = (t.x * TILE * t.step - this.left) / this.step, k0 = (t.z * TILE * t.step - this.near) / this.step;
    const wide = TILE * ratio;
    for (let k = Math.max(0, k0); k <= Math.min(CELLS, k0 + wide); k++) {
      for (let i = Math.max(0, i0); i <= Math.min(CELLS, i0 + wide); i++) {
        if (ratio > 1 && this.fine.has((k >> 6) * 9 + (i >> 6))) continue;
        const u = (i - i0) / ratio, v = (k - k0) / ratio, a = Math.min(Math.floor(u), TILE - 1), b = Math.min(Math.floor(v), TILE - 1), to = k * SIDE + i;
        const mix = (list, side, by, c) => {
          const p = ((b + 1) * side + a + 1) * by + c, fu = u - a, fv = v - b;
          return (list[p] * (1 - fu) + list[p + by] * fu) * (1 - fv) + (list[p + side * by] * (1 - fu) + list[p + (side + 1) * by] * fu) * fv;
        };
        this.both[to * 2] = mix(height, HEIGHTS, 1, 0);
        this.both[to * 2 + 1] = mix(level, HEIGHTS, 1, 0);
        for (let c = 0; c < 4; c++) this.ink[to * 4 + c] = mix(color, COLORS, 4, c);
      }
    }
    if (ratio === 1) this.fine.add((k0 >> 6) * 9 + (i0 >> 6));
    t.done = true;
    this.fresh = true;
    if (this.tiles.every(o => o.done || o.step === this.step)) this.first ||= performance.now() - this.since;
    if (this.tiles.every(o => o.done)) { this.sharp = performance.now() - this.since; this.open(); }
  }

  /** Hands new land to the graphics card, and finds how deep the block must be. */
  upload() {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.heights);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, SIDE, SIDE, gl.RG, gl.FLOAT, this.both);
    gl.bindTexture(gl.TEXTURE_2D, this.colors);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, SIDE, SIDE, gl.RGBA, gl.UNSIGNED_BYTE, this.ink);
    let low = Infinity, high = -Infinity;
    for (let i = 0; i < this.both.length; i += 2) {
      low = Math.min(low, this.both[i]);
      high = Math.max(high, this.both[i], this.both[i + 1]);
    }
    this.floor = low;
    this.high = high;
    this.low = Math.max(world.about.floor, Math.floor(low - Math.max(20, this.size * 0.035)));
    this.fresh = false;
    this.dim = true;
    this.onmove?.();
  }

  async fetchCut() {
    if (this.fresh) this.upload();
    const turn = world.turn, { left, near, step, low, high } = this;
    const since = performance.now();
    let bytes;
    try {
      bytes = await ask('/cut', { step, x: left / step / 32, z: near / step / 32, across: CELLS / 32, low, high: Math.ceil(high) });
    } catch { return; }
    if (turn !== world.turn || left !== this.left || near !== this.near || step !== this.step) return;
    const gl = this.gl, [from, to] = new Float32Array(bytes, 0, 2), tall = (to - from) / step;
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.cut);
    gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, CELLS, tall, 4, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(bytes, 8));
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
    this.filter(gl.TEXTURE_2D_ARRAY, gl.LINEAR_MIPMAP_LINEAR, gl.NEAREST);
    this.cutLow = from;
    this.cutHigh = to;
    this.cutReady = this.stale = true;
    this.cutTook = performance.now() - since;
  }

  /** The world's own colours of heights, spread over the heights of this square. The colour of the shore stays at y 0. */
  legend() {
    const { lo, hi, stops } = world.about.layers.find(l => l.name === 'height'), least = this.size / 32;
    return { stops, sea: -lo / (hi - lo), lo: Math.max(lo, Math.min(this.floor ?? lo, -least)), hi: Math.min(hi, Math.max(this.high ?? hi, least)) };
  }

  paintRamp() {
    const gl = this.gl, { stops } = this.legend();
    gl.bindTexture(gl.TEXTURE_2D, this.ramp);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, stops.length, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(stops.flatMap(c => [c >> 16, c >> 8 & 255, c & 255, 255])));
    this.filter(gl.TEXTURE_2D, gl.LINEAR, gl.LINEAR);
  }

  draw() {
    this.feed.pump();
    const gl = this.gl, c = this.canvas, w = Math.round(c.clientWidth * devicePixelRatio), h = Math.round(c.clientHeight * devicePixelRatio);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; this.stale = true; }
    if (this.fresh && this.first) { this.upload(); this.stale = true; }
    if (!this.stale || this.high === undefined) return;
    this.stale = false;
    const from = performance.now();
    this.paintRamp();
    if (this.dim) this.castShadow();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    this.aim(w / h);
    gl.bindVertexArray(this.shape);
    this.use(this.top);
    gl.drawElements(gl.TRIANGLES, CELLS * CELLS * 6, gl.UNSIGNED_INT, 0);
    this.walls(false);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(this.shape);
    this.use(this.water);
    gl.drawElements(gl.TRIANGLES, CELLS * CELLS * 6, gl.UNSIGNED_INT, 0);
    this.walls(true);
    gl.bindVertexArray(null);
    this.took = performance.now() - from;
  }

  aim(aspect) {
    const t = turn(this.look, this.tilt), far = this.size * 1.2 / Math.min(1, aspect / 1.3) / Math.tan(FOV / 2) / 2 / this.zoom + this.size * 0.25;
    const middle = [this.size / 2, (this.low * 0.5 + this.high * 0.5) * this.stretch, this.size / 2];
    this.eye = middle.map((v, i) => v - t.ahead[i] * far);
    this.way = t;
    this.view = times(lens(FOV, aspect, far * 0.02, far * 2 + this.size * 2, false), t.view);
    for (let r = 0; r < 4; r++) this.view[12 + r] -= this.view[r] * this.eye[0] + this.view[4 + r] * this.eye[1] + this.view[8 + r] * this.eye[2];
  }

  /** The sides that face the eye. */
  walls(wet) {
    const gl = this.gl, { eye, size } = this, facing = [eye[2] < 0, eye[0] > size, eye[2] > size, eye[0] < 0];
    gl.bindVertexArray(this.none);
    this.use(this.wall);
    gl.uniform1i(this.wall.at.wet, wet);
    for (let i = 0; i < 4; i++) if (facing[i]) {
      gl.uniform1i(this.wall.at.side, i);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, SIDE * 2);
    }
  }

  castShadow() {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.dark);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.shadow, 0);
    gl.viewport(0, 0, SIDE, SIDE);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.bindVertexArray(this.none);
    this.use(this.shade);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.dim = false;
  }

  use(p) {
    const gl = this.gl, u = p.at, { lo, hi, sea } = this.legend();
    gl.useProgram(p.p);
    gl.uniform1f(u.step_ ?? null, this.step);
    gl.uniform1f(u.stretch ?? null, this.stretch);
    gl.uniform1f(u.low ?? null, this.low);
    gl.uniform2f(u.cutEnds ?? null, this.cutLow, this.cutHigh);
    gl.uniform2f(u.ends ?? null, lo, hi);
    gl.uniform1f(u.sea ?? null, sea);
    gl.uniform1f(u.lines ?? null, this.lines ? 1 : 0);
    gl.uniform1i(u.real ?? null, this.real);
    gl.uniform1i(u.cutReady ?? null, this.cutReady);
    gl.uniform3fv(u.sun ?? null, SUN);
    if (u.view) gl.uniformMatrix4fv(u.view, false, this.view);
    [[u.heights, this.heights], [u.colors, this.colors], [u.shadow, this.shadow], [u.ramp, this.ramp], [u.cut, this.cut, gl.TEXTURE_2D_ARRAY]].forEach(([at, texture, kind], i) => {
      if (!at) return;
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(kind ?? gl.TEXTURE_2D, texture);
      gl.uniform1i(at, i);
    });
    gl.activeTexture(gl.TEXTURE7);
  }

  /** Finds the land under the pointer by walking along the line of sight. */
  point(e) {
    if (!this.way) return;
    const { way: t, eye } = this, { clientWidth: wide, clientHeight: high } = this.canvas, y = Math.tan(FOV / 2), x = y * wide / high;
    const u = (e.offsetX / wide * 2 - 1) * x, v = (1 - e.offsetY / high * 2) * y;
    const d = t.ahead.map((a, i) => a + t.right[i] * u + t.up[i] * v);
    const top = Math.max(0, (eye[1] - this.high * this.stretch) / -d[1]);
    for (let far = top; far < top + this.size * 6; far += this.step * 0.5) {
      const i = Math.floor((eye[0] + d[0] * far) / this.step), k = Math.floor((eye[2] + d[2] * far) / this.step);
      if (i < 0 || k < 0 || i >= CELLS || k >= CELLS) continue;
      const at = (k * SIDE + i) * 2;
      if (eye[1] + d[1] * far < Math.max(this.both[at], this.both[at + 1]) * this.stretch) {
        this.onpick?.(Math.floor(this.left + (i + 0.5) * this.step), Math.floor(this.near + (k + 0.5) * this.step));
        return;
      }
    }
  }
}
