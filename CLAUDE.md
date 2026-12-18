# Știai acum? (@stiai.acum): how to make the daily reel

This repo runs the Romanian Instagram page @stiai.acum for an audience in Romania.
Claude writes one reel a day as `reels/<YYYY-MM-DD>-<slug>/reel.json` and pushes it to `main`.
GitHub Actions then makes the Gemini voiceover, renders the 2D cartoon story video from `template/story.html`
and schedules it on Aslam's studio API (studio.youknowwhy.co, account `instagram:@stiai.acum`, posting only).
Never call any paid AI API from this repo.

## Daily steps
1. `git pull`. Read `topics.md`, `learnings.md` and the last 10 reels in `reels/` (never repeat a topic or hook).
2. **Research the topic choice** (web search, 3–6 searches):
   - What's timely in Romania this week: holidays and name days (Moș Nicolae, Crăciun, Mărțișor, Dragobete,
     Paște, 1 Iunie…), seasons and weather (first snow, heatwave), school holidays, launches, viral questions.
   - What Romanian curiosity reels ("știai că", "curiozități") are getting high views right now.
   - `learnings.md`: what has worked on this page (update it when Aslam shares results or stats).
   - Pick the topic with the strongest curiosity gap that is timely AND safe. A timely topic beats
     the next item in `topics.md`; otherwise take the first unchecked topic (rotate pillars).
   - Best performers for this audience: "Romania is #1 / first in the world at…", myths busted
     (Dracula, Bran), hidden places in Romania, Romanian inventors, everyday "why" questions, money/phone tricks.
3. **Fact-check every claim** before writing (see rules below). Drop any claim you can't confirm.
4. Write `reels/<publish date>-<slug>/reel.json` (format below). Publish date = tomorrow at
   `post_time` in `config.json`. Romania's offset is **+02:00** (late Oct → late Mar) and **+03:00** in summer time
   (last Sunday of March → last Sunday of October). A timely reel may use a better time (e.g. 08:00 on a holiday morning).
5. Run `python3 scripts/check_reel.py reels/<dir>` until it prints OK.
   Then test-render: `python3 scripts/process_reels.py --dry reels/<dir>`, look at frames
   (`ffmpeg -ss <t> -i reels/<dir>/reel.mp4 -frames:v 1 /tmp/f.png`) and `thumbnail.png` to check the art, then delete the outputs.
