# fudio101.com

Personal homepage of Adrian Nguyen (fudio101), a terminal-styled static site built with
Astro. It is plain HTML that reads fine without JavaScript; the interactive shell
(`<dialog>`) is an optional layer on top.

Pages: `/` (home), `/cv` (printable A4 CV, use the browser's print as "Download PDF"),
`/uses` (homelab and tools), `/fb` (redirect), 404.

## Develop

```sh
npm i
npm run dev       # http://localhost:4321
npm run verify    # astro check + unit tests + build + dist tests
```

## Content

All text comes from `src/data/resume.json` (JSON Resume shape plus `openSource`, `now`,
`uses`). Edit that file; pages and the shell read from it.

The ASCII portrait in `src/data/portrait.txt` is generated from `src/assets/avatar.jpg`:

```sh
npm run ascii
```

## Deploy

Pushes to `main` run CI (`.github/workflows/ci.yml`): `npm run verify`, then a Docker
image is built and pushed to `ghcr.io/fudio101/homepage` (tags `latest` and `sha-<short>`).
The image is static files on `nginx-unprivileged` (port 8080, non-root, config in
`nginx/`). It runs as a Docker Compose stack behind Traefik, reached through a
Cloudflare Tunnel; TLS ends at Cloudflare. nginx sets CSP, nosniff, referrer and
permissions headers; HSTS and frame options come from Traefik.

```sh
docker build -t homepage .
docker run --rm -p 8080:8080 homepage
```

## License

The code is MIT, see [LICENSE](LICENSE). The content is **all rights reserved** and not
covered by MIT: the text in `src/data/resume.json`, the photo (`src/assets/avatar.jpg`)
and the ASCII portrait (`src/data/portrait.txt`).
