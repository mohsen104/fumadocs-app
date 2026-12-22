# Engineering Library

A Fumadocs site for software engineering book notes, reading paths, and practical exercises.

## Run locally

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [the local catalog](http://localhost:3000/docs). Run `pnpm lint`, `pnpm types:check`, and `pnpm build` to validate changes.

## Add a title

1. Add the book’s metadata and source to `src/lib/books.json`.
2. Add its cover as `public/covers/<slug>.webp`.
3. Create `content/docs/<slug>/index.mdx`, a `meta.json` with its reading order, and any lesson files.
4. Add the slug to the ordered `pages` array in `content/docs/meta.json`.

Keep edition and volume information consistent between the original work, the cover, and the study notes. Attribute publisher materials and link to the original source. See [the catalog audit](BOOK-AUDIT.md) for the existing titles and their completion criteria.

The [coverage report](BOOK_COVERAGE_REPORT.md) records scores and remaining gaps for each book. Use the [topic matrix](BOOK_COVERAGE_MATRIX.md) and [source inventory](BOOK_SOURCES.md) to check the evidence against the documented edition.
