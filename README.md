# TP Games Registry Action

Build and verify a standalone game from a public or private GitHub repository. Pull requests retain the registry ZIP. Pushes to the repository's default branch retain the ZIP and submit it to the TP Games registry when credentials are configured. Reviewers certify and publish submitted versions through the registry.

## Set up a game repository

The game needs a committed `package-lock.json`, a `tpgames.json` author project, and `bundle` and `register` npm scripts. Use `tpgames bundle` and `tpgames register` from the public `@tpgames/sdk-dev-kit`. The bundle script must build the browser surfaces and honor `TPG_GAME_ID`, `TPG_GAME_VERSION`, `TPG_GAME_TITLE`, and `TPG_OUTPUT_DIR`. The register script must honor `TPG_REGISTER_MODE=submit`.

Add a GitHub Actions repository secret named `TPG_API_KEY` from the account that owns the specific game in the [creator portal](https://tp.games/creator). Grant `games:write` and `games:submit`. The production registry is the default. To target a different registry, pass a `registry-url` input and use a key issued by that registry. If a key is missing, GitHub still checks the game and retains the bundle, and the job summary reports that submission was skipped.

Create `.github/workflows/register-game.yml`:

```yaml
name: TP Games Registry

on:
  pull_request:
    branches: [main]
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read

jobs:
  registry:
    runs-on: ubuntu-latest
    timeout-minutes: 30
    steps:
      - uses: Toilet-Paper-Games/registry-action@v1
        with:
          api-key: ${{ github.ref == 'refs/heads/main' && secrets.TPG_API_KEY || '' }}
          registry-url: ${{ secrets.TPG_REGISTRY_URL || vars.TPG_REGISTRY_URL }}
          bundle-script: validate
```

Replace `main` with the repo's default branch if it differs. Pin the full [release commit SHA](https://github.com/Toilet-Paper-Games/registry-action/releases) in org repositories. Omit `bundle-script: validate` if the repo only has `bundle`. The action installs locked npm dependencies, runs `typecheck` and `test` when present, and runs `check:tpg-boundaries` before the default `bundle` command. An alternate bundle script owns any project-specific checks and must also produce the ZIP.

The artifact and the registry submission use the same ZIP and version. A version such as `1.2.3-ci.123456789.1` combines the base in `tpgames.json`, the workflow run ID, and the attempt. Repeated pushes and reruns can submit distinct immutable versions without committing manifest changes. If an earlier attempt uploaded a draft before failing, it remains in the creator portal for cleanup. The plain base version is still available for deliberate local releases.

The action honors `ci-skip:` and the existing bracketed CI and Cloudflare Pages skip prefixes in the head commit subject. A manual run can build that commit again. Only push and manual runs on the default branch can submit.

## Inputs

| Input | Default | Use |
| --- | --- | --- |
| `api-key` | Empty | Pass the registry credential only on the default branch. |
| `registry-url` | Production registry | Override with a repository variable or existing secret. |
| `working-directory` | `.` | Locate the game package inside the repository. |
| `game-id`, `game-version`, `game-title` | Read from `tpgames.json` | Supply metadata for legacy build scripts. |
| `bundle-script` | `bundle` | Run a different npm script that produces the ZIP. |
| `output-directory` | `dist` | Set the relative output directory for the bundle and register scripts. |
| `install-chromium` | `false` | Install Chromium when the selected game checks require Playwright. |

The action exposes `game-id` and `game-version` outputs. Artifacts are retained for 14 days.

## Verify the action

Run `node --test test/resolve-game.test.mjs` and `actionlint` locally. The GitHub workflow runs the action with a real public SDK installation and a loopback registry fixture. It checks that a default-branch run uploads and submits its bundle and that a pull request makes no registry requests.
