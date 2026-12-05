## [v2.1.3] - 2026-12-02

## Date

<!-- pr-date:start -->
02/12/2026
<!-- pr-date:end -->

## Commits

<!-- pr-commits:start -->
- `aa222b7` Refactor PR description update workflow
- `64cdb50` Delete .github/workflows/draft-release-on-merge.yml
- `080d8e5` Add GitHub Actions workflow for release on PR merge
- `d9b310f` Bump version from 2.1.2 to 2.1.3
- `5fedd95` chore: sync lockfile version
<!-- pr-commits:end -->

## Summary
<!-- pr-summary:start -->
- Refactor PR description update workflow
- Delete .github/workflows/draft-release-on-merge.yml
- Add GitHub Actions workflow for release on PR merge
- Bump version from 2.1.2 to 2.1.3
- chore: sync lockfile version
<!-- pr-summary:end -->


## Testing
<!-- pr-testing:start -->
- `npm test` ÔÇö not run in the build workflow
- `npm run build` ÔÇö passed
- `npx cdk synth -c env=dev --output cdk-out/dev` ÔÇö passed
- `npx cdk synth -c env=prod --output cdk-out/prod` ÔÇö passed
<!-- pr-testing:end -->

## API, data, or infrastructure impact

- [ ] No API, data, or infrastructure impact
- [ ] API contract changed (describe below)
- [ ] Data/schema or migration impact (describe below)
- [ ] AWS infrastructure or deployment impact (describe below)

Details:

## Checklist

- [ ] Documentation updated where needed
- [ ] No secrets or local-only data added
- [ ] Changes are ready for review


## What's Changed
* Chore/pr description by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/55


**Full Changelog**: https://github.com/nmclaughlin98/blockbuster-theatre-backend/compare/v2.1.2...v2.1.3

---

## [v2.1.2] - 2026-11-26

## Date

<!-- pr-date:start -->
26/11/2026
<!-- pr-date:end -->

## Commits

<!-- pr-commits:start -->
- `6f29d22` CHORE: Removed draft flag from release action
- `7f7748f` CHORE: Bumped version to 2.1.2
- `2f55b2b` Merge branch 'main' into feature/changing-max-seats-default
<!-- pr-commits:end -->

## Summary
<!-- pr-summary:start -->
- CHORE: Removed draft flag from release action
- CHORE: Bumped version to 2.1.2
- Merge branch 'main' into feature/changing-max-seats-default
<!-- pr-summary:end -->


## Testing
<!-- pr-testing:start -->
- `npm test` ÔÇö not run in the build workflow
- `npm run build` ÔÇö passed
- `npx cdk synth -c env=dev --output cdk-out/dev` ÔÇö passed
- `npx cdk synth -c env=prod --output cdk-out/prod` ÔÇö passed
<!-- pr-testing:end -->

## API, data, or infrastructure impact

- [ ] No API, data, or infrastructure impact
- [ ] API contract changed (describe below)
- [ ] Data/schema or migration impact (describe below)
- [ ] AWS infrastructure or deployment impact (describe below)

Details:

## Checklist

- [ ] Documentation updated where needed
- [ ] No secrets or local-only data added
- [ ] Changes are ready for review


## What's Changed
* Feature/changing max seats default by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/54


**Full Changelog**: https://github.com/nmclaughlin98/blockbuster-theatre-backend/compare/v2.1.1...v2.1.2

---

## [v2.1.1] - 2026-11-26

## Date

<!-- pr-date:start -->
26/11/2026
<!-- pr-date:end -->

## Commits

<!-- pr-commits:start -->
- `3886d50` REFACTOR: Removed max seats limit from booking
- `4905fbc` CHORE: Bumped version to 2.1.1
- `a475fd2` CI: Update checkout action version in workflows
<!-- pr-commits:end -->

## Summary
<!-- pr-summary:start -->
- REFACTOR: Removed max seats limit from booking
- CHORE: Bumped version to 2.1.1
- CI: Update checkout action version in workflows
<!-- pr-summary:end -->


## Testing
<!-- pr-testing:start -->
- `npm test` ÔÇö not run in the build workflow
- `npm run build` ÔÇö passed
- `npx cdk synth -c env=dev --output cdk-out/dev` ÔÇö passed
- `npx cdk synth -c env=prod --output cdk-out/prod` ÔÇö passed
<!-- pr-testing:end -->

## API, data, or infrastructure impact

