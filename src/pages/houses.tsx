/**
 * The Houses tab (from houses.json): the board of powers and who stands where, a card per house,
 * and the family trees. Everything here comes from the gated view, so a member, a tie or a relation
 * is only on the page once the viewer has seen it and everyone it names.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { fmt, showUnits, type GatedShow } from '../api';
import type { GFamilyLink, GHouse, GHouses, GRelation } from '../../shared/spoilers.ts';
import { Portrait } from '../components';
import { CharLink, Mentions } from '../mentions';
import { useShow } from './Show';
import './houses.css';

/** The anchor of a house's card (ids can be shared with world entries, so prefix them). */
export const houseAnchor = (id: string) => `h-${id}`;

const KIND_WORD: Record<string, string> = { house: 'House', order: 'Order', people: 'People', faction: 'Faction' };
const REL: Record<string, { verb: string; was: string; tag: string }> = {
  war: { verb: 'at war with', was: 'was at war with', tag: 'War' },
  feud: { verb: 'feuding with', was: 'feuded with', tag: 'Feud' },
  alliance: { verb: 'allied with', was: 'was allied with', tag: 'Alliance' },
  'secret-alliance': { verb: 'secretly allied with', was: 'was secretly allied with', tag: 'Secret alliance' },
  rule: { verb: 'rules', was: 'ruled', tag: 'Rules' },
  serves: { verb: 'serves', was: 'served', tag: 'Serves' },
  rivalry: { verb: 'rivals', was: 'rivalled', tag: 'Rivalry' },
};
const REL_ORDER = ['war', 'feud', 'secret-alliance', 'alliance', 'rule', 'serves', 'rivalry'];
const COUPLE = new Set(['partner', 'married', 'betrothed']);

/** "Dune: Part Two" → "Part Two" for small labels; a series keeps "S2·E1". */
const shortPos = (code: string) => (showUnits().films ? showUnits().short(Number(/^S(\d+)/.exec(code)?.[1] ?? 0)) : fmt(code));
/** A position chip, short: the page repeats it on every line. The full title is the tooltip. */
const Pos = ({ code, prefix }: { code: string; prefix?: string }) => <span className="ep" title={fmt(code)}>{prefix}{shortPos(code)}</span>;
const byRel = (a: GRelation, b: GRelation) => Number(!!a.former) - Number(!!b.former) || REL_ORDER.indexOf(a.kind) - REL_ORDER.indexOf(b.kind);

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    setW(Math.round(el.getBoundingClientRect().width));
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

/* ───────────── the page ───────────── */

export function Houses() {
  const { view, showId } = useShow();
  const { hash } = useLocation();
  const H = view.houses;
  useEffect(() => { if (hash) setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 60); }, [hash]);
  if (!H?.houses.length) return <div className="page"><div className="empty">Nothing here yet.</div></div>;
  const label = H.label;
  const pos = view.position.nextUp ? `before ${fmt(view.position.nextUp)}` : `through ${fmt(view.position.through)}`;
  return (
    <div className="page houses-page">
      <h2 className="display page-title">{label}</h2>
      <p className="page-sub">Who rules, who serves, who is at war with whom, and who is whose kin: everything you've seen {pos}, and nothing after.</p>
      <nav className="filters hs-jump" aria-label="On this page">
        <a className="chip" href="#hs-board">Who stands where</a>
        <a className="chip" href="#hs-cards">The {label.toLowerCase()}</a>
        {H.family.length > 0 && <a className="chip" href="#hs-trees">Family trees</a>}
      </nav>

      <section id="hs-board" className="hs-section">
        <h3 className="display block-title">Who stands where</h3>
        <Board H={H} />
        <RelationList H={H} />
      </section>

      <section id="hs-cards" className="hs-section">
        <h3 className="display block-title">The {label.toLowerCase()}</h3>
        <div className="house-cards">
          {H.houses.map((h) => <HouseCard key={h.id} h={h} H={H} view={view} showId={showId} />)}
        </div>
      </section>

      {H.family.length > 0 && (
        <section id="hs-trees" className="hs-section">
          <h3 className="display block-title">Family trees</h3>
          <p className="page-sub" style={{ marginBottom: 20 }}>Generations run top to bottom; partners sit side by side. Each person wears their house's colour, and the ties that cross houses are drawn in both.</p>
          <Trees H={H} view={view} />
        </section>
      )}
    </div>
  );
}

const houseStyle = (h?: { color: string }) => (h ? ({ ['--house' as string]: h.color }) as CSSProperties : undefined);

function HouseName({ h }: { h: GHouse }) {
  return <a href={`#${houseAnchor(h.id)}`} className="hs-hname" style={houseStyle(h)}><i className="hs-swatch" />{h.name}</a>;
}

/* ───────────── the board ───────────── */

const NW = 200, NH = 96;
const REST: Record<string, number> = { alliance: 230, 'secret-alliance': 250, rule: 240, serves: 230, war: 330, feud: 320, rivalry: 300 };

interface BoardLayout { pos: { x: number; y: number }[]; W: number; H: number }

