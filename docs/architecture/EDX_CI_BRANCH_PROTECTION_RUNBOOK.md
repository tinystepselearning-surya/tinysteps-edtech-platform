# Branch protection activation — owner action required

Status: proposed, not active. Do not activate selective CI or merge PR #231 until engineering acceptance is reconciled.

1. Open repository Settings > Rules > Rulesets (or Branches > Add branch protection rule). Target main. Require pull requests before merging, disallow force pushes and deletion, and require status checks. Choose GitHub Actions as the expected source where supported.
2. After the check has appeared and passed for the exact PR head, require the stable job **EDX applicable CI merge gate**. GitHub may display the workflow/job combination; select the actual check context from the successful PR, not a guessed name. Keep the existing EDX verify check if available. Do not configure every path-filtered check as an unconditional required check, because it can remain pending on unrelated changes.
3. Require branches to be up to date before merging (strict mode). Require independent approval of changes to workflow files, CI helpers and publication standards; choose a reviewer count the team can actually satisfy. Avoid routine administrator bypass. Do not remove existing rules. Verify rule target and enforcement in GitHub UI.
4. If the gate fails because other checks are still running, wait for their actual results and rerun only the failed gate job. For path mismatch, unknown workflow filter, changed main, missing API association or failed tests, resolve the cause; do not override the gate. A main update requires branch reconciliation and fresh checks. GitHub may require a status check to have run recently before it is selectable.
5. This gate checks applicable PR workflow results, not deployment, owner approval, academic/faculty acceptance or manual release acceptance. Those remain separate. Do not set manual workflow jobs as unconditional PR-required checks.

Settings links: https://github.com/tinystepselearning-surya/tinysteps-edtech-platform/settings/rules and https://github.com/tinystepselearning-surya/tinysteps-edtech-platform/settings/branches
