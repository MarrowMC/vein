import { FlyView } from './fly.js';
import { MapView } from './map.js';
import { world, loadWorld, ask } from './net.js';

const $ = id => document.getElementById(id);
const fly = new FlyView($('fly')), map = new MapView($('map'));
window.vein = { fly, map, world };
let view = 'fly', stale = true, pinned = null;

const count = n => Math.round(n).toLocaleString('en');
const make = (tag, set = {}, ...inside) => { const e = Object.assign(document.createElement(tag), set); e.append(...inside); return e; };
const hex = n => `#${n.toString(16).padStart(6, '0')}`;
const NUMBERS = { fly: ['x', 'y', 'z', 'look', 'tilt', 'far', 'detail', 'sunLook', 'sunHeight', 'haze'], map: ['x', 'z', 'scale'] };

function readAddress() {
  const q = new URLSearchParams(location.search);
  if (q.has('world')) world.id = q.get('world');
  view = q.get('view') === 'map' ? 'map' : 'fly';
  const target = view === 'map' ? map : fly;
  for (const name of NUMBERS[view]) if (q.has(name) && Number.isFinite(+q.get(name))) target[name] = +q.get(name);
  if (q.has('layer')) map.show(q.get('layer'));
  return q.has('x') && q.has('z');
}

function writeAddress() {
  const target = view === 'map' ? map : fly, q = new URLSearchParams({ world: world.id, view });
  for (const name of NUMBERS[view]) q.set(name, +target[name].toFixed(name === 'scale' ? 4 : 1));
  if (view === 'map') q.set('layer', map.layer);
  history.replaceState(null, '', `?${q}`);
}

function show(next) {
  if (next === 'map' && view === 'fly') { map.x = fly.x; map.z = fly.z; }
  if (next === 'fly' && view === 'map') { fly.x = map.x; fly.z = map.z; fly.rest = 60; }
  open(next);
}

function open(next) {
  view = next;
  $('fly').hidden = view !== 'fly';
  $('map').hidden = view !== 'map';
  for (const b of document.querySelectorAll('nav button')) b.setAttribute('aria-pressed', b.dataset.view === view);
  map.stale = stale = true;
  fly.keys.clear();
  panel();
  $(view).focus();
}

function slider(title, min, max, step, get, set, say = count) {
  const out = make('output', { value: say(get()) });
  const input = make('input', { type: 'range', min, max, step, value: get() });
  input.oninput = () => { set(+input.value); out.value = say(get()); stale = true; };
  return make('label', {}, title, out, input);
}

function panel() {
  const km = n => `${count(n / 1000)} km`;
  if (view === 'fly') {
    $('panel').replaceChildren(
      slider('How far you see', 13, 18, 0.25, () => Math.log2(fly.far), v => { fly.far = Math.round(2 ** v); }, v => km(2 ** v)),
      slider('Detail', 150, 560, 10, () => fly.detail, v => { fly.detail = v; }),
      slider('Sun height', 3, 88, 1, () => fly.sunHeight, v => { fly.sunHeight = v; }, v => `${v}°`),
      slider('Sun direction', 0, 359, 1, () => Math.round(fly.sunLook), v => { fly.sunLook = v; }, v => `${v}°`),
      slider('Haze', 0, 3, 0.05, () => fly.haze, v => { fly.haze = v; }, v => v.toFixed(2)),
      make('p', { className: 'keys' }, 'W A S D to fly, Space up, Shift down, R for five times the speed, wheel to set the speed. Drag to look round, double-click to look with the mouse alone. Right-click for facts.'));
    return;
  }
  const list = make('div', { className: 'layers' });
  for (const l of world.about.layers) {
    const b = make('button', { textContent: l.title, onclick: () => { map.show(l.name); stale = true; panel(); } });
    b.setAttribute('aria-pressed', l.name === map.layer);
    list.append(b);
  }
  const l = world.about.layers.find(l => l.name === map.layer), legend = make('div', { id: 'legend' });
  if (l?.stops.length) {
    const bar = make('div');
    bar.style.background = `linear-gradient(90deg, ${l.stops.map(hex).join()})`;
    legend.append(bar, make('p', {}, make('span', {}, count(l.lo)), make('span', {}, l.unit), make('span', {}, count(l.hi))));
  }
  $('panel').replaceChildren(make('h2', {}, 'Show'), list, legend);
}

