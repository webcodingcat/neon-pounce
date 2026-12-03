# Neon Pounce

A fast sorting puzzle for the phone in a neon-glow look with synthwave sound.

## Prerequisites and setup

You need:

- Node.js 26 LTS (26.13 or newer) with npm
- git
- the GitHub CLI `gh`, logged in, only if you want to push or publish

Set up a fresh checkout:

```sh
npm ci
npx playwright install chromium webkit
```

The second command downloads the browsers for the end-to-end tests.

Check that everything works:

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run e2e
```

## License

MIT, see [LICENSE](LICENSE).
