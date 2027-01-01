# Sample Deliverable — The Corner Booth, Season 1 (5 episodes)

This folder is a complete, worked sample of the **Podcast Show Notes & SEO Pack (5 Episodes)** service, produced for a fictional client scenario. It is the sales proof: every file here is the kind of deliverable a paying client receives, not a description of one.

> **Sample data notice:** **The Corner Booth** is a fictional podcast. Host Dana Okafor, all five guests (Priya Raman, Tomás Herrera, Lena Fischer, Jordan Bell, Sam Whitaker), their businesses (Maple & Rye Bakery, Casa Verde Kitchen, Harbor Line Produce, Bell Street Coffee, The Night Owl Diner), every URL, quote, statistic and episode detail are invented for this portfolio sample. Links use reserved `.example.com` domains and are not live. Any resemblance to real businesses or people is coincidental.

## The fictional client brief

- **Show:** The Corner Booth — honest conversations about running an independent café or restaurant.
- **Host:** Dana Okafor (fictional).
- **Season:** 5 episodes, 27:45–33:10 runtime each, one guest per episode.
- **Delivered package:** the **Show Notes + SEO ($200 per 5 episodes)** tier from `offer.md`: for every episode an episode summary, key takeaways, a timestamped outline built from the episode transcript, an SEO title and meta description with character counts, three social snippets, and a guest links and resource list.
- **Turnaround shown:** 5 business days (the Standard tier turnaround in `offer.md`).
- **Source material:** condensed sample transcripts in `episodes/transcripts/` are included so every timestamped outline can be checked line by line against its transcript.

## Files in this sample

| File | What it is |
| --- | --- |
| `README.md` | This file: fictional client scenario, file index, how to review the sample |
| `QA-REPORT.md` | The sample checked line by line against `../delivery-checklist.md`, with real counts and commands |
| `episodes/episode-01-show-notes.md` | Hiring Your First Team Member Without Losing Your Weekends — full show-notes pack |
| `episodes/episode-02-show-notes.md` | Menu Pricing When Butter Costs More Every Month — full show-notes pack |
| `episodes/episode-03-show-notes.md` | Sourcing Local Without Blowing Your Food Cost — full show-notes pack |
| `episodes/episode-04-show-notes.md` | Marketing a Corner Café With No Ad Budget — full show-notes pack |
| `episodes/episode-05-show-notes.md` | The slow season episode — full show-notes pack |
| `episodes/transcripts/transcript-01.md` … `transcript-05.md` | Condensed fictional transcripts with timestamps that the timestamped outlines are built from |

## What each episode file contains

Every `episode-0X-show-notes.md` follows the same structure promised in `offer.md`:

1. **Header** — episode number, title, runtime, host, guest, source transcript link and the sample-data notice.
2. **Episode summary** — one paragraph (about 100–140 words) that tells a listener what the episode covers and why it is worth their time.
3. **Key takeaways** — five specific, standalone bullets a listener can act on without listening.
4. **Timestamped outline** — a 9–10 row table (time, segment, what happens) with timestamps taken directly from the transcript.
5. **SEO title and meta description** — character-counted title (≤60) and meta description (140–160), plus a suggested URL slug and primary keyword.
6. **Social snippets** — three ready-to-paste snippets per episode: a text post (LinkedIn / X), a quote-graphic caption, and an Instagram / Threads caption with hashtags.
7. **Guest links and resource list** — guest bio, guest site, downloadable templates and episode page (all fictional `.example.com` URLs in this sample).

## How to review the sample against the service promise

1. Read `../offer.md` first — it lists the exact scope and the three pricing tiers.
2. Open `../delivery-checklist.md` and walk the sample against sections 3–6. `QA-REPORT.md` records the same checks with exact counts.
3. Spot-check three timestamps per episode against `episodes/transcripts/transcript-0X.md`.
4. Count the words in any summary, check the SEO title and meta description lengths, and confirm each episode has three distinct social snippets.
5. Run `python3 verify_sample.py` from this folder to re-run the automated checks (file presence, section presence, title/meta character counts, snippet counts, timestamp-to-transcript matching, fictional-link and sample-label checks).

## What a real client build changes

- Replace the fictional show, host, guests, businesses, quotes, links and episode pages with the client's own transcripts and materials.
- Keep the same structure, character limits and timestamp verification; the delivery checklist applies to every paid pack.
- Client transcripts stay private; only the finished show-notes files are delivered to the client unless the client asks for the cleaned transcript as an add-on.
