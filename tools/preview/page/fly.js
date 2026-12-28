import { program, times, lens, turn } from './gl.js';
import * as glsl from './shaders.js';
import { Terrain, CELLS } from './terrain.js';

const SHADE = 2048;
const FOV = 70 * Math.PI / 180;
const REACH = [500, 5000, 45000];

/** The world from an eye that flies through it. */
export class FlyView {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('This browser has no WebGL2, which the 3D view needs.');
    gl.getExtension('EXT_color_buffer_float');
    this.clip = gl.getExtension('EXT_clip_control');
    Object.assign(this, { x: 0, y: 400, z: 0, look: 0, tilt: -10, far: 65536, detail: 400, sunLook: 235, sunHeight: 32, haze: 1, speed: 1, rest: 0 });
    this.terrain = new Terrain(gl);
    this.land = program(gl, glsl.LAND_VERTEX, glsl.LAND_FRAGMENT);
    this.water = program(gl, glsl.WATER_VERTEX, glsl.WATER_FRAGMENT);
    this.shade = program(gl, glsl.SHADOW_VERTEX, glsl.SHADOW_FRAGMENT);
    this.heaven = program(gl, glsl.SKY_VERTEX, glsl.SKY_FRAGMENT);
    this.mesh();
    this.shadows();
    this.keys = new Set();
    this.times = [];
    this.listen();
  }

  mesh() {
    const gl = this.gl, side = CELLS + 1, points = [], corners = [];
    const at = (i, k) => k * side + i;
    for (let k = 0; k < side; k++) for (let i = 0; i < side; i++) points.push(i, k, 0, 0);
    for (let k = 0; k < CELLS; k++) for (let i = 0; i < CELLS; i++)
      corners.push(at(i, k), at(i, k + 1), at(i + 1, k), at(i + 1, k), at(i, k + 1), at(i + 1, k + 1));
    const flat = corners.length;
    const edge = [];
    for (let i = 0; i < CELLS; i++) edge.push([i, 0]);
    for (let i = 0; i < CELLS; i++) edge.push([CELLS, i]);
    for (let i = CELLS; i > 0; i--) edge.push([i, CELLS]);
    for (let i = CELLS; i > 0; i--) edge.push([0, i]);
    const low = points.length / 4;
    for (const [i, k] of edge) points.push(i, k, 1, 0);
    edge.forEach(([i, k], n) => {
      const m = (n + 1) % edge.length, a = at(i, k), b = at(...edge[m]);
      corners.push(a, b, low + n, b, low + m, low + n);
    });
    this.count = { flat, whole: corners.length };
    this.shape = gl.createVertexArray();
    gl.bindVertexArray(this.shape);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(points), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.UNSIGNED_BYTE, false, 4, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(corners), gl.STATIC_DRAW);
    this.list = new Float32Array(2048 * 8);
    this.places = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.places);
    gl.bufferData(gl.ARRAY_BUFFER, this.list.byteLength, gl.DYNAMIC_DRAW);
    for (const i of [1, 2]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, (i - 1) * 16);
      gl.vertexAttribDivisor(i, 1);
    }
    this.none = gl.createVertexArray();
  }

  shadows() {
    const gl = this.gl;
    this.dark = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.dark);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.DEPTH_COMPONENT24, SHADE, SHADE, 3);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]])
      gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
    this.darkness = gl.createFramebuffer();
    this.shots = REACH.map(() => ({ x: NaN, z: NaN, y: 0, changes: -1, at: 0, sun: '' }));
  }

  listen() {
    const c = this.canvas;
    c.addEventListener('pointerdown', e => {
      c.focus();
      if (e.button === 2) { this.point(e); return; }
      this.held = true;
      c.setPointerCapture(e.pointerId);
    });
    c.addEventListener('contextmenu', e => e.preventDefault());
    c.addEventListener('pointerup', () => { this.held = false; });
    c.addEventListener('dblclick', () => c.requestPointerLock?.());
    c.addEventListener('pointermove', e => {
      if (!this.held && document.pointerLockElement !== c) return;
      const by = document.pointerLockElement === c ? 0.12 : -0.16;
      this.look = (this.look + e.movementX * by + 360) % 360;
      this.tilt = Math.max(-89, Math.min(89, this.tilt - e.movementY * by));
    });
    c.addEventListener('wheel', e => {
      e.preventDefault();
      this.speed = Math.min(20, Math.max(0.05, this.speed * Math.exp(-Math.sign(e.deltaY) * 0.18)));
    }, { passive: false });
    addEventListener('keydown', e => {
      if (e.target.matches?.('input, select, textarea') || e.ctrlKey || e.metaKey) return;
      this.keys.add(e.code);
    });
    addEventListener('keyup', e => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
  }

  /** Finds the land under the pointer by walking along the line of sight. */
  point(e) {
    const t = turn(this.look, this.tilt), { clientWidth: wide, clientHeight: high } = this.canvas, y = Math.tan(FOV / 2), x = y * wide / high;
    const u = (e.offsetX / wide * 2 - 1) * x, v = (1 - e.offsetY / high * 2) * y;
    const d = t.ahead.map((a, i) => a + t.right[i] * u + t.up[i] * v);
    for (let far = 2; far < this.far; far *= 1.004) {
      const px = this.x + d[0] * far, pz = this.z + d[2] * far;
      if (this.y + d[1] * far < this.terrain.top(px, pz)) { this.onpick?.(Math.floor(px), Math.floor(pz)); return; }
    }
  }

  move(ms) {
    const k = this.keys, has = (...names) => names.some(n => k.has(n)) ? 1 : 0;
    const go = has('KeyW', 'ArrowUp') - has('KeyS', 'ArrowDown'), side = has('KeyD', 'ArrowRight') - has('KeyA', 'ArrowLeft');
    const rise = has('Space', 'KeyE') - has('ShiftLeft', 'ShiftRight', 'KeyQ');
    const ground = this.terrain.top(this.x, this.z);
    const pace = Math.max(18, (this.y - ground) * 0.9) * this.speed * (has('KeyR') ? 5 : 1) * Math.min(ms, 100) / 1000;
    const t = turn(this.look, this.tilt);
    const want = [t.ahead[0] * go + t.right[0] * side, t.ahead[1] * go + rise, t.ahead[2] * go + t.right[2] * side];
    this.drive = (this.drive ?? [0, 0, 0]).map((v, i) => v + (want[i] - v) * (1 - Math.exp(-ms / 90)));
    this.x += this.drive[0] * pace; this.y += this.drive[1] * pace; this.z += this.drive[2] * pace;
    if (this.drive.some(v => Math.abs(v) > 0.01)) this.onmove?.();
    if (this.rest && !go && !side && !rise) this.y = ground + this.rest; else this.rest = 0;
    this.y = Math.min(Math.max(this.y, ground + 1.7), 60000);
    this.up = Math.max(this.y - ground, 1);
  }

  resize() {
    const gl = this.gl, w = Math.max(1, Math.round(this.canvas.clientWidth * devicePixelRatio)), h = Math.max(1, Math.round(this.canvas.clientHeight * devicePixelRatio));
    if (this.canvas.width === w && this.canvas.height === h && this.frame) return;
    this.canvas.width = w; this.canvas.height = h;
    this.frame ??= gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame);
    const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    this.sheets ??= [gl.createRenderbuffer(), gl.createRenderbuffer()];
    [[gl.RGBA8, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT32F, gl.DEPTH_ATTACHMENT]].forEach(([kind, spot], i) => {
      gl.bindRenderbuffer(gl.RENDERBUFFER, this.sheets[i]);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, kind, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, spot, gl.RENDERBUFFER, this.sheets[i]);
    });
  }

  draw(ms) {
    const gl = this.gl;
    this.resize();
    this.move(ms);
    this.times.push(ms);
    if (this.times.length > 90) this.times.shift();
    const { width, height } = this.canvas, aspect = width / height;
    const t = turn(this.look, this.tilt);
    const eye = { x: this.x, z: this.z, up: this.up, far: this.far, detail: this.detail, ahead: t.ahead };
    const half = [Math.tan(FOV / 2) * aspect, Math.tan(FOV / 2)];
    this.terrain.plan(eye, (x, z, r, low, high) => this.sees(t, half, x, z, r, low, high));
    const l = this.sunLook * Math.PI / 180, s = this.sunHeight * Math.PI / 180;
    this.sun = [Math.sin(l) * Math.cos(s), Math.sin(s), -Math.cos(l) * Math.cos(s)];

    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    this.castShadows();

    const near = Math.min(Math.max(this.up * 0.15, 0.2), 200);
    const view = times(lens(FOV, aspect, near, this.far * 1.5 + this.y, !!this.clip), t.view);
    for (let r = 0; r < 4; r++) view[12 + r] = view[12 + r] - view[4 + r] * this.y;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame);
    gl.viewport(0, 0, width, height);
    if (this.clip) { this.clip.clipControlEXT(this.clip.LOWER_LEFT_EXT, this.clip.ZERO_TO_ONE_EXT); gl.depthFunc(gl.GEQUAL); gl.clearDepth(0); }
    else { gl.depthFunc(gl.LEQUAL); gl.clearDepth(1); }
    gl.clear(gl.DEPTH_BUFFER_BIT);

    gl.disable(gl.DEPTH_TEST);
    gl.bindVertexArray(this.none);
    this.use(this.heaven);
    gl.uniformMatrix4fv(this.heaven.at.back, false, t.back(FOV, aspect));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.DEPTH_TEST);

    this.use(this.land);
    gl.uniformMatrix4fv(this.land.at.view, false, view);
    this.tiles(o => o.shown, this.count.whole);
    this.use(this.water);
    gl.uniformMatrix4fv(this.water.at.view, false, view);
    const now = performance.now() / 1000;
    gl.uniform2f(this.water.at.drift, now * 0.25 % 4096, now * 0.18 % 4096);
    gl.uniform2f(this.water.at.home, this.x % 8192, this.z % 8192);
    gl.enable(gl.BLEND);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE);
    this.tiles(o => o.shown && o.wet, this.count.flat);
    gl.bindVertexArray(null);

    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.frame);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null);
    gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
  }

  use(p) {
    const gl = this.gl, u = p.at, land = this.terrain;
    gl.useProgram(p.p);
    gl.uniform3fv(u.sun ?? null, this.sun);
    gl.uniform1f(u.eyeUp ?? null, this.y);
    gl.uniform1f(u.haze ?? null, this.haze);
    gl.uniform1f(u.far ?? null, this.far);
    gl.uniform1f(u.detail ?? null, this.detail);
    gl.uniform1f(u.up ?? null, this.up);
    gl.uniform3f(u.eye ?? null, 0, this.y, 0);
    gl.uniform3fv(u.reach ?? null, REACH);
    [[u.heights, land.heights], [u.colors, land.colors], [u.shadows, this.dark]].forEach(([at, texture], i) => {
      if (!at) return;
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture);
      gl.uniform1i(at, i);
    });
    gl.activeTexture(gl.TEXTURE7);
    if (u.toSun) {
      const all = new Float32Array(48);
      this.shots.forEach((shot, i) => { if (shot.view) all.set(this.shift(shot), i * 16); });
      gl.uniformMatrix4fv(u.toSun, false, all);
    }
  }

  tiles(takes, count) {
    const gl = this.gl, n = this.terrain.list(this.list, takes);
    if (!n) return;
    gl.bindVertexArray(this.shape);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.places);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.list, 0, n * 8);
    gl.drawElementsInstanced(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0, n);
  }

  /** A box is out of the picture if it lies wholly beyond one of the four sides. */
  sees(t, [w, h], x, z, r, low, high) {
    const y = (low + high) / 2 - this.y, tall = (high - low) / 2 + r * 0.1;
    for (const [a, b] of [[t.right, w], [t.up, h]]) for (const s of [1, -1]) {
      const n = [t.ahead[0] * b + a[0] * s, t.ahead[1] * b + a[1] * s, t.ahead[2] * b + a[2] * s];
      if (n[0] * x + n[1] * y + n[2] * z + r * (Math.abs(n[0]) + Math.abs(n[2])) + tall * Math.abs(n[1]) < 0) return false;
    }
    return true;
  }

  /** The matrix of a shadow picture, for places measured from where the eye is now. */
  shift(shot) {
    const m = shot.view.slice(), dx = this.x - shot.x, dz = this.z - shot.z;
    for (let r = 0; r < 4; r++) m[12 + r] += m[r] * dx + m[8 + r] * dz;
    return m;
  }

  /** Redraws at most one shadow picture a frame, and only when the eye or the land has changed enough to matter. */
  castShadows() {
    const gl = this.gl, sun = this.sun.join(), now = performance.now();
    let due = -1, worst = 0;
    this.shots.forEach((shot, i) => {
      const off = Math.hypot(this.x - shot.x, this.z - shot.z) / REACH[i];
      const old = shot.changes !== this.terrain.changes && now - shot.at > 250 ? 0.2 : 0;
      const need = shot.sun !== sun || Number.isNaN(off) ? 10 : off > 0.08 ? off * 10 : old;
      if (need > worst) { worst = need; due = i; }
    });
    if (due < 0 || !this.terrain.drawn.length) return;
    const r = REACH[due] * 1.1, s = this.sun, flat = Math.hypot(s[0], s[2]) || 1;
    const right = [-s[2] / flat, 0, s[0] / flat];
    const up = [s[1] * right[2], s[2] * right[0] - s[0] * right[2], -s[1] * right[0]];
    const deep = r * 2 + 20000, y = this.y - this.up;
    const m = new Float32Array(16);
    [[right, r], [up, r], [s.map(v => -v), deep]].forEach(([a, size], row) => {
      m[row] = a[0] / size; m[4 + row] = a[1] / size; m[8 + row] = a[2] / size; m[12 + row] = -a[1] * y / size;
    });
    m[15] = 1;
    this.shots[due] = { x: this.x, z: this.z, changes: this.terrain.changes, at: now, sun, view: m };
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.darkness);
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, this.dark, 0, due);
    gl.viewport(0, 0, SHADE, SHADE);
    if (this.clip) this.clip.clipControlEXT(this.clip.LOWER_LEFT_EXT, this.clip.NEGATIVE_ONE_TO_ONE_EXT);
    gl.depthFunc(gl.LEQUAL);
    gl.clearDepth(1);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(2, 4);
    const p = this.shade;
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, null);
    this.use(p);
    gl.uniformMatrix4fv(p.at.view, false, m);
    const reach = r * 2.2;
    this.tiles(o => Math.abs((o.x + 0.5) * o.wide - this.x) < reach + o.wide && Math.abs((o.z + 0.5) * o.wide - this.z) < reach + o.wide, this.count.flat);
    gl.disable(gl.POLYGON_OFFSET_FILL);
  }

  /** Frames a second over the last second or two. */
  rate() { return 1000 * this.times.length / this.times.reduce((a, b) => a + b, 0.001); }
}