/** A small, deterministic force layout: relations pull houses together (allies closer than enemies), every house pushes the others away. */
function boardLayout(houses: GHouse[], rels: GRelation[], W: number): BoardLayout {
  const n = houses.length;
  const H = Math.round(Math.min(840, Math.max(520, W * 0.62, n * 76)));
  const idx = new Map(houses.map((h, i) => [h.id, i]));
  const p = houses.map((_, i) => { const a = (i / n) * Math.PI * 2 - Math.PI / 2; return { x: Math.cos(a) * 320, y: Math.sin(a) * 220 }; });
  const springs = new Map<string, { i: number; j: number; len: number }>();
  for (const r of rels) {
    const i = idx.get(r.a)!, j = idx.get(r.b)!;
    const k = i < j ? `${i}-${j}` : `${j}-${i}`;
    const len = REST[r.kind] * (r.former ? 1.15 : 1);
    const prev = springs.get(k);
    if (!prev || len < prev.len) springs.set(k, { i, j, len });
  }
  const STEPS = 600;
  for (let it = 0; it < STEPS; it++) {
    const cool = 1 - it / STEPS;
    const f = p.map(() => ({ x: 0, y: 0 }));
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const dx = p[i].x - p[j].x, dy = (p[i].y - p[j].y) * 1.6; // rows are shorter than columns: push harder vertically
      const d = Math.max(Math.hypot(dx, dy), 1), rep = 140000 / (d * d);
      f[i].x += (dx / d) * rep; f[i].y += (dy / d) * rep; f[j].x -= (dx / d) * rep; f[j].y -= (dy / d) * rep;
    }
    for (const s of springs.values()) {
      const dx = p[s.j].x - p[s.i].x, dy = p[s.j].y - p[s.i].y;
      const d = Math.max(Math.hypot(dx, dy), 1), k = (d - s.len) * 0.04;
      f[s.i].x += (dx / d) * k; f[s.i].y += (dy / d) * k; f[s.j].x -= (dx / d) * k; f[s.j].y -= (dy / d) * k;
    }
    // keep houses off the lines between other houses (a line under a box reads as a tie to it)
    if (it > STEPS / 3) for (const s of springs.values()) for (let k = 0; k < n; k++) {
      if (k === s.i || k === s.j) continue;
      const ax = p[s.i].x, ay = p[s.i].y, bx = p[s.j].x - ax, by = p[s.j].y - ay;
      const t = Math.max(0, Math.min(1, ((p[k].x - ax) * bx + (p[k].y - ay) * by) / Math.max(bx * bx + by * by, 1)));
      const dx = p[k].x - (ax + t * bx), dy = p[k].y - (ay + t * by), d = Math.max(Math.hypot(dx, dy), 1);
      if (d < 110 && t > 0.05 && t < 0.95) { const push = (110 - d) * 0.5; f[k].x += (dx / d) * push; f[k].y += (dy / d) * push; }
    }
    for (let i = 0; i < n; i++) {
      f[i].x -= p[i].x * 0.012; f[i].y -= p[i].y * 0.02; // gravity
      const step = 28 * cool + 1, m = Math.hypot(f[i].x, f[i].y);
      if (m > 0) { p[i].x += (f[i].x / m) * Math.min(m, step); p[i].y += (f[i].y / m) * Math.min(m, step); }
    }
  }
  // fit into the box, then push apart any nodes that still overlap
  const pad = 18, x0 = NW / 2 + pad, x1 = W - NW / 2 - pad, y0 = NH / 2 + pad, y1 = H - NH / 2 - pad;
  const xs = p.map((q) => q.x), ys = p.map((q) => q.y);
  const [mnx, mxx, mny, mxy] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const pos = p.map((q) => ({ x: mxx > mnx ? x0 + ((q.x - mnx) / (mxx - mnx)) * (x1 - x0) : W / 2, y: mxy > mny ? y0 + ((q.y - mny) / (mxy - mny)) * (y1 - y0) : H / 2 }));
  for (let it = 0; it < 80; it++) {
    let moved = false;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const ox = NW + 24 - Math.abs(pos[i].x - pos[j].x), oy = NH + 44 - Math.abs(pos[i].y - pos[j].y);
      if (ox <= 0 || oy <= 0) continue;
      moved = true;
      if (ox / NW < oy / NH) { const s = (pos[i].x < pos[j].x ? -1 : 1) * ox / 2; pos[i].x += s; pos[j].x -= s; }
      else { const s = (pos[i].y < pos[j].y ? -1 : 1) * oy / 2; pos[i].y += s; pos[j].y -= s; }
    }
    for (const q of pos) { q.x = Math.min(x1, Math.max(x0, q.x)); q.y = Math.min(y1, Math.max(y0, q.y)); }
    if (!moved) break;
  }
  return { pos, W, H };
}

type Sel = { t: 'edge'; i: number } | { t: 'node'; id: string } | null;

