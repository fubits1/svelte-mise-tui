# Releasing

1. Merge the changes to ship into `main`.
2. In **Actions → Release → Run workflow**, select `main` and choose **patch**, **minor**, or **major**. The workflow opens a PR with the version and changelog.
3. Review the changelog and merge the release PR. CI validates the merge commit, builds the CLI with `pnpm pack`, and attaches the tarball to the GitHub Release. The merged changelog entry becomes the release notes.

The workflow requires **Allow GitHub Actions to create and approve pull requests** in the repository’s Actions settings. If the release PR shows **Approve workflows to run**, approve its checks before merging. To retry a failed publication, rerun the failed job. It checks the SHA-256 digest of any existing release asset.

## npm

For the first npm release, download the GitHub Release tarball with `gh release download vVERSION --pattern 'svelte-mise-tui-*.tgz'`. Sign in as an npm maintainer with `npm login`, then run `npm publish ./svelte-mise-tui-VERSION.tgz --ignore-scripts --access public` with its actual filename and confirm with 2FA. Then lock token-based publishing with `npm access set mfa=publish svelte-mise-tui`.

Before the next release, run `npm trust github svelte-mise-tui --file release.yml --repo fubits1/svelte-mise-tui --allow-stage-publish` to grant stage-only access to the `release.yml` workflow, then `gh variable set NPM_TRUSTED_PUBLISHING --body true`. Future releases stage the GitHub tarball using OIDC. Approve each staged version on npm with 2FA to publish it. A new trusted publishing configuration expires unless it completes its first successful publish within 2 days, so add it only when the next release is ready to run.
