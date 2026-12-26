# Contributing to eslint-plugin-horizon

Bug reports, fixes and new cases for the rules are welcome.

## Before you start

- **Bugs**: open an issue with the code a rule reports wrongly, or misses, and your ESLint
  configuration.
- **A new rule or option**: open an issue first, with the code it is for.
- **A new dependency**: open an issue first, with why it is needed, its licence and its size.

## What you can change

| Welcome as a pull request                                     | Open an issue first                    | Kept by the maintainers                       |
| ------------------------------------------------------------- | -------------------------------------- | --------------------------------------------- |
| A case a rule reports wrongly or misses, tests, documentation | A new rule or option, a new dependency | Workflows, releases and versions, the licence |

What the maintainers keep still welcomes issues: report the problem, and one of us fixes it.

## Setup

Requirements: Node.js 26 and pnpm 12, the versions CI uses (`.node-version`, and `packageManager` in
`package.json`).

```sh
git clone https://github.com/play-horizon/eslint-plugin-horizon.git
cd eslint-plugin-horizon
pnpm install --frozen-lockfile
```

## Checks

Run these before opening a pull request; CI runs the same commands on every push and pull request.

```sh
pnpm lint       # prettier --check and ESLint
pnpm check      # type-checks the rules, the tests and the scripts
pnpm test       # vitest
pnpm build      # compiles src/ to dist/, with its type declarations
```

`pnpm format` fixes formatting. Files use LF line endings.

## Tests

`tests/` holds each rule's cases, run with ESLint's `RuleTester`: every error a case expects is
written by hand, with its position. `values.test.ts` reads a CSS value cut at every place, as the
parts around an expression are. `plugin.test.ts` runs the whole plugin, in a configuration like the
README's, on `fixtures/`, a component, a script and a stylesheet that break the rules on purpose. A
change of a rule comes with the cases that show it, both what it reports and what it accepts.

## Commits and pull requests

- Branch from `main`, and keep one focused change per commit and per pull request.
- Commit subjects are `TYPE: summary` under 50 characters, with one of `FEAT`, `FIX`, `DOCS`,
  `STYLE`, `REFACTOR`, `PERF`, `TEST`, `BUILD`, `CI`, `CHORE`. Add a body only when the change needs
  explaining.
- Documentation changes in the same commit as what it describes.
- Leave `version` in `package.json` as it is: maintainers choose it when they release.
- `main` changes only through a pull request: one approval by a maintainer other than its author, given
  on its last commit (a new push dismisses an earlier one), and every check of CI passing. Nobody
  pushes to it, no workflow does, and it is never force-pushed.

## Releases

A maintainer releases what `main` holds with a pull request of its own, whose only commit,
`CHORE: bump version to X.Y.Z`, sets `version` in `package.json`, following
[semantic versioning](https://semver.org) over everything merged since the last release. A rule that
reports code it used to accept breaks the lint of the projects that use it: it is a major version (a
minor one below 1.0).

When `package.json` on `main` holds a version with no `v<version>` tag, CI
(`.github/workflows/ci.yml`) checks the code, packs the package, stages it on npm with trusted
publishing (no npm token is stored) and creates the GitHub release and its tag. A version already
tagged stages nothing.

A staged version can't be installed yet: an owner of the package approves it, with two-factor
authentication, on npmjs.com or with npm 11.20 or later:

```sh
npm stage list eslint-plugin-horizon
npm stage approve <stage id>
```

npm accepts a trusted publisher only for a package that exists, so the first version is published by
hand, by an owner of the package:

1. Push `main` and the tag `v<version>` on its last commit together
   (`git push --atomic origin main v<version>`): the version is tagged, so CI only checks it.
2. Once CI has passed, on that commit: `pnpm install --frozen-lockfile`, then `npm login` and `npm publish`.
3. Create the GitHub release of the tag.

A new trusted publisher expires unless it publishes within two days, so an owner adds it only once
the pull request of the next release is ready to merge:

```sh
npm trust github eslint-plugin-horizon --repo play-horizon/eslint-plugin-horizon \
  --file ci.yml --allow-stage-publish
```

## Scheduled workflows

These run on `main`, and on demand from the Actions tab:

- **Audit** (`.github/workflows/audit.yml`), every day: `pnpm audit` on the package's dependencies
  and on the development tools, from the lockfile alone. It fails on any known vulnerability of
  moderate severity or above; update the dependency that pulls in the vulnerable package.
- **Outdated dependencies** (`.github/workflows/outdated.yml`), every day: fails when a direct
  dependency, or the pnpm version of `packageManager`, has a newer version than the one locked; the
  job summary lists them. `@types/node` follows the Node line of `.node-version`. Update them in a
  `BUILD: …` commit.

  A package that can't be updated yet (its new major breaks a tool the plugin depends on) goes into
  `scripts/dependencies/held-back.json`, with why and the day to look at it again:

  ```json
  { "some-package": { "reason": "…", "recheck": "YYYY-MM-DD" } }
  ```

  A held-back package passes the check until the day after `recheck` (a UTC day), as long as no newer
  release semver keeps compatible with its version (`^current`) exists. Its entry fails the check once
  the package is up to date, so that it is removed.

- **Keepalive** (`.github/workflows/keepalive.yml`), twice a month: enables the scheduled workflows
  again, since GitHub disables those of a public repository after 60 days without a commit.

## Licence

By contributing you agree that your contributions are licensed under the [MIT License](LICENSE).
