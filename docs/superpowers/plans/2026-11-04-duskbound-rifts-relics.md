# Duskbound Rifts & Relics implementation plan

> **For agentic workers:** use superpowers:subagent-driven-development. User explicitly delegates product decisions/no confirmation loops. One model implementer at a time; root owns UI/render/assets. Research done read-only. Existing isolated featurecheckout retained. No publication untilreview/checkscomplete.

**Goal:** turn the existing12wave survivor into a richer loot/build/encounter loop with26skills,23uniques,PoE2forge/runes/charms,optional encounters andbiomes.
**Architecture:** purecontentcatalog+bounded simulation helpers integratedintoexistingcore/classes/uniques/run-systems; root consumespublicactions andobservableevents. Preservetimedlegacy/noMana/recoverycaps/stableitemownership.
**Tech Stack:** existingvanillaESModules/Canvas/HTML/CSS/Node tests; staticGitHubPages.

## Global Constraints

Binding requirements: docs/superpowers/specs/2026-11-04-duskbound-rifts-relics-design.md, sources docs/relics-tasks/sources.md. Freshlevel1/class/Ascendancy,12waves/victory/endless,noMana,60bag,4active×5supports,7classes/21asc/84notables,old17uniques unchanged. OriginalsourceJSONimmutable; newbalanceadaptedexplicitly. Keepallrecoveryceilings/gearrefreshnoheal/Vitalityexplicitheal. Currentpublishedbase b9d438db2ef2a9b21ab839a99069a800f87cb62a. Previousgoal~1h3mof7h,weeklylast32%remaining; don'trununboundedwork.

### Task1 — model and content
Files core/classes/uniques/run-systems/expanded-skills/gem-catalog/newrelics modules, modeltests, scriptsbot, docs/relics-tasks/model-report.md. RootUI/render/profilefiles excluded.
- [ ] Snapshotbaseline model under/tmp/duskbound-relics-baseline; fresh node --test tests/*.test.mjs expected513green; readspec/source beforecode.
- [ ] RED publiccontracts andactualbehaviourtests; runfocusedtests confirmingassertion/importfailureappropriate; no silentlegacytestweakening.
- [ ] Implementcohesivemodel/spec values above. Corepublicactions and statehandoff early; noforeignitemIDs, noRNGadvanceoninvalidcraft, nofreeheal/shieldrefills, noattack/triggerrecursion/phaseprogresswhilepaused.
- [ ] Add newskillcases/components into properexistingcalculation beforegenericclass/supportpaths; actualemittedeffects/projectiles/orbs/hitcounts/Dot expectations. Readmodelreviewhistory forfailedmetadata-onlytests.
- [ ] Charms/forge/rune/encounterownership realserializabledata, sourceoriginalstatsnotrewritten, allresourcesreset/newrun. Preserveenemycaps andpendingeventbudgetclear.
- [ ] Updatepublicsimulationcasecollector26startersandcase21asc; reportactualresults ratherthan enforcewins. Addown focusedtests forallboundarieswithindependentexpectedvalues.
- [ ] Fullsuiteonceafterfocusedpasses, freeze APIs+hashes/reportwithRED→GREENevidence, returnshortstatus. NoUI/browser/commit/push.

### Task2 — UI, graphics, profile (root)
Files app.mjs/overhaul-ui.mjs/item-ui.mjs/profile.mjs/render/expanded-vfx/newrelics-ui/vfx/css,HTML/galleries,bestiary/sourceassets,UItests/reports.
- [ ] Starter26/dynamiccounts, new6galleries+2PoE2combos, distinctrealVFX forcrystal/wall/stationaryorb/movingorb/fallingice/threehitmelee.
- [ ] Wallet/runes+forgeinventorypanel:operationrulesbeforeexpenditure,affixcount6,socketchoice/replacementtext,compareactualstats,nooriginalsourcefakery. Charm3slots+charges/activebuff duration, chooseslotforbagitem; pickupdefaulttargetaccurate.
- [ ] E/mobile nearestlandmarkinteraction label/minimaprealmarkers; cheststates/riftgrowth/guardremaining/rewardtoasts, unobscuredwarnings. Fourbiomesdistinctpalettes/props, themeHUDwithoutcoveringhealth/map.
- [ ] Profileallowlistmigration/discoverycollection23(nohiddenstatpower), runresultmetrics realdamage/currency/events. Preserveblockedstoragebehaviour, keyboard/focus onrefresh/modal, responsive390×844/844×390.
- [ ] Tests meaningfulpurehelpers/profile/rendercoordinates+browserpublicpath; actualmodelgallerieswithdisclosedfixtures, nohiddenbrowserstatewrites. SaveJPEGs andactualscreendimensions.

### Task3 — review, verification, delivery
- [ ] Frozenmodeldiff+spec/report→independent scopedreview. Fixfindings onecoherentmodelwriterwave, RED→GREEN/re-review; UIreviewwhencodefrozen. No fullsuite repeatedwithoutnewchanges/failurecause.
- [ ] Freshfullsuite/module-syntax/importmap/HTMLlinks/JSON/sourceimmutability/caps.26starter/21ascpublicplay paths andlongrecovery/resource/craft/encountersoak. Explicitcoverage limits.
- [ ] FinalwholefeatureAstrareview, fixCritical/Important,coveringtests/re-review. UpdateREADME/design/release/report/provenance.
- [ ] node scripts/stamp-duskbound-release.mjs, verifyidempotenthashgraph; commit/pushnormalfastforwardtoexistingmain/Pages,noscopeorcredentialschange. Waitbuiltcorrectcommit, exactpublicruntimehash/browsercheck, leavingdeliverableURL. Preserveworkspace, recordledger/memory/quotaelapsed.
