import { BlockView, SIZES } from './block.js';
import { BlockPanel } from './block_panel.js';
import { FlyView } from './fly.js';
import { count, latest, make, slider } from './make.js';
import { MapView } from './map.js';
import { Marks } from './marks.js';
import { world, loadWorld, ask } from './net.js';
import { MapPanel } from './panel.js';
import { Settings } from './settings.js';
import { SideView } from './side.js';

const $ = id => document.getElementById(id);
const fly = new FlyView($('fly')), map = new MapView($('map')), block = new BlockView($('block'));
const views = { fly, map, block };
const marks = new Marks($('marks'), map, () => side.load());
const side = new SideView($('side'), marks, () => marks.place());
const legend = new MapPanel($('panel'), map, () => { stale = true; });
const settings = new Settings({ choice: $('choice'), groups: $('groups'), help: $('help'), keep: $('keep') }, anew);
const about = new BlockPanel($('panel'), $('title'), block);
window.vein = { ...views, world };
let view = 'fly', stale = true, pinned = null;

const NUMBERS = { fly: ['x', 'y', 'z', 'look', 'tilt', 'far', 'detail', 'sunLook', 'sunHeight', 'haze'], map: ['x', 'z', 'scale'], block: ['x', 'z', 'size', 'stretch', 'look', 'tilt', 'zoom'] };

function readAddress() {
  const q = new URLSearchParams(location.search);
  if (q.has('world')) world.id = q.get('world');
  view = q.get('view') in views ? q.get('view') : 'fly';
  const target = views[view];
  for (const name of NUMBERS[view]) if (q.has(name) && Number.isFinite(+q.get(name))) target[name] = +q.get(name);
  if (q.has('layer')) map.show(q.get('layer'));
  block.real = q.has('real');
  if (!SIZES.includes(block.size)) block.size = 2048;
  const wish = q.has('preset') ? { preset: q.get('preset'), seed: q.get('seed') ?? '1', set: q.get('set') ?? '' } : null;
  return { placed: q.has('x') && q.has('z'), wish };
}

function writeAddress() {
  const target = views[view], q = new URLSearchParams({ world: world.id, view });
  for (const name of NUMBERS[view]) q.set(name, +target[name].toFixed(name === 'scale' ? 4 : 1));
  if (view === 'map') q.set('layer', map.layer);
  if (view === 'block' && block.real) q.set('real', 1);
  for (const [k, v] of Object.entries(settings.asked())) if (v) q.set(k, v);
  history.replaceState(null, '', `?${q}`);
}

function show(next) {
  if (next === view) return;
  const { x, z } = views[view];
  Object.assign(views[next], { x, z });
  if (next === 'fly') fly.rest = 60;
  if (next === 'block') block.reset();
  open(next);
}

function open(next) {
  view = next;
  for (const id in views) $(id).hidden = view !== id;
  for (const id of ['marks', 'side', 'scale']) $(id).toggleAttribute('hidden', view !== 'map');
  $('title').hidden = view !== 'block';
  for (const b of document.querySelectorAll('nav button')) b.setAttribute('aria-pressed', b.dataset.view === view);
  map.stale = block.stale = stale = true;
  fly.keys.clear();
  if (view === 'map') { legend.build(); side.load(); } else if (view === 'block') about.build(); else flyPanel();
  $(view).focus();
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
  const go = view !== 'fly'
    ? make('button', { className: 'plain', textContent: 'Fly here', onclick: () => { Object.assign(views[view], { x, z }); show('fly'); } })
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
  if (view === 'block') { block.reset(); about.build(); }
  findSpawn();
  findEmpty();
  if (pinned) facts(pinned.x, pinned.z);
  stale = true;
}

function footer() {
  const feed = view === 'fly' ? fly.terrain.feed : views[view].feed;
  $('where').textContent = view !== 'fly'
    ? `x ${count(views[view].x)}  z ${count(views[view].z)}`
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
  views[view].draw(now - last);
  last = now;
  requestAnimationFrame(frame);
}

fly.onmove = () => { stale = true; };
block.onmove = () => { stale = true; about.follow(); };
map.onmove = () => { stale = true; marks.loosen(); side.load(); };
map.ondraw = () => marks.place();
map.onhover = read;
fly.onpick = map.onpick = block.onpick = facts;
$('fly').addEventListener('pointermove', () => { stale = true; });
$('panel').addEventListener('input', () => { stale = true; });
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
    for (const v of [map, block]) Object.assign(v, { x: start.x, z: start.z });
  }
  if (view === 'block') block.reset();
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
