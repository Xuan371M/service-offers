# QA Report — Sample Deliverable checked against the Delivery Checklist

**Sample:** The Slow Sunday Kitchen, 10 fictional videos · **Checked:** 2026-12-31 · **Tier shown:** Full Launch Pack ($400 per 10 videos)

This report records the sample deliverable checked against `../delivery-checklist.md`. Every number below comes from the files in this folder and from `python3 verify_sample.py`.

## Automated validation

```
$ cd sample-deliverable && python3 verify_sample.py
Checked 23 required files and 10 video packs (22 markdown files scanned)
Hook lengths: [160, 136, 122, 130, 118, 139, 119, 117, 121, 126] (target 100-160)
Description lengths: [1504, 1528, 1534, 1520, 1443, 1629, 1473, 1513, 1406, 1430] (limit 5000)
Title option lengths (min/max): 36/63 (limit 100)
Chapter counts: [8, 8, 8, 8, 8, 8, 7, 8, 8, 8] (min 3); shortest chapter across packs: 45s (min 10s)
Tag counts: [12, 12, 12, 12, 12, 12, 12, 12, 12, 12] (8-15); tag list chars: [235, 253, 244, 249, 241, 205, 215, 224, 216, 223] (under 500)
Distinct sample URLs: 23 (all example.com: True)
Checks passed: 755; failed: 0
ALL CHECKS PASSED
```

The validator checks: all 23 required files exist; every markdown file is free of placeholder filler, unresolved draft markers, bracketed placeholder text and unresolved double-brace template tokens; every file except this report carries the fictional sample data notice; every pack has all eight required sections; chapter count, timestamps and titles match the source transcript sections; the first chapter is `00:00`; there are at least three chapters; chapters are strictly ascending; no chapter is shorter than 10 seconds (including the last chapter against the stated runtime); the rewritten hook has exactly two lines and its character count matches the stated value and the 100–160 target; the full description starts with the hook, contains every chapter line, has at least three links all on reserved `www.example.com` paths, includes the affiliate disclosure line, labels the channel as a fictional sample, ends with exactly three well-formed hashtags, stays within 5,000 characters and matches its stated character count; the primary keyword appears in title option 1, the hook and the first 100 words of the description; 3–5 secondary phrases are listed with placements that actually exist; three title options are listed with correct character counts and within the 100-character limit; tags are 8–15 lowercase unique tags under 500 characters with a matching stated count; three thumbnail text ideas have correct character counts, composition notes are present and the notes are labelled as direction only.

## Checklist walk-through

### 1. Intake and scope

- [x] Fictional client brief recorded in `README.md`: channel, host, audience, ten videos, Full Launch Pack ($400), 7 business-day turnaround.
- [x] Sample data labelled fictional in `README.md`, all 10 packs, all 10 transcripts and this report.
- [x] No real personal data, passwords or payment details anywhere in the sample.
- [x] All links are fictional sample URLs on the reserved `www.example.com` domain; two links are marked as affiliate sample links so the disclosure line is demonstrated.

### 2. Video inventory

| # | Fictional title | Runtime | Chapters | Transcript |
| --- | --- | --- | --- | --- |
| 01 | My 3-Hour Sunday Meal Prep (Realistic + Budget-Friendly) | 09:05 | 8 | `transcripts/video-01-transcript.md` |
| 02 | Small Kitchen Pantry Organization: 7 Habits That Finally Worked | 08:30 | 8 | `transcripts/video-02-transcript.md` |
| 03 | How I Plan a Week of Groceries for $60 | 08:45 | 8 | `transcripts/video-03-transcript.md` |
| 04 | 5 Freezer-Friendly Breakfasts You Can Make Ahead | 08:20 | 8 | `transcripts/video-04-transcript.md` |
| 05 | One-Pot Weeknight Dinners (No Fancy Equipment) | 08:40 | 8 | `transcripts/video-05-transcript.md` |
| 06 | How to Use Leftovers Without Eating the Same Meal Twice | 08:15 | 8 | `transcripts/video-06-transcript.md` |
| 07 | The 20-Minute Pantry Inventory Reset | 07:50 | 7 | `transcripts/video-07-transcript.md` |
| 08 | Seasonal Meal Planning: A Simple 4-Week Framework | 08:35 | 8 | `transcripts/video-08-transcript.md` |
| 09 | Adult Lunchbox Prep: 5 Days in 45 Minutes | 08:30 | 8 | `transcripts/video-09-transcript.md` |
| 10 | My Real Weekly Meal Plan: What Worked and What I'd Change | 08:40 | 8 | `transcripts/video-10-transcript.md` |

