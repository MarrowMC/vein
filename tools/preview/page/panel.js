import { make, count, hex } from './make.js';
import { world } from './net.js';

/** The views a map has, and the legend of the one it shows. */
export class MapPanel {
  /** `empty` names the views that nothing works out yet. */
  constructor(at, map, onpick) { Object.assign(this, { at, map, onpick, empty: [] }); }

  build() {
    const all = world.about.layers;
    if (this.empty.includes(this.map.layer)) this.map.show('relief');
    const now = this.layer = all.find(l => l.name === this.map.layer) ?? { title: this.map.layer, keys: [], stops: [], lo: 0, hi: 1, unit: '' };
    const buttons = list => make('div', { className: 'layers' }, ...list.map(l => {
      const b = make('button', { textContent: l.title, onclick: () => { this.map.show(l.name); this.build(); this.onpick(); } });
      b.setAttribute('aria-pressed', l === now);
      if (this.empty.includes(l.name)) Object.assign(b, { disabled: true, title: 'Not simulated yet' });
      return b;
    }));
    const more = make('details', { open: !now.main || !!this.at.querySelector('details')?.open }, make('summary', {}, 'More views'), buttons(all.filter(l => !l.main)));
    this.at.replaceChildren(buttons(all.filter(l => l.main)), more, this.legend(now));
    if (this.empty.length) this.at.append(make('p', { className: 'keys' }, 'Views in grey are not simulated yet.'));
    this.show(null);
  }

  legend(l) {
    const out = make('div', { id: 'legend' });
    this.needle = make('i', { hidden: true });
    this.value = make('p', { id: 'value' });
    this.keys = new Map();
    if (l.stops.length) {
      const bar = make('div', { className: 'bar' }, this.needle);
      bar.style.background = `linear-gradient(90deg, ${l.stops.map(hex).join()})`;
      out.append(bar, make('p', { className: 'ends' }, make('span', {}, count(l.lo)), make('span', {}, l.unit), make('span', {}, count(l.hi))));
    }
    if (l.keys.length) {
      out.append(make('ul', {}, ...l.keys.map(k => {
        const dot = make('i');
        dot.style.background = hex(k.color);
        const row = make('li', {}, dot, k.name.replaceAll('_', ' '));
        this.keys.set(k.name, row);
        return row;
      })));
    }
    out.append(this.value);
    return out;
  }

  /** Marks on the legend what is under the pointer. */
  show(reading) {
    const { lo, hi } = this.layer;
    this.value.textContent = reading ? reading.text.replaceAll('_', ' ') : 'Point at the map to read it.';
    this.needle.hidden = !reading;
    if (reading) this.needle.style.left = `${100 * Math.min(1, Math.max(0, (reading.value - lo) / (hi - lo)))}%`;
    const name = reading?.text.split(',')[0];
    for (const [key, row] of this.keys) row.classList.toggle('here', key === name);
  }
}