function Board({ H }: { H: GHouses }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const W = Math.max(width, 760);
  const rels = useMemo(() => [...H.relations].sort(byRel), [H]);
  const layout = useMemo(() => (width ? boardLayout(H.houses, rels, W) : null), [H, rels, W, width]);
  const [hover, setHover] = useState<Sel>(null);
  const [pinned, setPinned] = useState<Sel>(null);
  const sel = hover ?? pinned;
  const idx = new Map(H.houses.map((h, i) => [h.id, i]));
  const house = (id: string) => H.houses[idx.get(id)!];

  // several relations between the same two houses are fanned out as curves
  const geo = useMemo(() => {
    if (!layout) return [];
    const groups = new Map<string, number[]>();
    rels.forEach((r, i) => {
      const k = [r.a, r.b].sort().join('|');
      groups.set(k, [...(groups.get(k) ?? []), i]);
    });
    return rels.map((r, i) => {
      const k = [r.a, r.b].sort().join('|');
      const g = groups.get(k)!, n = g.length, slot = g.indexOf(i);
      const [lo, hi] = [r.a, r.b].sort();
      const A = layout.pos[idx.get(lo)!], B = layout.pos[idx.get(hi)!];
      const dx = B.x - A.x, dy = B.y - A.y, L = Math.max(Math.hypot(dx, dy), 1);
      const off = (slot - (n - 1) / 2) * 38;
      const c = { x: (A.x + B.x) / 2 + (-dy / L) * off, y: (A.y + B.y) / 2 + (dx / L) * off };
      const [p0, p2] = r.a === lo ? [A, B] : [B, A];
      const at = (t: number) => ({ x: (1 - t) ** 2 * p0.x + 2 * (1 - t) * t * c.x + t * t * p2.x, y: (1 - t) ** 2 * p0.y + 2 * (1 - t) * t * c.y + t * t * p2.y });
      // where the curve leaves the target's box (for the arrowhead)
      let t = 1;
      while (t > 0.5) { const q = at(t); if (Math.abs(q.x - p2.x) > NW / 2 + 4 || Math.abs(q.y - p2.y) > NH / 2 + 4) break; t -= 0.01; }
      const tip = at(t), back = at(t - 0.03);
      return { d: `M${p0.x} ${p0.y}Q${c.x} ${c.y} ${p2.x} ${p2.y}`, mid: at(0.5), tip, ang: Math.atan2(tip.y - back.y, tip.x - back.x) };
    });
  }, [layout, rels]); // eslint-disable-line react-hooks/exhaustive-deps

  const lit = (i: number) => !sel || (sel.t === 'edge' ? sel.i === i : rels[i].a === sel.id || rels[i].b === sel.id);
  const litNode = (id: string) => !sel || (sel.t === 'node' ? sel.id === id || rels.some((r) => (r.a === sel.id && r.b === id) || (r.b === sel.id && r.a === id)) : rels[sel.i].a === id || rels[sel.i].b === id);
  const toggle = (s: Sel) => setPinned((p) => (JSON.stringify(p) === JSON.stringify(s) ? null : s));

  return (
    <div className="board-wrap">
      <div className="board-scroll" ref={ref}>
        {layout && (
          <div className="board" style={{ width: layout.W, height: layout.H }} onMouseLeave={() => setHover(null)}>
            <svg width={layout.W} height={layout.H} aria-hidden>
              <defs>
                {Object.keys(REL).map((k) => (
                  <marker key={k} id={`hs-arrow-${k}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                    <path d="M0 0L10 5L0 10z" className={`hs-arrowhead k-${k}`} />
                  </marker>
                ))}
              </defs>
              {rels.map((r, i) => {
                const g = geo[i];
                if (!g) return null;
                const arrow = r.kind === 'rule' || r.kind === 'serves';
                return (
                  <g key={i} className={`hs-edge k-${r.kind} ${r.former ? 'former' : ''} ${lit(i) ? '' : 'dim'} ${sel?.t === 'edge' && sel.i === i ? 'on' : ''}`}
                    onMouseEnter={() => setHover({ t: 'edge', i })} onClick={() => toggle({ t: 'edge', i })}>
                    <path d={g.d} className="hit" />
                    <path d={g.d} className="line" />
                    {arrow && <path className={`hs-arrowhead k-${r.kind}`} transform={`translate(${g.tip.x} ${g.tip.y}) rotate(${(g.ang * 180) / Math.PI})`} d="M0 0L-12 -6L-12 6z" />}
                    {r.former && r.until && <text x={g.mid.x} y={g.mid.y} className="until">until {shortPos(r.until)}</text>}
                  </g>
                );
              })}
            </svg>
            {H.houses.map((h, i) => {
              const q = layout.pos[i];
              const on = sel?.t === 'node' && sel.id === h.id;
              return (
                <button key={h.id} className={`hs-node ${litNode(h.id) ? '' : 'dim'} ${on ? 'on' : ''}`} style={{ ...houseStyle(h), left: q.x - NW / 2, top: q.y - NH / 2, width: NW, height: NH }}
                  onMouseEnter={() => setHover({ t: 'node', id: h.id })} onFocus={() => setHover({ t: 'node', id: h.id })} onBlur={() => setHover(null)}
                  onClick={() => toggle({ t: 'node', id: h.id })} aria-label={`${h.name}: show its relations`}>
                  {!h.name.toLowerCase().startsWith(KIND_WORD[h.kind].toLowerCase()) && <span className="k">{KIND_WORD[h.kind]}</span>}
                  <span className="n">{h.name}</span>
                  {h.seat && <span className="s">{h.seat}</span>}
                  {h.emblem && <span className="e">{h.emblem}</span>}
                </button>
              );
            })}
          </div>
        )}
      </div>
      <div className="board-legend" aria-hidden>
        {REL_ORDER.filter((k) => rels.some((r) => r.kind === k)).map((k) => (
          <span key={k} className={`lg k-${k}`}><svg width="30" height="10"><path d="M1 5H29" className="line" />{(k === 'rule' || k === 'serves') && <path d="M29 5L21 1L21 9z" className={`hs-arrowhead k-${k}`} />}</svg>{REL[k].tag}</span>
        ))}
        {rels.some((r) => r.former) && <span className="lg former"><svg width="30" height="10"><path d="M1 5H29" className="line" /></svg>Former (faint)</span>}
      </div>
      <div className="board-detail" aria-live="polite">
        {sel?.t === 'edge' ? <RelationLine r={rels[sel.i]} H={H} big /> : sel?.t === 'node' ? (
          <div>
            <div className="kicker">{KIND_WORD[house(sel.id).kind]}{house(sel.id).epithet ? ` · ${house(sel.id).epithet}` : ''}</div>
            <p><b>{house(sel.id).name}</b> — {rels.filter((r) => !r.former && (r.a === sel.id || r.b === sel.id)).length} current ties. <a className="linkbtn" style={{ marginTop: 0 }} href={`#${houseAnchor(sel.id)}`}>Open the {KIND_WORD[house(sel.id).kind].toLowerCase()}</a></p>
          </div>
        ) : <p className="muted">Hover or tap a {H.label.toLowerCase().replace(/s$/, '')} to light up its ties, or a line to read it. Red is war, green alliance; an arrow points from ruler or servant to the one ruled or served.</p>}
      </div>
    </div>
  );
}

function RelationLine({ r, H, big }: { r: GRelation; H: GHouses; big?: boolean }) {
  const a = H.houses.find((x) => x.id === r.a)!, b = H.houses.find((x) => x.id === r.b)!;
  return (
    <div className={`rel-line ${r.former ? 'former' : ''} ${big ? 'big' : ''}`}>
      <span className={`rel-tag k-${r.kind}`}>{r.former ? 'Former' : REL[r.kind].tag}</span>
      <span className="rel-who"><HouseName h={a} /> <span className="verb">{r.former ? REL[r.kind].was : REL[r.kind].verb}</span> <HouseName h={b} /></span>
      <span className="rel-label"><Mentions text={r.label} /></span>
      <span className="rel-when"><Pos code={r.at} prefix="since " />{r.former && r.until && <Pos code={r.until} prefix="until " />}</span>
    </div>
  );
}

function RelationList({ H }: { H: GHouses }) {
  const rels = [...H.relations].sort(byRel);
  if (!rels.length) return null;
  return (
    <div className="rel-list">
      <div className="kicker">Every tie, in words</div>
      {rels.map((r, i) => <RelationLine key={i} r={r} H={H} />)}
    </div>
  );
}

/* ───────────── a house ───────────── */

function HouseCard({ h, H, view, showId }: { h: GHouse; H: GHouses; view: GatedShow; showId: string }) {
  const char = (id: string) => view.characters.find((c) => c.id === id);
  const leader = h.leader ? char(h.leader) : undefined;
  const members = [...h.members].sort((a, b) => Number(b.character === h.leader) - Number(a.character === h.leader) || Number(!!a.former) - Number(!!b.former));
  const ties = H.relations.filter((r) => !r.former && (r.a === h.id || r.b === h.id)).sort(byRel);
  const [allHistory, setAllHistory] = useState(false);
  const FEW = 5;
  const history = allHistory ? h.history : h.history.slice(0, FEW);
  return (
    <article id={houseAnchor(h.id)} className={`house-card kind-${h.kind}`} style={houseStyle(h)}>
      <div className="hc-band" aria-hidden />
      <div className="hc-main">
        {h.image && <img className="hc-img" src={h.image.url} alt={h.image.alt ?? ''} loading="lazy" referrerPolicy="no-referrer" />}
        <header className="hc-headline">
          <div className="kicker">{KIND_WORD[h.kind]} · known <Pos code={h.at} prefix="since " /></div>
          <h4 className="display">{h.name}</h4>
          {h.epithet && <p className="hc-epithet">{h.epithet}</p>}
          <dl className="hc-facts">
            {h.seat && <div><dt>Seat</dt><dd>{h.seat}</dd></div>}
            {leader && <div><dt>Led by</dt><dd><CharLink id={leader.id}>{leader.name}</CharLink></dd></div>}
            {h.emblem && <div><dt>Emblem</dt><dd className="em">{h.emblem}</dd></div>}
          </dl>
        </header>
        <p className="hc-summary"><Mentions text={h.summary} self={`house:${h.id}`} /></p>
        {ties.length > 0 && (
          <div className="hc-ties">
            {ties.map((r, i) => {
              const other = H.houses.find((x) => x.id === (r.a === h.id ? r.b : r.a))!;
              const verb = r.a === h.id ? REL[r.kind].verb : r.kind === 'rule' ? 'ruled by' : r.kind === 'serves' ? 'served by' : REL[r.kind].verb;
              return <a key={i} href={`#${houseAnchor(other.id)}`} className={`hc-tie k-${r.kind}`} title={r.label}><span className="v">{verb}</span> {other.name}</a>;
            })}
          </div>
        )}
        <div className="hc-cols">
          {members.length > 0 && (
            <div>
              <div className="kicker hc-sub">Members</div>
              <ul className="hc-members">
                {members.map((m) => {
                  const c = char(m.character);
                  if (!c) return null;
                  return (
                    <li key={m.character} className={m.former ? 'former' : ''}>
                      <Link to={`/show/${showId}/characters/${c.id}`} className="ph"><Portrait src={c.image?.url} focus={c.image?.focus} name={c.name} /></Link>
                      <div>
                        <CharLink id={c.id} className="plain n">{c.name}</CharLink>
                        <div className="r">{m.role}{m.character === h.leader && !m.former && <span className="flag lead">Leads</span>}{m.secret && <span className="flag secret" title="A hidden allegiance">Secretly</span>}</div>
                        {m.former && m.until && <div className="f">Former · until {shortPos(m.until)}</div>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
          {h.history.length > 0 && (
            <div>
              <div className="kicker hc-sub">History</div>
              <ol className="hc-history">
                {history.map((e, i) => (
                  <li key={i} className={`k-${e.kind ?? 'event'}`}>
                    <div className="when">{e.when && <span>{e.when}</span>}<Pos code={e.at} prefix={e.kind === 'past' ? 'told in ' : ''} /></div>
                    <p><Mentions text={e.text} self={`house:${h.id}`} /></p>
                  </li>
                ))}
              </ol>
              {h.history.length > FEW && <button className="linkbtn" onClick={() => setAllHistory((x) => !x)}>{allHistory ? 'Show less' : `All ${h.history.length} moments`}</button>}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

/* ───────────── family trees ───────────── */

const TW = 168, TH = 62, GAP = 26, CGAP = 54, GENY = TH + 74, M = 24;

interface Person { id: string; name: string; kin: boolean; house?: GHouse; others: GHouse[]; img?: string; focus?: string; note?: string; role?: string }

function people(H: GHouses, view: GatedShow): Map<string, Person> {
  const out = new Map<string, Person>();
  const ids = new Set(H.family.flatMap((l) => [l.from, l.to]));
  for (const id of ids) {
    const k = H.kin.find((x) => x.id === id);
    if (k) { out.set(id, { id, name: k.name, kin: true, house: H.houses.find((h) => h.id === k.house), others: [], note: k.note }); continue; }
    const c = view.characters.find((x) => x.id === id);
    if (!c) continue;
    const ms = H.houses.flatMap((h) => h.members.filter((m) => m.character === id).map((m) => ({ h, m })));
    // the house they're shown in: a current, open membership first, then a secret one, then a former one
    const rank = (x: { m: { former?: true; secret?: true } }) => (x.m.former ? 2 : x.m.secret ? 1 : 0);
    ms.sort((a, b) => rank(a) - rank(b));
    out.set(id, { id, name: c.name, kin: false, house: ms[0]?.h, others: ms.slice(1).filter((x) => !x.m.former).map((x) => x.h).filter((h, i, a) => h !== ms[0]?.h && a.indexOf(h) === i), img: c.image?.url, focus: c.image?.focus, role: ms[0]?.m.role ?? c.role });
  }
  return out;
}

/** People joined by any family tie, biggest group first. */
function groups(ids: string[], links: GFamilyLink[]) {
  const parent = new Map(ids.map((i) => [i, i]));
  const find = (x: string): string => (parent.get(x) === x ? x : (parent.set(x, find(parent.get(x)!)), parent.get(x)!));
  for (const l of links) if (parent.has(l.from) && parent.has(l.to)) parent.set(find(l.from), find(l.to));
  const g = new Map<string, string[]>();
  for (const i of ids) g.set(find(i), [...(g.get(find(i)) ?? []), i]);
  return [...g.values()].sort((a, b) => b.length - a.length);
}

interface TreeLayout { x: Map<string, number>; gen: Map<string, number>; W: number; H: number; units: string[][] }

/**
 * Generations from parent and uncle ties (a child sits one row below its parent), partners and
 * siblings on the same row. Partners form a unit side by side; units are ordered under their
 * parents and parents re-centred over their children, a few passes each way.
 */
function treeLayout(ids: string[], links: GFamilyLink[]): TreeLayout {
  const gen = new Map<string, number>();
  const adj = new Map(ids.map((i) => [i, [] as { to: string; d: number }[]]));
  for (const l of links) {
    const d = l.kind === 'parent' || l.kind === 'uncle' ? 1 : 0;
    adj.get(l.from)?.push({ to: l.to, d }); adj.get(l.to)?.push({ to: l.from, d: -d });
  }
  for (const s of ids) {
    if (gen.has(s)) continue;
    gen.set(s, 0);
    const q = [s];
    while (q.length) { const cur = q.shift()!; for (const e of adj.get(cur)!) if (!gen.has(e.to)) { gen.set(e.to, gen.get(cur)! + e.d); q.push(e.to); } }
  }
  const min = Math.min(...gen.values());
  for (const [k, v] of gen) gen.set(k, v - min);
  const maxGen = Math.max(...gen.values());

  // partner units, as chains
  const couples = links.filter((l) => COUPLE.has(l.kind) && gen.get(l.from) === gen.get(l.to));
  const cAdj = new Map(ids.map((i) => [i, [] as string[]]));
  for (const l of couples) { cAdj.get(l.from)!.push(l.to); cAdj.get(l.to)!.push(l.from); }
  const done = new Set<string>();
  const unitsByGen = new Map<number, string[][]>();
  for (const s of ids) {
    if (done.has(s)) continue;
    const comp: string[] = []; const st = [s]; const seenC = new Set([s]);
    while (st.length) { const c = st.pop()!; comp.push(c); for (const n of cAdj.get(c)!) if (!seenC.has(n)) { seenC.add(n); st.push(n); } }
    const start = comp.find((c) => cAdj.get(c)!.length === 1) ?? comp[0];
    const chain: string[] = []; const vis = new Set<string>();
    const walk = (c: string) => { vis.add(c); chain.push(c); for (const n of cAdj.get(c)!) if (!vis.has(n)) walk(n); };
    walk(start);
    chain.forEach((c) => done.add(c));
    const g = gen.get(s)!;
    unitsByGen.set(g, [...(unitsByGen.get(g) ?? []), chain]);
  }
  const parentsOf = (id: string) => links.filter((l) => l.to === id && (l.kind === 'parent' || l.kind === 'uncle')).sort((a, b) => Number(a.kind === 'uncle') - Number(b.kind === 'uncle')).map((l) => l.from);
  const childrenOf = (id: string) => links.filter((l) => l.from === id && (l.kind === 'parent' || l.kind === 'uncle')).map((l) => l.to);
  const siblingsOf = (id: string) => links.filter((l) => l.kind === 'sibling' && (l.from === id || l.to === id)).map((l) => (l.from === id ? l.to : l.from));
  const x = new Map<string, number>();
  const width = (u: string[]) => u.length * TW + (u.length - 1) * CGAP;
  const mean = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : undefined);

  const pack = (g: number, want: (u: string[]) => number | undefined) => {
    const units = unitsByGen.get(g) ?? [];
    const keyed = units.map((u, i) => ({ u, i, w: want(u) }));
    // a unit with nowhere to be goes next to a sibling that has one, else keeps its place
    for (const k of keyed) if (k.w === undefined) k.w = mean(k.u.flatMap(siblingsOf).map((s) => keyed.find((o) => o.u.includes(s))?.w).filter((v): v is number => v !== undefined));
    const placed = keyed.map((k) => ({ ...k, key: k.w ?? (mean(k.u.map((m) => x.get(m)).filter((v): v is number => v !== undefined)) ?? 1e6 + k.i * TW * 3) }));
    placed.sort((a, b) => a.key - b.key || a.i - b.i);
    let right = -Infinity;
    for (const p of placed) {
      const w = width(p.u);
      const after = right === -Infinity ? -Infinity : right + GAP;
      const left = p.key < 1e6 ? Math.max(p.key - w / 2, after) : after === -Infinity ? 0 : after;
      p.u.forEach((m, j) => x.set(m, left + j * (TW + CGAP) + TW / 2));
      right = left + w;
    }
    unitsByGen.set(g, placed.map((p) => p.u));
  };
  // a unit's centre that puts each member with parents under them (a married-in partner just sits beside)
  const underParents = (u: string[]) => mean(u.flatMap((m, j) => {
    const px = mean(parentsOf(m).map((p) => x.get(p)).filter((v): v is number => v !== undefined));
    return px === undefined ? [] : [px - (j * (TW + CGAP) + TW / 2) + width(u) / 2];
  }));
  const down = () => { for (let g = 1; g <= maxGen; g++) pack(g, underParents); };
  const up = () => { for (let g = maxGen - 1; g >= 0; g--) pack(g, (u) => mean(u.flatMap(childrenOf).map((c) => x.get(c)).filter((v): v is number => v !== undefined))); };
  pack(0, () => undefined);
  down(); up(); down();
  const lefts = [...x.values()].map((v) => v - TW / 2);
  const shift = M - Math.min(...lefts);
  for (const [k, v] of x) x.set(k, v + shift);
  const W = Math.max(...[...x.values()].map((v) => v + TW / 2)) + M;
  const Hh = M + 14 + maxGen * GENY + TH + M;
  return { x, gen, W, H: Hh, units: [...unitsByGen.values()].flat() };
}

function Trees({ H, view }: { H: GHouses; view: GatedShow }) {
  const ppl = useMemo(() => people(H, view), [H, view]);
  const links = H.family.filter((l) => ppl.has(l.from) && ppl.has(l.to));
  const comps = groups([...ppl.keys()], links);
  return <div className="trees">{comps.map((ids, i) => <Tree key={ids[0]} n={i} ids={ids} links={links.filter((l) => ids.includes(l.from))} ppl={ppl} H={H} />)}</div>;
}

function sentence(l: GFamilyLink, name: (id: string) => string): ReactNode {
  const a = <b>{name(l.from)}</b>, b = <b>{name(l.to)}</b>;
  const was = l.former;
  switch (l.kind) {
    case 'parent': return <>{a} is {b}'s parent</>;
    case 'uncle': return <>{a} is {b}'s uncle</>;
    case 'sibling': return <>{a} and {b} are siblings</>;
    case 'married': return <>{a} and {b} {was ? 'were' : 'are'} married</>;
    case 'betrothed': return <>{a} and {b} {was ? 'were' : 'are'} betrothed</>;
    default: return <>{a} and {b} {was ? 'were' : 'are'} partners</>;
  }
}

function Tree({ n, ids, links, ppl, H }: { n: number; ids: string[]; links: GFamilyLink[]; ppl: Map<string, Person>; H: GHouses }) {
  const L = useMemo(() => treeLayout(ids, links), [ids.join(), links]); // eslint-disable-line react-hooks/exhaustive-deps
  const [scrollRef, boxW] = useWidth<HTMLDivElement>();
  const top = (id: string) => M + 14 + L.gen.get(id)! * GENY;
  const name = (id: string) => ppl.get(id)?.name ?? id;
  const color = (id: string) => ppl.get(id)?.house?.color ?? 'var(--muted)';
  const cross = (l: GFamilyLink) => { const a = ppl.get(l.from)?.house, b = ppl.get(l.to)?.house; return !!a && !!b && a.id !== b.id; };
  const adjacent = (a: string, b: string) => L.units.some((u) => Math.abs(u.indexOf(a) - u.indexOf(b)) === 1 && u.includes(a) && u.includes(b));

  // title: the houses most of this tree belongs to
  const count = new Map<string, number>();
  for (const id of ids) { const h = ppl.get(id)?.house; if (h) count.set(h.name, (count.get(h.name) ?? 0) + 1); }
  const names = [...count].sort((a, b) => b[1] - a[1]).map((x) => x[0]);
  const title = names.length ? names.slice(0, 3).map((x) => x.replace(/^House\s+/, '')).join(' · ') : 'Kin';

  // parent ties, grouped by the set of parents so siblings share a bus
  const kids = new Map<string, { parents: string[]; kids: string[] }>();
  for (const id of ids) {
    const ps = links.filter((l) => l.kind === 'parent' && l.to === id).map((l) => l.from).sort();
    if (!ps.length) continue;
    const k = ps.join('|');
    kids.set(k, { parents: ps, kids: [...(kids.get(k)?.kids ?? []), id] });
  }
  const linkOf = (from: string, to: string) => links.find((l) => l.from === from && l.to === to && l.kind === 'parent')!;
  const grad = (id: string, a: string, b: string) => <linearGradient key={id} id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={color(a)} /><stop offset="1" stopColor={color(b)} /></linearGradient>;
  const defs: ReactNode[] = [];
  const paths: ReactNode[] = [];
  const marks: ReactNode[] = [];
  const mark = (key: string, x: number, y: number, l: GFamilyLink) => marks.push(
    <span key={key} className="tmark" style={{ left: x, top: y }} title={`Revealed in ${fmt(l.at)}`}>Revealed · {shortPos(l.at)}</span>,
  );
  const cls = (l: GFamilyLink, extra = '') => `tl k-${l.kind} ${l.former ? 'former' : ''} ${l.reveal ? 'reveal' : ''} ${extra}`;

  for (const [k, g] of kids) {
    const busY = top(g.kids[0]) - (GENY - TH) / 2;
    const pair = g.parents.length === 2 && adjacent(g.parents[0], g.parents[1]);
    const origins = pair ? [{ x: (L.x.get(g.parents[0])! + L.x.get(g.parents[1])!) / 2, y: top(g.parents[0]) + TH / 2, from: g.parents }] : g.parents.map((p) => ({ x: L.x.get(p)!, y: top(p) + TH, from: [p] }));
    for (const o of origins) {
      const kx = g.kids.map((c) => L.x.get(c)!);
      const lo = Math.min(o.x, ...kx), hi = Math.max(o.x, ...kx);
      const reveal = g.kids.some((c) => o.from.some((p) => linkOf(p, c).reveal));
      paths.push(<path key={`t${k}${o.x}`} className={`tl k-parent ${reveal && o.from.length === 1 ? 'reveal' : ''}`} d={`M${o.x} ${o.y}V${busY}M${lo} ${busY}H${hi}`} />);
      for (const c of g.kids) {
        const ls = o.from.map((p) => linkOf(p, c));
        const l = ls.find((x) => x.reveal) ?? ls[0];
        const isCross = ls.some(cross);
        const gid = `tg${n}-${o.from.join('')}-${c}`;
        if (isCross && !l.reveal) defs.push(grad(gid, o.from[0], c));
        paths.push(<path key={`d${k}${c}${o.x}`} className={cls(l, isCross ? 'cross' : '')} style={isCross && !l.reveal ? { stroke: `url(#${gid})` } : undefined} d={`M${L.x.get(c)} ${busY}V${top(c)}`}><title>{ls.map((x) => `${name(x.from)} → ${name(c)}${x.label ? `: ${x.label}` : ''}`).join('\n')}</title></path>);
        if (l.reveal) mark(`m${c}${l.from}`, L.x.get(c)!, busY + (top(c) - busY) / 2, l);
      }
    }
  }
  for (const l of links) {
    const ax = L.x.get(l.from)!, bx = L.x.get(l.to)!, ay = top(l.from), by = top(l.to);
    const gid = `tg${n}-${l.from}-${l.to}`;
    const isCross = cross(l);
    const tip = <title>{`${name(l.from)} — ${name(l.to)}${l.label ? `: ${l.label}` : ''}${l.former && l.until ? ` (until ${fmt(l.until)})` : ''}`}</title>;
    if (COUPLE.has(l.kind)) {
      if (isCross) defs.push(<linearGradient key={gid} id={gid} gradientUnits="userSpaceOnUse" x1={ax} y1="0" x2={bx} y2="0"><stop offset="0" stopColor={color(l.from)} /><stop offset="1" stopColor={color(l.to)} /></linearGradient>);
      const style = isCross && !l.reveal ? { stroke: `url(#${gid})` } : undefined;
      let d: string, mx: number, my: number;
      if (ay === by && adjacent(l.from, l.to)) {
        const [x1, x2] = ax < bx ? [ax + TW / 2, bx - TW / 2] : [bx + TW / 2, ax - TW / 2];
        d = `M${x1} ${ay + TH / 2}H${x2}`; mx = (x1 + x2) / 2; my = ay + TH / 2;
      } else {
        const y = Math.min(ay, by) - 12;
        d = `M${ax} ${ay}C${ax} ${y - 20} ${bx} ${y - 20} ${bx} ${by}`; mx = (ax + bx) / 2; my = y - 14;
      }
      paths.push(<path key={`c${l.from}${l.to}`} className={cls(l, isCross ? 'cross' : '')} style={style} d={d}>{tip}</path>);
      if (l.kind === 'married') paths.push(<circle key={`r${l.from}${l.to}`} className={cls(l, 'ring')} cx={mx} cy={my} r="5" style={style} />);
      if (l.former) paths.push(<path key={`x${l.from}${l.to}`} className="tl xmark" d={`M${mx - 5} ${my - 5}l10 10M${mx + 5} ${my - 5}l-10 10`} />);
      if (l.reveal) mark(`m${l.from}${l.to}`, mx, my + 14, l);
    } else if (l.kind === 'uncle') {
      if (isCross) defs.push(grad(gid, l.from, l.to));
      paths.push(<path key={`u${l.from}${l.to}`} className={cls(l, isCross ? 'cross' : '')} style={isCross && !l.reveal ? { stroke: `url(#${gid})` } : undefined} d={`M${ax} ${ay + TH}C${ax} ${ay + TH + 50} ${bx} ${by - 50} ${bx} ${by}`}>{tip}</path>);
      if (!l.reveal) marks.push(<span key={`ul${l.from}${l.to}`} className="tlabel" style={{ left: (ax + bx) / 2, top: (ay + TH + by) / 2 }}>uncle</span>);
      if (l.reveal) mark(`m${l.from}${l.to}`, (ax + bx) / 2, (ay + TH + by) / 2, l);
    } else if (l.kind === 'sibling') {
      const shared = links.some((p) => p.kind === 'parent' && p.to === l.from) && links.some((p) => p.kind === 'parent' && p.to === l.to)
        && [...kids.values()].some((g) => g.kids.includes(l.from) && g.kids.includes(l.to));
      if (shared && !l.reveal) continue; // already drawn by their parents' bus
      const y = Math.min(ay, by) - 10;
      paths.push(<path key={`s${l.from}${l.to}`} className={cls(l)} d={`M${ax} ${ay}V${y}H${bx}V${by}`}>{tip}</path>);
      if (l.reveal) mark(`m${l.from}${l.to}`, (ax + bx) / 2, y - 4, l);
    }
  }

  const crossLinks = links.filter(cross);
  const reveals = links.filter((l) => l.reveal);
  return (
    <div className="tree-box" style={{ flexBasis: Math.max(L.W + 2, 340) }}>
      <div className="tree-head">
        <div className="kicker">Family tree · {ids.length} people</div>
        <h4 className="display">{title}</h4>
        {boxW > 0 && boxW < L.W && <div className="tree-hint">Scroll sideways for the whole tree →</div>}
      </div>
      <div className="tree-scroll" ref={scrollRef}>
        <div className="tree" style={{ width: L.W, height: L.H }}>
          <svg width={L.W} height={L.H} aria-hidden><defs>{defs}</defs>{paths}</svg>
          {ids.map((id) => {
            const p = ppl.get(id)!;
            const body = (
              <>
                {!p.kin && <span className="tph"><Portrait src={p.img} focus={p.focus} name={p.name} /></span>}
                <span className="tt">
                  <span className="tn" title={p.name}>{p.name}</span>
                  <span className="tr">{p.kin ? p.note ?? 'Spoken of, never seen' : p.house ? p.house.name.replace(/^House\s+/, '') : p.role}</span>
                </span>
                {p.others.length > 0 && <span className="tpips">{p.others.map((h) => <i key={h.id} style={houseStyle(h)} title={h.name} />)}</span>}
              </>
            );
            const style = { ...houseStyle(p.house), left: L.x.get(id)! - TW / 2, top: top(id), width: TW, height: TH };
            return p.kin
              ? <div key={id} className="tnode kin" style={style} title={p.house ? `${p.name} · ${p.house.name}` : p.name}>{body}</div>
              : <CharLink key={id} id={id} className={`tnode plain ${p.house ? '' : 'nohouse'}`}><span className="tnode-in" style={style}>{body}</span></CharLink>;
          })}
          {marks}
        </div>
      </div>
      {(crossLinks.length > 0 || reveals.length > 0) && (
        <div className="tree-notes">
          {reveals.length > 0 && (
            <div>
              <div className="kicker">Revealed</div>
              <ul>{reveals.map((l, i) => <li key={i} className="reveal"><Pos code={l.at} prefix="in " /> {sentence(l, name)}{l.label ? <span className="lbl"> — <Mentions text={l.label} /></span> : null}</li>)}</ul>
            </div>
          )}
          {crossLinks.length > 0 && (
            <div>
              <div className="kicker">Ties across {H.label.toLowerCase()}</div>
              <ul>{crossLinks.map((l, i) => (
                <li key={i} className={l.former ? 'former' : ''}>
                  <span className="pair"><i style={houseStyle(ppl.get(l.from)?.house)} /><i style={houseStyle(ppl.get(l.to)?.house)} /></span>
                  {sentence(l, name)}{l.former && l.until ? ` (until ${shortPos(l.until)})` : ''}
                  <span className="hs">{ppl.get(l.from)?.house?.name ?? 'no house'} — {ppl.get(l.to)?.house?.name ?? 'no house'}</span>
                </li>
              ))}</ul>
            </div>
          )}
        </div>
      )}
      <details className="tree-list">
        <summary>Read this tree as a list</summary>
        <ul>{links.map((l, i) => <li key={i} className={l.former ? 'former' : ''}>{sentence(l, name)}{l.label ? <> — <Mentions text={l.label} /></> : null}{l.former && l.until ? ` (until ${shortPos(l.until)})` : ''} <Pos code={l.at} /></li>)}</ul>
      </details>
    </div>
  );
}
