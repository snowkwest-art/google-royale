# TASK-006 — code review (2026-12-11)

Scope: the uncommitted TASK-006 diff: SD cards and plan, build-time mermaid (ADR-010), `#/sd` and `#/sd/:id`, shared `ui/` components, settings, ESLint zone, CI.

## Summary

The work is solid and ready to commit after a few small fixes. The SD scope is isolated: separate virtual modules, a separate plan, and an ESLint zone, all covered by tests. The build validates content strictly. Diagrams render at build time, are cached, and are tested with a stub renderer. All checks are green: lint, typecheck, 284 vitest tests, build (131.2 KB of a 200 KB budget), 21 e2e tests, and 141 verify checks.

There are no Critical issues. Of the 4 Major issues, two are visible bugs: global `.prose` styles changed the look of booklets, and the import preview counts SD cards as problems. The other two are accessibility of the diagrams and losing the first key of a hotkey after `g`.

## Issues Found

### Critical (Must Fix)
None.

### Major (Should Fix)
- [ ] **Global `.prose` overrides leak into algorithm pages.** The TASK-006 block redefines `.prose blockquote` (italic display font, `--rule-strong` instead of `--marker`), `.prose table` (`display: block`) and `.prose th/td` for every `.prose`, not just SD. The booklets (`content/booklets/W00–W04.md…`) use `>` quotes and tables, so their look has changed. On top of that the rules at lines 669–672 and 684–689 are duplicates. Fix: scope the new rules to `.sd-card .prose …`, or merge them into the existing ones on purpose. — `site/src/styles/app.css:684-689`
- [ ] **The import preview counts SD cards as problems.** «В файле отметки по {problemsWord(pending.problems)}» mixes SD ids into the count, while the export line next to it already counts them apart («и N карточкам system design»). Fix: split the count the same way. — `site/src/features/settings/SettingsPage.tsx:99`
- [ ] **Diagrams are not accessible.** `figure.diagram` is a horizontal scroll region without `tabIndex={0}` or `aria-label`, so it cannot be scrolled from the keyboard. The SVG has no `role="img"` and no accessible name, and the cached SVGs have no `<title>`. A screen reader gets either nothing or the labels of every node. Fix: in `rehypeDiagrams` add `tabindex=0`, `role="group"`, `aria-label="Схема N"` on the figure and `role="img"` + `aria-label` on the svg; the mermaid source can go into a `<details>`. — `site/build/diagrams.ts:146`
- [ ] **`g` followed by a non-go key swallows that key.** After `g`, `useHotkey` ignores every key for 1.2 s, and `useGoKeys` disarms only when it sees the key. So `g j` does nothing: neither a go action nor `j`. Fix: if `run(e.key)` returned false, let the key through to page shortcuts (for example, clear `armedUntil` before page listeners run, or check the map of go keys in `useHotkey`). — `site/src/ui/hooks.ts:30`, `site/src/ui/hooks.ts:56-59`

### Minor (Consider)
- [ ] `collectMermaid` recognises only a ```` ```mermaid ```` fence at column 0. An indented fence or one with `~~~` reaches `rehypeDiagrams` without an SVG and fails with the confusing «diagram N has no SVG». Either widen the regex or say «use ```mermaid at column 0» in the error. — `site/build/diagrams.ts:37-38`
- [ ] The `takenIds` check in `crossCheckSd` can never fire: problem ids (`w06-01`) never match `SD_ID`, and a mismatch fails earlier. The test with `takenIds: new Set(['w06-01'])` checks something else than its name says. Either remove the check or test a real collision. — `site/build/content-core.ts:322`, `site/build/system-design.test.ts:66`
- [ ] The diagram cache `node_modules/.cache/gprep-diagrams` never evicts stale SVGs (already 90 files for 48 cards). After the build, remove files whose keys were not used. — `site/build/content-plugin.ts:152`
- [ ] Without Chromium, `npm run dev` fails for the whole site, not just SD. That is documented in the README, but the error could be softer: in dev, render a figure saying «схема не собрана, установите chromium» and fail only on build. — `site/build/content-plugin.ts:155`
- [ ] Topic chips are rendered as `span.chip`, and `.chip` has `cursor: pointer` and a hover style, so they look clickable but do nothing. Add a modifier class `chip--static`. — `site/src/features/system-design/SdCardPage.tsx:105,110,112`
- [ ] `formatMinutes(...).replace('~', '≈ ')` depends on the format of another function. Better to give `formatMinutes` an option, or write the text directly. — `site/src/features/system-design/SdPage.tsx:151`
- [ ] `tocFor(card, opened)` builds a new array on every render, so `SectionToc` re-subscribes its IntersectionObserver each time (the timer re-renders the page every second). Use `useMemo`. `ProblemPage` has the same pattern. — `site/src/features/system-design/SdCardPage.tsx:143`
- [ ] WeeksView scrolls to the current week on every mount of `/sd`, so the position is lost when you come back from a card. Scroll only on the first visit, or when there is no `history.state`. — `site/src/features/system-design/SdPage.tsx:44-45`
- [ ] SD pages are not in Lighthouse CI: `lighthouserc.cjs` checks only base, `#/problems`, `#/problems/w01-01` and `#/patterns`. Add `#/sd` and a card with diagrams. — `site/lighthouserc.cjs:10`

### Positive Notes
- The SD scope is truly separate: `problems`/`planProblems` are unchanged, which is tested, and the ESLint zone `NOT_SD_IMPORTERS` was checked with a probe.
- The build fails early and clearly: the card skeleton (H2/H3), duplicate ids across halves, plan cross-references, and a hint when Chromium is missing.
- Diagrams cost nothing at runtime: SVGs are inlined, ids are made unique (`renameIds`), the width is pinned with `naturalWidth`, and the cache key covers mermaid version, config and source.
- Code was reused instead of copied: `SolutionLock`, `OutcomeSegment` and `CardSection` moved to `ui/` with props for labels.
- The old bug where `g s`/`g t` also triggered page shortcuts is fixed with a test.
- CI now installs Chromium before tests, so the `build` project runs the same as it does locally.

## Web Interface Guidelines (terse)

```
site/build/diagrams.ts:146 - scrollable figure: no tabIndex/aria-label (keyboard can't scroll)
site/build/diagrams.ts:146 - svg diagram: no role="img"/accessible name
site/src/styles/app.css:687 - table display:block + overflow without focusable wrapper
site/src/features/system-design/SdPage.tsx:110 - search input: no name/autocomplete="off" (label is present, OK)
site/src/features/system-design/SdCardPage.tsx:105 - non-interactive chip has hover/pointer affordance
site/src/features/system-design/SdPage.tsx:151 - "≈ " use non-breaking space before number
```

## Verdict

Approve with changes. The two visible Major issues (booklet styles, import preview) take minutes to fix. Diagram accessibility and `g`+key are worth fixing in the same batch. The Minor items are optional.
