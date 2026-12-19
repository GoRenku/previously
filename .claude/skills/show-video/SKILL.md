---
name: show-video
description: Make a catch-up video for a show on Previously — the long YouTube recap (16:9, about 10 min for a season; longer for a film series when the user asks) through storylines, a story-first outline, critiqued narration, a 1–1.5 minute proof at finished quality, parallel chapter builds, review in the HyperFrames preview, one render and the YouTube publish kit with three A/B thumbnails — with the lessons from every film so far (Black Doves, Severance, 3 Body Problem and its re-cut, Rings of Power, Dune, Avengers). Use when the user asks to plan, make or build a recap or catch-up video for a show or season.
---

# Make a catch-up video

The rules for how a video sounds, tells its story and looks are in the
content repo's `videos/_channel/BIBLE.md`; the layout and gates are in
`videos/README.md`. This skill is the order of work. The reference films:
- **the story:** `videos/3-body-problem/before-s2/` (the re-cut's `OUTLINE.md`,
  `EXPLANATION-LEDGER.md`, `script.md`) and `videos/dune/before-s3/`
  (`OUTLINE.md`, `NARRATION-draft6.md`, after three critics);
- **the craft:** the latest films' `DIRECTION.md`, `videos/avengers/before-s6/`
  and `videos/dune/before-s3/`: their "The User's Words" and standing orders
  are binding on every film; the first standard is Black Doves'
  `long/compositions/ch05.html`.

Examples here use the made-up show *Harbor Light* (see `spoiler-model`), so
this public repo carries no real spoilers.

## Before you start

- Read `BIBLE.md` end to end, then the reference film's `DIRECTION.md` and
  `ch05.html`. Load the `hyperframes` skill. Run its CLI through the plugin's
  launcher (`videos/README.md`, "Running HyperFrames").
- Three levels of instructions. `BIBLE.md` is general: the rules for every
  show. A show's `videos/<show>/KIT.md` holds that one show's look and
  sound, written after its first video. A film's `DIRECTION.md` holds that
  one film's design language, written after its first chapter is approved.
  If the show already has a `KIT.md`, start from it; if it doesn't, its
  first film creates one (step 10).
- The show's narrator is in `_channel/voices.json` (`shows`). If the show
  has none, ask the user which voice (A1 or B1) before anything is voiced:
  Avengers' proof went out in A1 and had to be re-voiced in B1, the woman's
  voice the user wanted.
- **ElevenLabs only, for narration, music and effects** (the user's order
  since Dune): the connector's `creative_generate_speech`,
  `creative_generate_in_flow` (`eleven_music_v2_5`, `eleven_text_to_sound_v3`)
  and `account_get_usage`. No Fal spend. If a tool is missing, say so before
  starting; don't work around it.
