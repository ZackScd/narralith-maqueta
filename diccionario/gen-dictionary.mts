// Genera la parte «Diccionario de datos» del brief de relaciones a partir del catálogo real y del mapa de decisiones.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { NEW_RELS, NEW_VALUES, REL, RELABEL, WHAT, type Rel } from './design-map.mts';

const root = process.argv[2];
const out = process.argv[3];
const d = await import(pathToFileURL(`${root}/src/core/catalog/data.ts`).href);
const es = JSON.parse(readFileSync(`${root}/src/i18n/es/catalog.json`, 'utf8'));
const { CATALOG_FAMILIES, CATALOG_FIELDS, CATALOG_BLOCKS, CATALOG_TYPES } = d;

const KIND: Record<string, string> = {
  shortText: 'texto',
  longText: 'largo',
  date: 'fecha',
  location: 'ubicación',
  relation: 'relación',
  choice: 'lista',
  keyValue: 'clave–valor',
  table: 'tabla',
  image: 'imagen',
};
const NEW_TARGETS: Record<string, string[]> = {
  religions: ['religion'],
  cultures: ['society'],
  occupation: ['economy'],
  members: ['characters'],
};
const EXTRA_TARGETS: Record<string, string[]> = { followers: ['characters'] };

const famName = (id: string): string => es.families[id] ?? id;
const typeName = (id: string): string => es.types[id]?.name ?? id;
const blockName = (id: string): string => es.blocks[id]?.name ?? es.blocks[id] ?? id;
const fieldName = (id: string): string => RELABEL[id] ?? es.fields[id]?.name ?? es.fields[id] ?? id;
const isRel = (id: string): boolean => ['relation', 'location'].includes(CATALOG_FIELDS[id]?.kind);
const rel = (field: string, fam: string): Rel => REL[`${field}@${fam}`] ?? REL[field] ?? {};
const targetsOf = (field: string): string[] => {
  const f = CATALOG_FIELDS[field];
  const base: string[] = f.kind === 'location' ? ['locations'] : (f.targets ?? []);
  return [...base, ...(EXTRA_TARGETS[field] ?? [])];
};

function fieldWithKind(id: string): string {
  const f = CATALOG_FIELDS[id];
  let kind = KIND[f.kind];
  if (f.multiple) kind += ', varios';
  if (f.options) {
    const opts = es.options[id] ?? {};
    kind += `: ${f.options.map((o: string) => opts[o] ?? o).join(' · ')}`;
  }
  return f.kind === 'shortText' && !f.multiple ? fieldName(id) : `${fieldName(id)} (${kind})`;
}

// Dónde aparece cada campo de relación dentro de cada categoría (nace con / bloques).
const native = new Map<string, Map<string, string[]>>();
function note(fam: string, field: string, where: string): void {
  if (!isRel(field)) return;
  if (!native.has(fam)) native.set(fam, new Map());
  const m = native.get(fam)!;
  if (!m.has(field)) m.set(field, []);
  if (!m.get(field)!.includes(where)) m.get(field)!.push(where);
}
for (const fam of CATALOG_FAMILIES) {
  fam.bornWith.forEach((f: string) => note(fam.id, f, `nace:${typeName(fam.baseType)}`));
  (fam.blocks ?? []).forEach((b: string) =>
    CATALOG_BLOCKS[b].fields.forEach((f: string) => note(fam.id, f, `b:${blockName(b)}`)),
  );
  const walk = (groups: any[]): void => {
    for (const g of groups) {
      for (const t of g.types) {
        (CATALOG_TYPES[t]?.bornWith ?? g.bornWith ?? []).forEach((f: string) => note(fam.id, f, `nace:${typeName(t)}`));
        (CATALOG_TYPES[t]?.blocks ?? g.blocks ?? []).forEach((b: string) =>
          CATALOG_BLOCKS[b].fields.forEach((f: string) => note(fam.id, f, `b:${blockName(b)}`)),
        );
      }
      if (g.children) walk(g.children);
    }
  };
  walk(fam.tree);
}
for (const [b, blk] of Object.entries(CATALOG_BLOCKS) as [string, any][]) {
  blk.fields.forEach((f: string) => note(blk.family, f, `b:${blockName(b)}`));
}

function whereText(list: string[]): string {
  const born = list.filter((w) => w.startsWith('nace:')).map((w) => w.slice(5));
  const blocks = list.filter((w) => w.startsWith('b:')).map((w) => w.slice(2));
  const parts: string[] = [];
  if (born.length > 0) {
    const shown = born.length > 3 ? `${born.slice(0, 3).join(', ')} y ${born.length - 3} más` : born.join(', ');
    parts.push(`nace con: ${shown}`);
  }
  if (blocks.length > 0) parts.push(`bloque ${blocks.join(', ')}`);
  return parts.join(' · ');
}