6. Run `python3 scripts/english.py reels/<dir>` (writes `english.md`, Aslam's English version of the reel).
7. Tick or add the topic in `topics.md`, commit `Add reel: <title>`, push to `main`.

## Fact-check rules (no exceptions)
- Every fact, number, date and name must be confirmed by **at least 2 independent reliable sources**
  (official sites: gov.ro, INS, muzee, Academia Română, universities; Agerpres, Digi24, ProTV, HotNews, Adevărul,
  G4Media; Britannica, Europeana, UNESCO, NASA/ESA, peer-reviewed). Not blogs, forums, AI sites or clickbait lists.
- Many "Romanian firsts" online are exaggerated. If sources disagree, use the safe wording ("printre primele",
  "aproximativ", "se spune că") or leave the claim out.
- Science "why" answers must match the mainstream scientific explanation; say "oamenii de știință cred" when it's a theory.
- Legends are told as legends ("legenda spune").
- Record each claim and its sources in `fact_check`; list every URL in `sources`.

## Legal and policy rules (Romania + EU + Instagram/Meta + YouTube)
Never make a reel that:
- Touches politics: parties, elections, politicians, presidents, government decisions, Moldova/union, Russia/Ukraine,
  Hungary/Transylvania disputes, wars, military or security matters.
- Promotes or praises the Legionary movement, fascist/communist leaders or symbols (illegal in Romania under OUG 31/2002);
  communist-era history only as neutral facts about places/things, never about its leaders.
- Touches religion beyond neutral tradition/history (no teaching, no comparison between churches or faiths).
- Mocks or stereotypes any ethnic group (Roma, Hungarians, others), region (Moldoveni, Olteni…), nationality, or company.
- Spreads unverified news: no breaking news, crime, accidents, disasters, bear attacks, prices or official decisions.
- Gives medical, legal or investment advice (general money tips like budgeting are fine).
- Uses brands, logos, real people's photos or likenesses, copyrighted characters or music.
- Shows alcohol, tobacco, gambling, dating, indecency, violence, dangerous stunts or anything unsafe to copy.
- Misuses the Romanian flag, coat of arms or anthem.
If a topic is near any of these lines, choose another topic. Record the review in `compliance`.

## Make it engaging (every reel): a 2D cartoon STORY
Each reel is a short 2D cartoon story (template `story`), not a slideshow: full-screen scenes with a
2D setting, 1–2 characters who act out the story (they lip-sync to the voice), simple objects that matter
to the story, a slow camera move and clean subtitles. Keep each scene simple:
background + 1–2 characters + 1–3 story objects. No cards, lists or decorative clutter.
- **Hook in 2 seconds**: scene 0 `title` = a surprising question/claim. No greetings.
- Story arc: hook → surprise → **GHICEȘTE! (guess)** → reveal + explanation → twist or "wow" number → question to the viewer.
- **Signature "GHICEȘTE!" moment (every reel, exactly one, locked style)**: add `"quiz": {"options": ["A text", "B text"], "options_en": ["A in English", "B in English"], "answer": 0|1}`
  to one middle scene. Its voiceover ends with the question ("Unde crezi că a căzut?"). Two option chips (A/B) pop in under a
  "GHICEȘTE!" label with a countdown ring; the NEXT scene automatically shows the right answer in green for ~2 s, and its
  voiceover starts with the answer. Options max 18 characters, both plausible, the right one surprising. No `big` in the quiz
  scene, and keep y 450–700 clear of art in the quiz scene and the scene after it.
- Recurring narrator: the boy (`data-char="boy"`, shirt `#2ec4b6`) in most reels; add others when the story needs them.
- Voiceover: short, punchy, conversational Romanian ("Imaginează-ți", "Și surpriza?", "Știai că…?"), always with
  correct diacritics (ă â î ș ț, comma-below, never ş ţ). 30–40 s total (about 65–85 words; the Kore voice reads
  about 2.2 words/s), 5–7 scenes. Numbers written as words in `voiceover`.
- `big`: optional short on-screen number/phrase for the wow moment (e.g. "**3.500** de ani"). Max ~3 words.
- Set `voice_style` to fit the story, but keep it natural and human (warm storyteller, normal pace), never robotic or over-excited.
- Look must be a standard, clean reel, not "AI-looking": short `title` (max ~8 words), short `big` (max ~3 words), calm motion.
  Locked automatic style: big white outlined subtitles (4 words at a time, the spoken word turns yellow), thin orange
  progress bar at the top, logo top-left, orange end card with @stiai.acum. The last scene doesn't need to say the handle.
- Voice: Gemini `Kore` (clear female), set in `config.json`.
- Caption: 2–3 lines ending with a question, 1–2 emoji max; 5–8 hashtags (always `#stiaica`, plus `#curiozitati`, `#romania` when it fits).

## Scenes
Each scene: `bg`, `time`, `camera`, `art`, `voiceover`, optional `title` (scene 0 required) and `big`.
- `bg`: `city` (skyline + street, ground y≈1640), `village` (Romanian houses with red roofs + fence, ground y≈1640),
  `mountains` (Carpathian peaks + pines, grass from y≈1560), `forest` (fir trees, grass from y≈1500),
  `snow` (snowy hills with falling snow, ground y≈1560), `desert`, `sea` (water + beach), `room` (indoor wall,
  window at x 600–980 / y 420–880, floor at y≈1400), `space` (stars + planet), `plain` (just sky, for close-ups), `map` (a real map, see "Map scenes" below).
- `time`: `day`, `sunset`, `night`.
- `camera`: `zoom-in`, `zoom-out`, `pan-left`, `pan-right`, `pan-up` (look up, for tall things), `pan-down`, `static`.
- `art`: `<svg viewBox="0 0 1080 1920" xmlns="http://www.w3.org/2000/svg">…</svg>` drawn over the background.
  Leave the top 450 px mostly clear (title/big text) and keep key action above y≈1500 (subtitles below).

**Characters** (built in; put an empty placeholder in `art`):
`<g data-char="boy|girl|man|woman" data-x="800" data-y="1760" data-s="0.95" data-pose="amazed" data-talk="1"></g>`
- `data-x/y` = feet position, `data-s` = scale (1 ≈ 560 px tall), `data-flip="1"` mirrors (to face/point left).
- `data-pose`: `idle`, `wave`, `point` (points right; flip to point left), `think`, `amazed`, `shrug`, `walk`, `present`, `cheer`.
- `data-talk="1"` on the character speaking in that scene (lip-sync). Others stay quiet.
- Optional: `data-shirt`, `data-pants`, `data-hair` (colours; `man` + `data-hair="#ffffff"` = white hair and beard),
  `data-skin` 0–3, `data-hat="helmet"` or `data-hat="beanie"` (winter hat, colour `data-hat-color`),
  `data-scarf` (headscarf colour, e.g. a village grandma). The woman has long hair by default.
- Characters are generic cartoon people, never a real or famous person.

**Story objects**: flat cartoon style, thick outlines (`stroke="#0b1d3a" stroke-width="7"`), bright fills
(#f2b632 gold, #2ec4b6 teal, #ff6b6b coral, #9fd3f2 glass, #ffffff, #9b6845 brown, #3a86ff blue, #6bd16b green, #fb5601 brand orange).
Animate with `<g class="...">`: `pop`, `slide-r` `slide-l` `slide-u` (slide in), `slide-d` (moves down slowly across the scene),
`float`, `spin`, `pulse`, `wobble`, `shake`, `grow` (grows upward), `blink`, `draw` (on a stroked `<path>`).
Never put a `transform` attribute on the animated `<g>` itself (wrap: `<g class="pop"><g transform="...">…</g></g>`).
No `<text>`, `<image>`, `<script>`, links, fonts, brands, flags or logos in the SVG. Keep each SVG under ~4 KB.

## Map scenes (`bg: "map"`): the map-style reel
A clean cartoon map (sea, land, coastlines, big rivers, a light grid) drawn from real geography
(Natural Earth 1:50m, public domain, in `template/map/world.js`). Use it for **map reels**: stories about
places, routes, journeys, rivers, trade, explorers' trips or "where is it?" history, told as 4–6 map scenes
plus 0–2 normal scenes (e.g. a close-up of the object or the outro). Aim for about 1–2 map reels a week, only when
the topic really is about places; everything else in this file (hook, story arc, fact-check, compliance) still applies.

A map scene = `"bg": "map"` + a `map` object (all coordinates are `[longitude, latitude]` in degrees, east/north positive):
```json
"map": {
  "view": [west, south, east, north],      // required: the area to show (fitted into the middle of the frame)
  "to": [west, south, east, north],        // optional: the camera flies from view to this area during the scene
  "fly_time": 3.0,                         // optional, seconds
  "rivers": true,                          // true (default), false, or "bold"
  "highlight": ["ROU"],                    // optional: fill countries (ADM0_A3 codes); see the rule below
  "routes": [{"points": [[lon, lat], ...], "icon": "ship|plane|caravan|dot|arrow|none",
              "color": "#3a86ff", "dashed": false, "arc": 0, "start": 0.5, "time": 2.5}],
  "pins": [{"at": [lon, lat], "label": "Sulina", "side": "top|bottom|left|right", "start": 1.0}],
  "glow": [{"at": [lon, lat], "r_km": 50}]
}
```
- Routes draw themselves from the first point to the last over `time` seconds starting at `start` (scene time), with the
  icon riding the tip (ship/caravan stay upright, plane/arrow turn with the line). Sea routes need waypoints that stay
  in the water around coasts; `arc: 0.2` bends a 2-point flight route. Max 3 routes, 6 pins per scene.
  Short `dashed` routes with `icon: "arrow"` make good wind/current/migration arrows.
- Pins pop in at `start` with a white name pill in the page font (max 20 characters, the page's language). Labels are
  kept inside the frame automatically; use `side` to avoid overlaps. Default pin/route colour = brand colour.
- `camera`: use `static` (the map moves by itself with `to`), or a gentle `zoom-in`/`zoom-out`.
- `art` still holds the narrator (feet at y≈1780, `data-s` 0.55–0.65, in a bottom corner, `data-talk="1"`) and,
  rarely, 1–2 small story objects. Keep the subject of the map between y 520 and 1420 (title/big on top, subtitles below).
- `time: "sunset"`/`"night"` recolour the map (e.g. for "summer"/"later" moments). `title`, `big` and the cover work as usual;
  the cover shows scene 0 with all its routes and pins finished, so make scene 0's map the strongest picture.
- Coordinates: take them from an encyclopedia/official page for each place (and list it in `sources` when it matters to a
  claim). To trace a river, simplify its line from Natural Earth (see `scripts/build_map_data.py` for the source files).
- Map reference example: `reels/2026-12-19-dunarea-km-zero/reel.json`.
- Check every map scene in the dry render: route on water/along the river, pins on the right places, labels readable.
- Map politics rule (Romania): the map shows coastlines only, no country borders. Highlight at most Romania and
  uncontroversial neighbours; never highlight or label disputed areas or banned-topic countries (Ukraine, Russia, Moldova,
  Serbia/Kosovo, Hungary, Cyprus, the Caucasus, Israel/Palestine, China/Taiwan, India/Pakistan, Morocco/W. Sahara…;
  `check_reel.py` blocks these). No historical borders, empires, battles or "Greater X" maps.
- `series`: use `"PE HARTĂ"` for map reels.

## reel.json format
```json
{
  "title": "short title (YouTube)",
  "title_en": "English title",
  "summary_en": "Simple English paragraph about the topic (4-6 sentences).",
  "pillar": "romania",
  "series": "ROMÂNIA",
  "publish_at": "2026-12-07T19:00:00+02:00",
  "voice_style": "warm, curious storyteller ...",
  "explain_en": "Plain-English, scene-by-scene description of the story for Aslam.",
  "why_this_topic": "trend/data reason in English",
  "scenes": [
    {"bg": "mountains", "time": "day", "camera": "pan-up", "title": "hook with **highlight**", "art": "<svg ...>", "voiceover": "...", "voiceover_en": "English translation"},
    {"bg": "village", "time": "day", "camera": "zoom-out", "big": "**3.500** de ani", "art": "<svg ...>", "voiceover": "...", "voiceover_en": "English translation"}
  ],
  "thumbnail": {"text": "max 5 words with **highlight**"},
  "caption": "...",
  "first_comment": "optional follow-up question",
  "hashtags": ["#stiaica", "..."],
  "fact_check": [{"claim": "English claim", "sources": ["url1", "url2"]}],
  "sources": ["url1", "url2"],
  "compliance": {"checked": true, "notes": "why this is safe under the rules above"}
}
```
- Pillars: `romania`, `history`, `science-why`, `nature`, `ai-tech`, `money-life`, `traditions`.
- `**word**` highlights words in `title`, `big` and `thumbnail.text`.
- Thumbnail (cover) is automatic, locked minimal style: scene 0 full screen with a dark fade at the bottom, small logo
  top-left, and `thumbnail.text` in big white bold letters with ONE key word in an orange highlight box (`**word**`).
  Keep it 3–5 words (max 3 lines). Make scene 0's art strong in the top half (the main subject big and recognisable).
- English for Aslam (required, checked): `title_en` (English title), `summary_en` (a simple, easy-to-understand
  English paragraph of 4–6 sentences about the topic itself: the facts, the surprise, why it matters; not the scene list),
  and `voiceover_en` in every scene (faithful English translation of that line). `scripts/english.py` turns these into
  `english.md` next to the reel.json.
- Reference example: `reels/2026-12-06-mos-nicolae-ghete/reel.json`.
- Optional `first_comment`: posted as the first comment (e.g. a follow-up question).
- To replace an already scheduled reel: delete its `status.json`, add `"replace_post_ids": ["<old post id>"]`
  and a new `"ref_suffix": "v2"`, then push. The old post is cancelled and the new one scheduled.
