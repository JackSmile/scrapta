# Rifts & Relics — frozen model handoff

Status: DONE. Model frozen after the verification below; no commit/push/browser work. Parent owns UI/render/profile/assets and independent review/publication. Baseline b9d438db2ef2a9b21ab839a99069a800f87cb62a; fresh baseline 513/513 passed. Snapshot of the six original edited model modules: `/tmp/duskbound-relics-baseline/`.

## Implemented surface

Six real skills and typed/support pipeline integration; six local-balance uniques; currency pickups/wallet, four forge operations, rune sockets/replacement, three persistent-charge charm slots; optional Strongbox/Breach guards/rewards; biome wave selection; actual HP-loss/kill/cast/resource summary and acquisition-only unique discovery. Existing legacy timed unique selection remains the original 17 plus existing Duskbound relics; waves add six. All original source JSON unchanged. No Mana introduced; existing recovery/60-item ownership/Vitality behavior retained.

New modules separate item actions/catalogs, skill simulation, expedition/encounters, unique catalog and combat callbacks. Existing source comments retained; obsolete catalog-count comment updated for the approved 26+22+6 scope.

## Public API and state

Core re-exports `CURRENCIES`, `RUNES`, `CHARMS`, `BIOMES`, `NEW_UNIQUE_IDS`; `craftItem(run,itemId,currencyId)`, `socketRune(run,itemId,runeId,socketIndex=0)`, `equipCharm(run,itemId,index)` (index 0..2), `interact(run)`, `nearestInteractable(run)`, `getRunSummary(run)`. Also `makeCharm(charmId,itemId)` and `socketCount(item)` for fixtures/tooltips. Mutating new actions return boolean and set/clear `run.actionError`. Existing APIs remain.

- Catalogs are objects keyed by ID with `id/name/icon/description/color`. RUNES additionally expose `weapon` and `armour` numeric modifier maps. BIOMES expose `id/name/ground/accent`.
- `run.expedition={wallet,runes,pickups,encounter,biomeId,metrics,discoveredUniqueIds}`. Wallet and rune stash are numeric maps, reset each run. Pickup `{id,kind:'currency'|'rune',resourceId,amount,x,y}`. More than 256 pickups merge by kind/resource ID with integer amounts and amount-weighted positions, without discarding value.
- Encounter `{id,kind:'strongbox'|'breach',state:'dormant'|'warning'|'active'|'complete',x,y,remaining,elapsed,pending,spawned,guardIds,rewarded,radius,nextPackAt,packRemaining}`. `pending` is unspawned guards; `spawned` cumulative actual emissions; `packRemaining` remaining guards in the current possibly blocked pack. Strongbox `remaining` is warning time, Breach is the 12-second encounter time. Each emitted enemy stores `optionalEncounterId`.
- `nearestInteractable` returns `{kind,id,label,distance}` within 65 only while alive/playing, else null. Nearest shrine or dormant optional encounter wins by real distance. Dormant encounters do not block wave clear; activated pending/live guards do.
- Metrics `{wavesCleared,events,resourcesEarned,resourcesSpent,runesEarned,forges,runesInstalled,damageBySkill,killsBySkill,castsBySkill}`. Earned resources count actual auto-collection. `events` contains completed optional encounters. Summary returns a detached snapshot with these fields plus `{phase,wave,time,kills,discoveredUniqueIds}`; no RNG or state mutation. Damage counts actual enemy HP loss clamped before overkill; unknown/unattributable damage is not assigned to a guessed skill.
- Item `{baseMods,affixes:[{id,value}],runes:[id|null],charm?}`. Rebuilds derive modifiers from these three components. Original source tooltip data is not rewritten. Legacy ordinary metadata is derived lazily without mutation until success; new generated defaults are explicitly separated before affixes. Rune sockets follow the spec slot/two-hand rules.
- `equipment.charm1/charm2/charm3` initially null. `item.charm={id,charges,maxCharges,cost,duration,activeUntil,lastHitSerial}`. Standard equip selects first empty, otherwise the item's actual charm slot/default charm1. Explicit equip selects index, changes `item.slot` only after successful atomic transfer; duplicates across equipped kinds rejected. Actual incoming non-self hit serial is `classState.combat.hitSerial`; replayed events cannot spend charges. Unequipping preserves charge/active state; resistance only applies while equipped.
- `run.relicSkills={bombs:[],walls:[],stormOrb:null,ballOrbs:[],jobs:[],iceStrike:{step,lastCastAt}}`. Pools expose IDs, positions, remaining life, radius and skill snapshots. Walls additionally `x1/y1/x2/y2/width`; orb `pulseRemaining/lastExtraAt`; Ball Lightning `vx/vy/familyId/family:{id,cooldowns}` shared across one cast; jobs `kind:'comet'|'repeat',targetId?`. Ice step is the next step 0..2; third-hit effect uses variant `thirdStrike`.
- Real effects use `kind:'relicSkill'` and the spec `skillId/variant/x/y/targetX/targetY/radius/life/maxLife`. Persistent warning/damage state is retained independently of cosmetic effect culling. Mjolner effects use skillId `mjolner`.
- New unique `sourceStats` is the translated confirmed source base type and `originalSourceStats` the corresponding English base type; `baseType` is also exposed. Numeric local balance and tradeoffs are in `adaptedStats` and `description`, avoiding invented original roll data. Quill Rain exposes `twoHanded:true,allowsQuiver:true,weaponType:'bow'`.

