# Deployment

There is no server: the extension fetches problems directly from each site. Deploying means publishing the extension to the VS Code Marketplace.

## Publishing a release

Publishing runs in GitHub Actions ([`publish.yml`](../.github/workflows/publish.yml)) using Marketplace Trusted Publishing, so there is no token to create, store, or rotate.

1. Bump `version` in `extension/package.json` (and add release notes to the README), and merge that to `main`.
2. Tag the merge commit and push the tag; the tag must be `v` plus the version, e.g. for 2.1.0:

    ```shellscript
    git tag v2.1.0
    git push origin v2.1.0
    ```

3. Watch the "Publish" run in the repository's Actions tab. It fails before publishing if the tag doesn't match `package.json`, or if typecheck, lint, or tests fail.

You can also start the workflow by hand from the Actions tab ("Run workflow"); it publishes whatever version `main` has.

## How Trusted Publishing is set up

The Marketplace publisher `michaelfromyeg` has a Trusted Publishing policy that trusts the `michaelfromorg/vscode-puzzles` repository's `publish.yml` workflow (no environment). The workflow requests an OIDC token from GitHub (`id-token: write`) and runs `vsce publish --oidc`. If the workflow file is renamed or the repository moves, update the policy at <https://marketplace.visualstudio.com/manage/publishers/michaelfromyeg>.

The publisher is owned by the "mdemarco88 \[at\] outlook \[dot\] com" Microsoft account (TODO: migrate to personal email); sign in with it to manage the publisher.

## Testing a build locally

From `extension/`, run `npx vsce package` and install the `.vsix` with "Extensions: Install from VSIX...".

If CI is unavailable, the same `.vsix` can be uploaded by hand from the publisher page above (the extension's "Update" menu item). Personal access tokens for `vsce publish` are being retired; see the [publishing docs](https://code.visualstudio.com/api/working-with-extensions/publishing-extension).
