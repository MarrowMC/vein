import { FlyView } from './fly.js';
import { count, latest, make } from './make.js';
import { MapView } from './map.js';
import { Marks } from './marks.js';
import { world, loadWorld, ask } from './net.js';
import { MapPanel } from './panel.js';
import { Settings } from './settings.js';
import { SideView } from './side.js';

const $ = id => document.getElementById(id);
const fly = new FlyView($('fly')), map = new MapView($('map'));
const marks = new Marks($('marks'), map, () => side.load());
const side = new SideView($('side'), marks, () => marks.place());
const legend = new MapPanel($('panel'), map, () => { stale = true; });
const settings = new Settings({ choice: $('choice'), groups: $('groups'), help: $('help'), keep: $('keep') }, anew);
window.vein = { fly, map, world };
let view = 'fly', stale = true, pinned = null;

const NUMBERS = { fly: ['x', 'y', 'z', 'look', 'tilt', 'far', 'detail', 'sunLook', 'sunHeight', 'haze'], map: ['x', 'z', 'scale'] };

function readAddress() {
  const q = new URLSearchParams(location.search);
  if (q.has('world')) world.id = q.get('world');
  view = q.get('view') === 'map' ? 'map' : 'fly';
  const target = view === 'map' ? map : fly;
  for (const name of NUMBERS[view]) if (q.has(name) && Number.isFinite(+q.get(name))) target[name] = +q.get(name);
  if (q.has('layer')) map.show(q.get('layer'));
  const wish = q.has('preset') ? { preset: q.get('preset'), seed: q.get('seed') ?? '1', set: q.get('set') ?? '' } : null;
  return { placed: q.has('x') && q.has('z'), wish };
}

function writeAddress() {
  const target = view === 'map' ? map : fly, q = new URLSearchParams({ world: world.id, view });
  for (const name of NUMBERS[view]) q.set(name, +target[name].toFixed(name === 'scale' ? 4 : 1));
  if (view === 'map') q.set('layer', map.layer);
  for (const [k, v] of Object.entries(settings.asked())) if (v) q.set(k, v);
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
  for (const id of ['map', 'marks', 'side', 'scale']) $(id).toggleAttribute('hidden', view !== 'map');
  for (const b of document.querySelectorAll('nav button')) b.setAttribute('aria-pressed', b.dataset.view === view);
  map.stale = stale = true;
  fly.keys.clear();
  if (view === 'map') { legend.build(); side.load(); } else flyPanel();
  $(view).focus();
}

function slider(title, min, max, step, get, set, say = count) {
  const out = make('output', { value: say(get()) });
  const input = make('input', { type: 'range', min, max, step, value: get() });
  input.oninput = () => { set(+input.value); out.value = say(get()); stale = true; };
  return make('label', {}, title, out, input);
}

function flyPanel() {
  const km = n => `${count(n / 1000)} km`;
  $('panel').replaceChildren(
    slider('How far you see', 13, 18, 0.25, () => Math.log2(fly.far), v => { fly.far = Math.round(2 ** v); }, v => km(2 ** v)),
    slider('Detail', 150, 560, 10, () => fly.detail, v => { fly.detail = v; }),
    slider('Sun height', 3, 88, 1, () => fly.sunHeight, v => { fly.sunHeight = v; }, v => `${v}°`),
    slider('Sun direction', 0, 359, 1, () => Math.round(fly.sunLook), v => { fly.sunLook = v; }, v => `${v}°`),
    slider('Haze', 0, 3, 0.05, () => fly.haze, v => { fly.haze = v; }, v => v.toFixed(2)),
    make('p', { className: 'keys' }, 'W A S D to fly, Space up, Shift down, R for five times the speed, wheel to set the speed. Drag to look round, double-click to look with the mouse alone. Right-click for facts.'));
}

const json = async (path, query) => JSON.parse(new TextDecoder().decode(await ask(path, query)));

