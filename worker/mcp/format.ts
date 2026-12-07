/** Text formatting for MCP tool results. Everything here formats an already-gated view. */
import { type GArc, type GatedShow, type GCharacter, type GFact, type GHouses } from '../../shared/spoilers.ts';
import { units, type Units } from '../../shared/units.ts';

export const text = (t: string) => ({ content: [{ type: 'text' as const, text: t }] });
export const fail = (t: string) => ({ content: [{ type: 'text' as const, text: t }], isError: true });

/** The first line of every result: what the result covers. */
export const boundary = (v: GatedShow) => {
  const p = v.position;
  const fmt = units(v.meta).code;
  const watched = p.through === 'S0E0' ? 'nothing yet' : `through ${fmt(p.through)}`;
  // Stated as data, not as commands (directory review rules); the behavioural rules live in the server instructions.
  const coverage = p.through === 'S0E0' ? 'premise only'
    : p.through === 'S1E1' ? fmt('S1E1') : `${fmt('S1E1')} – ${fmt(p.through)}`;
  return `[SPOILER BOUNDARY — ${v.meta.title}. User has watched ${watched}; up next: ${p.nextUpLabel}. This result covers ${coverage}. The user has not seen anything later; later events, names and identities are deliberately excluded.]`;
};

export const factLine = (f: GFact, fmt: Units['code'] = units().code) => `- ${f.superseded ? `~~${f.text}~~ (${f.supersededNote ?? 'later shown to be untrue'})` : f.text}${f.via ? ` (as ${f.via})` : ''} [${fmt(f.at)}]`;

export function characterCard(c: GCharacter, full: boolean, arc?: GArc, u: Units = units()) {
  const fmt = u.code;
  const lines = [`## ${c.name}${c.aka.length ? ` (also: ${c.aka.join(', ')})` : ''}`, `${c.role}${c.status ? ` — status: ${c.status}` : ''}`, `Group: ${c.group}${c.actor ? ` · Played by ${c.actor.name}` : ''}`];
  if (c.image?.url) lines.push(`Image: ${c.image.url}`);
  if (!full) return lines.join('\n');
  if (arc) {
    if (arc.now) lines.push('', `### Where ${c.name} stands right now (as of ${fmt(arc.nowAt!)})`, arc.now);
    if (arc.drives) lines.push('', `Driven by: ${arc.drives}`);
    if (arc.tensions) lines.push(`Inner conflict: ${arc.tensions}`);
    if (arc.chapters.length) {
      lines.push('', `### Arc${arc.logline ? ` — ${arc.logline}` : ''}`);
      for (const ch of arc.chapters) {
        lines.push(`**${ch.title}** (${fmt(ch.firstAt)}–${fmt(ch.lastAt)}): ${ch.summary}`);
        for (const b of ch.beats.filter((x) => (x.importance ?? 1) >= 3)) lines.push(`- [${fmt(b.at)}${b.facet ? ` · ${b.facet}` : ''}] ${b.superseded ? `(${b.supersededNote ?? 'later reframed'}) ` : ''}${b.text}`);
      }
    }
  }
  const facets = [...new Set(c.facts.map((f) => f.facet ?? ''))];
  for (const facet of facets) {
    lines.push('', facet ? `### ${facet}` : '### What we know');
    lines.push(...c.facts.filter((f) => (f.facet ?? '') === facet).map((f) => factLine(f, fmt)));
  }
  if (c.relationships.length) lines.push('', '### Relationships', ...c.relationships.map((r) => `- ${r.name}: ${r.label}`));
  return lines.join('\n');
}

const RELATION: Record<string, string> = { war: 'at war with', feud: 'in a feud with', alliance: 'allied with', 'secret-alliance': 'secretly allied with', rule: 'rules', serves: 'serves', rivalry: 'rivals of' };
const FAMILY: Record<string, string> = { parent: 'parent of', partner: 'partner of', married: 'married to', betrothed: 'betrothed to', sibling: 'sibling of', uncle: 'uncle of' };

/** The houses, their members and history, who stands where, and the family ties, as visible. */
export function housesText(v: GatedShow, h: GHouses, u: Units = units()) {
  const fmt = u.code;
  const name = (id: string) => h.houses.find((x) => x.id === id)?.name ?? h.kin.find((x) => x.id === id)?.name ?? v.characters.find((x) => x.id === id)?.name ?? id;
  const ended = (x: { former?: true; until?: string }) => (x.former && x.until ? ` (no longer: until ${fmt(x.until)})` : '');
  const out: string[] = [];
  for (const x of h.houses) {
    out.push(`## ${x.name} (${x.kind})${x.epithet ? ` — ${x.epithet}` : ''}`);
    const facts = [x.seat && `Seat: ${x.seat}`, x.leader && `Led by: ${name(x.leader)}`, x.emblem && `Emblem: ${x.emblem}`].filter(Boolean);
    if (facts.length) out.push(facts.join(' · '));
    if (x.summary) out.push(x.summary);
    if (x.members.length) out.push('Members:', ...x.members.map((m) => `- ${name(m.character)} — ${m.role}${m.secret ? ' (secretly)' : ''}${m.former ? ` (former, until ${fmt(m.until!)})` : ''}`));
    if (x.history.length) out.push('History:', ...x.history.map((e) => `- ${e.when ? `${e.when}: ` : ''}${e.text} [${fmt(e.at)}]`));
    out.push('');
  }
  if (h.relations.length) out.push('# Who stands where', ...h.relations.map((r) => `- ${name(r.a)} ${RELATION[r.kind] ?? r.kind} ${name(r.b)}: ${r.label}${ended(r)} [${fmt(r.at)}]`), '');
  if (h.family.length) out.push('# Family ties', ...h.family.map((l) => `- ${name(l.from)} ${FAMILY[l.kind] ?? l.kind} ${name(l.to)}${l.label ? ` (${l.label})` : ''}${l.reveal ? ' — a revealed tie' : ''}${ended(l)} [${fmt(l.at)}]`));
  return out.join('\n').trim();
}

/** One line for catch_me_up: the houses so far and who is at war. */
export function housesLine(h: GHouses) {
  const name = (id: string) => h.houses.find((x) => x.id === id)?.name ?? id;
  const wars = h.relations.filter((r) => !r.former && (r.kind === 'war' || r.kind === 'feud')).map((r) => `${name(r.a)} vs ${name(r.b)}`);
  return `${h.houses.map((x) => x.name).join(', ')}.${wars.length ? ` At war: ${wars.join('; ')}.` : ''} (list_houses has members, history, alliances and family trees.)`;
}