- The shared tools are in `_channel/tools/` (run them from the film folder):
  `breathe.py` (pauses into real silence), `realign.py` and `snap_words.py`
  (word times), `cue_sim.py` (music alike), `edge_check.py` (camera moves vs.
  the frame), `audio_on_timeline.py` (every narration clip on the timeline),
  `never_scan.py <show>` (the ledger's `never` terms), `frame_stability.py`
  and `stalls.py` (flicker, jitter and frozen frames in a render),
  `board_probe.mjs` (3D cards the frame edge cuts while the camera holds),
  `bake_3d.mjs` (a 3D shot too slow for the preview, pre-drawn at full quality),
  `make_srt.py`, `youtube_upload.mjs`. Copy them into the film's `tools/` only
  to change them for that film.
- **Every 3D layer is antialiased and full size, in the preview as well as
  the render** (BIBLE, "Antialias Every 3D Layer"; the user has reported
  jagged edges on two films). This holds for long films and Shorts, and for
  any model copied from an earlier film: check its `LIVE` settings first.
- **Before any proof,** list every note in the earlier films' `DIRECTION.md`
  ("The User's Words") and in BIBLE, and say how this film meets each. The
  user has had to repeat notes on four films.
- The video's position is its folder: a recap of Season 1 is `before-s2/`,
  and up next is S2E1.

## Run it

1. **The facts.** `node scripts/visible-at.mjs <show> S<N>E1 https://previously.fyi`
   into the scratchpad. It's the only source of facts, names and pictures.
2. **Start the still hunt now,** as its own agent (brief below). The grammar
   needs about 45 scene stills for nine minutes, and the show data usually
   has a fraction of that.
3. **G1 Story** (BIBLE, "Tell It As A Story"). Story first, then the rules.
   - Pitch three storylines in `STORYLINES.md`. Each uses a different device
     taken from the show's own world, with its first two seconds, its beats
     on the recall ladder, its look and its sound.
   - Write `OUTLINE.md`: the spine (whose story, what they want, what it
     costs, what everyone else wants from them), acts defined by what happens
     to the people, each scene's job, what's in and what's out, and the
     narration timed at the narrator's pace.
   - Put the storylines and the outline in **one artifact page** where the
     user reads them and picks (letters, a recommendation, a note field that
     reaches you). Quick frames, no polish loops.
   - Write `STORY.md`: the film in one line, the device, the "Fit The Show"
     table (BIBLE) filled for this show, the names, the chapters, and **a
     cost table per gate** (ElevenLabs credits used, the month's allowance
     and its reset date from `account_get_usage`; Claude tokens from the last
     film's actuals). The user wants to see costs: say the price before each
     paid step, and write the actual into the table after each gate.
   - Write `EXPLANATION-LEDGER.md` from the gated data: every term, fact and
     open question the next season starts from, and the concepts that must
     be said more than once.
   - Write `script.md` (the narration), citing sources per paragraph. Then
     **three critique agents** in parallel (a first-time viewer, a fan, an
     editor; BIBLE), each given only the gated view and the draft; revise and
     run a second round if the first found real problems. Tick the ledger.
   - Then the **facts audit**: an independent agent that gets only the gated
     view and the script; fix every finding. Run `video-check`. The user
     approves the script.
4. **G2 Voice.** Narrate chapter by chapter on `eleven_v4` with the show's
   narrator, keeping the TTS spellings in `long/assets/voice/tts-text.json`
   (numbers and initials in spoken form). Transcribe each chapter with
   `--model medium.en`, re-time the words with `realign.py` (whisper.cpp),
   then give the narration room with `breathe.py` (+0.2 s a sentence, +0.6 s
   a paragraph, +0.9 s a hold, each spliced into measured silence, never at
   a transcript's word gap, which can land in speech), and `snap_words.py`.
   Listen for clipped words at every splice. The user listens.
5. **G3 One finished chapter (the proof).** Pick the movement with the most
   action, 1–1.5 minutes (the user's ask on Avengers). **Build nothing else until the user approves it:**
   every chapter costs about an hour of parallel agents, all wasted if the
   direction is wrong.
   - Prep its screen grabs: the film's grade on whole stills, never cut-outs
     (BIBLE, "The Treatment").
   - Price in credits, then audition the music: three 30 s takes in
     different worlds (`eleven_music_v2_5`), `cue_sim.py` on them. The proof's
     cue, from the take the user likes, becomes the film's theme (a
     composition plan following the chapter's beats). Effects:
     `eleven_text_to_sound_v3`, about 17 credits each, levelled to −20 LUFS.
     Log every generation in `STORY.md`.
   - List the film's Three.js pieces and drawings. Any new one is shown first
     as one or two quick still frames for the user's yes (BIBLE, "Concept
     frames before any new 3D piece"); one or two approved pieces go in the
     proof.
   - Build it completely finished, in the grammar (BIBLE, "The Grammar"):
     treated whole screen grabs, every line its own picture idea, slow pushes
     at most a third of the shots and never two in a row (count them), a new
     picture every 2–3 s, drawn illustrations of the show's
     symbols and setting, reconstruction graphics from its world, kinetic
     type, an effect on every action, the film finish over everything.
   - Snapshot every shot and look at it; fix what you see. Hand the user the
     HyperFrames preview URL in the browser. **No render.** Ask: is this the
     direction?
6. **Write `DIRECTION.md`** from the approved proof: the grammar in the
   user's words, the colour palette and grade recipes, the illustrations,
   the music plan (what each chapter needs, grouped into 4–5 moods), the
   global layers, the facts and pictures rules, the HyperFrames contract,
   the chapter table (start, length, narration), the asset list. It is the
   builders' whole brief.
7. **G4 Film.**
   - **The music palette** (BIBLE, "Sound"): one cue per mood, each a
     genuinely different request (its own style line, key, tempo and seed,
     no shared reference). Run `_channel/tools/cue_sim.py` after each one;
     if it flags a pair as the same piece, change the request instead of
     re-rolling. Send the user the theme and the moods to listen to before
     laying them in. Stay within the cap (about 5 minutes, about $3).
   - Generate the effects library in one pass. Builders generate nothing:
     only this session makes paid media, and every generation goes in the
     `STORY.md` log.
   - Write `long/index.html` with every chapter at its final start, so each
     builder can check theirs in place.
   - Fan out builders, one per chapter (pair the short ones), each owning
     only its files. Review each chapter's frames as it lands. Fix anything
     that crosses chapters yourself, once, everywhere.
   - Cut each chapter's score from the palette on the root's tracks
     (`data-media-start` into a cue, `data-duration`, crossfades at the
     chapter's turns), levelled under the narration. A chapter gets its own
     cue only when the palette can't serve it, with the reason and price
     said first.
   - Run the whole film's `check --json` (in the background),
     `audio_on_timeline.py` (a stray `</div>` once dropped two chapters'
     narration while `check` stayed green), `never_scan.py <show>` on every
     composition, `edge_check.py`, and `video-check`. Watch for: a stretch
     with no narration, a name cram, a tag away from its face, a picture
     stretched past 1.2×, a missing end card. Open the preview, confirm no
     console errors, and hand the user the URL.
8. **G5 Delivery,** only after the user accepts the cut: render in the
   background, then ffprobe, `audio --json`, `frame_stability.py` and
   `stalls.py` on the master (Dune's first upload flickered and juddered in
   every scene), blackdetect and freezedetect, an upload copy at −14 LUFS,
   and a note in `STORY.md`.
9. **G6 Publish.** `publish/long.md` (title, description, chapters, tags,
   settings), `publish/long.en.srt` (`_channel/tools/make_srt.py`), three
   thumbnail takes for YouTube's thumbnail test (A/B), made from the show's
   own screen grabs with the show's name biggest (BIBLE, "Thumbnails that get
   the click"), `video-check`. After the upload, the user can ask you to set
   the test up in YouTube Studio in their Chrome. When the user says to upload, run
   `_channel/tools/youtube_upload.mjs <folder> --dry-run`, then without
   `--dry-run` (`--thumbnail` the take they picked). It uploads as private
   and never publishes; the user reviews, adds the end screen and publishes
   in Studio. Once it is uploaded, add it to the show's
   `shows/<id>/videos.json` (`id` like `before-s2-long`, `upTo`, `from` when
   it doesn't start at S1E1 (a mid-season film is `from: S2E1`), the site
   title, `youtubeId`, `seconds` as YouTube shows it), and add `published`
   (YYYY-MM-DD) the day it goes public: the home page lists it as coming
   until then, without its id, and show pages leave it out. On a show page
   it opens only once the viewer has seen every episode it covers; before
   that its card shows locked with its title, so the site title must be
   spoiler-free from S1E1 ("Everything before Season 2", "Season 2 so
   far"). Then `validate-data`, and publish the show.
10. **Feed back.** Write or update the show's `KIT.md` (voice, display
    face, palette and grade, graphics and illustrations, the theme cue, the
    effects), as Black Doves' does. Lessons for every show go into
    `BIBLE.md` (concrete, private) and below (made-up examples). Commit and
    push the content repo as you go.

**Shorts** (9:16, under 60 s; Dune's are the reference: `videos/dune/before-s3/
SHORTS.md`, `short-both-films/`, `short-filmbook-*/`). Offer options in an
Artifact, agree the script, then voice. Build from the show's folder with its
`tools/` (copy them for a new show):

1. `snap_short.py <short>`: word times, corrected from the take's silences.
2. `bake_short.py <short>`: grade the stills (a list per Short). Only an
   original about 1600 px tall or more fills the frame; a 1920×804 still is a
   panel at most 964 px high. Never the script's `extend` (a blurred mirror).
3. Write `<short>/tools/shots.py`, then `short_story.py <short>`. It refuses
   gaps, enlargement over 1.2×, short tags and unsafe positions.
4. `short_crops.py <short> OUT.jpg`: look at every crop before anything else.
   Faces above the captions (y 1080 to 1248). Vary the layouts: full frame,
   slanted seams, a pan from one face to another, 3D; not a stack of halves.
5. `short_captions.py <short>`; `LOW` in `shots.py` moves them off a mouth.
6. One object from the film in 3D, redrawn, doing what the line says. Then the
   sound, the end card, `hyperframes check`, snapshots, a draft render, and
   the user's review in the preview.
7. On approval: the delivery render, the kit in `publish/`, and, on the user's
   word, `youtube_upload.mjs --kit <short>` (private). Then, **without
   asking** (the upload's yes covers it), set the thumbnail (frame 0) and
   Related video in Studio in the owner's own Chrome (Claude in Chrome, not
   the app's browser pane) **after processing ends**: a thumbnail saved
   earlier is replaced by YouTube's own frame. Reload to check.
   Open the Short from the channel's own Shorts list, not by its address: the
   address can open under the personal account, whose Related video picker is empty.

### Briefs (keep them this short)

> **Still hunt.** Find in-character stills of <Show> Season <N> from before
> S<N+1>E1 on official and press pages (the network's site, recaps crediting
> it, IMDb). Prove each one's episode with a caption, embedded metadata or
> continuity, and check which actor plays whom. **Save each at the largest
> size the source has, never resized or re-compressed** (IMDb: the URL
> ending `._V1_.jpg`, no size suffix; TVmaze: `original_untouched`). Save to
> `<long>/assets/incoming/` with a `manifest.json` (file, episode, evidence,
> who, what, source page, width × height). Look at every image at 100%, and
> skip any that is blurry or blocky. Skip what's already in
> `assets/stills/`. Report the count per person and who has none.

> **Chapter builder.** Build `chNN` ("<title>") of <Show> before-s<N>.
> Project: <path>/long. Follow `../DIRECTION.md` exactly; read
> `compositions/<proof>.html` end to end first, it is the approved standard.
> Narration: `assets/voice/chNN.mp3`, words in `chNN.words.json` (scene
> time = word start + 0.6). Length <L> s, root start <T>. Stills that fit:
> <…>. You own only `compositions/chNN.html` and `assets/chNN/`. No
> render, no commit, and **no generation of any kind** (music, effects,
> voice, images): use `assets/sound/` and the stills; no music in your file,
> the score is laid in at assembly. Check: lint 0 errors,
> `check --json --range <T>,<T+L>` clean for your file, a snapshot of every
> shot. Report your shot list, the checks, any sound or picture you needed
> and didn't have, and anything in `DIRECTION.md` that was unclear or wrong.

## Definition of done

- The user accepted the proof and then the whole cut in the preview, and
  nothing was rendered before that.
- `video-check` exits 0 at G1, G4 and G6. `check --json` has no errors.
- ffprobe: 1920×1080 at 30 fps, the root's duration; about −14 LUFS, true
  peak at −1 dBTP or lower.
- `publish/` is complete, the content repo is pushed, and no committed file
  is over 20 MB.
- The video is in the show's `videos.json`, with `published` once it is public.
- The outline was picked in an artifact, the narration went through the
  critics and the facts audit, and the user approved the script before any
  voice was generated.

## Lessons (keep this list current)

**From the first film (a spy thriller, 9 minutes):**

1. **One finished chapter first, then the rest.** The first version was the
   whole film, built before the user saw any of it: the same split view
   throughout, mostly narration, cast photos popping up. It was rejected as
   "extremely boring and very static", and an hour of work went with it. The
   second time, one finished chapter in the preview was approved at first
   sight, and the rest, built in its design language, was accepted
   unchanged. Never show a rough version instead: the user judges the
   finished look.
2. **The device is a frame, not a stage.** If *Harbor Light*'s film is "what
   the lamp reveals", the beam sweeps between scenes and returns at the end
   of each movement. It is not nine minutes of a beam on black.
3. **Fit the show on every layer,** and the user notices. *Harbor Light*:
   sea-fog greys against lamp amber; tide tables, logbook pages, radio dials
   and nautical charts as the reconstruction graphics; a folk-noir score with
   a foghorn drone; gulls, static, the lamp's clockwork as effects.
4. **Screen grabs carry the memory.** Scenes from the episodes remind a
   viewer of the show; cast photos only name people. Find many, and vary
   them: places, moments, not the same faces again.
5. **One treatment makes it one film.** Every still gets the same prep, a
   grade per side of the device, colour washes and one film finish
   (vignette, light leaks; grain baked into the stills, never a live grain
   canvas or a per-frame weave: Dune's upload flickered in every scene,
   BIBLE.md "No live grain, no weave"). The user called the result polished
   and professional.
6. **Draw the show's symbols.** Illustrations drawn in code (for *Harbor
   Light*: gulls wheeling past the lens, the beam cutting through fog, the
   island coast as a night map) were the moments the user singled out.
7. **Busy picture, calm story.** The user wanted action on screen and an
   easy pace for viewers who remember nothing. Fast pictures, slow facts:
   the screen only restates the narrator.
8. **Direct every shot.** Scenes generated from a cue sheet all look alike.
9. **Pictures run out first.** The show data had 19 scene stills; the film
   used about 45. Start the hunt at G1.
10. **Parallel builders work** when each gets the proof, `DIRECTION.md` and
    files of its own: seven built eight minutes in about an hour. Bugs they
    find (a line-draw tween that jumped) get fixed across every chapter.
11. **A cue per chapter, all copying one, is one piece ten times.** Every
    chapter's cue reused the proof cue as a reference, with the same seed
    and style line: nine of ten came out in its key and tempo, 0.95–0.99
    alike, and the user heard the same music over and over. Now: a palette of 4–5
    genuinely different moods, checked with `cue_sim.py`, cut to fit each
    chapter. It costs half as much and has variety.
12. **Rough cost of a 9-minute film** (Black Doves; the palette now halves
    the music):

    | Step | Wall time | Cost |
    |---|---|---|
    | Storylines to approved script, with the audit | ~40 min | — |
    | Narration, 11 chapters | ~5 min | ~6,600 ElevenLabs credits |
    | The finished first chapter (score, 21 effects, build) | ~25 min | ~1,050 credits, 0.61 USD |
    | The rest (scores, 28 more effects, 25 stills, 7 builders) | ~70 min | ~1,400 credits, ~4.75 USD |
    | Delivery render | ~18 min | — |
    | Publish kit and YouTube Studio | ~15 min | — |

**From the second film (a workplace thriller, 9 minutes):**

13. **The proof can fail for new reasons.** It was rejected as a step down
    from the first film: music that didn't fit, drawings that were
    "low quality or meaningless", a grade nobody could see, a look taken
    from the genre. Take 2 passed after five changes, the next five
    lessons.
14. **Research the look in the makers' own words** before any lookdev: an
    agent reads interviews with the cinematographer, designer, colourists
    and composer, and writes `RESEARCH.md`. For *Harbor Light* it might say
    the blacks are true black, the lamp room is the warm world, and the
    camera never hand-holds. It overturned three of our guesses.
15. **Audition the music before the theme:** three 30-second takes in
    genuinely different directions, sent to the user as files. A cue
    conditioned on a reference (`audio_reference`) takes that reference's
    key and tempo whatever the request says; check with `cue_sim.py`.
16. **Bake the grade with ffmpeg,** once per still (`kit/grade.py`): exposure
    normalised to the world's level, the look, a saturation cap after the
    look, one finish. CSS filters on media are both invisible at the grade's
    strength and forbidden by HyperFrames.
17. **Three.js where the world itself is the subject** (*Harbor Light*'s
    lighthouse as a white cutaway model: the stairs, the lamp, the keeper's
    room), with name tags pinned to 3D points. One film-level scene file and
    one renderer, its windows in film time: a renderer per chapter would put
    a dozen WebGL contexts on one page.
18. **Drawings at the quality of the screen grabs:** a precise object of the
    show's world (a tide gauge, the lamp's clockwork as a technical drawing),
    never a scene with people in it.
19. **HyperFrames traps found:** a scripted edit moved a clock tween off 0
    and the 3D went black for the whole film. Two zero-time `set`s on one
    element fight, so a canvas's visibility is set per frame from `t`. Crop
    portraits by face boxes, not by eye. A tag that reads leftward uses
    `order`, not `row-reverse`, or it reads backwards. A white caption on a
    white model needs the ink colour at higher specificity than the caption
    rule.

20. **Check the script against each storyline's beats,** not its summary.
    *Harbor Light*'s keeper and the radio operator would be a five-episode
    arc; one line ("the keeper falls for the operator") loses it, and the
    user can't follow the ending that depends on it. A major arc gets its
    turns on screen, each with its own picture (about 40 s). Re-voicing a
    passage costs little: voice the new paragraphs alone and splice them
    in at the paragraph pauses (`silencedetect`), then shift every later
    time by the difference.
21. **End on the card, briefly.** A 20 s end-card hold reads as dead air;
    6 s leaves room for a 5 s end screen.

22. **Tell the season forward.** Movements that each restart the clock
    ("meanwhile, back in episode 2…") lose a viewer who remembers nothing.
    Run them in episode order, weave the two worlds inside each, cue any
    flashback in words, and end each movement on its turn. Give every
    villain and every risk-taker a motive on screen. *Harbor Light*'s
    keeper hides the logbook. Why? Say it the moment it matters.
23. **Say a mystery is a mystery.** A strange thing the season never
    explains (a locked room, a recurring bird) gets the line "nobody knows
    why", and comes back among the open questions at the end. Shown without
    that, it reads as something the film forgot to explain.

**From the third film (a science-fiction thriller, ~14 minutes):**

24. **Re-read every earlier note before the proof.** Its first proof went
    back on two notes the user had already given:
    - flat line drawings in place of screen-grab-quality ones;
    - names as lower thirds instead of beside the faces.

    The user had to say both again. Before building, list the earlier
    films' "The User's Words" and the bible's lessons, and how this proof
    meets each. For *Harbor Light*, a wreck on the reef wants a Three.js
    white model (contour board, a hull in slabs), not a hairline profile.
25. **Check every term's first use at the script gate.** "The keeper's
    lens" can't appear in the storm chapter if no earlier movement said
    what the lens does.
26. **A role-only tag still needs a face:** the person must be visible and
    turned to camera.
27. **Fill the 16:9 frame, even for a show shot wide.** *Harbor Light* is
    shot 2.35:1; screen grabs in that band with black bars "look weird" on
    YouTube. After re-cropping, re-place every tag on its face, and check
    each camera move's corners against the frame: a push with its origin on
    one side and a slide the other way opens an empty strip at the edge.
28. **Give each builder its own scratch folder** (`scratch/chNN/`) in its
    brief, so ten builders' snapshots and test files can't collide.
29. **A usage limit stops every builder at once; resume them, don't
    restart.** `SendMessage` to each builder brings it back with its context
    intact. Brief them to save their file after every shot, so a stop loses
    at most one shot.
30. **Word timings run early after a pause.** The transcriber put words
    that follow a pause 0.2–0.5 s early (up to 0.84 s). The error doesn't add
    up, so a whole chapter's cuts are only slightly early. Where a cut or a
    3D window must land on a word (*Harbor Light*'s lamp lighting on
    "now"), measure the word in the audio (`silencedetect`) instead.
31. **Design the device for its longest line.** The log was drawn for short
    entries, and two late rows didn't fit: the log was widened by 60 px
    mid-build and long rows were allowed two lines. Lay out a recurring
    graphic for the longest text it will ever carry.
32. **Rough cost of a 14-minute film** (3 Body Problem, ten builders):

    | Step | Cost |
    |---|---|
    | The proof (three auditions, the theme, 23 effects) | $2.14 on Fal |
    | The rest (the palette, 45 effects) | $3.05 on Fal |
    | Ten builders | ~4.8 M tokens, against an estimate of 2.8 M |

    Estimate about 0.4 M builder tokens per minute of film they build.

33. **Never download a small picture or stretch one.** The hunt took
    IMDb's 1600 px page copy, and the pipeline enlarged it to 1920. The 16:9
    fill and the face crops enlarged it again. The film was 1080p, and the
    user saw it as low-res. Take each source's original. Record its pixel
    size. Frame every shot within the real pixels: cover scale times push,
    at most 1.2×. Use an upscaler only after the user has seen a test.


**From the fourth film (an epic fantasy, about 13 minutes):**

34. **A slow push on every still is a slideshow,** however fast the cuts.
    The full cut had 286 pushes in 251 shots, and the user found it "boring
    with the same slide-showy Ken Burns effects". Black Doves had pushed in
    only about half its shots. Rebuilt with a picture idea per line (ink on
    the stills, split panels, whips, punch-ins, holds, bursts, drawn charts)
    and 11 slow moves in 62 shots, the chapter was "much much better". The
    rule is now in BIBLE, "The Grammar": count the pushes before the user
    sees anything. The proof chapter passed because it was mostly the device
    (the map); the chapters of stills behind it were never checked against
    that bar.
35. **No cut-out parallax.** An automatic matte over its own picture, zoomed
    faster, showed white halos and slid off its double in transitions:
    "amateurish". Whole stills only.
36. **Sound and picture together where the story has its own beat.** The
    user's favourite moment was the rock-breaking contest: each hammer
    strike's sound, a kick and a flash landing together. They were explicit
    that it isn't a device to repeat: it fit that scene. Don't hesitate where
    the narrative gives an event; never add it where nothing happens.
37. **A whip runs out of a move.** A 0.2 s slide straight after a pan that
    had come to a stop was "abrupt and awkward". Let the move accelerate into
    a 0.3–0.35 s whip, the pictures edge to edge.
38. **A map device must be full and coloured.** The engraved world map read
    as "a blank beige thing" with "a line crossing over it". The user wanted
    the opening on the map, so the map changed: hand-tinted washes, the story
    drawn on it, every name whole and in frame when said.
39. **A heavy film can't be reviewed in the preview.** A 3D plate across the
    film and full-size stills made the preview freeze. A light live mode (the
    render flag; never by dropping antialiasing or size, lesson 67), preview proxies, and a draft review render sent as an MP4
    are in BIBLE, "Production Notes". Proof chapters go out as a 720p cut
    under 30 MB so they reach the user's phone.
40. **Measure the music for drones.** A bed that was 94% one low note (83 Hz)
    sounded like "a weird radiator" on laptop speakers. Check each take's
    low-band share before it goes under the narration (BIBLE, "Sound").
41. **A builder's wait loop must not match itself.** `until ! pgrep -f
    "snapshot --at 107.95"` found its own command line and ran for three
    hours. Wait on a file, or use `pgrep -x` on a process name.

**From the third film's re-cut (the science-fiction thriller, 13 minutes):**

42. **Viewers judge the story, not the facts.** The published film listed
    facts in order, with the narrator's bridges ("Meanwhile…") and no sense
    of time; viewers said so. Five drafts then fixed proxies (banned words,
    budgets, cut lists) and the film grew to 20¾ minutes. What worked:
    the spine, real acts, the past told once and in order, time said out
    loud, an explanation ledger as a checklist, repetition where it must
    stick (BIBLE, "Tell It As A Story"). No word-ban rules.
43. **Length is judgement.** About 10 minutes is home; a very good 13–14 a
    stretch; growing pass after pass is not. Time the written narration
    before quoting a length.
44. **Proposals are quick.** Options go in one artifact page, as quick frames
    to pick from; polish only the pick. Don't build or render a direction
    before the user picks it.
45. **No new 3D without a concept frame and a yes.** Two pieces built
    unasked were thrown away as "slop". Search for a better real picture
    first.
46. **Pauses keep moving; held words get read.** A silence with a still
    picture reads as buffering. Printed or typed words stay up about 1.5 s
    after they finish (BIBLE, "Pauses in the edit").
47. **The opening gets the most design care,** and in-world text is decoded
    by the world itself, never overlaid (BIBLE, "Decode, never overlay").

**From the fifth film (an epic, two films in one, about 16 minutes):**

48. **Critics before the user.** The first narration "lacked the properly
    crafted story telling" of the 3 Body Problem re-cut. Three critique
    agents in two rounds fixed it before the user read it.
49. **Vary the split layouts.** Every multi-picture shot was a vertical
    stack, some with crops that hid what each picture was. Side by side,
    diagonal seams, grids; each picture must read on its own.
50. **Type never weaves.** A per-frame gate weave moved the names by
    sub-pixels: they flickered in the preview, and the whole upload flickered
    and juddered on YouTube (live grain, plus one frame in five held). The
    weave moves only pictures, grain is baked into the stills, and
    `frame_stability.py` and `stalls.py` check the master.
51. **The key creature must be recognisable.** *Harbor Light*'s sea serpent
    drawn as a moving swell is not the serpent: model it from the show's own
    pictures, show it doing its story's job, and let its moment land.
52. **Say the outcome.** "The keeper wins the duel" left the user asking
    whether the rival died. Say it.
53. **A stray tag can silence a chapter.** One extra `</div>` closed two
    chapters' roots early; their narration fell off the timeline and every
    check stayed green. `audio_on_timeline.py` catches it.

**From the sixth film (a five-film franchise, about 22 minutes):**

54. **Ask for the narrator before the proof.** The proof was voiced in A1
    and the user wanted B1; the proof had to be re-voiced.
55. **Name the people a role describes.** "The lighthouse keeper's
    apprentice" in the narration gets "Wren Halloran" on the tag; with a big
    cast, bring tags back now and then; never five names in four seconds.
56. **Splice pauses in measured silence.** Pauses cut at the transcript's
    word gaps clipped words all through the first cut ("cut-offs in the
    narration"). `realign.py` (whisper.cpp) re-times the words, `breathe.py`
    splices into real silence with fades, and every splice is listened to.
57. **A real picture beats a weak model.** The 3D gauntlet read as a toy and
    the drawn glove as "very low quality"; the film's own still of the glove
    replaced both.
58. **Check the ending exists.** The first cut ended without the end card.
59. **Rough cost of a 22-minute film:** about 25,800 ElevenLabs credits
    (proof 5,931; narration 14,541; a five-mood palette 4,500; 77 effects
    about 1,300), nothing on Fal; ten chapter builders about 2.8 M tokens;
    the proof about 1.3 M; render 27 minutes (about 1.2× real time).

**From the political thriller's proof (a TV series, before Season 4):**

60. **Check the proof in HyperFrames Studio, not only headless.** Studio plays
    the film in an iframe sandboxed without `allow-same-origin`, so the page's
    origin is opaque. An image drawn into a canvas that becomes a Three.js
    texture (portrait cards on a board) taints it unless it is loaded with
    `crossOrigin = "anonymous"`, and WebGL then throws "Tainted canvases may
    not be loaded". `check` and `snapshot` run unsandboxed and stay green. Set
    `crossOrigin` on every image a canvas reads, and open the preview in
    headless Chrome (puppeteer) at the 3D moments and collect console errors
    before handing the URL over. The user found it.
61. **An overlay inside a moving camera shows its edges.** A vignette placed
    inside the element the camera translates slid its hard edges into the
    frame. Frame-level layers (vignette, finish) sit outside the camera.
62. **Shared tools pick the newest launcher in the plugin cache,** and a cached
    folder can name a version npm doesn't have; `audio_on_timeline.py` then
    read an empty timeline and flagged every clip. It now falls back to a
    launcher that works; do the same in any tool that shells out to the CLI.

**From the political thriller's first cut (the user's review):**

63. **A 3D piece the user calls "a toy" is usually lens and light, not
    modelling.** *Harbor Light*'s lighthouse at fov 20 with a shallow focus
    would read as a model on a desk. Big things: no depth of field, a wider
    lens close enough to fill the frame, hundreds of small lights for scale,
    a night that isn't black (a sky as the environment map), and an
    explosion in stages (core, flash, a column of lobes, a second burst,
    debris). Then check every camera for a low light glinting on water: bloom
    makes it a second sun.
64. **Photo cards on a 3D table need three guards:** a stacked height so no
    card passes through another; the flip's edge box at the pivot, not
    coplanar with the face (it flickered across the stamp); and
    `_channel/tools/board_probe.mjs`, which reports every card the frame
    edge cuts while the camera holds. Snapshot the closes too short for it.
    A card laid across another goes over its corner, so both faces and both
    names read.
65. **One map, one region.** A route drawn on a table map built for
    another region looks like that region mislabelled. Build the route its own
    map (Natural Earth 10m, cut to the route's extent).
66. **Space Catmull-Rom camera keys evenly.** A key 0.15 s from its
    neighbour beside a 1.6 s gap overshot and dipped the camera.

**From the Dune Shorts (Filmbook, gom jabbar):**

67. **Jagged 3D came back because the notes allowed it.** The light preview
    mode said "half resolution without MSAA", and copied models carried it
    on. Mesh scenes: `samples: 4` and SMAA, live too. Ray-marched scenes:
    redraw the edge pixels with 16 rays (`aa-share.js`), since MSAA does
    nothing for them. Too slow: bake the shot (`bake_3d.mjs`), never lower it.
    When a user's note traces to a rule here, fix the rule, not just the film.
68. **A 3D close-up must show what it belongs to.** A needle alone over an
    empty box read as nothing; the same needle at the boy's neck, with one
    action per phrase, reads at once. Test a still with the sound off.
69. **A photo behind a 3D object, as one picture:** the film's own still, its
    object painted out, thrown out of focus, drawn inside the shader so one
    grade covers both. Undo the finish's tone curve on it, or its darks
    crush. Out of focus is the one case where a still may pass 1.2×.

70. **Glass, water, anything clear: path trace it.** One ray a pixel a pass,
    each with its own place in the pixel, on the lens and in the frame's
    time, then the denoiser that ships inside Blender, then a clip
    (`short-filmbook-the-voice/tools/bake_glass.mjs`, `glass_finish.py`). Four
    passes look the same as ten once denoised (7 s a frame against 20 on an
    M2): find the fewest that match on one still, and tell the user the
    total time, **before** starting a long bake. Run it in the background
    and lay out the rest over stand-in stills. Draw in strips: one
    long draw loses the GPU. Clear water shows only what it mirrors: give it
    something bright with lines in it.
71. **Find the film's own object for the idea before inventing one.** The
    Voice lesson has a glass of water on the table; its still gave the model,
    the light and the meaning.

72. **A Short's cover says the film's name, biggest, over its most familiar
    picture.** A green-lit face over a glass, headed "Filmbook · Entry", was
    Dune to nobody but us. Look at the cover at feed size as a stranger
    would, before building the rest. No in-house series labels anywhere.
73. **Lines of light need a dark world and thin cores.** Drawn thick over a
    half-lit ground, the branching futures were one glowing blob. Cores about
    3 px, a faint halo, the ground at half its light, and the one line that
    matters about 1.5 times as wide as the rest: then it read at a glance.
74. **Run `never_scan.py` on the tags too, at the first draft.** A still's file
    name can hold a name the story never says (the daughter in Dune); the tag
    copied it. Check how the long film labels a face before tagging it.

75. **One picture, one shot; and never fill a frame with a blurred mirror of
    itself.** A Short was sent back because one still came up four times, one
    crop had no head, and nine of its shots were filled out with the same
    reflection. A still too short for 9:16 is a panel in a layout, or the
    reason to hunt for a taller one (official posters, the effects house's own
    article, a magazine's exclusive). `short_story.py` now prints every
    repeated picture. Look at what is unused in `incoming/` first: 22 large
    stills were sitting there.

76. **A name tag points at its person:** the dot on their collar, shoulder or
    jaw, the line leading out to the name over the empty side. A dot in empty
    space with the name nearer the face is backwards. In `shots.py`, `x, y` is
    the dot; `rev=True` puts the name on its left. `short_crops.py` draws dot,
    line and name: look at them at the start and the end of the move.

77. **A Short starts talking at once.** Four Shorts opened on "Previously…
    on <Show>" over the cover: 2 s of a still before the story, and the user
    said people swipe away. Now the narration starts at 0.6 s, the cover moves
    from frame 1 on a whoosh, and its question stays up, above the captions,
    while the first line plays (`NARR_AT, IDENT = 0.6, False` and
    `CAPTIONS_FROM` in `shots.py`; `short_captions.py` reads both). Frame 0 is
    still the clean cover for the thumbnail. "Previously…" lives on the end
    card.

**Next film:** append your lessons here. If a rule turned out wrong, change
the rule in `BIBLE.md`, not just the film.
