# Claude Review Log — Black Tide (make.fun: best-pirate-game-20261130-1000)

Reviewer: Claude Opus 5.5 (`claude-opus-5-5`) via Sub2API (`custom.sub2api`).
Gate set by Kai: **≥ 90/100** before submission. Each round the reviewer read
the code and the four screenshots, verified the claimed fixes, re-scored the
same five criteria (completeness in screenshots, fun/depth, feel/polish,
look/originality, code structure), and listed remaining concrete fixes.
Every fix below was implemented and re-verified (screenshots re-shot,
playtest re-run with no JS errors) before the next round.

| Round | Score | Headline outcome |
|------:|------:|------------------|
| 1 | 72 | Baseline. Fixes: real wind model with live tailwind/headwind readout, cargo crates slow the ship until sold (C), crew loss below half hull slows turning/reloading, rum barrels restore a sailor. |
| 2 | 78 | Fixes: galleons fire a 5-ball spread broadside, brigs cut across the bow, sloops ram; wave-clear bonus +100 × wave; score-win at 2,500 checked every frame. |
| 3 | 83 | Fixes: player sink animation on defeat (1.6 s drain, then defeat screen), defeat sound centralised on one flag, camera shake applied before the clamp. |
| 4 | 83 | Fixes: ambient sea audio (brown-noise wash with breathing LFO, M mutes it), fresh-salvage toasts with a backing panel, wind compass readout in the HUD. |
| 5 | 79 | Fixes: demo scenes made deterministic (`?seed=&scene=&autostart=&freeze=`), cannon arc drawn on the water, minimap viewport rect. Reviewer strictness varies between rounds; the score fell even though verified fixes landed. |
| 6 | 84 | Fixes: title screen lists all controls, hint bar at the bottom of every screen, `data:,` favicon (kills favicon 404s), README demo parameters documented. |
| 7 | 87 | Fixes: enemy hull bars, Foemen counter in the top bar, wave-start toasts, crew & cargo panel with live stats. |
| 8 | 83 | Remaining items: richer ship sprites, better audio, wave stat ramp, toast clobber, defeat screenshot (not possible — rules cap at 4 shots). |
| 9 | 87 | Verified: enriched ship sprites (deck planks, gun ports, bowsprit, curved sails with seams + crow's nest), layered cannon boom / crunchy hit / coin arpeggio, +10% hull / +5% speed per wave tier, merged wave-clear toast. |
| 10 | 89 | Verified: `ramCooldown` initialised in the Ship constructor, wave-clear pause removed (balls capped at 0.3 s life when no foemen are left), README distinguishes rum pickup (+8 hull) from drinking with E (+15). Two round-9 claims corrected: sails are drawn in ship-local space under `ctx.rotate(heading)` so they always face the bow; the 4-shot cap forbids a defeat screenshot. |
| 11 | **91** | **Gate passed.** Verified: retreating enemies no longer fire (`retreatTimer <= 0` guard), `ship.counted` declared in the constructor, swell arcs rotate with the wind angle, low-crew warning re-arms only above 8 crew. Breakdown: completeness 18/20, fun/depth 22/25, feel/polish 22/25, look/originality 16/20, code structure 10/10. |

## Round 11 remaining suggestions (not implemented — gate already passed)

1. Island collision feedback: add camera shake + particle burst on the island bump.
2. Title screen ship: draw the player ship on the title screen for a stronger cover.
3. Within-wave escalation: stagger enemy spawns instead of all at once.
4. Crew warning threshold: `drawCrewPanel` colours crew red at ≤ 6 while the
   `crewFactor` penalty is linear from 12 — thresholds could be aligned.
5. No touch/mobile support (desktop bounty, not a blocker).

## Reviewer notes worth keeping

- Scores oscillated between rounds (72 → 78 → 83 → 83 → 79 → 84 → 87 → 83 →
  87 → 89 → 91) even when every claimed fix was verified in code; the reviewer
  is stricter on some rounds than others. The trend and the final 91 are what
  count, not any single round's number.
- Two reviewer claims were wrong and were corrected in the following round
  rather than "fixed": the sails-facing-backward claim (round 9) and the
  "dead `state.clearing`" claim (round 9 — it is consumed by `drawTopBar`).
- No reviewer round found a game-breaking bug after round 3; rounds 4–11 were
  polish, depth and visual fidelity.
