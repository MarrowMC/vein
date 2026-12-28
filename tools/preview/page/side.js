import { count, latest } from './make.js';
import { world, ask } from './net.js';

/** The strip under the map: the world cut open along the line. */
export class SideView {
  constructor(box, marks, onhover) {
    this.canvas = box.querySelector('canvas');
    this.words = Object.fromEntries([...box.querySelectorAll('span')].map(s => [s.id, s]));
    Object.assign(this, { marks, onhover, ground: null });
    this.load = latest(() => this.fetch());
    this.canvas.addEventListener('pointermove', e => this.hover(e.offsetX / this.canvas.clientWidth));
    this.canvas.addEventListener('pointerleave', () => this.hover(null));
  }

  async fetch() {
    const c = this.canvas, wide = Math.round(c.clientWidth * devicePixelRatio), high = Math.round(c.clientHeight * devicePixelRatio);
    if (wide < 2 || high < 2) return;
    const [a, b] = this.marks.world(), turn = world.turn;
    let bytes;
    try {
      bytes = await ask('/side', { ax: a.x, az: a.z, bx: b.x, bz: b.z, wide, high });
    } catch (e) {
      if (world.turn === turn) this.words.along.textContent = e.message;
      return;
    }
    const [low, top] = new Float32Array(bytes, 0, 2);
    this.ground = new Float32Array(bytes, 8, wide);
    this.water = new Float32Array(bytes, 8 + wide * 4, wide);
    this.long = Math.hypot(b.x - a.x, b.z - a.z);
    c.width = wide; c.height = high;
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(bytes, 8 + wide * 8, wide * high * 4), wide), 0, 0);
    this.words.top.textContent = `y ${count(top)}`;
    this.words.low.textContent = `y ${count(low)}`;
    this.hover(null);
  }

  hover(t) {
    this.marks.along = t;
    if (this.ground) {
      const i = Math.min(this.ground.length - 1, Math.max(0, Math.floor((t ?? 0) * this.ground.length)));
      const g = this.ground[i], w = this.water[i];
      this.words.along.textContent = t === null
        ? `${count(this.long)} blocks along the line`
        : `${count(this.long * t)} blocks along, y ${count(g)}${w > g ? `, under ${count(w - g)} blocks of water` : ''}`;
    }
    this.onhover();
  }
}