async function facts(x, z) {
  pinned = { x, z };
  const card = $('facts'), title = make('h2', {}, `x ${count(x)}, z ${count(z)}`);
  card.hidden = false;
  card.replaceChildren(title, 'Looking it up…');
  let list;
  try {
    list = JSON.parse(new TextDecoder().decode(await ask('/facts', { x, z })));
  } catch (e) {
    list = [{ name: 'Failed', value: e.message }];
  }
  if (pinned?.x !== x || pinned.z !== z) return;
  const rows = make('dl');
  for (const f of list) rows.append(make('dt', {}, f.name), make('dd', {}, f.value));
  const go = view === 'map'
    ? make('button', { textContent: 'Fly here', onclick: () => { map.x = x; map.z = z; show('fly'); } })
    : make('button', { textContent: 'Show on the map', onclick: () => { map.mark = { x, z }; show('map'); map.x = x; map.z = z; } });
  card.replaceChildren(title, rows, go, make('button', { textContent: 'Close', onclick: () => { card.hidden = true; pinned = null; map.mark = null; map.stale = true; } }));
}

function footer() {
  const feed = view === 'map' ? map.feed : fly.terrain.feed;
  $('where').textContent = view === 'map'
    ? `x ${count(map.x)}  z ${count(map.z)}`
    : `x ${count(fly.x)}  y ${count(fly.y)}  z ${count(fly.z)}  ·  ${count(fly.up ?? 0)} above ground`;
  $('status').textContent = feed.failed || (feed.busy ? 'Working out land…' : view === 'fly' ? `${count(fly.rate())} frames a second` : '');
  $('scale').hidden = view !== 'map';
  if (view !== 'map') return;
  const most = map.scale * 180, ten = 10 ** Math.floor(Math.log10(most)), wide = [5, 2, 1].map(n => n * ten).find(n => n <= most);
  const bar = make('i');
  bar.style.width = `${wide / map.scale}px`;
  $('scale').replaceChildren(wide >= 1000 ? `${count(wide / 1000)} km` : `${wide} blocks`, bar);
}

/** Takes up a world again when the server has started anew or its settings have changed. */
async function watch() {
  try {
    const turn = world.turn;
    await loadWorld();
    if (world.turn !== turn) { fly.terrain.reset(true); map.reset(); panel(); }
  } catch { /* the server is on its way back */ }
  setTimeout(watch, 1500);
}

let last = performance.now();
function frame(now) {
  if (view === 'map') map.draw(); else fly.draw(now - last);
  last = now;
  requestAnimationFrame(frame);
}

fly.onmove = map.onmove = () => { stale = true; };
fly.onpick = map.onpick = facts;
$('fly').addEventListener('pointermove', () => { stale = true; });
for (const b of document.querySelectorAll('nav button')) b.onclick = () => show(b.dataset.view);

const placed = readAddress();
try {
  await loadWorld();
  const { start } = world.about;
  if (!placed) {
    Object.assign(fly, { x: start.x + 0.5, z: start.z + 0.5, look: start.look, tilt: start.tilt, sunLook: (start.look + 128) % 360, rest: 12 });
    Object.assign(map, { x: start.x, z: start.z });
  }
  $('world').textContent = `${world.id}, seed ${world.about.seed}`;
  open(view);
  requestAnimationFrame(frame);
  setInterval(footer, 200);
  setInterval(() => { if (stale) { stale = false; writeAddress(); } }, 400);
  setTimeout(watch, 1500);
} catch (e) {
  $('status').textContent = e.message;
}
