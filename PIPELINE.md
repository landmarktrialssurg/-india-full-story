# India: The Full Story — episode pipeline

Faceless YouTube channel: Indian history in chronological order, 5–7 min episodes (from 12 Dec 2026), 2 a day at 09:30 and 21:30 IST.

## Style (locked)
Cinematic: near-black/brown background, gold #E3B45F, cream #F3E6CC, letterbox bars, dust particles, glowing gold map outline,
Playfair Display (titles) + Inter Bold (labels), channel name top-left in letterbox, episode name top-right, subtitles in bottom bar.
Narrator: Kokoro `am_onyx`, speed 0.9, then ffmpeg chain in voice_gen notes (pitch x0.93, bass +3 dB, compressor, light echo). Loudness -14 LUFS.

## Build an episode (from /pipeline)
1. `npm i @napi-rs/canvas world-atlas topojson-client d3-geo @fontsource/inter @fontsource/playfair-display`
2. Voice model (GitHub release): kokoro-v1.0.onnx + voices-v1.0.bin from thewh1teagle/kokoro-onnx `model-files-v1.0`; `pip install kokoro-onnx soundfile`.
3. Write `script.json` (one narration line per scene) — accuracy checked against NCERT / standard texts; contested points presented neutrally.
4. `python3 voice_gen.py` → narr_raw.wav + timings.json; apply the ffmpeg voice chain → narr.wav.
5. Edit the scene table `S` in ep1.mjs (map camera, marks, overlays, quiz) for the new episode; render 4 chunks in parallel; concat.
6. Music bed + `python3 add_voice.py narr.wav` → final MP4. Captions SRT from segments.json.
7. Commit MP4 to `episodes/epNN/epNN.mp4` (public raw URL is used by the YouTube upload step).

From Episode 2 on: short 5–8 s branded sting instead of Episode 1's long series intro.
Map is a stylised subcontinent outline; check against Survey of India before any episode that shows modern borders.

## Thumbnail (every episode)
Formula agreed 22 Nov 2026: dark-and-gold cinematic look; one large painted hero image or collage (artefacts / ruler / battle) in warm golden light;
3–4 words of huge bold text (gold + white, question or promise); small gold "EP N" badge top-left; no clutter. 1280×720 JPG.
Made in Canva: generate-image for the painted art (leave left third darker for text), then create-design "YouTube Thumbnail" with the art + text, export JPG.
Episode 1: "HOW DO WE KNOW?" over Indus seal, Ashoka lion capital, punch-marked coin, Bhimbetka rock art (Canva design DAHbo61inNM).
Check any map in the art: AI maps of India are often wrong — avoid or keep it a soft glow.

## Bilingual episodes (from Episode 2)
One video, two audio tracks: English (Kokoro am_onyx, speed 0.9) + Hindi (Kokoro hm_omega, speed 1.0), same voice chain.
Each scene lasts the longer of the two narrations (ep2.mjs reads en_tim.json + hi_tim.json). On-screen text is bilingual (English + Hindi in Tiro Devanagari Hindi / Noto Sans Devanagari); no burned-in subtitles — upload captions_en.srt and captions_hi.srt instead.
Audio: mix.py places each language's lines on the shared timeline, music ducked under the voice, then gain to -14 LUFS + limiter (no loudnorm: it lifts the music in pauses).
Upload: main video with English audio; add the Hindi track in Studio > Languages > Add audio (Hindi). Fallback if that is not available: the Hindi-only version.

## Daily automation (from 7 Dec 2026)
Two episodes a day, published 09:30 and 21:30 IST. Each scheduled run builds ONE episode (the lowest number in ROADMAP.md that is not in STATUS.json "posted"), saves it under episodes/epNN/, uploads it, then updates STATUS.json.
Build in a fresh session: clone this repo; `cd pipeline && npm i @napi-rs/canvas world-atlas topojson-client d3-geo @fontsource/inter @fontsource/playfair-display @fontsource/tiro-devanagari-hindi @fontsource/noto-sans-devanagari`;
voice model: curl -L the two files from https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0/ (kokoro-v1.0.onnx, voices-v1.0.bin); `pip install kokoro-onnx soundfile --break-system-packages`.
Renderer template: pipeline/ep3.mjs (copy to epNN.mjs; change D2 path, EP, PAD, SITES, S scenes, icons). Voices: voice_gen_bilingual.py (en am_onyx speed 0.9; hi hm_omega HISPEED=1.0). Audio: mix.py then gain to -14 LUFS + alimiter. Video 5–7 min (see "Depth and sources rule").
Upload with Zapier YouTube "upload_video" using the raw GitHub URL of episodes/epNN/epNN.mp4 and connection_id above (never the default connection); then thumbnail (Canva export URL), Hindi localization (videos.update part=localizations), quiz-answer comment.

