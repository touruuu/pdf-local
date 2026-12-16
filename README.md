# PDFLocal

**[Open the Live Demo](https://touruuu.github.io/pdf-local/)**

**v0.1.0 Experimental MVP** · Developed by [Aaron Reglos Salvador](https://github.com/touruuu)

Arrange, merge and split PDFs in a browser tab. PDFLocal runs from a local server and processes documents on your device. You can preview the result before downloading a new copy.

![PDFLocal showing five pages from two synthetic coastal study documents](docs/images/arrange.png)

## Try it locally

Use Node.js 26, npm 11 and a recent desktop Chromium browser. Installation needs registry access or a populated npm cache.

```sh
git clone https://github.com/touruuu/pdf-local.git
cd pdf-local
npm ci
npm run build
npm run start
```

Open [the local editor](http://127.0.0.1:4173/). Keep the terminal open while editing. Stop the server with Ctrl+C.

1. Choose **Add PDFs**. Add files one at a time to control merge order.
2. Select a page to preview it. Move it earlier or later, rotate it clockwise in 90° steps or delete it from the working copy.
3. Choose **Export all / Merge** to save the current sequence, or use the page numbers in the list to choose a subset.

| Input | Action | Result |
| --- | --- | --- |
| `3,1` | Extract | One PDF with page 3 followed by page 1 |
| `1-3,4-5` | Split | Two PDFs with three pages and two pages |

Download each result before editing again. Choose a new destination to avoid replacing an existing file.

<details>
<summary>See the split results for the synthetic example</summary>

![Two download links after splitting the five-page example](docs/images/split.png)

</details>

## How it works

Vite bundles a TypeScript interface built with native DOM controls. The editor tracks page references and rotations in memory. PDF.js and pdf-lib must agree on page count and orientation before import completes.

```mermaid
flowchart LR
  A[Selected files] --> B[Import checks]
  B --> C[PDF.js worker]
  B --> D[pdf-lib]
  C --> E[Ordered page references]
  D --> E
  E --> F[Canvas preview]
  E --> G[Range selection]
  G --> H[pdf-lib page copies]
  H --> I[Blob downloads]
```

### Privacy

GitHub Pages receives ordinary web requests for the demo. For local use, follow the setup above. Both versions deliver static assets, including the PDF.js worker. The browser processes selected files locally. The app has no upload endpoint, telemetry or saved session. Its content security policy sets `connect-src 'none'`. **Clear workspace** reloads the tab and discards edits. Downloads and browser history can remain on disk. See [security guidance](SECURITY.md).

## Testing

After building, stop any running preview on port 4173. Playwright starts its own server. Chromium installation may require network access and OS libraries.

```sh
npm test
npx playwright install chromium
npm run test:e2e
```

The [engineering benchmark](docs/benchmark.md) records **11/11 manual functional checks**, a successful build and **2/2 Vitest application tests**. A Chromium test failed intermittently. The 84 infrastructure regression tests covered development tooling and are excluded from application totals. Formal engineering acceptance remains open. This release is experimental and unsuitable for production use.

## Known limitations

- PDF compatibility remains unresolved. Some documents may fail to open. Use simple static PDFs. Encrypted files, forms, annotations, layers, outlines and document actions are unsupported.
- A session allows 10 files, 20 MiB and 100 source pages, including pages removed from the working list. One export allows 100 pages and 64 MiB across all outputs.
- Large images may disappear from previews. Fonts and codecs can affect rendering. Copying pages may pause the interface or exhaust memory. Check exported files for fidelity and metadata changes.

## Roadmap

- Reproduce the compatibility issue with a shareable synthetic fixture and improve import diagnostics.
- Investigate keyboard navigation timing in Chromium and add regression coverage.
- Measure memory use on image-heavy PDFs and evaluate additional browsers.

See the [changelog](CHANGELOG.md). No software license has been selected.

## GitHub Pages

Pushes to `main` run the unit tests and build with `npm run build -- --mode pages`. Vite uses `/pdf-local/` for the demo and `/` for the default local build. Only the static build output is deployed. To preview the demo build locally, run `npm run start -- --mode pages` and visit [the project subpath](http://127.0.0.1:4173/pdf-local/).
