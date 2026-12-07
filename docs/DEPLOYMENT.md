# Deployment

Quick and dirty deployment guide.

## Extension

From `extension`,

1. Get a personal access token, following [this](https://code.visualstudio.com/api/working-with-extensions/publishing-extension) guide
    - The account is under "mdemarco88 \[at\] outlook \[dot\] com" (TODO: migrate to personal email)
2. Run `npx @vscode/vsce login michaelfromyeg`; paste the token
3. Run `npx @vscode/vsce publish`

To try a build locally first, run `npx @vscode/vsce package` and install the `.vsix` with "Extensions: Install from VSIX...".

There is no server: the extension fetches problems directly from each site.