## Explicit local decisions

- Ball Lightning cooldown 1.5 seconds (spec provides bolt/movement/lifetime values but no cast cooldown).
- Normal gear made actually obtainable for Transmutation: waves' random rarity roll >= .9 yields normal after existing unique/rare thresholds; magic gets the remaining lower tier share. Normal generation is ordinary equipment, not a charm/life-flask. Legacy timed random thresholds remain unchanged. Goldrim multiplies the rare/unique thresholds; explicit requested rarities remain honored.
- Charms have a 6% branch of non-normal, non-unique waves item generation after the existing 8% life-flask branch. Spec did not prescribe charm drop frequency.
- New unique original source rows intentionally do not invent unverified native numbers. Local stats are separate, readable, implemented balance.

## TDD and verification evidence

Initial `node --test tests/duskbound-relics.test.mjs`: 0/15 passed, 15 failed due absent catalog/state/actions/mechanics (`/tmp/relics-red.tap`), then 15/15 green. Tests were expanded to 42 meaningful model cases.

Subsequent observed RED→GREEN defects:

1. Actual Ice Strike Multistrike emitted one cast rather than three; its scaled snapshot had lost repeats. Test asserted three actual impacts, typed penalty and queue drain.
2. Moving Ball Lightning failed to inherit fire from crossed Flame Wall; orb crossing now updates typed hit components, retaining no contact hit and family cooldown.
3. A partly blocked Strongbox pack emitted six guards before its interval instead of four; partial pack budget now retained separately.
4. Normal ordinary gear was unobtainable, leaving Transmutation unusable; added the explicit local normal rarity decision above.
5. Death's Oath lost its final self-DoT frame at time200+3 due floating-point boundary; elapsed overlap now includes the final fractional frame. Exact integrated HP loss asserted with chaos resistance and regen.
6. Charm target-slot plumbing accidentally changed ordinary shield item.slot to offhand; dedicated real ownership regression caught this, ordinary replacement restored while charm selection remains explicit.
7. Lycosidae bypassed evasion for owner totems; actual classHit regression now scopes the property to personal attacks, and verifies enemy block remains possible.

Red logs: `/tmp/relics-red2.tap` 25/28, `red3` 33/35, `red4b` 38/39, `red5` 39/40, `red6` 41/42. The red3 run also exposed a test-fixture error: random=1 intentionally missed the supposed successful Quill hit; fixture corrected to .5 for a hit and 1 for the evasion case. This was not a production fix.

Fresh covering runs included 175/175 integration cases across relics/wave overhaul/review regressions/expanded items/integration. Final focused relic run: **42/42** (`/tmp/relics-green6.tap`). Full suite first reported 556/557 because an old aggregate UPGRADES assertion still expected48; updated to approved54 with its comment. A second full run was justified by that failure plus the subsequent real shield/Lycosidae regressions and their fixes. Final `node --test tests/*.test.mjs`: **560/560**, zero skips/failures (`/tmp/relics-full-final.tap`; includes five concurrently added parent UI tests).

`git diff --check` passed. `node --check` passed for all 11 owned model modules and the updated waves bot. Five original `*source.json` hashes exactly match b9d438d, checked using actual file bytes and `git show` bytes.

Final public-action model smoke after all material changes:

