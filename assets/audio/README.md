# Sounds for the portfolio

Drop files into this folder, then run `node scripts/make-audio-manifest.cjs` (it rewrites manifest.json).
Any sound that is missing falls back to a procedural one, so you can add files gradually.

Format: MP3 (or OGG), 96–128 kbps. Loops must be seamless (no click at the loop point). Keep the whole folder under ~8 MB.
Use CC0 / royalty-free sources (freesound.org, pixabay.com/sound-effects, zapsplat.com) and keep a note of authors/licences.

## Ambience loops (30–90 s, stereo, calm, no sudden loud events)
| file | what |
|---|---|
| amb_island_day | wind in grass and fir trees, distant birds, very calm |
| amb_island_night | crickets, soft night wind, rare owl |
| amb_castle | big stone hall room tone, faint reverb, distant soft pad |
| loop_river | gentle flowing stream (heard near the river / falls) |
| loop_fire | campfire crackle (heard near the campfire) |

## Footsteps (each 0.15–0.5 s, mono, 3–4 variants: `_1`, `_2`, `_3`, `_4`)
| file prefix | surface |
|---|---|
| step_ground | gravel / dry soil path |
| step_snow | snow crunch |
| step_stone | castle stone floor (dry, no echo) |
| step_water | wading in shallow water |
| step_grass | grass (optional) |

## Interface
| file | what |
|---|---|
| ui_ready | soft chime when the world opens (1–2 s) |
| ui_open | page opens: soft whoosh / page turn (0.5–1 s) |
| ui_close | page closes (0.4–0.8 s) |
| jump | short light jump (0.3 s) |

## Per-page atmosphere loops (30–60 s, quiet, they play under the page)
page_about, page_projects, page_skills, page_experience, page_socials, page_resume, page_contact,
page_forest, page_telescope, page_hood, page_wizard, page_traveler (the last five are optional).

## Current files (v14)
No procedural sounds are left: a missing file is simply silent.

| file | where it plays |
|---|---|
| amb_island_day / amb_island_night | island, day / night (world only) |
| loop_river | only near the waterfall (south end of the river), radius 11 m |
| loop_fire | only near the campfire, radius 9 m |
| step_ground_1..6, step_snow_1..4, step_water_1..4 | footsteps; snow = the winter glade in the west |
| jump, jump_water | jump on land / in the river |
| ui_ready, ui_open, ui_close | world opens / a page opens / a page closes |
| page_projects, page_experience, page_resume, page_about | quiet loops under that page |
| page_skills_intro | Skills crystal intro |
| page_experience_intro, page_experience_crumple | Experience: 3-2-1 countdown, paper crumpling |
| page_resume_flip, page_resume_stamp | Resume: each page turn / the stamp hitting the paper |

Still missing: amb_castle, step_stone_*, step_grass_*, page_socials, page_contact, page_skills, page_forest/telescope/hood/wizard/traveler.
Page sounds are requested by the page with `window.pfSfx('page_<id>_<what>')` (pages/page-audio.js).
