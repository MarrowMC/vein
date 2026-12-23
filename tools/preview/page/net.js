/** What the page asks the server for, a few batches at a time and always the most wanted tiles first. */
const BATCHES = 5;

export const world = { id: 'first', turn: 0, about: null };

export async function loadWorld() {
  const answer = await fetch(`/world?world=${encodeURIComponent(world.id)}`);
  if (!answer.ok) throw new Error(await answer.text());
  world.about = await answer.json();
  world.turn = world.about.turn;
}

export async function ask(path, query, signal) {
  const all = new URLSearchParams({ world: world.id, turn: world.turn, ...query });
  const answer = await fetch(`${path}?${all}`, { signal });
  if (!answer.ok) throw new Error(await answer.text());
  return answer.arrayBuffer();
}

/** `next(count)` gives the tiles wanted most, all of one step; `got(tile, bytes)` takes each one. */
export class Feed {
  constructor(path, size, next, got) {
    Object.assign(this, { path, size, next, got, busy: 0, failed: '' });
    this.stop = new AbortController();
  }

  /** Drops everything on its way, such as when the world changes. */
  reset() {
    this.stop.abort();
    this.stop = new AbortController();
    this.busy = 0;
  }

  pump(query = {}) {
    while (this.busy < BATCHES) {
      const tiles = this.next(8);
      if (!tiles.length) return;
      this.send(tiles, query);
    }
  }

  async send(tiles, query) {
    const stop = this.stop;
    this.busy++;
    for (const t of tiles) t.asked = true;
    try {
      const at = tiles.map(t => `${t.step}.${t.x}.${t.z}`).join();
      const bytes = await ask(this.path, { ...query, at }, stop.signal);
      if (stop.signal.aborted) return;
      this.failed = '';
      tiles.forEach((t, i) => this.got(t, bytes, i * this.size));
    } catch (e) {
      if (stop.signal.aborted) return;
      this.failed = e.message;
      setTimeout(() => { for (const t of tiles) t.asked = false; }, 1000);
    } finally {
      if (this.stop === stop) this.busy--;
    }
  }
}
