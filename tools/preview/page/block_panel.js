import { SIZES } from './block.js';
import { count, hex, make, slider } from './make.js';
import { world } from './net.js';

/** What can be set about the cut-out, its title and its legend. */
export class BlockPanel {
  constructor(at, title, block) { Object.assign(this, { at, title, block }); }

  build() {
    const { block } = this;
    const sizes = make('div', { className: 'sizes' }, ...SIZES.map(size => {
      const b = make('button', { textContent: size < 1000 ? size : `${count(size / 1024)}k`, title: `${count(size)} blocks across`, onclick: () => { block.size = size; block.go(block.x, block.z); this.build(); } });
      b.setAttribute('aria-pressed', size === block.size);
      return b;
    }));
    const kind = make('div', { className: 'layers' }, ...[['Height', false], ['Real colours', true]].map(([title, real]) => {
      const b = make('button', { textContent: title, onclick: () => { block.set({ real }); this.build(); } });
      b.setAttribute('aria-pressed', block.real === real);
      return b;
    }));
    const lines = make('input', { type: 'checkbox', checked: block.lines, onchange: () => block.set({ lines: lines.checked }) });
    this.at.replaceChildren(
      make('p', { className: 'name' }, 'Blocks across'), sizes, kind,
      slider('Height stretch', 0.5, 6, 0.25, () => block.stretch, stretch => { block.set({ stretch }); this.name(); }, v => `x${v}`),
      make('label', { className: 'check' }, lines, 'Contour lines, 16 blocks apart or more'),
      this.scale = make('div', { id: 'legend', hidden: block.real }),
      make('p', { className: 'keys' }, 'Drag to turn it, wheel to come closer, arrow keys to move the square. Right-click for facts.'));
    this.follow();
  }

  legend() {
    const { lo, hi, sea, stops } = this.block.legend(), mark = make('b', {}, 'sea level');
    mark.style.left = `${100 * sea}%`;
    const bar = make('div', { className: 'bar' }, mark);
    bar.style.background = `linear-gradient(90deg, ${stops.map(hex).join()})`;
    return make('div', {}, bar, make('p', { className: 'ends' }, ...[lo, hi].map(y => make('span', {}, `y ${count(Math.round(y))}`))));
  }

  /** Follows the square as it moves. */
  follow() { this.scale.replaceChildren(this.legend()); this.name(); }

  /** Says what the picture shows, so that a screenshot of it can be understood. */
  name() {
    const { x, z, size, stretch } = this.block, { preset, seed } = world.about;
    this.title.replaceChildren(make('h2', {}, `${preset[0].toUpperCase()}${preset.slice(1)}, seed ${seed}`),
      `${count(size)} x ${count(size)} blocks round x ${count(x)}, z ${count(z)}, height x${stretch}`);
  }
}
