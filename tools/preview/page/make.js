/** Small helpers that build and describe things on the page. */
export const make = (tag, set = {}, ...inside) => { const e = Object.assign(document.createElement(tag), set); e.append(...inside); return e; };
export const count = n => Math.round(n).toLocaleString('en');
export const hex = n => `#${n.toString(16).padStart(6, '0')}`;

/** A labelled slider that says its value. */
export function slider(title, min, max, step, get, set, say = count) {
  const out = make('output', { value: say(get()) });
  const input = make('input', { type: 'range', min, max, step, value: get() });
  input.oninput = () => { set(+input.value); out.value = say(get()); };
  return make('label', {}, title, out, input);
}

/** Runs `work` for the newest call only: one at a time, and never for calls that a later one has overtaken. */
export function latest(work) {
  let busy = false, next = null;
  return async function run(...args) {
    if (busy) { next = args; return; }
    busy = true;
    try { await work(...args); } finally { busy = false; }
    if (next) { const again = next; next = null; run(...again); }
  };
}