- `node scripts/duskbound-waves-bot.mjs --duration=120`: 26 starters, all playing at120s, deaths0, turn-guard stalls0, waves3–6, kills50–161. Peak regular enemies30/hazards6/projectiles52/effects60/bombs1/walls2/ballOrbs8/relicJobs1.
- `node scripts/duskbound-waves-bot.mjs --ascendancies --duration=120`: 21 ascendancy requested paths, all playing at120s, deaths0, turn-guard stalls0, waves3–6, kills72–163. Peak regular enemies30/hazards5/projectiles58/effects57/bombs0/walls2/ballOrbs11/relicJobs2.
- Artifacts `/tmp/relics-starters-final.json`, `/tmp/relics-ascendancies-final.json`. Bot uses public choices, no injected bonuses or invulnerability, and asserts finite player/resources and entity caps. Some slow paths have not reached/allocated their requested ascendancy by120s; this is reported in artifact fields. This is not a campaign victory, full build coverage or balance proof. Bot does not force activation of optional encounters; direct tests cover their budgets/ownership/rewards.

Other actual checks cover typed rune components/native DoT isolation, frost delay/exposure/regen, wall tick damage and once-per-wall hit additions, Ball Volley count/Chain distinct links/family cooldown, delayed Comet/Echo impacts, skill/encounter pauses, caps/committed warnings, four forge operations and invalid phase/ID/unique/full/no-affix atomicity/RNG, rune overwrite/source preservation/no healing, charm serial/negative triggers/ES-hit semantics/charges/immunities, actual Mjolner chains and non-recursion/minion exclusion, Death aura/self drawback, unique acquisition discovery and biome/endless rotation through wave25.

## Review scope / limitations

Independent model/UI/whole-feature review and final release/public byte verification belong to parent and are not claimed here. No browser validation performed by this model agent. Legacy metadata cannot reconstruct provenance that old items never stored; explicit new-generation metadata is authoritative and old ordinary fields use the documented conservative derivation. Summary attributes only known skill contexts, not guessed ailment origins. No exhaustive 26×22×21 balance matrix or full campaign victory claim.

## Frozen SHA-256

```
8988024c11c274cb33e6e7b9bbb33612fa6f2f1294c2364648bdc3aeab644cb1  games/duskbound/core.mjs
4ce661802d67e79c14baeb7d31d8346c6dd8c127c302f02ea5569671d1d007e8  games/duskbound/classes.mjs
0b3dddea1f88055929ba09c0f18739fa3474875ae893d81a09224d2e5200a2bb  games/duskbound/uniques.mjs
3bb20acfd6315339d91cc513d0d87803f7dad722083b12e321d7afefd2f7068a  games/duskbound/run-systems.mjs
c6fbfdd269a8ff7f2c41504414465f1d7bbf8a4d1af41bcb0cfbfdf29dc8e9e0  games/duskbound/expanded-skills.mjs
3da9b13c8640aed43fd22f8642c6edd95a50df54a83f8089f8d3b677af167223  games/duskbound/gem-catalog.mjs
011b7ef1f8944f6c872b499ff2b746b66484cb07da6052c8f8d953ddea03ad3b  games/duskbound/relics-items.mjs
6dbbbbdd935266a2056ec891810b9196c37de317a578eb9d470c96e86c35e381  games/duskbound/relics-uniques.mjs
15e78cab89e1279f66589f178aaf95cc5bc3ab63af8232c36041db924c3604bc  games/duskbound/relics-expedition.mjs
895bd281cbf8fb179b08d20b3758b24c427dadf55d9b156c203322d772a7c2ab  games/duskbound/relics-skills.mjs
95709b4d1771cc6e299dbb5a6e9d7e0da19f0782e56c027dda4da69dc48ddbea  games/duskbound/relics-combat.mjs
749283c02e8d1dd4e3e68e3dbf7d01899dd39bea4eb745920505344443af3715  tests/duskbound-relics.test.mjs
950ae0607dbdcfe2f3807665196a05ed33c2ed209c30bc97e91873e158ef897c  tests/duskbound.test.mjs
632113a85652a3c92399a87b212f6345ae23b4a5ba6d0e47f36c2fa244763e3e  tests/duskbound-wave-overhaul.test.mjs
029bdced1e21fe14734df688685c04963b9a038bb34eb387cb1838cf91cb4845  tests/duskbound-expansion-items.test.mjs
ea7ee755842c1912f6b384f3057446a24af5fffe1d2c80a9a7bd8989e196b060  scripts/duskbound-waves-bot.mjs
```

## Independent model review — one fix wave (frozen)

Addressed both Important findings and the Minor coverage finding from `docs/relics-tasks/model-review.md`. Only `classes.mjs`, `relics-combat.mjs`, this report and model regression tests changed during this wave. No UI, source JSON, commit/push, browser or delegation work.

