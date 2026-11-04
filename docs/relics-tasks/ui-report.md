# Rifts & Relics UI handoff

Root UI frozen for scoped review, baseline b9d438d; model covered separately. Requirements: Task2 in the plan and design spec. No commit/publication yet.

Implemented: dynamic26starter picker;6real skill VFX plus two combination scenes; wallet/forge with rarity/count/balance previews and paid public actions; socket effects and destructive replacement copy; three charm slots with charges/timers/chosen slot; new unique atlas and separate adaptedStats/rune lines; actual-coordinate encounter/resources minimap; nearest E/mobile action; four biome palettes/decor; allowlisted cosmetic discovery collection; real actual-HP-loss summary. Pauses use run.time. Original source JSON unchanged. Existing inventory filters/sort/inspection/comparison retained, charms filter added.

New modules relics-ui.mjs/relic-vfx.mjs. Existing app/item-ui/overhaul-ui/profile/minimap/skill-vfx/render/showcase/bestiary integrated. CSS extends engraved palette, responsive portrait/landscape. Isolated QAfixture preissues resources transparently and uses real model forge/equip/resolve actions, without touching player save. Responsivefixture now switches between realgame and workshopfixture using visible controls. Fingerprint script includes the workshopfixture's import map so cached module versions stay coherent.

Verification performed:
- Profile discovery migration RED→GREEN; corrupt/old/malformed/unknown/duplicate IDs rejected without blocking play.
- New minimap encounter/resource geometry RED→GREEN with independent expected world-coordinate projections.
- Focused `node --test tests/duskbound-profile.test.mjs tests/duskbound-relics-ui.test.mjs tests/duskbound-minimap.test.mjs`:10/10.
- Two presentation tests: reduced effects preserve actual bomb/orb/comet warning radii; paused-time drawing repeats and never mutates model, finite geometry checked. Combined latest profile/UI/VFX run10/10 (minimap existing2 excluded from this command).
- Actual browser main menu→collection0/23→26starters→Comet→playing→build, no console errors.
- Browser gallery each six new skills actual damage observed: FrostBomb788 at1.1s, FlameWall47/.5s, OrbStorms178/.8s, BallLightning395/.4s, Comet930/.8s, IceStrike386/.4s on disclosed rank4 mannequins. These are fixture observations, not independent damage balance oracles. Conduit combo rendered with wall/stationary/moving orbs/real bolt paths. No console errors.
- Actual browser workshop: Transmutation normal→magic1 (8→7); Alchemy→rare4; Exalted twice→6 (8→6, disabled); Chaos replaces one with count6 (8→7); HP stays20/57. StormRune3→2 then Desert3→2 replaces it, Storm remains2 (no refund), runesInstalled2. Ruby explicit slot1 leaves bag and reports40/40. Goldrim stash adds exactly1discovery; unique forge disabled, socket still possible; source and adapted rows separate.
- Initial atlas icon had empty-span width0, observed visually; explicit52pxcompact/80pxfull fixes it. Fresh browser read confirms52×52 correct atlas URL. No source image editing.
- Realgame iframe390×844:26cards; starter scrollWidth390, build dialog366/forge330, no horizontal overflow.844×390 build dialog820, scrollWidth844.
- Workshop iframe390×844:body scrollWidth390/forge354, actual Transmutation still spends1, HP20/57.844×390 bodyWidth844/forge808.

Limitations: no exhaustive physical-mobile-device or all-browser performance study; source-coded mannequin/workshop scenes are labeled fixtures, not proof of campaign balance. Final whole-feature review/fresh suite/release byte check pending. Browser proof images and final report added by root after release verification.

## Scoped review fixes (frozen)

All four findings in ui-review addressed in one root wave:
- Important Ball Lightning reach: added real o.radius ring in both regular/reduced rendering. Existing warning test strengthened with independent90-unit expected orb radius: RED missing70/80/90, then GREEN.
- Important completion/reward notification: helper only accepts actual complete+rewarded, root announces/displays one notice per encounterID, six simulationseconds, explicitly says rewards are on ground. New test RED helper absent, GREEN active0guards/unrewardedcomplete still null. No claim autoacquisition.
- Minor bestiary atlas: shared rules moved to style.css which bestiary already loads; widths/sizes no longer rely on overhaul.css.
- Minor fixture importmap: stamp insertion and removal accept inline head/releaseblocks. Initial idempotence assertion caught retained inline firstblock; removal changed to global unanchored marker matching, then actual post-stamp assertion4/4pages map present/29mappings; re-run byte-identical(idempotent).

Covering command `node --test tests/duskbound-profile.test.mjs tests/duskbound-relics-ui.test.mjs tests/duskbound-relics-vfx.test.mjs tests/duskbound-minimap.test.mjs`:13/13,0failed/0skipped. Two RED failures observed before fixes, not baseline updates. SourceJSON untouched. Main browser additionally activated Strongbox using real500msrightmovement+E, saw warning then guards0/pending0 whilelevelup paused at5s; afterchoice actualrare shield pickup paused at17s, all three gear choicespresent, Q usedonecharge andshowedactivehealing. No injected game state. Final model suite and publicdelivery remain pending.

Additional root pre-release finding: new adaptedStats flavor summaries omitted some actual base numbers(e.g.Goldrim40evasion/Lycosidae100armour35life20%block). Added explicit local numeric rows for supported base modifiers, keeping original source rows and rune rows separate. Independent fixed-value assertions RED→GREEN. Covering profile/UI/VFX/minimap now14/14. This addition is included in final whole-feature review. Fresh browser bestiary sixcells verified80×80/200%300%/correctcellpositions, no consoleerrors, DeathOathactualicon visuallypresent. Long bot runs6newstarters900s:4victory(FlameWall,OrbStorms,Comet,IceStrike),2stillplaying(FrostBombwave10,BallLightningwave9),0dead/0turnguards; these usepublicchoices/nooptionalactivation, not exhaustive balance proof.

Final presentation guard: expanding the minimap hides the auxiliary charm HUD, matching the existing suppression of tips/notices and preventing the new panel overlapping the right-aligned boss map in short landscape view. No model or input change.
