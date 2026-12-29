# Changelog

All notable changes to ByCompany will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Because ByCompany is a continuously deployed website without formal releases, entries use date-stamped sections rather than version numbers.

## [Unreleased](https://github.com/CS-Next-Prep/By-Company/compare/main...HEAD)

### Added

### Changed

### Fixed

### Removed

## [2026-12-26]

### Changed

- Redesigning.

## [2026-12-26]

### Added

- Add frosted Capsule Nav (`CapsuleNav`), shared dual-edge spring engine (`site/lib/capsule-spring.ts`), capsule search bar styling, and `CapsuleAction` wrappers for `Surprise me` and `Open on LeetCode` using the existing palette (`#BE830E`, `#1A1410`, `#f5f5f7`, `#FFFFFF`), with `prefers-reduced-motion`, touch support, keyboard navigation, and zoom-safe equal-width header tabs.

### Changed

- Round the A–Z jump bar letter hover state to `999px` pills.

## [2026-12-25]

### Added

- Add deadpan satirical microcopy across the site via `site/lib/satire.ts`: Surprise Me bait-and-switch notes and difficulty quips in `ProblemPanel` (plus high-frequency and company-count footnotes), witty empty states for search/filters/compare, updated Surprise Me copy, and a drier 404 page — keeping semantic markup, accessibility, static export, and the existing palette intact.

## [2026-12-25]

### Fixed

