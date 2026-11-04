# Task3 UI/render/gallery review

Review snapshot: `/tmp/duskbound-overhaul-ui-review.diff`, checked against the wave-overhaul design and Task3 of the implementation plan on 2026-11-04. Production files were read only. No browser or full-suite run was performed; parent owns browser QA, and the model is separately reviewed.

## Verdict

**Ready to merge: with fixes.** No Critical issue found in this scope. Three Important/P2 defects remain below. Task3 is substantially implemented, but comparison accuracy, modern upgrade descriptions and support-scaled VFX boundaries do not yet meet the specification.

## Strengths and spec alignment

- The actual start button routes through class → 20-starter picker → `createRun({mode:'waves', startingSkill})`; the HUD uses ES rather than Mana.
- Phase routing covers paused loot, intermission, victory and endless. Loot actions call the atomic public model API and display failed actions without dismissing the dialog.
- Inventory offers filtering, sorting, inspection, equip, drop and unequip. Learned skill replacement and support rewiring use the public model APIs.
- Minimap markers project actual world coordinates and terrain, and the map panel does not capture movement pointer events. Desktop/mobile action controls call the same flask/dash/shrine APIs.
- Expanded VFX consume real jobs, projectiles, effects, grounds and minion actors. The simulation clock controls their animation. Gallery provides 20 isolated skills plus four combinations capped at four skills, with the fixture disclosed in the page.

## Important issues

1. **[P2] Inventory comparison silently shows no stat change for valid full-bag swaps.** `games/duskbound/item-ui.mjs:71` always projects the item through the ground-pickup `resolveLoot` path. For an item already in inventory, that path does not remove its current bag slot before checking room for displaced gear, unlike `equipInventory`. Reproduction: paused wave run, body with `maxHp:10`, bag containing a body with `maxHp:100` plus 59 fillers. `equipmentProjection` returns life `67 → 67`; `equipInventory` succeeds, retains 60 items and results in life `157`. The inspection therefore says permanent characteristics do not change for an actual +90 life swap. Project inventory items via `equipInventory` on the clone and handle unsuccessful projections explicitly. This violates the required useful item comparison and full-bag behavior.

2. **[P2] Level-up cards show legacy support behavior for modern compatible skills.** `games/duskbound/app.mjs:183` reads descriptions from `UPGRADES`, which retains the old descriptions of the original eight supports. The build details correctly use `SUPPORT_GEMS`, so the two screens disagree. Reproduction: a wave run starting with Arc has `supportTargets(run,'unleash') === ['arc']`; the selectable Unleash card says only “+1 вращающийся клинок Blade Vortex за ранг”, while applying rank 1 gives Arc `repeats:1`. The real 20% repeat penalty is also absent from the card. Use the modern catalog description for modern support choices (and equivalent modern text in the target step). The spec requires applicability and penalties to be displayed honestly.

3. **[P2] Pre-impact Slam/Bladefall circles ignore AoE supports.** `games/duskbound/expanded-vfx.mjs:21` and `:22` draw pending-job circles using `job.skill.radius` (or half that value for Bladefall), while the actual damage geometry in `expanded-skills.mjs` uses `skill.radius * skill.area`. Reproduction: Slam with rank-3 Increased Area has `radius:110`, `area:1.6`, actual damage radius `176`; a recording Canvas context observes the pending-job circle at `110`. Concentrated Effect produces the reverse mismatch. Include `skill.area` in these pending boundaries; retain the same correction in reduced effects. This violates readable damage areas and support-induced geometry changes.

## Independent verification

Targeted Node probes imported the current public model and UI projection modules, then reproduced issues 1–3 with explicit fixtures. The VFX probe recorded Canvas `arc` radii without a browser. The comparison probe separately executed the actual inventory equip API, rather than deriving the expected swap result through the preview algorithm. No production state or tests were changed.

The existing implementation report records syntax checks, minimap/item adaptation tests and partial desktop browser QA. This review does not independently confirm all 20 gallery scenes, keyboard modal focus behavior, actual loot interaction, mobile/landscape layout, browser console state or screenshot quality. Those remain with the parent's browser acceptance pass; this is not a claim of complete Task3 acceptance.

## Re-review after fixes — 2026-11-04

**Updated verdict: approved in the reviewed UI/render/gallery code scope; all three P2 findings above are closed.** This section supersedes the original “with fixes” verdict. No remaining Critical/Important finding was identified in the fixes and related integration changes inspected.

- `item-ui.mjs:72` now projects bag-owned items via `equipInventory` on an independent clone. Ground-pickup projection retains `resolveLoot`, propagating its `canEquip` result and actionable error to the comparison text. The full-bag regression independently expects life `67 → 157` and verifies the original run remains unchanged. An additional probe confirmed a blocked ground swap at 60/60 reports `canEquip:false` and a room error.
- `app.mjs:176` selects `ACTIVE_SKILLS`/`SUPPORT_GEMS` before the legacy definition. The modern Unleash definition displayed in the first choice step includes repeat behavior and the 20% repeat penalty. The second step names the chosen support and target rather than repeating the obsolete effect description.
- `expanded-vfx.mjs:21–22` now uses the complete `radius * area` footprint for pending Bladefall/Slam/spike circles. The regression checks known expanded radii `176`, `56`, `76.8` in reduced effects. An independent normal-effects probe with Concentrated Effect confirmed Slam radius `82.5`.

Re-ran only the directly affected tests: `node --test tests/duskbound-expanded-vfx.test.mjs tests/duskbound-item-adaptation.test.mjs` — **3/3 passed**. No full-suite or browser run was performed in this review.

Also read the related build-focus and gallery metrics changes. Initial build opening invokes modal focus; refreshing retains a stable inventory/gem focus key. The gallery's visible `<output>` calculates casts from model counters and damage from actual target HP loss, resets with each scene and leaves the source fixture disclosed. These changes introduce no additional actionable code finding. The parent reports browser damage checks for all 20 isolated skills and four combinations; that browser evidence was not independently reproduced here. Responsive layout, screenshots and browser interaction acceptance remain the parent's verification scope.
