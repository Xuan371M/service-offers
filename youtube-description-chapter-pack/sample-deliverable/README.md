# Sample Deliverable — YouTube Description & Chapter Pack (10 Videos)

> **Sample data notice:** The Slow Sunday Kitchen, host Maya Lin, and every video title, transcript, link, price and number in this folder are **fictional** and were written for this portfolio sample. Links use the reserved `.example.com` domain. Any resemblance to real channels, people or businesses is coincidental.

This folder is a complete worked example of the **Full Launch Pack ($400 per 10 videos)** tier described in `../offer.md`. It shows exactly what a client receives: ten description packs built from ten transcripts, one folder, with a QA report and the validator used to check it.

## The fictional client scenario

- **Channel:** The Slow Sunday Kitchen (fictional), a small cooking and kitchen-organization channel for small households
- **Host:** Maya Lin (fictional)
- **Audience:** home cooks who want practical weekly cooking and organization routines without special equipment
- **Videos in this pack:** 10 (six- to nine-minute talking-to-camera videos)
- **Package shown:** Full Launch Pack — chapters, hook rewrite, description with links and disclosure, keyword notes, tags, hashtags, three title options and thumbnail notes per video
- **Turnaround shown:** 7 business days
- **Link setup:** all links are fictional sample URLs on `www.example.com/slow-sunday-kitchen/...`; two links are marked as affiliate sample links so the disclosure line can be demonstrated

## What is in this folder

| Path | What it is |
| --- | --- |
| `transcripts/video-01-transcript.md` … `video-10-transcript.md` | The fictional source transcripts the packs were built from. Each one has timestamped sections (`**MM:SS — Section name**`) that the chapter lists are checked against. |
| `videos/video-01-description-pack.md` … `video-10-description-pack.md` | The ten delivered description packs. Each has eight sections: title options, hook rewrite, chapters, full paste-ready description, keyword notes, tag suggestions, hashtags and thumbnail notes. |
| `QA-REPORT.md` | The real output of the validator plus a walk-through of `../delivery-checklist.md`. |
| `verify_sample.py` | The offline validator. Run `python3 verify_sample.py` from this folder; exit code 0 means every check passed. |

## What each description pack contains

1. **Title options** — three options, each with a character count and within YouTube's 100-character title limit; option 1 is recommended.
2. **First-two-lines hook rewrite** — the fictional client's current first two lines, then the rewritten two-line hook with its total character count (target 100–160 characters so both lines show before "Show more").
3. **Chapter timestamps from the transcript** — a paste-ready chapter block starting at `00:00`, with at least three timestamps in ascending order and no chapter shorter than 10 seconds, matching YouTube's published chapter rules. Every timestamp matches a section heading in the source transcript.
4. **Full description (paste-ready)** — the two-line hook, a short summary with the primary keyword, the chapter list, a links and resources block, an affiliate disclosure line, a channel line that labels the channel as a fictional sample, and three hashtags. The character count is recorded and checked against YouTube's 5,000-character limit.
5. **Keyword notes** — the primary keyword with where it is placed, 3–5 secondary phrases with where each appears, and one plain sentence on search intent. No search volumes, difficulty scores or ranking claims are invented.
6. **Tag suggestions** — 8–15 lowercase comma-separated tags under 500 characters, with the count and character total recorded.
7. **Hashtags** — three hashtags, each directly related to the video and with no spaces.
8. **Thumbnail notes** — three short thumbnail text ideas with character counts and composition direction. These are written direction only; no artwork is included.

## Example: the hook rewrite in video 01

**Current first two lines (fictional client copy):**

> Here is my Sunday meal prep routine! I hope this gives you some ideas for your week.
> Let me know what you like to prep in the comments below.

**Rewritten hook:**

> Sunday meal prep in three hours, not five — no marathon, no twenty containers.
> Here is the exact order I cook, chop and pack so weeknights take fifteen minutes.

The rewrite leads with the primary keyword (`sunday meal prep`), states the concrete payoff (three hours instead of five) and tells the viewer exactly what they will learn in the second line.

## Platform rules cited in this sample

The chapter, description, title and hashtag rules used here come from YouTube Help, checked on **December 31, 2026**:

- **Video chapters** — https://support.google.com/youtube/answer/9884579: "Make sure that the first timestamp you list starts with 00:00." "Your video should have at least three timestamps listed in ascending order." "The minimum length for video chapters is 10 seconds."
- **Tips for video descriptions** — https://support.google.com/youtube/answer/12948449: "The description allows a maximum of 5000 characters." Also: "Consider using the first few lines of your description to describe your video because it's what viewers will see first."
- **Edit video settings** — https://support.google.com/youtube/answer/57404: "Video titles have a character limit of 100 characters and cannot include invalid characters." "Video descriptions have a character limit of 5,000 characters and cannot include invalid characters."
- **Find playlists and videos using hashtags** — https://support.google.com/youtube/answer/6390658: "Out of all the hashtags you add to the video's description, up to three hashtags that are considered most engaging will appear by your video title." "If a video or playlist has more than 60 hashtags, we'll ignore each hashtag on that content." "Hashtags don't contain any spaces."
- **Add tags to your YouTube videos** — https://support.google.com/youtube/answer/146402: "Your video's title, thumbnail, and description are more important pieces of metadata for your video's discovery." "Tags can be useful if the content of your video is commonly misspelled. Otherwise, tags play a minimal role in your video's discovery."

These rules can change; re-check the official pages before quoting them to a client.

## Run the validator

```bash
cd sample-deliverable
python3 verify_sample.py
```

The validator checks all required files, the fictional sample notice in every markdown file, banned placeholder text, chapter count and order, chapter minimum length, transcript matching, hook line count and character count, description character count and limit, hook placement at the top of the description, link domains, disclosure line, hashtags, primary and secondary keyword placement, title option counts and lengths, tag count and character total, and thumbnail note counts.