## Shorts (from 7 Dec 2026): calm question teasers, one per episode
Ujjwal's brief: attractive but not haphazard; only ask questions that the episode answers; no overused whoosh/zap sounds.
Format (pipeline/build_q.py + shorts_q_text.mjs, example spec pipeline/ep3.json): 9:16, ~20–30 s; 3–4 questions then a call to action.
Each beat: one slow-zooming clip of the episode in a rounded gold-framed card (crop x offset `cx`: 480 for icon/fact scenes on the right, 240 for centred scenes) over a dark blurred background; "QUESTION n OF 4", the question in Playfair + Hindi below; "Answered in Episode N" at the bottom; soft fades only.
Voice: Onyx (ENSPEED=0.95) reads the questions. Sound: soft ambient pad, a gentle chime per question, one low rise into the CTA. -14 LUFS.
Never reveal the answers. Post the Short shortly before its episode, title "<question>? 🤔 #Shorts", description links the episode.
Run from the pipeline folder: `node shorts_q_text.mjs` is called by build_q.py (it expects fonts in pipeline/node_modules; adjust the cwd in build_q.py).

## Mini-episode reel (Ujjwal, 29 Dec 2026) — REPLACES the question Short from Ep 37 on
Ujjwal: "Make Reels not as a question form but as a mini episode in itself. Push both long form video and 2 min reel on YouTube together from here on."
- Every episode gets ONE vertical 9:16 Short of about 2 minutes (aim 1:50–2:15, never over 2:55) that tells the episode's story on its own: hook line, what/when/where, the key people and facts, ending on a short "Full episode: Ep N" card. Not questions; it may include facts and answers (but not the quiz answers verbatim as a quiz).
- Build: pipeline/build_reel.py + reel_text.mjs with a spec like pipeline/reel_ep37.json (lines = indices of the episode's narration lines, picked to make ~2 min and a complete mini-story; usually the hook, the framing question, dates, 8–12 key-fact lines incl. public-domain image scenes, and the Key-facts line). It cuts those lines (picture, EN voice and music) out of episodes/epNN/epNN.mp4, frames them in the gold card over a blurred copy, adds the EP header and EN + HI caption of each line, and ends on a still CTA card. -14 LUFS. Output shorts/Reel_epNN_mini_episode.mp4.
- Publish TOGETHER with the episode: upload the episode at the slot and the reel right after it (same few minutes), never one without the other. Title: "<Topic> in 2 Minutes: <hook> #Shorts" (under 100 chars); description: 2–3 line summary, "▶️ Full episode: <episode link>", series playlist link, schedule line, Images line, #Shorts #IndianHistory #UPSC. After both are up, put the reel link in the episode description ("🎬 2-minute version: …").
- The question Shorts (build_q.py) and the Wed/Sat "Did you know?" fact Shorts are no longer made by the episode runs unless Ujjwal asks again.

## Upload route (from 8 Dec 2026)
1. Zapier YouTube upload_video (connection 02ae6a33-dd23-8e59-afba-1e59553f57c6 only), one retry after 10 min if "throttled".
2. If that fails: vidIQ (channel UCT0rRfdaL2x4Rni2hyN4Vgg connected, canPublish true): vidiq_video_upload from the raw GitHub URL → vidiq_social_post_draft_create (YOUTUBE, categoryId 27, public) → vidiq_social_post_publish. YouTube posting through vidIQ costs no credits. Custom thumbnails through vidIQ need a phone-verified channel.
3. Thumbnail, Hindi localisation, quiz comment and Short-description link still go through Zapier API requests (these were not throttled).
4. IMPORTANT (8 Dec 2026): the direct Zapier YouTube tools (youtube_upload_video, youtube_make_api_*_request) run on the DEFAULT connection = Landmark Trials channel; an X-Zapier-Connection-Id header does NOT switch accounts. Always call execute_zapier_write_action / execute_zapier_read_action with selected_api YouTubeV4CLIAPI, connection_id 02ae6a33-dd23-8e59-afba-1e59553f57c6 (upload_video, upload_video_thumbnail, _zap_raw_request with tool_name youtube_make_api_mutating_request).

## Reach rules (from 8 Dec 2026)
- **Every episode goes out with its own question Short.** Never publish an episode without its Short; the Short links the episode, and the episode description links the Short-friendly playlist.
- **Playlists:** add every episode to "All Episodes in Order" (STATUS.json playlists.all_in_order) and to its era playlist. Stone Age episodes → playlists.stone_age. When a new era starts (Indus Valley, Vedic, Mahajanapadas, Mauryas …), create a public era playlist titled "<Era> | <Hindi> | UPSC Ancient/Medieval/Modern History", record its id in STATUS.json, and use it from then on. Add each episode's Short to the era playlist too is NOT needed.
- **Search-friendly titles:** lead with the searchable topic name, then the hook, then "| India: The Full Story Ep N". Keep under 100 characters. Tags always include "UPSC history" plus the era and key site/ruler names, in English and Hindi.
- **Description:** after the summary add "📝 Quick revision (UPSC/SSC):" with 3–4 one-line facts from the episode, and a line "▶️ Watch the full series in order: https://www.youtube.com/playlist?list=<all_in_order>".
- **Hook first:** open the episode with the narrated hook line, then a short 3-second brand sting (LEAD ≈ 3 s, not 6.5 s).
- **Thumbnail test:** make one alternative thumbnail (Adobe Express by default; Canva only if Adobe fails), different 3–4 word text, same art, and send Ujjwal its link so he can run YouTube Studio "Test & compare".
- **Share line (12 Dec 2026, Ujjwal) — EVERY episode:** the last narration line (on the end card, just before "Subscribe") says: "Share this video with your history-buff friend, or anyone interested in Indian history." Hindi: "यह वीडियो अपने इतिहास-प्रेमी दोस्त के साथ, या भारतीय इतिहास में रुचि रखने वाले किसी के साथ ज़रूर शेयर करें।" Show it on screen too (EN + HI) on the end card. Also add it to the YouTube description (EN and HI) right after the series playlist link: "🤝 Share this with your history-buff friend or anyone interested in Indian history." / "🤝 इसे अपने इतिहास-प्रेमी दोस्त या भारतीय इतिहास में रुचि रखने वाले किसी के साथ शेयर करें।"
- **Comments:** every run reads new comments on the 5 latest videos and replies (as the channel) to genuine questions, quiz answers and praise: short, warm, in the commenter's language, facts only. Skip spam, abuse and political arguments; never reply to our own comments; one reply per comment.
- **Extra fact Shorts:** on Wednesday and Saturday, the morning run also makes a 20–30 s "Did you know?" Short (calm style, one surprising fact from any posted episode, not the quiz answers) and posts it right after the episode; it links that episode.

- **Added 12 Dec 2026 (Ujjwal approved):**
9. OUTLIER RESEARCH before writing each episode (free, via Zapier YouTube raw GET on connection 02ae6a33…): search.list part=snippet, type=video, q=<episode topic> (once in English, once in Hindi), order=viewCount, maxResults=25, relevanceLanguage en / hi, publishedAfter = 2 years ago; then videos.list part=statistics for those ids and channels.list part=statistics for their channels. An outlier = views at least 3x the channel's subscriber count (channels under 200k subs). From the top 3–5 outliers, note what the title promises (mystery, number, "lost", "first", a question), the hook idea and the thumbnail words, and use that ANGLE for our title, hook line, cover words and Short questions. Never copy their titles or facts; keep our chronological order and our own researched facts. Save the outlier list (title, views, subs, ratio, url) to episodes/epNN/outliers.md. vidIQ outliers tool is an option only when vidIQ has credits.
10. MORE LANGUAGES: besides en and hi, add localizations ta (Tamil), te (Telugu), bn (Bengali), mr (Marathi) to every episode with videos.update part=localizations. Each: title = natural translation of the English title (keep site and people names) + " | India: The Full Story Ep N" (under 100 chars); description = a 1–2 sentence translated summary, a blank line, then "▶️ " + translated "Watch the full series in order" + ": https://www.youtube.com/playlist?list=PLY_QE-2Q_8yg", then "📅 9:30 AM & 9:30 PM IST", then the share line translated (🤝 …), then the English chapter list copied from the English description. part=localizations REPLACES all localizations, so always GET the current ones first and send en + hi + the new four together. Store the strings in localize/epNN.json. (Episodes 1–12 done/queued from localize/i18n_1_12.json.) ALSO SHORTS (Ujjwal, 2 Jan 2027, 'specially Hindi'): every Short (question Short and fact Short) gets the same hi, ta, te, bn, mr localizations (title = translated question/fact + ' #Shorts', under 100 chars; description = translated 1–2 lines + the full-episode link + playlist link + the images line), Hindi first and never skipped; keep defaultLanguage en.
11. Auto-dubbing is Ujjwal's YouTube Studio setting (Settings > Channel > Advanced > Allow automatic dubbing); nothing to do in runs.

## Depth and sources rule (12 Dec 2026, Ujjwal)
Episodes must be detailed enough to be genuinely useful for study, not just a teaser.
- Length: 5–7 minutes (never under 5, never over 7). Script about 45–60 narration lines.
- Depth: besides the story, cover the key facts an exam student needs: dates, places (with modern state/district), who excavated or recorded it and when, key finds or features, why it matters, and what is still debated (present debates neutrally). Add a "Key facts" or "Remember" scene before the quiz.
- Research before writing, from these sources (open the pages, do not rely on memory):
  - old NCERT history textbooks (e.g. Class 6 "Our Pasts", Class 11 "Ancient India" by R. S. Sharma, Class 12 "Themes in Indian History"),
  - Wikipedia (as a starting point; confirm key facts elsewhere),
  - Archaeological Survey of India (asi.nic.in and its circle sites),
  - and similar reliable sites: UNESCO World Heritage, harappa.com, national/state museums, IGNCA, Britannica, university or journal pages.
- Keep a sources file episodes/epNN/sources.md listing every page used (title + URL) and which facts came from it. Put the main sources in the YouTube description under "📚 Sources" (names, and links where useful).
- Quiz and Quick revision facts must come from these sources.

## Tool rule: Adobe by default, Canva only where needed (12 Dec 2026, Ujjwal)
- Adobe is the default for all design, art and image work: cover art (Adobe Stock), the cover itself (HTML -> Adobe Express, see "Cover via Adobe"), the alternative A/B cover (second page of the same Express doc), image fixes (crop, grade, generative expand, background removal) and any other graphics.
- Canva is used only for covers, and only when Adobe cannot do the job in that run (Adobe tools missing, or the Adobe export or download fails). Then copy template DAHdPY7mKxA as described below. Do not use Canva generate-image or other Canva tools for anything else.
- Note: Adobe's connector here has no text-to-image; art comes from Adobe Stock (free assets only, unless Ujjwal says otherwise), edited with Adobe image tools if needed.
- Always say in the run message which tool made the cover and why, if Canva was used.

## Public-domain visuals rule (Ujjwal, 25 Dec 2026, approved for main videos AND Shorts) — from Ep 30
Use MANY real historical visuals in the main video: paintings, manuscripts and historic texts (book pages), old drawings and depictions, old photographs (e.g. early ASI excavation photos), coins and objects, old maps. ONLY public-domain or CC0 material, best-matched to what the narration says at that moment (same site, object, person, text or period; never a generic or wrong-period image passed off as the thing). Aim for a real image in at least half of the scenes (about 12–20 per episode), keeping the animated maps for geography.
Sources (tested from the build workspace, 25 Dec 2026) and tool: pipeline/pdimg.py
- Wikimedia Commons: `python3 pdimg.py article "<Wikipedia article>"` lists PD/CC0 files used in that article (checks each file page's licence; skips CC BY / CC BY-SA). `category "<Commons category>"` also works. Commons *search* and the API are often "too busy"/rate-limited from the workspace, so go through article/category pages. Download with `pdimg.py get <upload.wikimedia.org url> out.jpg`; Wikimedia may refuse big originals (429 robot policy): then pick another file, pace downloads (1–2 s apart), never hammer.
- Cleveland Museum of Art (`pdimg.py cma "<query>"`, CC0), Art Institute of Chicago (`pdimg.py aic "<query>"`, public domain), Library of Congress (loc.gov `?fo=json`, "No known restrictions"), Internet Archive (pre-1929 books: find a passage with https://<server>/fulltext/inside.php?item_id=ID&doc=ID&path=DIR&q=WORD, then fetch https://archive.org/download/ID/page/n<N>_w1600.jpg — check neighbouring n values, the index can be off by one).
- Indian archaeology: early Archaeological Survey of India photographs and reports (pre-1950s) are generally public domain and many are on Commons with PD tags — use them when the file page says Public domain. Do NOT take images from asi.nic.in or other modern government/museum sites unless the page states a public-domain/open licence.
- Never use: modern photos without a PD/CC0 licence, CC BY-SA (unless Ujjwal later allows it with attribution), stock sites, film/TV stills, other channels' images.
How it looks (reference implementation: pipeline/pd_trial.mjs, the Ep 30 trial): the image sits in a gold double frame over a blurred, darkened copy of itself, slow Ken Burns (zoom ≈7 %, slight pan), light warm grade, 0.6 s crossfades; bilingual title tag bottom-left (Playfair EN + Noto Devanagari HI); a small credit line bottom-right ON SCREEN for every image: "<what it is> · <creator/source, date> · Public domain|CC0 · <where from>". For a historic text, frame the passage and sweep a gold highlight over the exact lines the narrator quotes.
Records: save every image used in episodes/epNN/media_credits.md (file, what it shows, source page URL, licence) and add a "🖼️ Images" block to the YouTube description ("Images: public domain / CC0 — Wikimedia Commons, Cleveland Museum of Art, Internet Archive …", with the main source links). If no fitting PD image exists for a scene, keep the animated scene — never force a wrong picture.

SHORTS too (approved 25 Dec): the question Short and the "Did you know?" fact Shorts also use these public-domain images. In the question Short, each question card may show either an episode clip or a best-matched PD image (prefer the PD image when one fits the question without revealing the answer), in the same gold card, with a slow Ken Burns on the image (vertical 1080x1920: fill the card from a centred crop, or contain the image over its blurred copy) and a small credit line inside the card ("<what> · <source> · Public domain|CC0"). Fact Shorts should be built around one strong PD image (painting, old photo, text page with the gold highlight). List the Short's images in its description ("Images: public domain / CC0 — …").

## Growth rules from the channel analysis (Ujjwal, 2 Jan 2027 — "implement all")
Data (22 Nov–2 Jan): Shorts = 89% of views and 11 of 14 subs (57% watched); long episodes watched only 22% (avg 79 s); traffic 82% Shorts feed, 9% search, suggested 44 views, playlists 1; no 18–24 viewers; US 31% / India 27%; best Shorts open with a striking FACT + NUMBER, not a vague question; exact exam terms (Hathigumpha, dolmen, menhir) bring search views.
1. MORE SHORTS PER EPISODE (every run): (a) English question/hook Short posted 15–30 min before the episode; (b) a HINDI version of the same Short (Hindi voice hm_omega, Hindi on-screen text, Hindi title + "#Shorts", Hindi description with the episode link) posted right after the episode is up; (c) the "Did you know?" fact Short EVERY morning run (not only Wed/Sat), posted right after the morning episode. All three with public-domain images per the visuals rule.
2. HOOK STYLE for every Short: the first line (spoken and on screen, in the first second) is a striking fact with a number or a superlative ("Someone made this tool 1.5 million years ago 🤯", "This king asked Greece for a philosopher"), then the questions; a real image on screen from frame 1; 20–25 s. Titles = that fact + emoji + #Shorts, never a vague yes/no question.
3. FIRST 30 SECONDS of every main episode: open on the episode's single most striking public-domain image and a one-line promise of the payoff; brand sting at most 2 s; the story starts by 0:20; no slow map establishing shots before 0:30. Keep the 5–7 min length but cut any slow passage; put a mid-episode "coming up" line around the middle.
4. EXAM TERM FIRST in every title (English and Hindi): start with the exact searchable name (inscription, site, ruler, text — e.g. "Hathigumpha Inscription: Kharavela …"), then the hook, then "| India: The Full Story Ep N". Put the same terms in the first line of the description and in tags.
5. EVERY SHORT links to its episode: description line 1 = "▶️ Full episode: <link>", and post a channel comment on the Short with the episode link. (The "Related video" button on a Short and end screens on episodes can only be set in YouTube Studio — list them in the run message for Ujjwal, or set them in Studio via the browser when a browser tool is available.)
6. NO GAPS: if a run cannot build the episode, still post a fact Short so the channel never goes a day silent, and tell Ujjwal.
7. Cross-posting Shorts to Instagram/Facebook: only to an Instagram/Facebook account that belongs to THIS channel. None is connected yet (the Buffer Instagram "landmark_trials.surg" is Ujjwal's surgery account — never post history content there).
8. Channel home page (done 2 Jan 2027 via channelSections): All Episodes playlist, "Watch by era" playlists, popular uploads. When a new era playlist is created, add it to the "Watch by era" section (channelSections.update).

## Cover (thumbnail) rule (from 9 Dec 2026, Ujjwal)
Every cover must look like the covers of Episodes 1–4, with colour grading as close as possible to the Episode 1 cover (Canva DAHbo61inNM): near-black background, warm amber/gold light, high contrast, painted/photoreal art (never flat vector drawings).
How to make it (no Canva AI design credits needed):
1. Art: Canva generate-image, prompt ending "cinematic, near-black background, warm amber and gold light, high contrast, painterly-photoreal, left third dark and empty for title text, no text".
2. Copy the template design DAHdPY7mKxA (Episode 7 cover, built from the Episode 1 cover) with copy-design.
3. read-design with open_transaction, then edit-design: update_fill on the full-page image element (…-LBbBcqqRcB5fsHJp) with the new art; replace_text "ep N" in the gold badge (…-LBQ7t8375lr9Vvr1); two-line title in the same heavy condensed font: line 1 gold #ffbd3c (…-LBCP52FHSVJ5hC9R), line 2 white (…-LB1CyzzVz3FJ1gnV), 1–3 words each, all caps style, a question or a hook.
4. Hindi line (rule, 9 Dec): under the white line add a Hindi version of the hook (2–4 words) with add_text at top 525, left 44, width 760, then format_text font_size 70, bold, colour #ffd27a, line_height 1.2 (the template DAHdPY7mKxA already has it: element …-LBcyyJxLgyyX2qY9, just replace_text it).
5. Grade and brightness (9 Dec: "a little more visible"): the full-page warm overlay (…-LBMHKh57PspFKGD3) is #3a1a02 at 0.15 for warm art; for cool/blue art use #5a2a04 at 0.3. The six stepped dark rectangles making the left-side fade sit at about 0.08–0.10 each: keep them light. The art must stay clearly visible.
6. Look at the thumbnail, commit, export JPG 1280×720, and set it on YouTube with Zapier upload_video_thumbnail using the export URL (Zapier can fetch it). Record the design id in STATUS.json canva_thumbnail_designs.
If Canva generate-image is out of credits, say so in the run message and reuse the closest earlier art rather than drawing a vector cover.
7. No repeats (12 Dec, Ujjwal): a cover must never reuse the art of either of the two previous episodes. Art source order: Adobe (Stock; Firefly if it becomes available), then Canva generate-image only if Adobe has nothing usable, then vidIQ image generation. If none has credits, say so in the run message and build the cover from the closest *different* art; never the same picture as the last two covers.

### Cover via Adobe (working method, 12 Dec)
Adobe Stock search -> asset_license_and_download_stock (free assets) -> HTML 1280x720 in Ep1 style (template: covers/covers_10_12.html; Typekit kit mdh2fue: oswald + yantramanav for Hindi) -> html_export_readiness_skill -> export_html_to_express -> download_design image/jpeg -> Zapier upload_video_thumbnail (connection 02ae6a33…) with the to.adobe.com URL. Never reuse a Stock id used by the previous two episodes.

## Trial Shorts (from 22 Dec 2026, Ujjwal approved)
One extra "trial" Short a day at about 13:00 IST, built by its own scheduled task (starts 11:17 IST), separate from the episode runs. Goal: find which Short formats grow the channel.
- Same calm look and rules as the question Shorts: dark-and-gold, Onyx voice (Hindi-first format: hm_omega), soft pad, gentle chime, no whooshes/zaps/rapid cuts, no character. 9:16, 20-35 s, -14 LUFS. Facts only from posted episodes' sources.md; never reveal an episode quiz answer or a question-Short answer. Art/graphics: Adobe by default (tool rule).
- Formats, rotated in this order (each twice over 14 days), state kept in STATUS.json "trial_shorts":
  1 map (Map in 30 seconds: an empire/kingdom grows on the gold map)  2 myth (Myth vs fact)  3 object (What is this object? slow zoom on an artefact, answer at the end)  4 rapid (Exam rapid-fire: 3 UPSC one-liners with answers, from older episodes)  5 hindi (Hindi-first: Hindi voice, EN on-screen)  6 era (Era in 30 seconds timeline recap)  7 story (one dramatic moment in 20 s)
- Build from the episode renders (re-render clips from pipeline/epN.mjs stills/chunks or cut from episodes/epNN/epNN.mp4) with pipeline/build_q.py-style framing or a short custom renderer; save spec pipeline/trial_<NN>_<format>.json, video shorts/trial/Trial_<NN>_<format>.mp4.
- Description: hook line, the episode link it comes from, "▶️ Full series in order: https://www.youtube.com/playlist?list=PLY_QE-2Q_8yg", "📅 New episodes daily at 9:30 AM & 9:30 PM IST", hashtags #Shorts #IndianHistory #UPSC, and a last line "trial-<format>". Title under 100 chars ending " #Shorts". Category 27, public.
- UPLOAD: Zapier upload_video only (connection 02ae6a33…, never the default). If throttled, retry once after 10 min, then SKIP posting (keep the file in the repo, log "skipped: throttled"). Never use vidIQ for trial Shorts: its free plan's 3 uploads/day are reserved for the episodes and their question Shorts.
- Measure: each run GETs videos.list part=statistics for every trial Short posted 2-8 days ago and logs views/likes/comments at ~48 h and ~7 d in STATUS.json trial_shorts.log. Sunday runs send Ujjwal a ranking by format. After 14 trials: keep the top 2 formats as regular Shorts, replace the rest with 2 new ideas (tell Ujjwal first).

## Kaz Studio styles (Ujjwal, 2 Jan 2027) — from Ep 44, approved on the rendered Ep 44
Ujjwal chose three styles from the Kaz Studio Free plugin ("use those … for next video"; after the preview: "slow down the motions, they feel very rushed"; on the rendered Ep 44: "looks good"). Use them in every episode, recoloured to the series' dark-and-gold look, ALONGSIDE the public-domain image scenes (never instead of them):
- **Map route**: a tilted gold map; a glowing route draws itself stop by stop across the whole narration line (EN + HI labels), the camera follows the moving dot and then pulls back slowly, a pin drops at the destination, a year-counter card (top left) and a destination card (place · district, state · what is there, top right). For journeys, invasions, campaigns. Aim for 2–3 per episode.
- **Motion cards**: one calm card per narration line (no fast beat cuts): soft landing (~1 s), year count-up (~2 s), gold underline, then a source chip, or rows/chips appearing one at a time. For successions, dates and "why it happened". 1–3 per episode, e.g. before the Key facts scene.
- **Flat Kurzgesagt-style globe**: flat globe lit from one side with a glow, stars, label pills popping in one at a time, a dashed arc, one hero tag and one low caption (EN + HI). For "where did they come from" and "what came after". 1–2 per episode.
Timing must stay SLOW and calm (no whip cuts). Every number and claim must come from sources.md. Never use the plugin's character styles (stick figure, GrowKaz stickman, 2D Motion, detailed animation): the 19 Dec no-character rule stands.
How (reference: Ep 44): in pipeline/epNN_lines.py give a line a 4th element with a clip id ('route1', 'cards1', 'flat1' …; its 3rd element is a plain fact card as a fallback); write pipeline/kaz_styles/epNN_kaz.py with the clip specs (copy ep44_kaz.py: stops with lon/lat, years, cards, pills, captions; a clip can span two lines); after the episode render, `python3 kaz_styles/epNN_kaz.py <episode dir>` writes the specs with their durations from segments.json, `node kaz_styles/kaz_render.js kaz_<id>.json kaz_<id>.mp4` renders each clip (Playwright, 30 fps), and ffmpeg overlays every clip on the episode video at its segment start (enable between start and end) before the audio mux. Check stills of each clip (labels inside the frame, the destination pin on screen, no overlaps) before the full render. The reel can cut these scenes like any other line.
