# Refactoring Notes

## Overview

This document explains the code smells found in the starter codebase and the behavior preserving refactors made on the `refactor/code-improvement` branch. All four starter tests still pass, two edge case tests were added, and the CLI sample output stayed identical to the baseline.

## Smells and Refactors

### RF-01 Duplicated date calculation logic

The smell was in `src/format.js` lines 1 to 10 and `src/week.js` lines 6 to 13. Both `hoursSince` and `isOverdueFor` parsed `createdAt` and `nowText` with `new Date`, checked `Number.isNaN`, and divided the millisecond difference by `3600000`. ESLint also flagged `3600000` and `24` as magic numbers in both files.

For the fix, I added `MS_PER_HOUR` inside `src/format.js` and updated `isOverdueFor` in `src/week.js` to call `hoursSince(createdAt, nowText)` instead of repeating the date parsing and subtraction.

The benefit is having one place for date parsing and age calculation, so fixing a bug or changing how invalid dates are handled only requires changing `hoursSince`.

### RF-02 Long function with mixed responsibilities

The smell was in `src/report.js` lines 28 to 118. `buildMaintenanceReport` had 81 lines, 44 statements, and cyclomatic complexity 17. ESLint warned on `max-lines-per-function`, `max-statements`, and `complexity` because one function validated inputs, calculated ages and priorities, counted statuses, sorted items, and built the report text.

For the fix, I split `buildMaintenanceReport` into small single purpose functions for preparing items (`buildReportItems`), counting requests (`countRequests`), sorting items (`sortReportItems` and `compareReportItems`), and formatting lines (`formatReport` and `formatReportLine`).

The benefit is that each step can be read and updated on its own without scrolling through one huge loop, and every function now stays well below the ESLint limits.

### RF-03 Hard coded policy values

The smell was spread across `src/report.js` lines 4 to 26, 68, 70, and 79, plus `src/week.js` line 13. Policy thresholds like `24` and `72` hours, priority ranks `1`, `2`, `3`, status ranks `1` to `5`, and status labels were mixed directly into logic and flagged by ESLint under `no-magic-numbers`.

For the fix, I created `src/policy.js` to hold `OVERDUE_AGE_HOURS`, `HIGH_PRIORITY_AGE_HOURS`, `MEDIUM_PRIORITY_AGE_HOURS`, `PRIORITY_LABELS`, `PRIORITY_RANKS`, `STATUS_RANKS`, `STATUS_LABELS`, and `DEFAULT_STATUS_LABEL`, and imported them in `src/week.js` and `src/report.js`.

The benefit is keeping business rules in one config style file, so changing a threshold or adding a status label later does not require hunting through formatting or counting logic.

### RF-04 Unclear variable names and nested priority branching

The smell was in `src/report.js` lines 12, 33, 34, 65 to 74, and 79, plus `src/week.js` lines 6 to 7. Variables like `d`, `n`, `x`, `st`, `a`, and `b` hid what the values actually meant, and priority selection used nested `if` branches plus a chained ternary for priority rank.

For the fix, I renamed `d` to `reportItems`, `n` to `total`, `x` to `priority`, and `st` to `status`. I also replaced the inline priority `if` chain with named predicate functions `isHighPriority` and `isMediumPriority` inside `determinePriority`, and replaced the ternary rank check with a lookup in `PRIORITY_RANKS`.

The benefit is that the priority rules read like plain English and new readers can tell what every variable holds without guessing.

## Verification

1. Baseline ESLint reported 9 warnings across `src/format.js`, `src/report.js`, and `src/week.js`. After RF-04, `npm run lint` reports 0 errors and 0 warnings.
2. Baseline `npm test` ran 4 tests and passed. Final `npm test` runs 6 tests and all 6 pass.
3. Baseline CLI output in `evidence/before-cli.txt` and final CLI output in `evidence/after-cli.txt` match line for line.
