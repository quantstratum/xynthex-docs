# Xynthex API documentation

Source of [xynthex-docs.quantstratum.com](https://xynthex-docs.quantstratum.com): the REST, WebSocket, FIX 4.4 and SBE documentation of [Xynthex](https://github.com/quantstratum/xynthex), the deterministic exchange by [QuantStratum](https://quantstratum.com).

Built with [Astro Starlight](https://starlight.astro.build) and published to GitHub Pages on every push to `main`.

## Local preview

```bash
npm ci
npm run dev      # http://localhost:4321
npm run build    # static site in dist/
```

Pages live in `src/content/docs/`, one folder per sidebar section.

## License

MIT, see [LICENSE](LICENSE). Fonts: Geist and Geist Mono under the SIL Open Font License (`src/fonts/OFL.txt`).
