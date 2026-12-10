import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { GatedShow, GEpisode } from './api';
import { fmt, ord } from './api';
import { units } from '../shared/units.ts';
import type { Motif } from '../shared/theme.ts';

/* ── icons ── */
export const Icon = {
  rewind: (p: { size?: number }) => (
    <svg viewBox="0 0 24 24" width={p.size ?? 16} height={p.size ?? 16} fill="currentColor"><path d="M12.5 5.5 4 12l8.5 6.5zM21 5.5 12.5 12l8.5 6.5z" /></svg>
  ),
  shield: () => (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.2 7.5 9.5 4.4-1.3 7.5-4.9 7.5-9.5V6z" /><path d="m9 12 2 2 4-4" /></svg>
  ),
  search: () => (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
  ),
  lock: () => (
    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
  ),
  play: () => (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M8 5.5v13l11-6.5z" /></svg>
  ),
  close: () => (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
  ),
  arrow: () => (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
  ),
  chevron: () => (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
  ),
  clock: () => (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
  ),
};

export function Brand() {
  return (
    <Link to="/" className="brand" aria-label="Previously — home">
      <span className="brand-mark"><Icon.rewind /></span>
      <span>Previously<em>…</em></span>
    </Link>
  );
}

export const Ep = ({ code, prefix }: { code: string; prefix?: string }) => <span className="ep">{prefix}{fmt(code)}</span>;

/* ── images ── */
/** `focus`: CSS object-position of the person, for portraits cropped from a wide scene still. */
export function Portrait({ src, name, className, focus }: { src?: string; name: string; className?: string; focus?: string }) {
  const [broken, setBroken] = useState(false);
  if (!src || broken) {
    const initials = name.replace(/[^A-Za-z .]/g, '').split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0]).join('');
    return <div className={`ph-fallback ${className ?? ''}`} aria-label={name}>{initials || '?'}</div>;
  }
  return <img src={src} alt={name} loading="lazy" className={className} style={focus ? { objectPosition: focus } : undefined} onError={() => setBroken(true)} referrerPolicy="no-referrer" />;
}

/* ── in-show stills: grid + lightbox ── */
export interface StillItem { at: string; url: string; thumb?: string; caption?: ReactNode }

export function StillsGrid({ items, initial = 8 }: { items: StillItem[]; initial?: number }) {
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState<number | null>(null);
  const shown = all ? items : items.slice(0, initial);
  return (
    <>
      <div className="stills">
        {shown.map((s, i) => (
          <button key={s.url} className="still" onClick={() => setOpen(i)} aria-label={`Open still from ${fmt(s.at)}`}>
            <img src={s.thumb ?? s.url} alt="" loading="lazy" referrerPolicy="no-referrer" />
            <span className="still-tag"><Ep code={s.at} /></span>
            {s.caption && <span className="still-cap">{s.caption}</span>}
          </button>
        ))}
      </div>
      {items.length > initial && (
        <button className="linkbtn" onClick={() => setAll((x) => !x)}>{all ? 'Show fewer' : `Show all ${items.length}`} <Icon.chevron /></button>
      )}
      {open !== null && <Lightbox items={items} index={open} onIndex={setOpen} onClose={() => setOpen(null)} />}
    </>
  );
}

