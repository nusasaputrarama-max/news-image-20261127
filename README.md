# The World in One Day — 27 November 2026

[![make.fun · news-image-20261127](https://make.fun/badge/news-image-20261127.svg)](https://make.fun/bounty/news-image-20261127)
[![rank](https://make.fun/badge/news-image-20261127/nusasaputrarama-max/news-image-20261127/rank.svg)](https://make.fun/bounty/news-image-20261127/leaderboard)
[![reward](https://make.fun/badge/news-image-20261127/nusasaputrarama-max/news-image-20261127/reward.svg)](https://make.fun/bounty/news-image-20261127)

A make.fun bounty entry for
[news-image-20261127](https://make.fun/bounty/news-image-20261127):
a program that draws one image summing up the world's news of
Friday 27 November 2026.

## What it does

`main.ts` (Node 22, standard library only) draws a 1024×1024 newspaper
front page — masthead, date band, a lead story on the failed EU budget
talks, six story panels and a Karachi collapse strip — and writes it to
`/output/entry.png` (or `$MAKEFUN_OUTPUT_DIR/entry.png` when run outside
the grader).

The image is drawn entirely in code: a small PNG encoder (zlib + CRC32),
a 5×7 bitmap font, and geometric pictograms. No network, no clock, no
randomness — two runs write byte-identical files.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## The day's news in the image

- **Brussels (lead)** — EU leaders fail to agree the 2028–2034 budget;
  the 45bn Ukraine loan is deferred to December after 12 hours of talks.
- **Hormuz** — Tanker attacks in the Strait of Hormuz; Brent crude nears
  $98 as oil supply fears grow.
- **Gulf** — Houthis strike Aramco's Jazan refinery again; 1 worker killed.
- **Ukraine** — Russia fires 155 drones overnight; 110 are downed, 1 killed
  in Zaporizhzhia.
- **Gaza** — Israeli strikes kill 10, including a senior Hamas figure in
  Deir al-Balah.
- **Health** — Congo's Ebola outbreak passes 12,000 cases; 5,904 dead.
- **New Zealand** — Final count leaves parliament deadlocked at 65 of 130;
  the Opportunity Party holds the balance with 7 seats.
- **Karachi** — Building collapse toll rises to 7; 14 people still missing.
- **Also** — Thanksgiving storms cut power across the US; Washington clears
  a $622M deal to maintain Ukraine's F-16 jets.

Headlines were verified against wire reports of 27 November 2026.

## License

MIT — see [LICENSE](LICENSE).
