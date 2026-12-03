# Releasing

1. Merge the changes to ship into `main`.
2. In **Actions → Release → Run workflow**, select `main` and choose **patch**, **minor**, or **major**. The workflow opens a PR with the version and changelog.
3. Review the changelog and merge the release PR. CI validates the merge commit, builds the CLI with `pnpm pack`, and attaches the tarball to the GitHub Release. The merged changelog entry becomes the release notes.

The workflow requires **Allow GitHub Actions to create and approve pull requests** in the repository’s Actions settings. If the release PR shows **Approve workflows to run**, approve its checks before merging. To retry a failed publication, rerun the failed job. It checks the SHA-256 digest of any existing release asset.

## npm

For the first npm release, download the GitHub Release tarball. Sign in as an npm maintainer and run `npm stage publish ./svelte-mise-tui-VERSION.tgz --access public` with its actual filename (npm CLI 11.15.0 or later). Review and approve it with 2FA.

In the npm package’s **Settings → Trusted publishing**, grant stage-only access to the GitHub Actions workflow `release.yml` in `fubits1/svelte-mise-tui`. Then set the GitHub Actions repository variable `NPM_TRUSTED_PUBLISHING` to `true`. Future releases stage the GitHub tarball using OIDC. Approve each staged version on npm to publish it.
