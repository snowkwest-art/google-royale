# TASK-006 — second review: the plan rework, the merge and the CI fixes (2026-12-11)

Scope: what changed after the first review (`code-reviewer-report.md`). Commits `2112f05` (the delta: mandatory cards from W0, the extra pool), `29f6f28` (merge with the solve mode, TASK-005), `afd763a` (runner golden), `373572e` (TestsPanel test).

## Summary

The rework and the merge are sound. CI is fully green: tests, e2e in 3 browsers, LHCI, deploy. The site is live.

- **The new plan rules are checked at build time.** Id ↔ week ↔ tier must agree. Every extra card is in exactly one group. A mandatory card comes no earlier than the theory it relies on.
- **The merge kept the solve mode's behaviour.** `OutcomeSegment` renders the same DOM as their `OutcomePanel`, including the compact variant. `SolutionLock` replaced their `SolutionSpoiler` one for one.

There are no new Major issues, only small ones. Of the first review's Major issues, the booklet styles are fixed; the other three are still open.

## Issues Found

### Critical (Must Fix)
None.

### Major (Should Fix)
- [ ] *(open since the first review)* The import preview counts SD cards as problems. — `site/src/features/settings/SettingsPage.tsx:107`
- [ ] *(open since the first review)* Diagrams have no keyboard scroll and no accessible name. — `site/build/diagrams.ts:146`
- [ ] *(open since the first review)* After `g`, a key that is not a go key is lost. — `site/src/ui/hooks.ts:30`

### Minor (Consider)
- [ ] **The shape of `plan.json` `extra` is not checked.** `checkSdPlan` reads `plan.extra?.groups ?? []`. Today a missing `extra` still fails the build, because `checkSdExtraGroups` reports all 27 extra cards as ungrouped. Only a plan with no extra cards and no `extra` gets through, and then `sdPlan.extra.groups` throws when `content/sd.ts` is imported, in both the SD section and Settings. Check the shape (`extra`, `title`, `note`, `groups` as an array) directly. — `site/build/content-core.ts:315`, `site/src/content/sd.ts:18`
- [ ] **Stale design spec.** It still describes the old SD page: «W6 · … · Компоненты», «В конце «После плана · 8»» and the «Обязательность» filter. The extra pool with groups and the new week focuses are not there. — `specs/frontend-design-spec.md:361`
- [ ] **Group titles are not checked for uniqueness**, yet the page uses them as React keys and `aria-label`. Two groups with the same title would give a key warning and two identical regions. Add the check to `checkSdPlan`, or key by index. — `site/src/features/system-design/SdPage.tsx:79`
- [ ] **A dead tie-break in `buildSdIndex`.** `Number(a.tier === 'extra') - …` can no longer decide anything: tier now follows from the week, and the extra pool always sorts last by `sdWeekRank`. — `site/build/content-core.ts:372`
- [ ] **A `week` typo skips the theory-order check.** `weekNo` gives `NaN` for a misspelled week (e.g. `W1O`), so the check silently passes. The id ↔ week check catches it first today, but this check still depends on that order. — `site/build/content-core.ts:351-354`
- [ ] **The runner golden fails with no hint how to update it.** Every new card with `tests.json` breaks `test:lib`, and the plain `deepEqual` failure does not say to run `ADD_GOLDEN=1 node test-lib.mjs`. That is exactly how the first deploy fell. Put the command in the assertion message. — `tools/test-lib.mjs:214`
- [ ] *(open since the first review)* The rest of the first review's Minor list still stands:
  - `collectMermaid` misses indented or `~~~` fences;
  - the `takenIds` check can never fire;
  - the diagram cache never evicts stale SVGs;
  - static chips look clickable;
  - `replace('~')`;
  - `tocFor` builds a new array on every render;
  - the scroll position is lost when coming back to `/sd`;
  - SD is not in LHCI.