1. **Ruby and taken-as conversion.** The incoming pipeline now accumulates received typed portions after conversion and per-type mitigation, scales them for subsequent global damage adjustments, and passes that map to charm triggers before ES absorption. The first hit still uses its pre-trigger resistance snapshot. New real classIncomingDamage regression equips Cloak of Flame and Ruby, independently expects first physical20 hit = `12+8*.37=14.96`, charge40→20, then following hit = `12+8*.25=14` under the ordinary resistance cap. Converted self hits and DoT remain excluded; existing block/evade/zero/replay tests are retained.

   RED: `node --test --test-name-pattern='review Ruby' tests/duskbound-relics.test.mjs` → 0/1, actual charges40 versus expected20 (`/tmp/relics-review-ruby-red.tap`). Same command after fix → **1/1** (`/tmp/relics-review-ruby-green.tap`).

2. **Death's Oath after unequip.** Existing drawback deadline now ticks independently of current body equipment; only aura emission requires the equipped item. The elapsed-overlap boundary handling remains. New regression performs a real aura personal kill, pauses, publicly unequips the body, verifies the entire state remains frozen during pause, then resumes. It checks exact first-frame and full3s integrated self-damage using current maximum HP and regen, a nearby bystander's unchanged HP (aura ceased), and regen-only behavior after expiry. New applications still require the item, as before.

   RED: `node --test --test-name-pattern='review Death Oath' tests/duskbound-relics.test.mjs` → 0/1, actual first-frame loss `-.015` (regen only) versus expected `.042` (`/tmp/relics-review-oath-red.tap`). Same command after fix → **1/1** (`/tmp/relics-review-oath-green.tap`).

3. **Faster Casting cadence assertion.** Renamed the earlier test to its actual spell-trigger/support-rejection scope. Added an actual core.tick regression over1.35s with and without rank1 Faster Casting: baseline one HP-loss pulse at.75s; support two at.7s/1.3s. It also asserts independent26×1.064 damage per bolt. Crit chance is explicitly disabled on both fixture orb snapshots to isolate cadence; the first test attempt had observed the expected pulse times/counts but its assumed no-crit total was invalid because the second seeded bolt crit. Corrected the fixture rather than changing production crit behavior. Cadence production code required no change.

   `node --test --test-name-pattern='review Faster Casting' tests/duskbound-relics.test.mjs` → **1/1** (`/tmp/relics-review-cadence-green.tap`).

Final requested verification command:

```
node --test tests/duskbound-relics.test.mjs tests/duskbound-classes.test.mjs tests/duskbound-wave-overhaul.test.mjs
```

Result **191/191 passed**, zero failures/skips (`/tmp/relics-review-focused.tap`; now45 relic model tests). `git diff --check`, `node --check games/duskbound/classes.mjs` and `node --check games/duskbound/relics-combat.mjs` passed. All five source JSON files again compared byte-for-byte equal to b9d438d. No full suite or smoke rerun in this fix wave, per coordinator instruction; prior560/560 and smoke evidence describe the earlier frozen model, not this changed revision. Independent re-review and final full verification remain with parent.

New frozen SHA-256 (supersede these three entries above; other model hashes unchanged):

```
418a763c36005c3d8378b3ed4f7b12991f39dda82bdaf78f9236ce69f09f68e6  games/duskbound/classes.mjs
ddb1381d2e3c806aa18bfbfb329f7d957c23587e514facc17f63389c3eec33a2  games/duskbound/relics-combat.mjs
148a3e3fe31d2ed635e32361dfd24648f63a3a183f9da06b49e72d82db659087  tests/duskbound-relics.test.mjs
```

## Final whole-feature review — limited model fix wave (frozen)

Read `docs/relics-tasks/final-review.md`; addressed both Important findings. That review explicitly reports no Minor findings. This wave changes only `core.mjs`, `classes.mjs`, relic regression tests and this report. Root's last full baseline before this wave was567/567; it is not claimed as verification of these new bytes.

### Forced rarity reward

`rollItem` now records whether the caller supplied a recognized explicit rarity before the ordinary rarity selection. Optional random charm generation is allowed only for random item calls; it cannot replace a forced normal/magic/rare/unique result. Existing life-flask branch already preserves requested rarity, and unique factory still precedes that branch. Random charm generation remains present; the design's guaranteed Strongbox rare gear promise was not weakened.

RED command:

```
node --test --test-name-pattern='final review seeded Strongbox' tests/duskbound-relics.test.mjs
```