function cardText(field: string, r: Rel): string {
  const many = Boolean(CATALOG_FIELDS[field]?.multiple) || Boolean(r.many);
  if (r.sym) return many ? 'N:M ↔' : '1:1 ↔';
  if (r.tree) return many ? 'N:M · jerarquía' : 'N:1 · jerarquía';
  return many ? 'N:M' : 'N:1';
}

function otherSide(r: Rel): string {
  if (r.sym) return '↔ la misma fila';
  if (r.pair !== undefined) return `⇄ ${labelIds(r.pair)}${r.inv !== undefined ? ` · si no, ← ${r.inv}` : ''}`;
  return r.inv !== undefined ? `← ${r.inv}` : '—';
}

const cell = (text: string): string => text.replace(/\|/g, '\\|');
function labelIds(text: string): string {
  return text.replace(/[a-z][a-z-]*[a-z]/g, (token) =>
    CATALOG_FIELDS[token] !== undefined ? `«${fieldName(token)}»` : token,
  );
}

function plantillas(fam: any): string[] {
  const lines: string[] = [];
  const delta = (g: any, t?: string): string => {
    const own = t === undefined ? g : { ...g, ...(CATALOG_TYPES[t] ?? {}) };
    const parts: string[] = [];
    if (own.bornWith !== undefined) {
      parts.push(own.bornWith.length === 0 ? 'nace solo con lo del tipo base' : `nace además con ${own.bornWith.map(fieldName).join(', ')}`);
    }
    if (own.without !== undefined && own.without.length > 0) parts.push(`sin ${own.without.map(fieldName).join(', ')}`);
    if (own.blocks !== undefined) parts.push(`bloques: ${own.blocks.map(blockName).join(', ')}`);
    if (own.initial !== undefined) {
      parts.push(
        Object.entries(own.initial)
          .map(([k, v]) => `${fieldName(k)} = ${es.options[k]?.[v as string] ?? v}`)
          .join(', '),
      );
    }
    return parts.join('; ');
  };
  const walk = (groups: any[], depth: number): void => {
    for (const g of groups) {
      const names = g.types.map(typeName).join(' · ');
      const common = delta(g);
      const own = g.types.map((t: string) => CATALOG_TYPES[t]);
      const sameInitial =
        own.every((o: any) => o !== undefined && Object.keys(o).length === 1 && o.initial !== undefined) &&
        own.every((o: any, i: number) => {
          const entries = Object.entries(o.initial);
          return entries.length === 1 && entries[0][1] === g.types[i] && entries[0][0] === Object.keys(own[0].initial)[0];
        });
      if (sameInitial) {
        const key = Object.keys(own[0].initial)[0];
        lines.push(`${'  '.repeat(depth)}- **${names}** — cada uno nace con ${fieldName(key)} = su nombre`);
        if (g.children) walk(g.children, depth + 1);
        continue;
      }
      const byDelta = new Map<string, string[]>();
      for (const t of g.types.filter((x: string) => CATALOG_TYPES[x] !== undefined)) {
        const key = delta({}, t);
        if (!byDelta.has(key)) byDelta.set(key, []);
        byDelta.get(key)!.push(typeName(t));
      }
      const special = [...byDelta].map(([text, types]) => `*${types.join(', ')}*: ${text}`);
      const tail = [common, ...special].filter((s) => s !== '').join(' — ');
      lines.push(`${'  '.repeat(depth)}- **${names}**${tail === '' ? '' : ` — ${tail}`}`);
      if (g.children) walk(g.children, depth + 1);
    }
  };
  walk(fam.tree, 0);
  return lines;
}