- [x] Every video has its own transcript and its own description pack, numbered 01–10 to match.
- [x] Timestamps use `MM:SS` consistently across transcripts and packs.

### 3. Per-video content

| # | Hook chars | Description chars | Title options (chars) | Tags (count / chars) | Chapters | Shortest chapter |
| --- | --- | --- | --- | --- | --- | --- |
| 01 | 160 | 1,504 | 51 / 56 / 50 | 12 / 235 | 8 | 0:45 |
| 02 | 136 | 1,528 | 63 / 50 / 58 | 12 / 253 | 8 | 0:55 |
| 03 | 122 | 1,534 | 56 / 51 / 49 | 12 / 244 | 8 | 0:50 |
| 04 | 130 | 1,520 | 53 / 54 / 57 | 12 / 249 | 8 | 0:55 |
| 05 | 118 | 1,443 | 46 / 51 / 52 | 12 / 241 | 8 | 0:55 |
| 06 | 139 | 1,629 | 57 / 50 / 57 | 12 / 205 | 8 | 0:55 |
| 07 | 119 | 1,473 | 36 / 47 / 52 | 12 / 215 | 7 | 0:55 |
| 08 | 117 | 1,513 | 49 / 54 / 46 | 12 / 224 | 8 | 1:00 |
| 09 | 121 | 1,406 | 54 / 52 / 49 | 12 / 216 | 8 | 1:00 |
| 10 | 126 | 1,430 | 57 / 54 / 43 | 12 / 223 | 8 | 0:55 |

### 4. Manual checks against `../delivery-checklist.md`

- [x] **Chapters:** every pack starts at `00:00`, lists 7–8 timestamps in ascending order, keeps every chapter at least 45 seconds long, matches its transcript section headings exactly, and uses 2–7 plain words per chapter title.
- [x] **Hooks:** every pack records the fictional client's current first two lines, rewrites them as exactly two lines between 117 and 160 characters, puts the primary keyword in the hook, and states the character count that matches the actual text.
- [x] **Description template:** each description leads with the hook, follows with a summary, lists the chapters, gives a links and resources block with fictional example.com URLs, includes an affiliate disclosure line, a channel line that labels the channel as a fictional sample, and three hashtags. Total lengths are 1,406–1,629 characters, well under 5,000.
- [x] **Keyword notes:** one primary keyword and 3–5 secondary phrases per video, each with placements that exist in the pack. No search volumes, difficulty scores or ranking claims are invented.
- [x] **Tags and hashtags:** 12 lowercase tags per video (205–253 characters), three hashtags per video, all related to the video content and with no spaces.
- [x] **Title and thumbnail notes:** three title options per video, all within the 100-character limit, recommended option marked; three thumbnail text ideas and composition notes per video, labelled as direction only.
- [x] **No fake claims:** the sample channel, host, videos, links and numbers are labelled fictional throughout. No testimonials, client names, ratings, statistics or revenue claims appear in the sample.

### 5. Platform rules checked

The chapter, description, title, hashtag and tag rules used in the sample were checked against YouTube Help on December 31, 2026 (URLs and exact quotes are listed in `README.md`):

- Chapters: first timestamp `00:00`, at least three timestamps in ascending order, minimum chapter length 10 seconds — https://support.google.com/youtube/answer/9884579
- Description limit: 5,000 characters; use the first few lines to describe the video — https://support.google.com/youtube/answer/12948449
- Title limit: 100 characters; description limit: 5,000 characters — https://support.google.com/youtube/answer/57404
- Hashtags: up to three appear by the title, no spaces, more than 60 hashtags are ignored — https://support.google.com/youtube/answer/6390658
- Tags: title, thumbnail and description matter more; tags help with misspellings — https://support.google.com/youtube/answer/146402

### 6. Sign-off

| Check | Result | Checked by | Date |
| --- | --- | --- | --- |
| Automated validator | 755 checks passed, 0 failed, exit 0 | Worker B126 | 2026-12-31 |
| Manual walk-through of sections 1–5 | Passed | Worker B126 | 2026-12-31 |
| Files ready to zip and send | Yes (this folder) | Worker B126 | 2026-12-31 |
