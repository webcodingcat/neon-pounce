## GitHub Pages enablement

### Switch Pages to "GitHub Actions" with `gh api`
- Endpoint: `POST /repos/{owner}/{repo}/pages`. Body field `build_type` is `legacy` or `workflow`. `source` (`branch`, `path`) is optional and is not needed for `workflow`. Success is 201 Created. Source: https://docs.github.com/en/rest/pages/pages#create-a-apiname-pages-site
  - Command: `gh api -X POST repos/{owner}/{repo}/pages -f build_type=workflow`
- Permissions: the caller must be a repository admin or maintainer, or hold the "manage GitHub Pages settings" permission. A classic PAT or OAuth token needs the `repo` scope. The `gh` login normally has this. The workflow's `GITHUB_TOKEN` cannot do it.
- Already enabled: the docs list 409 and 422 for the create endpoint but do not say what triggers them. Not confirmed from the docs: whether POST on an existing site returns 409. Safe approach: GET `repos/{owner}/{repo}/pages` first (404 means not enabled). If the site exists, switch with `PUT /repos/{owner}/{repo}/pages` and `-f build_type=workflow` (204 No Content). The PUT docs show `source.branch` and `source.path` as required, but that applies to `legacy` sources. Whether PUT with only `build_type` works is likely but not confirmed from the docs. Treat a POST 409 as "already exists" and follow with the PUT, then check with GET that `build_type` is `workflow`.
- Not verified by running it against a repository.

### `actions/configure-pages` v6
- Latest is v6.0.0, released 25 March (the release page shows no year). It runs on Node 24 (older self-hosted runners may not support that). The only v6 change is the Node 24 upgrade, plus packaging changes. Source: https://github.com/actions/configure-pages/releases
- Inputs, from action.yml (https://github.com/actions/configure-pages/blob/main/action.yml): `static_site_generator` (optional, only nuxt, next, gatsby, sveltekit), `generator_config_file` (optional), `token` (default `${{ github.token }}`), `enablement` (default `false`; enabling needs a token other than `GITHUB_TOKEN`). Outputs: `base_url`, `origin`, `host`, `base_path`.
- A Vite build with the base set in the config needs no input: `- uses: actions/configure-pages@v6`. Vite is not a supported generator, so do not set `static_site_generator`. Leave `enablement` at its default if Pages was enabled with `gh api`. Without Pages being enabled, the step fails.
- Pitfall: the base path must match the repo name (`base: '/<repo>/'` in the Vite config, or from an env var). The action can only expose `base_path`; it does not change the Vite config.
- Not confirmed: whether the action warns when `static_site_generator` is unset. A fetched summary of the source suggested a warning, but I did not read the code in full. Treat that as unclear.
- The job needs `permissions: pages: write` and `id-token: write` for `actions/deploy-pages`. The usual flow is `configure-pages`, `upload-pages-artifact` (path `dist`), then `deploy-pages` in a job with `environment: github-pages`. Not checked in this pass: current versions of `upload-pages-artifact` and `deploy-pages`.