Observed0/1: production completion with reviewer seed8 returned `magic` instead of expected `rare` (`/tmp/relics-final-rare-red.tap`). Same command after fix passed1/1 (`/tmp/relics-final-rare-green.tap`). Test uses actual tickExpedition completion and production rollItem, asserts one rare non-charm reward, and repeated completion has no state/reward mutation. It additionally asserts random charm drops still exist and verifies all four forced rarities for seeds1–30.

### Known ailment provenance

Known `context.skillId` is retained on Ignite/Poison/Bleed applications and emitted in their actual classTick damage contexts. Specifically:

- `igniteApplications[].skillId`, selected `enemy.igniteSkillId`, including legacy-field application initialization when that field is explicitly present. Berek spread copies that selected originating ID alongside the existing power/remaining-life policy.
- `poisons[].skillId`; existing poison proliferation copies the complete original application, so the known skill survives that path too.
- `enemy.bleedSkillId` and `bleedHistory[].skillId`, including the pre-replacement interval. Both current and historic bleed contexts carry their own IDs.

No skill is inferred from actor, ailment name, last unrelated hit or nearby skill. Actor ownership and the existing owned-minion Ignite personal-kill exception remain unchanged. Damage/cooldowns/ailment calculations, native DoT snapshots, RNG and propagation balance were not changed; this is provenance handoff into the existing actual-HP-loss recorder.

RED commands:

```
node --test --test-name-pattern='final review (Ball|actual|Berek|poison|minion)' tests/duskbound-relics.test.mjs
node --test --test-name-pattern='final review (actual Bleed|replaced Bleed)' tests/duskbound-relics.test.mjs
```

First run0/5: real damage occurred while corresponding summary increments stayed0; minion hit+Ignite summary stopped at10 instead of10.1. Separate Bleed run0/2: missing4.9 actual Cyclone bleed attribution, historic Flicker interval undefined instead of.49 (`/tmp/relics-final-ailments-red.tap`, `/tmp/relics-final-bleed-red.tap`). Final test organization splits Poison and Bleed into independent cases and removes the duplicate standalone Bleed case; no equivalent duplicate assertions were retained merely for test count.

Final review regressions (8 cases including rarity) assert:

- Ball Lightning actual hit→Ignite →0.5s loss `8*1.064*.9*.5=3.8304`, same summary increment, then only.1 HP recorded for a lethal overkill tick and the known skill's kill count.
- Actual poisoned Knives damage (`22*1.064*.3` DPS) and stationary Cyclone bleed (`14*.7` DPS), each with independent HP/summary values and overkill-clamped kill attribution/unchanged actors and cause.
- Berek Ignite propagation and active-flask Poison proliferation retain known skill attribution through actual subsequent target HP loss.
- Minion-owned Ignite preserves its original damage actor and known skill while retaining the pre-existing personal kill exception; unknown-origin counterpart causes damage/death without inventing summary entries.
- Replaced Bleed history attributes the old interval to Flicker and the new hit/current interval to Cyclone, with independent.49/.7 values.

After production changes `node --test --test-name-pattern='final review' tests/duskbound-relics.test.mjs` passed8/8 (`/tmp/relics-final-ailments-green.tap`; before equivalent test split/removal). Final requested covering run, also including the directly affected legacy actor/application-history regressions:

```
node --test tests/duskbound-relics.test.mjs tests/duskbound-classes.test.mjs tests/duskbound-expansion-items.test.mjs tests/duskbound-wave-overhaul.test.mjs tests/duskbound-items-review-regressions.test.mjs
```

**306/306 passed**, zero failures/skips (`/tmp/relics-final-focused.tap`); relic model file now53 tests. `git diff --check`, `node --check games/duskbound/classes.mjs`, `node --check games/duskbound/core.mjs` passed. Original five source JSON files again compare byte-for-byte equal to b9d438d. Full suite, smoke, browser, release stamping and publication were not run in this wave, per coordinator scope. Final independent scoped re-review/full release checks remain with parent.

Frozen SHA-256 (supersede these entries in earlier sections; other owned model files unchanged by this wave):

```
db4040e162f7ef3ebb4a36df26e2f2ca9b5adedc715b4f0771de3f70722f447f  games/duskbound/core.mjs
5fa41203bcbe296f1949f3ec0aa0e49bfb23fcfb8e65b45e560f39993481a779  games/duskbound/classes.mjs
29eeccb55456aeff775b4ee64abcba4295a83cfdd4ae8320e4c7a3196f4309f3  tests/duskbound-relics.test.mjs
```