async function facts(x, z) {
  pinned = { x, z };
  const card = $('facts'), title = make('h2', {}, `x ${count(x)}, z ${count(z)}`);
  card.hidden = false;
  card.replaceChildren(title, 'Looking it up…');
  let list;
  try {
    list = await json('/facts', { x, z });
  } catch (e) {
    list = [{ name: 'Failed', value: e.message }];
  }
  if (pinned?.x !== x || pinned.z !== z) return;
  const rows = make('dl');
  for (const f of list) if (!legend.empty.includes(f.view)) rows.append(make('dt', {}, f.name), make('dd', {}, f.value));
  const go = view === 'map'
    ? make('button', { className: 'plain', textContent: 'Fly here', onclick: () => { map.x = x; map.z = z; show('fly'); } })
    : make('button', { className: 'plain', textContent: 'Show on the map', onclick: () => { map.mark = { x, z }; show('map'); map.x = x; map.z = z; } });
  card.replaceChildren(title, rows, go, make('button', { textContent: 'Close', onclick: unpin }));
}

function unpin() {
  $('facts').hidden = true;
  pinned = map.mark = null;
  map.stale = true;
}

/** Reads the map under the pointer. */
const read = latest(async at => {
  if (!at) { legend.show(null); return; }
  try { legend.show(await json('/value', { layer: map.layer, ...at, step: map.step() })); } catch { /* the next move asks again */ }
});

const findSpawn = latest(async () => {
  try { marks.spawn = await json('/spawn', {}); } catch { marks.spawn = null; }
  map.stale = true;
});

const findEmpty = latest(async () => {
  try { legend.empty = await json('/unfilled', {}); } catch { return; }
  if (view === 'map') legend.build();
});

/** Everything on the page belongs to an older world now. */
function anew() {
  fly.terrain.reset(true);
  map.reset();
  if (view === 'map') { legend.build(); side.load(); }
  findSpawn();
  findEmpty();
  if (pinned) facts(pinned.x, pinned.z);
  stale = true;
}

function footer() {
  const feed = view === 'map' ? map.feed : fly.terrain.feed;
  $('where').textContent = view === 'map'
    ? `x ${count(map.x)}  z ${count(map.z)}`
    : `x ${count(fly.x)}  y ${count(fly.y)}  z ${count(fly.z)}  ·  ${count(fly.up ?? 0)} above ground`;
  $('status').textContent = feed.failed || (feed.busy ? 'Working out land…' : view === 'fly' ? `${count(fly.rate())} frames a second` : '');
  if (view !== 'map') return;
  const most = map.scale * 180, ten = 10 ** Math.floor(Math.log10(most)), wide = [5, 2, 1].map(n => n * ten).find(n => n <= most);
  const bar = make('i');
  bar.style.width = `${wide / map.scale}px`;
  $('scale').replaceChildren(wide >= 1000 ? `${count(wide / 1000)} km` : `${wide} blocks`, bar);
}

/** Notices a world that another page changed, and gives a server that has started anew this page's settings again. */
async function watch() {
  try {
    const { turn, about: { born } } = world;
    const about = await loadWorld();
    if (about.turn > turn && world.turn === turn) {
      world.about = about;
      world.turn = about.turn;
      if (about.born !== born) await settings.send();
      else { settings.adopt(); anew(); }
    }
  } catch { /* the server is on its way back */ }
  setTimeout(watch, 1500);
}

let last = performance.now();
function frame(now) {
  if (view === 'map') map.draw(); else fly.draw(now - last);
  last = now;
  requestAnimationFrame(frame);
}

fly.onmove = () => { stale = true; };
map.onmove = () => { stale = true; marks.loosen(); side.load(); };
map.ondraw = () => marks.place();
map.onhover = read;
fly.onpick = map.onpick = facts;
$('fly').addEventListener('pointermove', () => { stale = true; });
for (const b of document.querySelectorAll('nav button')) b.onclick = () => show(b.dataset.view);
addEventListener('resize', () => { map.stale = true; if (view === 'map') side.load(); });

const { placed, wish } = readAddress();
try {
  const about = world.about = await loadWorld();
  world.turn = about.turn;
  settings.adopt();
  if (wish) await settings.wish(wish);
  const { start } = about;
  if (!placed) {
    Object.assign(fly, { x: start.x + 0.5, z: start.z + 0.5, look: start.look, tilt: start.tilt, sunLook: (start.look + 128) % 360, rest: 12 });
    Object.assign(map, { x: start.x, z: start.z });
  }
  open(view);
  findSpawn();
  findEmpty();
  requestAnimationFrame(frame);
  setInterval(footer, 200);
  setInterval(() => { if (stale) { stale = false; writeAddress(); } }, 400);
  setTimeout(watch, 1500);
} catch (e) {
  $('status').textContent = e.message;
}
