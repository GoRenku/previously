import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { fmt, showUnits, searchShow, type GCharacter, type GWorld, type SearchHit } from '../api';
import { Ep, Icon, Locked, Portrait, YouTube, shortName } from '../components';
import { clock, minutesToWatch, rangeLabel } from '../catchup-plan';
import { AiSetup } from '../ai-setup';
import { track } from '../analytics';
import { FactList } from './characters';
import { useShow } from './Show';
import { Mentions, Paras } from '../mentions';


/* ─────────────── Episodes ─────────────── */

export function Episodes() {
  const { view, showId, theme, openPicker } = useShow();
  const seasons = view.meta.seasons;
  const u = showUnits();
  const soon = u.films ? 'Not yet released' : 'Not yet aired';
  return (
    <div className="page">
      <h2 className="display page-title">{u.films ? 'Films' : 'Episodes'}</h2>
      <p className="page-sub">Full recaps for everything you've watched. Later {u.many} stay sealed{u.films ? '' : ' — even their titles'}. <button className="linkbtn" style={{ marginTop: 0 }} onClick={openPicker}>Change where you are</button></p>
      {seasons.map((s) => {
        const eps = view.episodes.filter((e) => e.season === s.number);
        // Aired but not recapped here yet: shown like an upcoming season, with its own words.
        if (s.covered === false) return (
          <section key={s.number} className="season-block">
            <div className="season-head">
              <h2 className="display">{u.season(s.number)}</h2>
              <span className="kicker">{s.year ? `${s.year} · ` : ''}Not covered yet</span>
            </div>
            <div className="ep-card" style={{ maxWidth: 420 }}><div className="ph"><Locked motif={theme.motif} label={`${u.season(s.number)} — not covered yet`} seed={s.number} /></div></div>
          </section>
        );
        return (
          <section key={s.number} className="season-block">
            <div className="season-head">
              <h2 className="display">{u.season(s.number)}</h2>
              <span className="kicker">{s.status === 'upcoming' ? (u.films && s.premiered ? `In theatres ${new Date(`${s.premiered}T12:00:00`).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}` : soon) : u.films ? `${s.year}` : `${s.year} · ${eps.length} episodes`}</span>
            </div>
            {s.status === 'upcoming' ? (
              <div className="ep-card" style={{ maxWidth: 420 }}><div className="ph"><Locked motif={theme.motif} label={`${u.season(s.number)} — ${soon.toLowerCase()}`} seed={s.number} /></div></div>
            ) : (
              <div className="ep-grid">
                {eps.map((e) => e.locked ? (
                  <div key={e.code} className={`ep-card ${e.nextUp ? 'next' : ''}`}>
                    <div className="ph">
                      {e.nextUp && <span className="badge badge-open upnext-flag" style={{ background: 'var(--accent)', color: 'var(--accent-ink)' }}>Up next</span>}
                      <Locked motif={theme.motif} label={e.nextUp ? 'Watch first' : theme.copy.lock} seed={e.season * 31 + e.number} />
                    </div>
                    <div className="body">
                      {!u.films && <div><Ep code={e.code} /></div>}
                      <div className="t">{e.title ?? 'Sealed'}</div>
                      <div className="s">{e.logline ?? `${u.films ? 'Released' : 'Aired'} ${new Date(e.airDate).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}`}</div>
                    </div>
                  </div>
                ) : (
                  <Link key={e.code} to={`/show/${showId}/episodes/${e.code}`} className="ep-card">
                    <div className="ph">{e.still && <img src={e.still.url} alt="" loading="lazy" />}</div>
                    <div className="body">
                      {!u.films && <div><Ep code={e.code} /></div>}
                      <div className="t">{e.title}</div>
                      <div className="s"><Mentions text={e.logline} nested /></div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

export function EpisodeDetail() {
  const { view, showId, theme } = useShow();
  const { code = '' } = useParams();
  const e = view.episodes.find((x) => x.code === code.toUpperCase());
  const u = showUnits();
  if (!e) return <div className="page"><div className="empty">No such {u.one}.</div></div>;
  const all = view.episodes;
  const i = all.indexOf(e);
  const prev = all[i - 1], next = all[i + 1];
  if (e.locked) {
    return (
      <div className="page">
        <div className="ep-detail-hero"><Locked motif={theme.motif} label={`${fmt(e.code)} · ${e.nextUp ? 'Up next — go watch it' : theme.copy.lock}`} density={420} seed={e.number} /></div>
        <p className="muted" style={{ textAlign: 'center' }}>You haven't watched this one yet, so there's nothing to see here. <Link to={`/show/${showId}/episodes`} className="linkbtn">All {u.many}</Link></p>
      </div>
    );
  }
  const people = e.characters.map((id) => view.characters.find((c) => c.id === (view.redirects[id] ?? id))).filter(Boolean) as GCharacter[];
  return (
    <div className="page">
      <div className="ep-detail-hero">{e.still && <img src={e.still.url} alt={`Still from ${e.title}`} />}</div>
      <div className="kicker">{u.films ? 'Released' : `Season ${e.season}, episode ${e.number} · aired`} {new Date(e.airDate).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}{e.directedBy ? ` · directed by ${e.directedBy}` : ''}</div>
      <h1 className="display page-title" style={{ marginTop: 10 }}>{e.title}</h1>
      <p className="page-sub" style={{ fontSize: 18 }}><Mentions text={e.logline} /></p>
      <div className="ep-detail">
        <div>
          <div className="prose"><Paras text={e.summary} /></div>
          <div className="callout">
            <div className="kicker">Where it left off</div>
            <p><Mentions text={e.leftOff} /></p>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 32, gap: 12 }}>
            {prev ? <Link className="btn btn-ghost btn-sm" to={`/show/${showId}/episodes/${prev.code}`}>← {fmt(prev.code)}</Link> : <span />}
            {next && !next.locked && <Link className="btn btn-ghost btn-sm" to={`/show/${showId}/episodes/${next.code}`}>{fmt(next.code)} →</Link>}
          </div>
        </div>
        <aside>
          <div className="side-card">
            <h3 className="display">Key moments</h3>
            <ul className="moments">{e.keyMoments.map((k, j) => <li key={j}><Mentions text={k} /></li>)}</ul>
          </div>
          {people.length > 0 && (
            <div className="side-card">
              <h3 className="display">In this {u.one}</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {people.map((c) => (
                  <Link key={c.id} to={`/show/${showId}/characters/${c.id}`} className="rel" style={{ padding: 6, border: 0 }}>
                    <Portrait src={c.image?.url} focus={c.image?.focus} name={c.name} />
                    <div><div className="n">{c.name}</div><div className="l">{c.role}</div></div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

/* ─────────────── World ─────────────── */

const KIND_LABEL: Record<string, string> = { location: 'Places', organization: 'Organizations & departments', concept: 'Ideas, rules & rituals', object: 'Objects', event: 'Events' };

export function World() {
  const { view, showId } = useShow();
  const [sel, setSel] = useState<GWorld | null>(null);
  const kinds = Object.keys(KIND_LABEL).filter((k) => view.world.some((w) => w.kind === k));
  return (
    <div className="page">
      <h2 className="display page-title">The world</h2>
      <p className="page-sub">Places, departments, rules and rituals — the lore you need to follow along, explained as far as you've seen.</p>
      {kinds.map((k) => (
        <section key={k} className="world-group">
          <div className="kicker" style={{ marginBottom: 14 }}>{KIND_LABEL[k]}</div>
          <div className="world-grid">
            {view.world.filter((w) => w.kind === k).map((w) => (
              <button key={w.id} className="world-card" onClick={() => setSel(w)}>
                {w.image ? <div className="ph"><img src={w.image.url} alt="" loading="lazy" referrerPolicy="no-referrer" /></div> : (
                  <div className="ph cover" aria-hidden><span className="kicker">{KIND_LABEL[w.kind].split(' ')[0]}</span><span className="cover-name">{w.name}</span></div>
                )}
                <div className="body"><div className="n">{w.name}</div><div className="s"><Mentions text={w.summary} nested /></div></div>
              </button>
            ))}
          </div>
        </section>
      ))}
      {sel && (
        <>
          <div className="scrim" onClick={() => setSel(null)} />
          <aside className="drawer" role="dialog" aria-label={sel.name}>
            <button className="drawer-close" onClick={() => setSel(null)} aria-label="Close"><Icon.close /></button>
            {sel.image && <div className="drawer-img"><img src={sel.image.url} alt="" referrerPolicy="no-referrer" /></div>}
            <div className="drawer-body">
              <div className="kicker">{KIND_LABEL[sel.kind]} · first seen <Ep code={sel.firstAppears} /></div>
              <h2 className="display" style={{ fontSize: 40, margin: '10px 0 12px' }}>{sel.name}</h2>
              <p style={{ fontSize: 18, color: 'var(--ink)', marginTop: 0, lineHeight: 1.5 }}><Mentions text={sel.summary} /></p>
              {sel.explainer && <p style={{ fontSize: 16, color: 'var(--ink-2)', lineHeight: 1.6 }}><Mentions text={sel.explainer} /></p>}
              {sel.characters.length > 0 && (
                <div style={{ margin: '22px 0' }}>
                  <div className="kicker" style={{ marginBottom: 10 }}>Who's involved</div>
                  <div className="rels" style={{ marginTop: 0 }}>
                    {sel.characters.map((id) => { const c = view.characters.find((x) => x.id === id); return c ? (
                      <Link key={id} to={`/show/${showId}/characters/${id}`} className="rel"><Portrait src={c.image?.url} focus={c.image?.focus} name={c.name} /><div><div className="n">{c.name}</div><div className="l">{c.role}</div></div></Link>
                    ) : null; })}
                  </div>
                </div>
              )}
              {sel.storylines.length > 0 && (
                <div style={{ margin: '0 0 22px' }}>
                  <div className="kicker" style={{ marginBottom: 10 }}>Storylines</div>
                  <div className="filters" style={{ marginBottom: 0 }}>
                    {sel.storylines.map((id) => { const st = view.storylines.find((x) => x.id === id); return st ? <Link key={id} to={`/show/${showId}/storylines#${id}`} className="chip">{st.title}</Link> : null; })}
                  </div>
                </div>
              )}
              <div className="kicker" style={{ margin: '24px 0 12px' }}>What we know</div>
              <FactList facts={sel.facts} />
              {sel.image?.source && <div className="credit" style={{ marginTop: 24 }}>Image: {sel.image.source}{sel.image.license ? ` · ${sel.image.license}` : ''}</div>}
            </div>
          </aside>
        </>
      )}
    </div>
  );
}

/* ─────────────── Videos: our recaps, then official clips ─────────────── */

const CHANNEL = { handle: '@previouslyfyi', url: 'https://www.youtube.com/@previouslyfyi' };

export function Videos() {
  const { view, theme, showId } = useShow();
  const recaps = view.recaps;
  return (
    <div className="page">
      <h2 className="display page-title">Videos</h2>
      <p className="page-sub">Our recaps, and the official clips and trailers. Each one opens once it's safe for where you are.</p>
      {recaps.length > 0 && (
        <section className="vid-section">
          <div className="vid-head">
            <h3 className="display">Our recaps</h3>
            <a href={CHANNEL.url} target="_blank" rel="noreferrer" className="vid-channel">{CHANNEL.handle} on YouTube <Icon.arrow /></a>
          </div>
          <div className="clip-grid">
            {recaps.map((r) => (
              <div key={r.id} className={`clip vid-recap ${r.status}`}>
                {r.youtubeId ? (
                  <YouTube id={r.youtubeId} title={r.title} onPlay={() => track('recap_played', { show_id: showId, up_to: r.upTo, placement: 'videos' })} />
                ) : (
                  <div className="frame vid-locked">
                    <Locked motif={theme.motif} label={<>Opens at {fmt(r.upTo)}</>} density={120} seed={5} />
                    <span className="vid-dur">{clock(r.seconds)}</span>
                  </div>
                )}
                <div className="t">{r.title}</div>
                <div className="d">{r.youtubeId
                  ? <>{minutesToWatch(r.seconds)} min · covers {rangeLabel(view, r.from, r.upTo)}</>
                  : <>Covers {rangeLabel(view, r.from, r.upTo)}. It opens once you reach {fmt(r.upTo)}.</>}</div>
              </div>
            ))}
          </div>
        </section>
      )}
      <section className="vid-section">
        {recaps.length > 0 && <div className="vid-head"><h3 className="display">Official clips and trailers</h3></div>}
        {view.clips.length ? (
          <div className="clip-grid">
            {view.clips.map((c) => (
              <div key={c.id} className="clip">
                <YouTube id={c.youtubeId} title={c.title} onPlay={() => track('clip_played', { show_id: showId, clip_id: c.id, kind: c.kind })} />
                <div className="t">{c.title}</div>
                <div className="d"><Mentions text={c.description} /> <span className="kicker" style={{ fontSize: 10 }}>{c.channel} · {c.kind}</span></div>
              </div>
            ))}
          </div>
        ) : <div className="empty">{theme.copy.empty ?? 'No clips yet.'}</div>}
        <p className="muted vid-note">{showUnits().films ? "Trailers for the next film unlock once you've seen the last one." : "Trailers for the next season unlock once you've finished the last one."}</p>
      </section>
    </div>
  );
}

/* ─────────────── Ask ─────────────── */

/** The viewer's position, as they'd say it to their AI: "start season 2", "watch S2·E5", or "start the next season". */
const startLine = (next?: string | null) => {
  const m = next ? /^S(\d+)E(\d+)$/.exec(next) : null;
  const u = showUnits();
  if (!next || !m) return u.films ? 'see the next film' : 'start the next season';
  if (u.films) return `watch ${u.season(Number(m[1]))}`;
  return m[2] === '1' ? `start season ${m[1]}` : `watch ${fmt(next)}`;
};

export function Ask() {
  const { view, showId, next } = useShow();
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<SearchHit[] | null>(null);
  const run = (text: string, suggested = false) => {
    setQ(text);
    if (!text.trim()) return;
    searchShow(showId, next, text).then((h) => { setHits(h); track('ask_searched', { show_id: showId, results: h.length, suggested }); });
  };
  const suggestions = useMemo(() => {
    const s: string[] = [];
    const top = view.characters.slice(0, 3).map((c) => `Who is ${shortName(c.name)}?`);
    s.push(...top);
    if (view.world[0]) s.push(`What is ${view.world[0].name}?`);
    if (view.questions.open[0]) s.push(view.questions.open[0].text);
    return s;
  }, [view]);
  const link = (h: SearchHit) => h.kind === 'character' ? `/show/${showId}/characters/${h.id}` : h.kind === 'episode' ? `/show/${showId}/episodes/${h.id}` : h.kind === 'storyline' ? `/show/${showId}/storylines#${h.id}` : h.kind === 'world' ? `/show/${showId}/world` : h.kind === 'house' ? `/show/${showId}/houses#h-${h.id}` : `/show/${showId}`;

  return (
    <div className="page">
      <h2 className="display page-title">Ask</h2>
      <p className="page-sub">Ask about anything you've seen — answers come only from before {view.position.nextUp ? fmt(view.position.nextUp) : showUnits().films ? 'the next film' : 'the next season'}. (Prototype: keyword search over the spoiler-safe knowledge. V1 would put an LLM on top of the same gate.)</p>
      <form className="ask-box" onSubmit={(e) => { e.preventDefault(); run(q); }}>
        <span className="muted"><Icon.search /></span>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. why does Mark work at Lumon?" aria-label="Ask a question" />
        <button className="btn btn-primary btn-sm" type="submit">Ask</button>
      </form>
      <div className="suggest">{suggestions.map((s) => <button key={s} className="chip" onClick={() => run(s, true)}>{s}</button>)}</div>
      {hits && (hits.length ? (
        <div className="hits">
          {hits.map((h, i) => (
            <Link key={i} to={link(h)} className="hit">
              <div className="h"><span className="kind">{h.kind}</span>{h.title}<Ep code={h.at} /></div>
              <div className="x"><Mentions text={h.text} self={h.kind === 'character' ? h.id : undefined} nested /></div>
            </Link>
          ))}
        </div>
      ) : <div className="empty">Nothing about that has come up before your episode.</div>)}

      <div className="two-col ask-ai" style={{ marginTop: 56 }}>
        <div className="side-card">
          <h3 className="display">Ask from Claude or ChatGPT</h3>
          <p className="muted" style={{ marginTop: 0 }}>Add Previously to the AI app you already use, then ask in your own words. Tell it where you are, and it only ever answers from before that point.</p>
          <AiSetup example={`I’m about to ${startLine(view.position.nextUp)} of ${view.meta.title}. Catch me up.`} placement="ask" />
        </div>
        <div className="side-card">
          <h3 className="display">What you can ask</h3>
          <ul className="moments">
            <li><b>Catch me up.</b> Where it left off, the story so far, and the questions still open. <span className="ai-tool">catch_me_up</span></li>
            <li><b>Who is this again?</b> Anyone you’ve met, as of your episode. <span className="ai-tool">get_character</span></li>
            <li><b>What happened in that episode?</b> Any episode you’ve seen. Ones you haven’t, it won’t tell you. <span className="ai-tool">get_episode</span></li>
            <li><b>Remind me about…</b> Storylines, places, and anything else that has come up. <span className="ai-tool">list_storylines · lookup · search</span></li>
            {!!view.houses?.houses.length && <li><b>Who's at war with whom?</b> The {view.houses.label.toLowerCase()}, their members and history, alliances and family ties. <span className="ai-tool">list_houses</span></li>}
          </ul>
        </div>
      </div>
    </div>
  );
}
