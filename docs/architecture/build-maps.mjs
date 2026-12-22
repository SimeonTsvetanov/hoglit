/** Checks modules.mjs and regenerates the module tables in ../ARCHITECTURE.md and the data in mind-map.html. */
import { readFileSync, writeFileSync } from 'node:fs';
import { LAYERS, WAVES, EVENTS, MODULES } from './modules.mjs';

const here = (f) => new URL(f, import.meta.url);
const byId = new Map(MODULES.map((x) => [x.id, x]));
const rank = { core: 0, platform: 1, engine: 2, shell: 3, feature: 4 };
const errors = [];
const fail = (s) => errors.push(s);

if (byId.size !== MODULES.length) fail('duplicate module id');
for (const x of MODULES) {
  for (const n of x.needs) {
    const d = byId.get(n);
    if (!d) { fail(`${x.id} needs unknown ${n}`); continue; }
    if (x.layer === 'edge') { if (d.layer !== 'core') fail(`${x.id} (edge) may use only core, not ${n}`); }
    else if (d.layer === 'edge') fail(`${x.id} imports the server module ${n}`);
    else if (rank[d.layer] > rank[x.layer]) fail(`${x.id} points up to ${n}`);
    if (x.layer === 'feature' && d.layer === 'feature') fail(`${x.id} imports the feature ${n}`);
    if (d.wave > x.wave) fail(`${x.id} (wave ${x.wave}) needs ${n} (wave ${d.wave})`);
  }
  for (const e of [...x.emits, ...x.hears]) if (!EVENTS[e]) fail(`${x.id} uses unknown event ${e}`);
}
for (const e of Object.keys(EVENTS)) {
  if (!MODULES.some((x) => x.emits.includes(e))) fail(`nobody sends ${e}`);
  if (!MODULES.some((x) => x.hears.includes(e))) fail(`nobody hears ${e}`);
}
const used = new Set(MODULES.flatMap((x) => x.needs));
for (const x of MODULES) if (['core', 'platform'].includes(x.layer) && !used.has(x.id) && !['platform.analytics', 'platform.ads'].includes(x.id)) fail(`${x.id} is used by nobody`);
const seen = new Map();
const walk = (id, path) => {
  if (path.includes(id)) return fail(`cycle: ${[...path, id].join(' → ')}`);
  if (seen.has(id)) return;
  for (const n of byId.get(id)?.needs ?? []) walk(n, [...path, id]);
  seen.set(id, 1);
};
MODULES.forEach((x) => walk(x.id, []));
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }

const tierName = { none: '', free: 'Free', pro: 'Pro', mixed: 'Free + Pro' };
const cell = (s) => String(s).replaceAll('|', '\\|');
const list = (a) => a.map((s) => `\`${s}\``).join(', ') || '—';

const mind = ['```mermaid', 'mindmap', '  root((Reader app))',
  ...LAYERS.flatMap((l) => [`    ${l.name}`, ...MODULES.filter((x) => x.layer === l.id).map((x) => `      ${x.name}`)]), '```'].join('\n');
const tables = LAYERS.map((l) => {
  const rows = MODULES.filter((x) => x.layer === l.id);
  const f = l.id === 'feature';
  return [`### ${l.name} — \`${l.path}\``, '', l.rule, '',
    f ? '| Module | What it does | Tier | Appears in | Switched off | Wave |' : '| Module | What it does | Uses | Switched off | Wave |',
    f ? '|---|---|---|---|---|---|' : '|---|---|---|---|---|',
    ...rows.map((x) => f
      ? `| \`${x.name}\` | ${cell(x.what)} | ${tierName[x.tier]} | ${cell(x.slot)} | ${cell(x.off)} | ${x.wave} |`
      : `| \`${x.name}\` | ${cell(x.what)} | ${list(x.needs)} | ${cell(x.off)} | ${x.wave} |`)].join('\n');
}).join('\n\n');
const events = ['| Event | Meaning | Sent by | Heard by |', '|---|---|---|---|',
  ...Object.entries(EVENTS).map(([e, t]) => `| \`${e}\` | ${t} | ${list(MODULES.filter((x) => x.emits.includes(e)).map((x) => x.name))} | ${list(MODULES.filter((x) => x.hears.includes(e)).map((x) => x.name))} |`)].join('\n');
const waves = ['| Wave | Goal | New modules |', '|---|---|---|',
  ...WAVES.map((w) => `| **${w.n} · ${w.name}** | ${w.goal} | ${list(MODULES.filter((x) => x.wave === w.n).map((x) => x.id))} |`)].join('\n');

const put = (file, blocks) => {
  let s = readFileSync(here(file), 'utf8');
  for (const [name, body, a = `<!-- gen:${name} -->`, b = `<!-- /gen:${name} -->`] of blocks) {
    const i = s.indexOf(a), j = s.indexOf(b);
    if (i < 0 || j < i) { console.error(`${file}: markers for ${name} missing`); process.exit(1); }
    s = `${s.slice(0, i + a.length)}\n${body}\n${s.slice(j)}`;
  }
  if (process.argv.includes('--check')) { if (s !== readFileSync(here(file), 'utf8')) { console.error(`${file} is stale`); process.exit(1); } } else writeFileSync(here(file), s);
};
put('../ARCHITECTURE.md', [['mind', mind], ['tables', tables], ['events', events], ['waves', waves]]);
put('mind-map.html', [['data', `const DATA=${JSON.stringify({ LAYERS, WAVES, EVENTS, MODULES }).replaceAll('<', '\\u003c')};`, '/*gen:data*/', '/*gen-end:data*/']]);
console.log(`ok: ${MODULES.length} modules, ${MODULES.reduce((n, x) => n + x.needs.length, 0)} links, ${Object.keys(EVENTS).length} events, 0 cycles`);