- Authenticate `api.github.com` requests in `scripts/ingest.mjs` using `process.env.GITHUB_TOKEN` (scoped strictly to `https://api.github.com` so tokens are never sent to other hosts or redirects), add rate-limit diagnostics on HTTP `403`/`429`, and pass read-only `secrets.GITHUB_TOKEN` in `.github/workflows/ci.yml` to prevent CI rate-limit failures ([#50](https://github.com/CS-Next-Prep/By-Company/pull/50)) @varma1221.

## [2026-12-25]

### Fixed

- Fix mobile company question table layout and scrolling: remove nested vertical scroll on narrow viewports (`<= 760px`), keep `Problem`, `Difficulty`, and `Frequency` visible together without horizontal scrolling or mid-word header clipping, show problem numbers inline below `640px`, freeze the table column header row flush beneath the two-row sticky site header (tracking its live rendered height via `--site-header-height` in `SiteHeader`), prevent horizontal touch drift, and scope Question-page `.th-freq`/`.td-freq`/`.freq-bar` styles to `.question-company-table` ([#48](https://github.com/CS-Next-Prep/By-Company/issues/48)).

## [2026-11-04]

### Fixed

- Prevent permanent failure state when loading `questions-index.json` in `SiteHeader`: reset `questionsCache` on network/HTTP failure to allow re-fetching on subsequent user interactions, deduplicate in-flight search index initialization, and import shared types ([#40](https://github.com/CS-Next-Prep/By-Company/issues/40)) @Mohan0037.

## [2026-11-03]

### Fixed

- Prevent permanent failure state when loading `questions-index.json` in `ProblemPanel` and `SiteHeader`: validate `response.ok`, clear the module-level cache on error to allow retrying on subsequent user interactions, and enable offline company search in `SiteHeader` @vamsikrishna51829.

## [2026-11-02]

### Added

- Add `pr-description-check.yml` GitHub Actions workflow to automatically validate PR descriptions on every pull request: checks that the Summary section is non-empty (using `PR_SUMMARY_START`/`PR_SUMMARY_END` markers), at least one Type of Change checkbox is selected, the three mandatory How it was checked items are ticked, and all contributor checklist items are checked — failures apply labels (`incomplete-pr-description`, `needs-changelog`) and post a comment explaining what to fix ([#37](https://github.com/CS-Next-Prep/By-Company/issues/37)) @varma1221.
- Add CHANGELOG validation to the same workflow: checks that `CHANGELOG.md` was modified, a `## [YYYY-MM-DD]` section was added, a valid sub-heading (`### Added/Changed/Fixed/Removed`) is present, and at least one bullet entry exists ([#37](https://github.com/CS-Next-Prep/By-Company/issues/37)) @varma1221.

### Changed

- Restructure `.github/PULL_REQUEST_TEMPLATE.md`: replace freeform placeholder lines in the Summary section with `<!-- PR_SUMMARY_START -->`/`<!-- PR_SUMMARY_END -->` markers for machine-readable validation; add top-level warning banner instructing contributors not to modify the template structure; add a friendly note above the contributor checklist ([#37](https://github.com/CS-Next-Prep/By-Company/issues/37)) @varma1221.

## [2026-10-30]

### Fixed

- Stabilise the `ProblemPanel` `onClose` callback in `GlobalSurpriseMe` by replacing the inline arrow function with a `useCallback` hook to prevent unnecessary listener churn ([#32](https://github.com/CS-Next-Prep/By-Company/issues/32)) @vamsikrishna51829.

## [2026-10-29]

### Changed

- Replace O(N²) question deduplication in `scripts/ingest.mjs` with a `Map` to improve performance while retaining the highest-frequency question for each ID ([#34](https://github.com/CS-Next-Prep/By-Company/issues/34)) @narapureddisomasekhar-coder.

### Fixed

- Prevent permanent loading state on the Compare page by handling failed `companies.json` requests, enabling retries on failure, and displaying an error alert ([#35](https://github.com/CS-Next-Prep/By-Company/pull/35)) @bfs2021.

## [2026-10-28]

### Added

- Add `AGENTS.md` at the repository root with authoritative guidance for AI coding agents covering repo layout, absolute prohibitions (LeetCode content boundary, prohibited features, static-export constraint), coding standards, data rules, and the full commands reference ([#29](https://github.com/CS-Next-Prep/By-Company/issues/29)) @varma1221.
- Add `.github/PULL_REQUEST_TEMPLATE.md` to standardise pull request descriptions, verification steps, and review checklists across all contributors ([#30](https://github.com/CS-Next-Prep/By-Company/pull/30)) @varma1221.

### Changed

- Update `CONTRIBUTING.md` to direct contributors using AI agents to read `AGENTS.md` before making changes, and to mandate use of the pull request template for all submissions ([#29](https://github.com/CS-Next-Prep/By-Company/issues/29)) @varma1221.

## [2026-10-27]

### Added

- Add a Developers section to the About page listing project contributors ([#28](https://github.com/CS-Next-Prep/By-Company/pull/28)) @varma1221.

### Changed

- Refresh company question data to reflect the latest upstream source.

## [2026-10-17]

### Added

- Extend the header search to cover individual questions in addition to companies, and add a dedicated question detail page ([#22](https://github.com/CS-Next-Prep/By-Company/pull/22)) @varma1221.

### Fixed

- Lazy-load the questions index to resolve a Vercel build out-of-space (`ENOSPC`) failure during static export ([#22](https://github.com/CS-Next-Prep/By-Company/pull/22)) @varma1221.

## [2026-10-06]

### Changed

- Redesign the About page hierarchy and section rhythm for improved ink-on-paper readability; refine typography and layout spacing ([#20](https://github.com/CS-Next-Prep/By-Company/pull/20)) @copilot-swe-agent.

## [2026-09-21]

### Changed

- Expand the About page with a LeetCode content disclaimer, a data sources section, an accuracy note, and contact information @varma1221.

## [2026-08-31]

### Added

- Add a weighted global Surprise Me feature that selects a random question across all companies, weighted by question frequency ([#19](https://github.com/CS-Next-Prep/By-Company/pull/19)) @varma1221.

## [2026-08-30]

### Fixed

- Align the mobile header search box to correct a layout shift on narrow screens ([#17](https://github.com/CS-Next-Prep/By-Company/pull/17)) @varma1221.

## [2026-08-26]

### Added

- Add a GitHub Actions CI/CD pipeline and strict JSON data validation, including validation tests and pipeline integration ([#9](https://github.com/CS-Next-Prep/By-Company/pull/9)) @Vardhan-IMMIDI.

### Fixed

- Fix mobile question interactions, including touch activation for question rows and Surprise Me, problem-panel visibility, mobile table headers, and access to the Frequency column ([#11](https://github.com/CS-Next-Prep/By-Company/pull/11)) @varma1221.

## [2026-08-22]

### Added

- Add a Featured Companies heading to the home page and improve the related accessibility structure ([#5](https://github.com/CS-Next-Prep/By-Company/pull/5)) @Vardhan-IMMIDI.

### Fixed

- Correct the About-page GitHub Issues link to point to the repository’s actual hyphenated path ([#6](https://github.com/CS-Next-Prep/By-Company/pull/6)) @varma1221.

## [2026-12-23]

### Changed

- Changed the Order of Developers in the About Page @Vardhan-IMMIDI.