const md: string[] = [];
let n = 0;
for (const fam of CATALOG_FAMILIES) {
  n += 1;
  const id = fam.id;
  md.push(`### D.${n} ${famName(id)} — tabla \`${id}\`${fam.system ? ' (de sistema)' : ''}`, '');
  md.push(`- **Qué guarda:** ${WHAT[id] ?? ''}`);
  md.push(
    `- **Registro:** un \`.md\` dentro de \`Worldbuilding/${famName(id)}/\` (o de sus subcategorías). **Clave:** su nombre de archivo.`,
  );
  md.push(
    `- **Plantilla del tipo base (${typeName(fam.baseType)}):** nace con ${fam.bornWith.length === 0 ? '— (la crea la app)' : fam.bornWith.map(fieldWithKind).join(', ')}.`,
  );
  if (fam.blocks) md.push(`- **Bloques del tipo base:** ${fam.blocks.map(blockName).join(', ')}.`);
  md.push('');
  md.push('**Plantillas por tipo** (lo que no se dice se hereda de arriba):', '');
  md.push(...plantillas(fam), '');

  const outRows: string[] = [];
  for (const [field, where] of native.get(id) ?? new Map()) {
    const r = rel(field, id);
    const targets = targetsOf(field);
    const to = targets.length === 0 ? 'cualquier categoría' : targets.map(famName).join(', ');
    const narrowed = r.to !== undefined ? `${to} → *${r.to}*` : to;
    const label = `${fieldName(field)} \`${field}\``;
    outRows.push(
      `| ${cell(label)} | ${cell(whereText(where))} | ${cell(narrowed)} | ${cardText(field, r)} | ${cell(otherSide(r))} | ${cell(r.data ?? '')} | ${cell(r.note ?? '')} |`,
    );
  }
  for (const x of NEW_RELS[id] ?? []) {
    outRows.push(
      `| ${cell(`${x.label} \`${x.field}\``)} | ${cell(`bloque ${x.where}`)} | ${cell(x.to)} | ${x.card} | ${cell(x.inv.startsWith('⇄') ? x.inv : `← ${x.inv}`)} | ${cell(x.data ?? '')} | ${cell(x.note)} |`,
    );
  }
  if (outRows.length > 0) {
    md.push('**Vínculos que salen** (claves foráneas: se escriben en esta ficha):', '');
    md.push('| Campo | Dónde está | Apunta a | Card. | En la ficha apuntada | Datos del vínculo | Cambio |');
    md.push('|---|---|---|---|---|---|---|');
    md.push(...outRows, '');
  }

  // Lo que llega: campos de cualquier categoría que apuntan aquí.
  const inRows: string[] = [];
  for (const src of CATALOG_FAMILIES) {
    const fields = [...(native.get(src.id) ?? new Map()).keys()];
    for (const field of fields) {
      if (!targetsOf(field).includes(id)) continue;
      const r = rel(field, src.id);
      if (src.id === id && (r.sym || r.pair !== undefined)) continue;
      let shown: string;
      if (r.sym) shown = `${fieldName(field)} (↔ misma fila)`;
      else if (r.pair !== undefined) shown = `⇄ ${labelIds(r.pair)}${r.inv !== undefined ? ` · si no, ${r.inv}` : ''}`;
      else shown = r.inv ?? '—';
      inRows.push(`| ${cell(shown)} | ${cell(`${famName(src.id)} · ${fieldName(field)}`)} |`);
    }
    for (const x of NEW_RELS[src.id] ?? []) {
      if (!(NEW_TARGETS[x.field] ?? []).includes(id)) continue;
      inRows.push(`| ${cell(x.inv)} 🆕 | ${cell(`${famName(src.id)} · ${x.label}`)} |`);
    }
  }
  if (inRows.length > 0) {
    md.push('**Vínculos que llegan** (se calculan del índice; no se escriben en esta ficha):', '');
    md.push('| En esta ficha se ve | Lo escribe |');
    md.push('|---|---|');
    md.push(...inRows, '');
  }

  // Campos de valor: los bloques de la categoría y lo que nace sin bloque.
  const owned = (Object.entries(CATALOG_BLOCKS) as [string, any][]).filter(([, b]) => b.family === id);
  const inBlocks = new Set(owned.flatMap(([, b]) => b.fields as string[]));
  const loose = fam.bornWith.filter((f: string) => !inBlocks.has(f));
  if (owned.length > 0 || loose.length > 0) {
    md.push('**Campos por bloque** (los vínculos van con →; el resto son datos de la ficha):', '');
    if (loose.length > 0) md.push(`- *Sin bloque (nace con)*: ${loose.map((f: string) => (isRel(f) ? `→ ${fieldName(f)}` : fieldWithKind(f))).join(' · ')}`);
    for (const [bid, b] of owned) {
      const list = (b.fields as string[]).map((f) => (isRel(f) ? `→ ${fieldName(f)}` : fieldWithKind(f)));
      md.push(`- **${blockName(bid)}** \`${bid}\`: ${list.join(' · ')}`);
    }
    for (const v of NEW_VALUES[id] ?? []) md.push(`- ${v}`);
    md.push('');
  }
}

writeFileSync(out, md.join('\n'), 'utf8');
console.log(`ok ${md.length} líneas`);