- [ ] No API, data, or infrastructure impact
- [ ] API contract changed (describe below)
- [ ] Data/schema or migration impact (describe below)
- [ ] AWS infrastructure or deployment impact (describe below)

Details:

## Checklist

- [ ] Documentation updated where needed
- [ ] No secrets or local-only data added
- [ ] Changes are ready for review


## What's Changed
* FEAT: Added version bump check and draft release workflow by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/52
* REFACTOR: Removed max seats limit from booking by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/53


**Full Changelog**: https://github.com/nmclaughlin98/blockbuster-theatre-backend/compare/v2.1.0...v2.1.1

---

## [v2.1.0] - 2026-11-26

## Date

<!-- pr-date:start -->
26/11/2026
<!-- pr-date:end -->

## Commits

<!-- pr-commits:start -->
- `9b62628` FEAT: Added version bump check and draft release workflow
<!-- pr-commits:end -->

## Summary
<!-- pr-summary:start -->
- FEAT: Added version bump check and draft release workflow
<!-- pr-summary:end -->


## Testing
<!-- pr-testing:start -->
CI results will be updated when the build workflow completes.
<!-- pr-testing:end -->

## API, data, or infrastructure impact

- [ ] No API, data, or infrastructure impact
- [ ] API contract changed (describe below)
- [ ] Data/schema or migration impact (describe below)
- [ ] AWS infrastructure or deployment impact (describe below)

Details:

## Checklist

- [ ] Documentation updated where needed
- [ ] No secrets or local-only data added
- [ ] Changes are ready for review


## What's Changed
* Fix deploy failure: stop creating Lambda log groups that already exist by @nmclaughlin98 with @Copilot in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/16
* Handle missing build artifacts in deploy workflow by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/17
* Fix deployment artifact selection by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/19
* Fix deployment build selection across branches by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/20
* Fix dev deployment Cognito configuration by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/21
* Fix dev deployment Cognito lookup by @nmclaughlin98 with @Copilot in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/22
* Environment control by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/23
* Remove account-wide table listing from prod-to-dev sync by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/24
* Rework login screen and update cdk for split stacks by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/32
* Feature/GitHub actions database recreation by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/33
* Refactor cloud DB recreation script with enhancements by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/34
* Nmclaughlin98 patch 1 by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/35
* Update update-movie-showtimes.mjs by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/36
* Refactor update-movie-showtimes script to use esbuild by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/37
* Fix missing TMDB parameter in backend deployments by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/38
* Fix PR description workflow checkout by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/41
* Enhance test setup, build process, and PR description updates by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/43
* CHORE: Update pull request template structure by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/45
* FIX: Corrected stack name in deploy script by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/46
* Feature/fix auth deploy by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/47
* Generate and API references- #48Ôüá by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/49
* FEAT: Implemented runtime configuration for max tickets by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/50
* CHORE: Bumped version and updated dependencies by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/51


**Full Changelog**: https://github.com/nmclaughlin98/blockbuster-theatre-backend/compare/v2.0.2...v2.1.0

---

## [v2.0.2] - 2026-11-07

## What's Changed
* Adding dynamic showtimes by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/9
* Email service by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/10
* Add comprehensive tests for movie-related handlers and validation by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/11
* fix: update AWS role and session names for GitHub Actions deployment by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/12
* chore: update dependencies in package.json by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/13
* Booking system by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/14
* Booking confirmation updates by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/15


**Full Changelog**: https://github.com/nmclaughlin98/blockbuster-theatre-backend/compare/v2.0.0...v2.0.2

---

## [v2.0.0] - 2026-10-20

## What's Changed
* Adding overrides for star wars movie titles by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/7
* Adding collections by @nmclaughlin98 in https://github.com/nmclaughlin98/blockbuster-theatre-backend/pull/8


**Full Changelog**: https://github.com/nmclaughlin98/blockbuster-theatre-backend/compare/1.0.0...v2.0.0

---

## [1.0.0] - 2026-10-14

### Blockbuster Theatre Backend 1.0.0

The first stable release of the Blockbuster Theatre backend. It provides an AWS CDK-managed API for importing movie data from TMDB, browsing movies with paginated results, and retrieving individual movie details. Movie records are stored in DynamoDB, and authenticated imports are protected with Amazon Cognito JWT authorization. The stack includes API Gateway and AWS Lambda, with configurable import batching, concurrency, timeouts, and retries.

---