### Positive Notes
- **The content migration was done safely.** Before the script ran, there was a backup. Ids were replaced in one regex pass, so the old and new `w06-d1` never got mapped twice. Folders were renamed in two steps through temporary names. Links between cards were rewritten too.
- **The schedule is guarded by a rule, not just laid out by hand.** «A mandatory card comes no earlier than the theory it relies on» is a build check with its own test.
- **The tier filter was removed, not left behind.** With the extra pool it would only repeat «Неделя → доп.». The URL white list drops an old `tier=` quietly.
- **The merge kept both features.** `OutcomeSegment` gained `compact` and `suggestedClean` without changing its DOM, and the solve e2e passed in all 3 browsers. The task and ADR collision was resolved by renumbering (TASK-006, ADR-013, §15) instead of mixing two tasks in one folder.
- **The golden fix only appends.** Recorded entries are never rewritten, the diff is additions only, and the update fails if the golden lists a card that no longer exists. The Windows path bug (`C:\C:\`) was fixed along the way.
- **The flaky test was fixed at its cause:** the helper waits for the lazy examples. No retries and no longer timeouts.

## Web Interface Guidelines (terse)

```
site/src/features/system-design/SdPage.tsx:79 - group key/aria-label from title; titles not unique-checked
site/build/diagrams.ts:146 - scrollable figure: no tabIndex/aria-label (open)
site/build/diagrams.ts:146 - svg diagram: no role="img"/accessible name (open)
site/src/features/system-design/SdCardPage.tsx:105 - non-interactive chip has hover/pointer affordance (open)
```

## Verdict

Approved. The site is deployed and working. The three open Major issues from the first review are still worth one `/coder` batch, together with the stale design spec.

## Fix status (2026-12-11, `/coder-frontend`)

The fixes are not committed yet. Checks run:
- lint and typecheck are clean;
- the tools self-test passes;
- the build passes: initial JS 135.6 KB of 200, solve mode 165.3 KB of 180;
- the smoke e2e passes in Chromium: 7 of 7;
- LHCI passes on all 7 URLs, `#/sd` and `#/sd/w00-d1` included;
- 638 unit tests pass on the second run. The first run straight after the edits failed in Week and Patterns tests, which these changes do not touch. This is the known first-run Vite re-optimization noise.

Fixed:
- **Import preview:** counts SD cards apart, like the export line (`marksWord`).
- **Diagram accessibility:**
  - the `figure` gets `tabindex=0` and an `aria-label` such as «Схема 2, диаграмма последовательности»;
  - the SVG gets `role="img"` with the same name, replacing mermaid's `graphics-document`.
- **`g` + a non-go key:** the key reaches the page. Only go keys are held after `g`.
- **`collectMermaid`:** uses remark, like the page, so indented, `~~~` and in-list fences are found.
- **`takenIds`:** the check and its parameter are removed. The id shapes cannot overlap.
- **Diagram cache:** stale SVGs are pruned on every run.
- **Dev without Chromium:** diagrams are shown as code with a warning. The build and tests still fail.
- **Static chips:** use `.chip--static`.
- **Total time:** `formatMinutes(…, { exact: true })` instead of `replace('~')`.
- **Card TOC:** `tocFor` is wrapped in `useMemo`.
- **Back to `/sd`:** returns to the scroll position you left. Any other entry opens the current week.
- **LHCI:** now also checks `#/sd` and `#/sd/w00-d1`.
- **Search field:** has `name` and `autocomplete="off"`.
- **The design spec is updated** to the current page.
- **`plan.json` checks:** the shape of `extra` and unique group titles.
- **Theory order:** compared by position in the plan, so a mistyped week is reported.
- **`buildSdIndex`:** the dead tie-break is removed.
- **Runner golden:** the failure names the missing cards and the `ADD_GOLDEN=1` command.

Found and fixed along the way: the solve mode's CSS had a bare `.chip` rule (mono 12px, pointer). It restyled every chip on the live site: patterns, SD and the problem page. It is now scoped to `.tp__chips`.

Not done:
- The `ProblemPage` `tocFor` pattern; it predates this task.
- Keyboard focus for wide tables in SD prose. They are `display: block` with scroll, but have no focus. LHCI does not flag it.
