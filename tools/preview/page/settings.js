import { make, latest } from './make.js';
import { world, change, save } from './net.js';

const STEPS = 1000;

/** The settings of the world: a preset, a seed and a slider for every knob it has. */
export class Settings {
  constructor(at, onchange) {
    Object.assign(this, { at, onchange, dials: new Map(), changed: new Map(), preset: '', seed: '' });
    this.send = latest(async () => {
      const sent = this.text();
      try {
        await change(this.asked());
        this.say('');
      } catch (e) {
        this.say(e.message);
        return;
      }
      if (sent === this.text()) this.fill();
      this.onchange();
    });
  }

  asked() { return { preset: this.preset, seed: this.seed, set: [...this.changed].map(([k, v]) => `${k}:${v}`).join() }; }
  text() { return JSON.stringify(this.asked()); }

  /** Sends the settings once they have been still for a moment. */
  soon() { clearTimeout(this.timer); this.timer = setTimeout(() => this.send(), 120); }

  /** Takes over what the world was made with. */
  adopt() {
    const { about } = world;
    this.preset = about.preset;
    this.seed = about.seed;
    this.changed.clear();
    for (const g of about.groups) for (const d of g.dials) if (d.value !== d.preset) this.changed.set(d.name, d.value);
    this.build();
  }

  /** Takes over the settings an address asks for. */
  async wish({ preset, seed, set }) {
    const now = this.text();
    Object.assign(this, { preset, seed });
    this.changed = new Map(set.split(',').filter(Boolean).map(s => s.split(':')).map(([k, v]) => [k, +v]));
    if (this.text() !== now) await this.send();
  }

  build() {
    const { about } = world;
    this.pick = make('select', { id: 'preset', onchange: () => { this.preset = this.pick.value; this.changed.clear(); this.send(); } });
    for (const p of about.presets) this.pick.append(make('option', { value: p.name, textContent: p.name[0].toUpperCase() + p.name.slice(1), disabled: !!p.wrong }));
    this.about = make('p');
    this.word = make('input', { id: 'seed', spellcheck: false, onchange: () => { this.seed = this.word.value; this.send(); } });
    const fresh = make('button', { className: 'plain', textContent: 'New seed', onclick: () => { this.seed = String(crypto.getRandomValues(new Uint32Array(1))[0]); this.send(); } });
    this.at.choice.replaceChildren(make('label', { htmlFor: 'preset' }, 'Preset'), this.pick, this.about, make('label', { htmlFor: 'seed' }, 'Seed'), this.word, fresh);

    this.dials.clear();
    const open = new Set([...this.at.groups.querySelectorAll('details[open]')].map(d => d.dataset.group));
    const [some, none] = [about.groups.filter(g => g.dials.some(d => d.main)), about.groups.filter(g => !g.dials.some(d => d.main))];
    this.at.groups.replaceChildren(...[...some, ...none].map(g => {
      const main = g.dials.filter(d => d.main), rest = g.dials.filter(d => !d.main);
      const more = make('details', { open: open.has(g.title) }, make('summary', {}, main.length ? `More ${g.title.toLowerCase()}` : `${g.title} settings`), ...rest.map(d => this.dial(d)));
      more.dataset.group = g.title;
      return make('section', {}, ...(main.length ? [make('h2', {}, g.title), ...main.map(d => this.dial(d))] : []), ...(rest.length ? [more] : []));
    }));
    this.keep();
    this.fill();
  }

  dial(d) {
    const span = d.max - d.min, id = `knob-${d.name}`;
    const slide = make('input', { type: 'range', min: 0, max: STEPS, ariaLabel: d.title });
    const type = make('input', { id, inputMode: 'decimal', autocomplete: 'off' });
    const back = make('button', { textContent: '↺', title: `Back to the preset`, ariaLabel: `Put ${d.title} back` });
    const row = make('div', { className: 'dial' }, make('label', { htmlFor: id }, d.title), back, type, slide);
    const set = v => {
      const now = this.now(d.name);
      if (v === now.preset) this.changed.delete(d.name); else this.changed.set(d.name, v);
      this.show(d.name);
      this.soon();
    };
    slide.oninput = () => {
      const t = slide.value / STEPS;
      set(d.curve !== 1 && Math.abs(t - 0.5) < 0.012 ? d.usual : tidy(d.min + span * t ** d.curve, d.min, d.max));
    };
    type.onchange = () => {
      const v = parseFloat(type.value.replace(',', '.'));
      if (Number.isFinite(v)) set(Math.min(d.max, Math.max(d.min, v))); else this.show(d.name);
    };
    back.onclick = () => { this.changed.delete(d.name); this.show(d.name); this.send(); };
    row.onpointerenter = row.onfocus = () => { this.at.help.textContent = `${d.help} From ${plain(d.min)} to ${plain(d.max)}, usually ${plain(d.usual)}.`; };
    row.addEventListener('focusin', row.onfocus);
    this.dials.set(d.name, { row, slide, type, place: v => STEPS * ((v - d.min) / span) ** (1 / d.curve) });
    return row;
  }

  now(name) {
    for (const g of world.about.groups) for (const d of g.dials) if (d.name === name) return d;
  }

  show(name) {
    const { row, slide, type, place } = this.dials.get(name);
    const v = this.changed.get(name) ?? this.now(name).preset;
    row.classList.toggle('changed', this.changed.has(name));
    if (document.activeElement !== slide) slide.value = place(v);
    type.value = plain(v);
  }

  fill() {
    this.pick.value = this.preset;
    this.word.value = this.seed = world.about.seed;
    this.about.textContent = world.about.presets.find(p => p.name === this.preset)?.help ?? '';
    for (const name of this.dials.keys()) this.show(name);
  }

  keep() {
    this.said = make('p');
    const name = make('input', { placeholder: 'Name', ariaLabel: 'Name of the preset', spellcheck: false, maxLength: 40 });
    const go = make('button', { className: 'plain', textContent: 'Save' });
    const over = make('button', { className: 'go', textContent: 'Replace it', hidden: true });
    const store = async replace => {
      const id = name.value.trim().toLowerCase().replace(/\s+/g, '-');
      over.hidden = true;
      try {
        await save({ ...this.asked(), name: id, ...(replace ? { over: 1 } : {}) });
        this.preset = id;
        this.changed.clear();
        await this.send();
        this.build();
        this.say(`Saved. Make a picture of it with: tools/run.sh map profile=profiles/${id}.toml seed=${this.seed}`);
      } catch (e) {
        this.say(e.status === 409 ? `There is a preset called ${id} already.` : e.message);
        over.hidden = e.status !== 409;
      }
    };
    go.onclick = () => store(false);
    over.onclick = () => store(true);
    name.onkeydown = e => { if (e.key === 'Enter') store(false); };
    const reset = make('button', { className: 'plain', textContent: 'Reset', title: 'Put every setting back to the preset', onclick: () => { this.changed.clear(); this.fill(); this.send(); } });
    this.at.keep.replaceChildren(reset, name, go, over, this.said);
  }

  say(text) { this.said.textContent = text; }
}

/** Three figures are plenty for a slider. */
function tidy(v, min, max) {
  const unit = 10 ** Math.min(0, Math.floor(Math.log10(Math.abs(v) || 1)) - 2), big = 10 ** Math.max(0, Math.floor(Math.log10(Math.abs(v) || 1)) - 2);
  return Math.min(max, Math.max(min, +(Math.round(v / big / unit) * big * unit).toFixed(4)));
}

const plain = v => String(+v.toPrecision(6));
