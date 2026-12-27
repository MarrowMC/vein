import { count } from './make.js';

const SVG = 'http://www.w3.org/2000/svg';
const draw = (tag, set) => { const e = document.createElementNS(SVG, tag); for (const k in set) e.setAttribute(k, set[k]); return e; };

/** What lies over the map: the spawn, the pinned place, and the line the side view follows. */
export class Marks {
  constructor(svg, map, online) {
    Object.assign(this, { svg, map, online, spawn: null, along: null });
    /** Both ends of the line, in parts of the window's width and height from its middle, until one is dragged onto the land. */
    this.ends = [[-0.32, 0.12], [0.3, -0.06]];
    this.fixed = null;
    this.under = draw('line', { class: 'under' });
    this.line = draw('line', {});
    this.dots = [0, 1].map(i => this.handle(i));
    this.here = draw('circle', { r: 5 });
    this.pin = draw('circle', { r: 7, class: 'ring' });
    this.home = draw('path', { d: 'M0 0 L-7 -12 A8 8 0 1 1 7 -12 Z' });
    this.name = draw('text', { 'text-anchor': 'middle' });
    svg.append(this.under, this.line, this.home, this.name, this.pin, this.here, ...this.dots);
  }

  handle(i) {
    const dot = draw('circle', { r: 7, class: 'end' });
    dot.addEventListener('pointerdown', e => { dot.setPointerCapture(e.pointerId); this.held = true; e.stopPropagation(); });
    dot.addEventListener('pointermove', e => {
      if (!this.held) return;
      const both = this.world(), box = this.svg.getBoundingClientRect();
      both[i] = this.map.at({ offsetX: e.clientX - box.left, offsetY: e.clientY - box.top });
      this.fixed = both;
      this.map.stale = true;
      this.online();
    });
    dot.addEventListener('pointerup', () => { this.held = false; });
    return dot;
  }

  /** The ends of the line as places in the world. */
  world() {
    const { map } = this, c = map.canvas;
    return this.fixed ?? this.ends.map(([u, v]) => ({ x: Math.floor(map.x + u * c.clientWidth * map.scale), z: Math.floor(map.z + v * c.clientHeight * map.scale) }));
  }

  /** Lets the line go with the view again if none of it can be seen. */
  loosen() {
    const c = this.map.canvas;
    if (this.fixed?.every(p => { const [x, y] = this.map.spot(p); return x < 0 || y < 0 || x > c.clientWidth || y > c.clientHeight; })) this.fixed = null;
  }

  place() {
    const put = (e, p) => { e.style.display = p ? '' : 'none'; if (p) e.setAttribute('transform', `translate(${this.map.spot(p).join()})`); };
    const [a, b] = this.world(), [ax, ay] = this.map.spot(a), [bx, by] = this.map.spot(b);
    for (const l of [this.under, this.line]) for (const [k, v] of Object.entries({ x1: ax, y1: ay, x2: bx, y2: by })) l.setAttribute(k, v);
    put(this.dots[0], a); put(this.dots[1], b);
    put(this.here, this.along === null ? null : { x: a.x + (b.x - a.x) * this.along, z: a.z + (b.z - a.z) * this.along });
    put(this.pin, this.map.mark);
    put(this.home, this.spawn); put(this.name, this.spawn);
    this.name.setAttribute('dy', 16);
    if (this.spawn) this.name.textContent = `Likely spawn ${count(this.spawn.x)}, ${count(this.spawn.z)}`;
  }
}
