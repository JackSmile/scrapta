# Duskbound wave overhaul implementation plan

> For agentic workers: use superpowers:subagent-driven-development. Continue authorized work without new scope questions. One model implementer at a time; parent owns UI/render/gallery, independent researcher owns only source evidence. No commits/push until all checks/reviews complete.

**Goal:** deliver the approved wave campaign,20selectable starting skills,22supports, paused inventory loot, healing flasks, minimap/dash/shrines and corrected recovery.
**Architecture:** retain existing core battle pipeline, introduce pure catalogs and wave/inventory/recovery modules; modern mode:'waves' explicitly selected by UI. Historical timed mode is compatibility-only. Parent consumes public APIs and observable events, never mutates hidden browser state.
**Tech stack:** vanilla ES modules/Canvas/HTML/CSS/Node tests, existing local graphics.

## Global constraints

Binding spec: docs/superpowers/specs/2026-11-04-duskbound-wave-overhaul-design.md. User latest correction overrides previous pickup proposal: every gear pickup PAUSES and offers Equip/Inventory/Leave.20skills,22supports,4active,5links,60bag,12waves/endless,NO spendableMana. Preserve original source JSON/comments, actor/typed/shield/heart/17uniques/21classes. Work in existing feat/duskbound-survivor; no reset/clean, no external publication during construction.

## Task1: cohesive model overhaul
Files: core.mjs/classes.mjs/encounters.mjs/uniques.mjs and new gem-catalog.mjs/expanded-skills.mjs/run-systems.mjs/recovery.mjs; new tests/duskbound-wave-overhaul.test.mjs and focused cases. Own model only.
- [ ] Snapshot current model under /tmp/duskbound-wave-baseline; run node --test tests/*.test.mjs.
- [ ] Add new public contracts/cases RED first. Registry ACTIVE_SKILLS (20) and SUPPORT_GEMS(22), metadata IDs/tags/name/description/color/max, compatibleSupports(id). createRun({mode:'waves',classId,startingSkill,seed}) validates starter and initializes exactly1skill; invalid ID fallbackclassstarter. activeSkills array max4 separate learned upgrades. setActiveSkill(run,skillId,slotIndex), linkSupport(run,skillId,supportId), unlinkSupport(run,skillId,supportId). Learned support ranks in supportLibrary; no duplicated rank gained by moving.
- [ ] Core exports nextWave(run,modifierId='normal'),continueEndless(run),resolveLoot(run,action) (equip|inventory|leave),equipInventory(run,itemId),unequipItem(run,slot),dropInventory(run,itemId),useLifeFlask(run),dash(run,input),activateShrine(run),getAdaptedNotableStats(run,node). Returns boolean for invalid/action failure, changes phase only on success; APIs may return run for legacy convenience but exports/failure contract documented. All model state serializable except existing callbacks.
- [ ] Observable state: run.mode,wave={number,spawned,budget,active,cleared,campaignWon,endless,modifier,offeredModifiers},inventory[],activeSkills[],supportLibrary{},lifeFlask={charges,maxCharges,remaining,recoveryTotal,recoveryRemaining},dash={charges,maxCharges,rechargeRemaining,invulnerable},shrines[]. run.phase includes intermission and victory; state 'won' only Finish, victory choice checkpoint cannot advance by ordinarytick. Inventory ops allowed paused/intermission/loot, never playing.
- [ ] Distinct executable skill behaviors per names, typed tagged contexts, proper targetability/proximity/hit/DoT, radius/number/cooldown support changes, finite bounded secondary casts. Expose run.effects skill event {kind:'expandedSkill',skillId,x,y,targetX,targetY,radius,life,maxLife,variant,...}, projectiles skillId/type/source for parent VFX. No pretend shared bolt for all15; actual differences (chains,groundDoT,minions,brands,slams,channels,teleport,fan,fallingblades).
- [ ] Implement finite director, actual loot pause/atomic bag,flasks,dash,shrines/nextwave modifiers, recoveries, mana adaptation per spec. Keep tick ordering/death precedence correct. Do not reset actual boss kill reward incorrectly for endless: each boss encounter has unique wave/encounter identity, heart neverbossdrop.
- [ ] Cover20skills/22supports/mana21asc/recovery and state boundaries with independent expected numbers; baseline tests may only change with explicit approved requirement justification, prefer compatibility path and dedicated modern tests. Run targeted then fullsuite once, freeze/report exact API/hashes/tests/red evidence to docs/overhaul-tasks/model-report.md. No browser/UI edits or commits.

## Task2: reference evidence (read-only production)
- [ ] Research15newskill base mechanics/animation and14new supports; exactWiki/ref URLs and examples, screenshot/video uncertainty; docs/overhaul-tasks/skill-sources.md only. Separate PoEcanon from local proposed balance; record currentninja samples without jointtop claim. No implementation/module changes.

## Task3: UI/render/gallery (parent)
- [ ] Starter20picker afterclass; modewavesactualstart. Update HUD/wave/intermission/victory/endless, removeManaUI and showES separately.
- [ ] Paused3wayloot, fullbag/error handling,inventory60cardsfilters/compare/equip/drop, active4×5link controls andlearnedskilllibrary, proper modal focus.
- [ ] Minimap/Tab/mobile, Qflask/SpaceDash/mobile,shrines,modifiercards with explicitrisks/rewards. Reflect modelclock, disablewhilepaused/dead/dialogs.
- [ ] Real skill events15distinctVFX, modern gallery20+4combo, preserve5classicVFX/reduced/bytepause. Update CSS responsive390×844 and landscape.
- [ ] Browser verify actual public model path, no hiddenmutation; source fixture preview is labeled. Saveactualscreenshots.

## Task4: independent review + delivery
- [ ] Task modelreview uses frozen baseline diff, spec/report, targeted probes; fixImportant in coherent wave with regressions/re-review. UI review when stable; wholefeature finalreview on mostcapablemodel.
- [ ] Fresh fullsuite/nodecheck/HTMLlinks/JSON/caps, modern21asc simulation and all20starter smoke, recovery soak. Browser consoles/start/loot/bag/firstwave/shrine/mini/flask/pauses/gallery/mobile. No claim unrun/fullmanualpass.
- [ ] Update design/README/sourceprovenance/verification/ledger; source safe beforecommit. Public deployment only after reviewed working update; preserve previous game untilready. User intent is continuing samegame; no credentialpermissionexpansion.