function Lightbox({ items, index, onIndex, onClose }: { items: StillItem[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const s = items[index];
  const go = (d: number) => onIndex((index + d + items.length) % items.length);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="lightbox" role="dialog" aria-modal="true" aria-label={`Still from ${fmt(s.at)}`}>
        <img src={s.url} alt="" referrerPolicy="no-referrer" />
        <div className="lightbox-bar">
          <span><Ep code={s.at} />{s.caption && <span className="lightbox-cap">{s.caption}</span>}</span>
          <span className="lightbox-n">{index + 1} / {items.length}</span>
        </div>
        {items.length > 1 && <button className="lb-nav prev" onClick={() => go(-1)} aria-label="Previous still">‹</button>}
        {items.length > 1 && <button className="lb-nav next" onClick={() => go(1)} aria-label="Next still">›</button>}
        <button className="drawer-close" onClick={onClose} aria-label="Close"><Icon.close /></button>
      </div>
    </>
  );
}

/** The short form of a character's name for running text: "Mark" from "Mark Scout", but a title name ("The Stranger") stays whole. */
export function shortName(name: string) {
  return /^the\s/i.test(name) ? name : name.split(/[ /]/)[0];
}

/* ── lock motifs ── */
function seeded(seed: number) {
  let s = seed;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
}

export function Locked({ motif, label, seed = 7, density = 180 }: { motif: Motif; label: ReactNode; seed?: number; density?: number }) {
  const cells = useMemo(() => {
    const rnd = seeded(seed);
    const scaryStart = Math.floor(rnd() * density * 0.6);
    return Array.from({ length: density }, (_, i) => ({
      n: Math.floor(rnd() * 10),
      d: 2.5 + rnd() * 3,
      delay: -rnd() * 5,
      scary: i >= scaryStart && i < scaryStart + 4 && rnd() > 0.2,
      bob: rnd() < 0.35, // animate only some digits: cheaper, and closer to the show's screen
    }));
  }, [seed, density]);
  return (
    <div className={`lock lock-${motif}`}>
      {motif === 'classified' ? (
        <div className="classified" aria-hidden>
          {cells.slice(0, 14).map((c, i) => (
            <i key={i} style={{ width: `${38 + ((c.n * 7 + i * 13) % 55)}%`, marginLeft: i % 4 === 0 ? 0 : `${(c.n % 3) * 6}%` }} />
          ))}
        </div>
      ) : motif === 'countdown' ? (
        <Countdown seed={seed} />
      ) : motif === 'inscription' ? (
        <Inscription seed={seed} />
      ) : motif === 'dunes' ? (
        <Dunes seed={seed} />
      ) : motif === 'timeline' ? (
        <Timeline seed={seed} />
      ) : motif === 'mdr' ? (
        <div className="mdr" aria-hidden>
          {cells.map((c, i) => (
            <span key={i} className={c.scary ? 'scary' : c.bob ? 'b' : undefined} style={{ ['--d' as string]: `${c.d}s`, ['--delay' as string]: `${c.delay}s` }}>{c.n}</span>
          ))}
        </div>
      ) : (
        <div className="redact" aria-hidden>{[90, 70, 84, 55].map((w, i) => <i key={i} style={{ width: `${w}%` }} />)}</div>
      )}
      <span className="lock-label"><Icon.lock />{label}</span>
    </div>
  );
}

/** A countdown that only the viewer can see: fixed days, hours and minutes, with the seconds ticking down in CSS. */
function Countdown({ seed }: { seed: number }) {
  const { head, at } = useMemo(() => {
    const rnd = seeded(seed * 31 + 11);
    const pad = (n: number, w = 2) => String(n).padStart(w, '0');
    const head = `${pad(Math.floor(rnd() * 1400), 4)}:${pad(Math.floor(rnd() * 24))}:${pad(Math.floor(rnd() * 60))}:`;
    return { head, at: Math.floor(rnd() * 60) }; // seconds into the minute where this lock starts
  }, [seed]);
  // Both wheels share one clock: the tens wheel steps down when the units wheel wraps from 0 to 9.
  const wheel = (digits: string, period: number) => (
    <span className="cd-wheel"><span style={{ ['--p' as string]: `${period}s`, ['--n' as string]: digits.length, ['--delay' as string]: `-${at}s` }}>
      {[...digits].map((d, i) => <span key={i}>{d}</span>)}
    </span></span>
  );
  return <div className="countdown" aria-hidden><span>{head}{wheel('543210', 60)}{wheel('9876543210', 10)}</span></div>;
}

/**
 * What lies under the sand: a few seeded dune crests, faint, with the wind's light passing slowly along them.
 * One set of paths, drawn twice: once faint, once lit under a moving mask (the same trick as Inscription).
 */
function Dunes({ seed }: { seed: number }) {
  const { d, delay } = useMemo(() => {
    const rnd = seeded(seed * 23 + 3);
    const p: string[] = [];
    for (let row = 0; row < 4; row++) {
      const y0 = 10 + row * 13 + rnd() * 4;
      let x = -10, y = y0;
      let path = `M${x} ${y.toFixed(1)}`;
      while (x < 410) {
        const w = 60 + rnd() * 90, h = 4 + rnd() * 7 - row; // long windward slope, short steep lee
        const peak = x + w * (0.62 + rnd() * 0.15);
        path += `Q${(x + peak) / 2} ${(y - h * 0.4).toFixed(1)} ${peak.toFixed(1)} ${(y0 - h).toFixed(1)}Q${(peak + 4).toFixed(1)} ${(y0 - h * 0.2).toFixed(1)} ${(x + w).toFixed(1)} ${(y0 + rnd() * 2).toFixed(1)}`;
        x += w; y = y0;
      }
      p.push(path);
    }
    return { d: p.join(''), delay: -rnd() * 11 };
  }, [seed]);
  const svg = (cls: string) => <svg className={cls} viewBox="0 -4 400 64" preserveAspectRatio="none"><path d={d} /></svg>;
  return <div className="dunes" aria-hidden style={{ ['--delay' as string]: `${delay}s` }}>{svg('base')}{svg('wind')}</div>;
}

/**
 * A timeline that hasn't happened yet: one thread across the lock, with a few seeded branches peeling
 * off it and fading out. Drawn twice, faint and then lit under a moving mask (the same trick as Dunes).
 */
function Timeline({ seed }: { seed: number }) {
  const { d, delay } = useMemo(() => {
    const rnd = seeded(seed * 29 + 5);
    const y0 = 32;
    let x = -10, y = y0;
    let main = `M${x} ${y}`;
    const branches: string[] = [];
    while (x < 410) {
      const w = 40 + rnd() * 50, ny = y0 + (rnd() - 0.5) * 6;
      main += `C${(x + w / 3).toFixed(1)} ${y.toFixed(1)} ${(x + (2 * w) / 3).toFixed(1)} ${ny.toFixed(1)} ${(x + w).toFixed(1)} ${ny.toFixed(1)}`;
      x += w; y = ny;
      if (x > 30 && x < 370 && rnd() < 0.55) {
        const dir = rnd() < 0.5 ? -1 : 1, len = 50 + rnd() * 70, lift = dir * (10 + rnd() * 16);
        branches.push(`M${x.toFixed(1)} ${y.toFixed(1)}C${(x + len * 0.4).toFixed(1)} ${y.toFixed(1)} ${(x + len * 0.6).toFixed(1)} ${(y + lift).toFixed(1)} ${(x + len).toFixed(1)} ${(y + lift * 1.1).toFixed(1)}`);
      }
    }
    return { d: [main, ...branches].join(''), delay: -rnd() * 10 };
  }, [seed]);
  const svg = (cls: string) => <svg className={cls} viewBox="0 0 400 64" preserveAspectRatio="none"><path d={d} /></svg>;
  return <div className="timeline" aria-hidden style={{ ['--delay' as string]: `${delay}s` }}>{svg('base')}{svg('flow')}</div>;
}

/**
 * A line of script that shows only in fire: faint made-up glyphs (a stem, one or two bows, a mark above),
 * with an ember glow passing slowly along them. One path, drawn twice: once faint, once lit under a moving mask.
 */
function Inscription({ seed }: { seed: number }) {
  const { d, w } = useMemo(() => {
    const rnd = seeded(seed * 17 + 5);
    const p: string[] = [];
    let x = 0;
    for (let i = 0; i < 22; i++) {
      if (i > 0 && rnd() < 0.2) x += 7; // a gap between words
      const r = rnd();
      const [top, bot] = r < 0.25 ? [-15, 6] : r < 0.45 ? [-6, 15] : [-6, 6]; // a raised, lowered or short stem
      p.push(`M${x} ${top}V${bot}`);
      const bows = rnd() < 0.35 ? 2 : 1;
      const open = rnd() < 0.3; // a hook rather than a closed bow
      for (let b = 0; b < bows; b++) {
        const bx = x + b * 5.5;
        p.push(open ? `M${bx} -6C${bx + 8} -6 ${bx + 8} 6 ${bx + 2} 6` : `M${bx} -6C${bx + 8} -7 ${bx + 8} 7 ${bx} 6`);
      }
      const gw = 7 + (bows - 1) * 5.5;
      const t = rnd();
      if (t < 0.35) p.push(`M${x + gw / 2 - 1} -11h.01`); // a dot (the round cap draws it)
      else if (t < 0.55) p.push(`M${x + 1} -10q${gw / 2} -4 ${gw} 0`); // a curl
      x += gw + 4;
    }
    return { d: p.join(''), w: x - 4 };
  }, [seed]);
  const box = `-3 -19 ${w + 6} 38`;
  return (
    <div className="inscription" aria-hidden style={{ ['--delay' as string]: `-${(seed * 1.7) % 9}s` }}>
      <svg className="base" viewBox={box}><path d={d} /></svg>
      <svg className="fire" viewBox={box}><path d={d} /></svg>
    </div>
  );
}

export function StatusBadge({ status }: { status?: string }) {
  if (!status) return null;
  const alert = /dead|missing|presumed|unknown|captured/i.test(status);
  return <span className={`badge badge-status ${alert ? 'alert' : ''}`}><span className="dot" />{status}</span>;
}

/* ── YouTube, loaded only on click (privacy-enhanced domain) ── */
export function YouTube({ id, title, onPlay }: { id: string; title: string; onPlay?: () => void }) {
  const [on, setOn] = useState(false);
  return (
    <div className="frame">
      {on ? (
        <iframe src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`} title={title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen />
      ) : (
        <button onClick={() => { setOn(true); onPlay?.(); }} aria-label={`Play ${title}`}>
          <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" style={{ position: 'absolute', inset: 0 }} />
          <span className="play" style={{ position: 'relative' }}><Icon.play /></span>
        </button>
      )}
    </div>
  );
}

/* ── the spoiler gate: "Where are you picking up?" ── */
export function PositionPicker({ view, current, onPick, onClose, motif, kicker }: {
  view: GatedShow; current: string | null; onPick: (next: string) => void; onClose?: () => void; motif: Motif; kicker: string;
}) {
  const seasons = view.meta.seasons;
  // A season with no episodes here: not yet aired, or aired but not covered yet.
  const pending = (s: { status: string; covered?: boolean }) => s.status === 'upcoming' || s.covered === false;
  const aired = seasons.filter((s) => !pending(s));
  const upcoming = seasons.find(pending);
  const uncovered = upcoming?.covered === false;
  const [sel, setSel] = useState<string>(current ?? (aired.length > 1 ? `S${aired.length}E1` : 'S1E1'));
  const selSeason = Number(/^S(\d+)/.exec(sel)?.[1] ?? 1);
  const [tab, setTab] = useState(Math.min(selSeason, aired.length || 1));
  const eps = view.episodes.filter((e) => e.season === tab);
  const ordSel = ord(sel);
  const epOrd = (e: GEpisode) => e.season * 1000 + e.number;

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => { if (ev.key === 'Escape' && onClose) onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const allEps = [...view.episodes].sort((a, b) => epOrd(a) - epOrd(b));
  const idx = allEps.findIndex((e) => epOrd(e) >= ordSel);
  const through = idx === -1 ? allEps[allEps.length - 1] : idx === 0 ? null : allEps[idx - 1];
  const u = units(view.meta);
  const summary = idx === -1
    ? uncovered
      ? <>You've watched <b>everything before {u.season(upcoming!.number)}</b>. We'll recap all {allEps.length} {u.many}.</>
      : <>You've {u.films ? 'seen' : 'watched'} <b>everything {u.films ? "that's out" : 'that has aired'}</b>. We'll recap all {allEps.length} {u.many}.</>
    : through ? <>You've watched through <b>{fmt(through.code)}</b>. Nothing from <b>{fmt(sel)}</b> onward will be shown.</>
      : <>You haven't started yet — we'll keep it to the premise.</>;

  const quick = [
    uncovered
      ? { code: `S${upcoming!.number}E1`, t: `Starting ${u.season(upcoming!.number)}`, s: `I finished ${u.season(upcoming!.number - 1)}` }
      : upcoming
      ? { code: `S${upcoming.number}E1`, t: `Waiting for ${u.films ? u.short(upcoming.number) : `Season ${upcoming.number}`}`, s: u.films ? 'I’ve seen every film so far' : 'I’ve watched everything so far' }
      : { code: `S${aired.length + 1}E1`, t: 'All caught up', s: 'I’ve watched everything that’s out' },
    ...aired.slice(1).reverse().map((s) => (u.films
      ? { code: `S${s.number}E1`, t: `About to watch ${u.short(s.number)}`, s: `I’ve seen ${u.short(s.number - 1)}` }
      : { code: `S${s.number}E1`, t: `Starting Season ${s.number}`, s: `I finished Season ${s.number - 1}` })),
    { code: 'S1E1', t: 'From the very beginning', s: 'Just the premise, please' },
  ];

  return (
    <>
      <div className="scrim" onClick={onClose} />
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="gate-title">
        <div className="gate-top">
          <div style={{ position: 'absolute', inset: 0, opacity: .2 }}><Locked motif={motif} label="" density={140} seed={3} /></div>
          <div className="kicker">{kicker}</div>
          <h2 id="gate-title" className="display" style={{ marginTop: 10 }}>Where are you picking up?</h2>
          <p>Choose the {u.one} you're about to watch. We'll only show what happened before it — characters, storylines, everything.</p>
          {onClose && <button className="drawer-close" onClick={onClose} aria-label="Close"><Icon.close /></button>}
        </div>
        <div className="gate-body">
          <div className="quick">
            {quick.map((q) => (
              <button key={q.code} className={sel === q.code ? 'on' : ''} onClick={() => { setSel(q.code); setTab(Math.min(Number(/^S(\d+)/.exec(q.code)![1]), aired.length)); }}>
                <b>{q.t}</b><span>{q.s}</span>
              </button>
            ))}
          </div>
          {!u.films && <>
          <div className="kicker">Or pick the exact episode up next</div>
          <div className="season-tabs">
            {aired.map((s) => (
              <button key={s.number} className="chip" aria-pressed={tab === s.number} onClick={() => setTab(s.number)}>Season {s.number}</button>
            ))}
          </div>
          <div className="epi-grid">
            {eps.map((e) => {
              const o = epOrd(e);
              const cls = e.code === sel ? 'on' : o < ordSel ? 'watched' : '';
              return (
                <button key={e.code} className={`epi ${cls}`} onClick={() => setSel(e.code)} title={`Season ${e.season}, episode ${e.number} — aired ${e.airDate}`}>
                  {e.number}<small>{e.code === sel ? 'NEXT' : o < ordSel ? 'SEEN' : 'EP'}</small>
                </button>
              );
            })}
          </div>
          </>}
          <div className="gate-summary">
            <span>{summary}</span>
            <button className="btn btn-primary btn-sm" onClick={() => onPick(sel)}>Catch me up <Icon.arrow /></button>
          </div>
        </div>
      </div>
    </>
  );
}
