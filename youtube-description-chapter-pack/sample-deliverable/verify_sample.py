#!/usr/bin/env python3
"""Offline validator for the YouTube Description & Chapter Pack sample deliverable.

Checks that every video has the full scope promised in ../offer.md: chapter
timestamps that follow YouTube's published chapter rules and match the source
transcript, a two-line hook rewrite with recorded character counts, a paste-ready
description with links and disclosure, keyword placement, tags, hashtags, title
options and thumbnail notes. Also checks that all sample data is labelled
fictional and uses reserved .example.com links.

Run from this folder:  python3 verify_sample.py
Exit code 0 = all checks passed.
"""

import os
import re
import sys

BASE = os.path.dirname(os.path.abspath(__file__))
VIDEOS = os.path.join(BASE, "videos")
TRANSCRIPTS = os.path.join(BASE, "transcripts")
N_VIDEOS = 10

BANNED = re.compile(r"\blorem\b|\bTODO\b|\bTBD\b|\bFIXME\b|\[insert|\[placeholder|\{\{[A-Z_]+\}\}", re.I)
URL_RE = re.compile(r"https?://[^\s)\]>\"']+")
SECTION_RE = re.compile(r"^\*\*(\d{2}:\d{2}) — (.+?)\*\*$", re.M)
CHAPTER_LINE_RE = re.compile(r"^(\d{2}:\d{2}) (.+)$")

errors = []
checks = []


def ok(msg):
    checks.append(msg)


def fail(msg):
    errors.append(msg)


def check(cond, good, bad):
    if cond:
        ok(good)
    else:
        fail(bad)


def read(path):
    with open(path, encoding="utf-8") as fh:
        return fh.read()


def to_sec(ts):
    m, s = ts.split(":")
    return int(m) * 60 + int(s)


def fenced_block(text, after_heading):
    """Return the first ```text ... ``` block after a heading string."""
    idx = text.find(after_heading)
    if idx < 0:
        return None
    start = text.find("```text\n", idx)
    if start < 0:
        return None
    start += len("```text\n")
    end = text.find("\n```", start)
    if end < 0:
        return None
    return text[start:end]


# 1. Required files
required = ["README.md", "QA-REPORT.md", "verify_sample.py"]
for i in range(1, N_VIDEOS + 1):
    required.append(f"transcripts/video-{i:02d}-transcript.md")
    required.append(f"videos/video-{i:02d}-description-pack.md")
for rel in required:
    check(os.path.isfile(os.path.join(BASE, rel)), f"exists: {rel}", f"MISSING: {rel}")

# 2. Banned text and sample notices in every markdown file
md_files = []
for root, _dirs, files in os.walk(BASE):
    for name in sorted(files):
        if name.endswith(".md"):
            md_files.append(os.path.join(root, name))
for path in md_files:
    rel = os.path.relpath(path, BASE)
    text = read(path)
    m = BANNED.search(text)
    check(m is None, f"no banned placeholder text: {rel}", f"BANNED TEXT in {rel}: {m.group(0) if m else ''}")
    if rel != "QA-REPORT.md":
        check("Sample data notice" in text and "fictional" in text.lower(),
              f"sample data notice present: {rel}", f"missing sample data notice: {rel}")

# 3. Per-video checks
hook_lens = []
desc_lens = []
tag_counts = []
tag_chars = []
title_counts = []
chapter_counts = []
min_gaps = []
all_urls = set()

for i in range(1, N_VIDEOS + 1):
    t_rel = f"transcripts/video-{i:02d}-transcript.md"
    p_rel = f"videos/video-{i:02d}-description-pack.md"
    t_path = os.path.join(BASE, t_rel)
    p_path = os.path.join(BASE, p_rel)
    if not (os.path.isfile(t_path) and os.path.isfile(p_path)):
        continue
    transcript = read(t_path)
    pack = read(p_path)

    # Transcript structure
    secs = SECTION_RE.findall(transcript)
    check(len(secs) >= 3, f"video {i:02d}: transcript has {len(secs)} timestamped sections (>=3)",
          f"video {i:02d}: transcript has fewer than 3 timestamped sections")
    rt_match = re.search(r"\*\*Runtime:\*\*\s*(\d{2}:\d{2})", transcript)
    check(rt_match is not None, f"video {i:02d}: transcript runtime present", f"video {i:02d}: transcript runtime missing")
    runtime = to_sec(rt_match.group(1)) if rt_match else 0

    # Pack headings
    for heading in ["## 1. Title options", "## 2. First-two-lines hook rewrite",
                    "## 3. Chapter timestamps from the transcript", "## 4. Full description (paste-ready)",
                    "## 5. Keyword notes", "## 6. Tag suggestions", "## 7. Hashtags", "## 8. Thumbnail notes"]:
        check(heading in pack, f"video {i:02d}: has {heading}", f"video {i:02d}: missing {heading}")

    # Chapter block
    chapter_block = fenced_block(pack, "## 3. Chapter timestamps from the transcript")
    chapters = []
    if chapter_block is not None:
        for line in chapter_block.strip().split("\n"):
            m = CHAPTER_LINE_RE.match(line.strip())
            if m:
                chapters.append((m.group(1), m.group(2)))
    check(len(chapters) == len(secs) and len(chapters) > 0,
          f"video {i:02d}: chapter count matches transcript sections ({len(chapters)})",
          f"video {i:02d}: chapter count {len(chapters)} != transcript sections {len(secs)}")
    check(chapters == secs, f"video {i:02d}: chapter timestamps and titles match transcript sections",
          f"video {i:02d}: chapters do not match transcript sections")
    if chapters:
        check(chapters[0][0] == "00:00", f"video {i:02d}: first chapter starts at 00:00", f"video {i:02d}: first chapter is not 00:00")
        check(len(chapters) >= 3, f"video {i:02d}: at least 3 chapters ({len(chapters)})", f"video {i:02d}: fewer than 3 chapters")
        secs_list = [to_sec(ts) for ts, _ in chapters]
        check(secs_list == sorted(secs_list) and len(set(secs_list)) == len(secs_list),
              f"video {i:02d}: chapters in ascending order", f"video {i:02d}: chapters not strictly ascending")
        gaps = [secs_list[j + 1] - secs_list[j] for j in range(len(secs_list) - 1)] + [runtime - secs_list[-1]]
        mg = min(gaps)
        min_gaps.append(mg)
        check(mg >= 10, f"video {i:02d}: shortest chapter {mg}s (>=10s)", f"video {i:02d}: chapter shorter than 10s ({mg}s)")
        # every chapter timestamp appears in transcript heading
        for ts, title in chapters:
            check(f"**{ts} — {title}**" in transcript, f"video {i:02d}: transcript has section {ts} {title}",
                  f"video {i:02d}: transcript missing section {ts} {title}")
        chapter_counts.append(len(chapters))

    # Hook rewrite
    hm = re.search(r"\*\*Rewritten hook \(paste as the first two lines\):\*\*\n((?:> .*\n?)+)", pack)
    hook_lines = []
    if hm:
        hook_lines = [ln[2:].strip() for ln in hm.group(1).strip().split("\n") if ln.startswith("> ")]
    check(len(hook_lines) == 2, f"video {i:02d}: rewritten hook has exactly two lines",
          f"video {i:02d}: rewritten hook has {len(hook_lines)} lines (expected 2)")
    hook_text = "\n".join(hook_lines)
    hlen = len(hook_text)
    hook_lens.append(hlen)
    hc_match = re.search(r"Hook character count:\s*(\d+)", pack)
    check(hc_match is not None and int(hc_match.group(1)) == hlen,
          f"video {i:02d}: hook character count {hlen} matches stated value",
          f"video {i:02d}: hook character count mismatch (actual {hlen}, stated {hc_match.group(1) if hc_match else 'missing'})")
    check(100 <= hlen <= 160, f"video {i:02d}: hook length {hlen} within 100-160", f"video {i:02d}: hook length {hlen} outside 100-160")
    # current hook present too
    check("Current first two lines" in pack, f"video {i:02d}: current first two lines recorded", f"video {i:02d}: current first two lines missing")

    # Description block
    desc = fenced_block(pack, "## 4. Full description (paste-ready)")
    check(desc is not None, f"video {i:02d}: description block present", f"video {i:02d}: description block missing")
    if desc is not None:
        dlen = len(desc)
        desc_lens.append(dlen)
        dc_match = re.search(r"Description character count:\s*(\d+)", pack)
        check(dc_match is not None and int(dc_match.group(1)) == dlen,
              f"video {i:02d}: description character count {dlen} matches stated value",
              f"video {i:02d}: description character count mismatch (actual {dlen}, stated {dc_match.group(1) if dc_match else 'missing'})")
        check(dlen <= 5000, f"video {i:02d}: description {dlen} chars within 5000 limit", f"video {i:02d}: description exceeds 5000 chars ({dlen})")
        lines = desc.split("\n")
        check(lines[:2] == hook_lines, f"video {i:02d}: description starts with the rewritten two-line hook",
              f"video {i:02d}: description does not start with the rewritten hook")
        # chapters present in description
        chapter_lines_ok = all(f"{ts} {title}" in lines for ts, title in chapters)
        check(chapter_lines_ok, f"video {i:02d}: description contains all chapter lines", f"video {i:02d}: description missing chapter lines")
        # links
        urls = URL_RE.findall(desc)
        check(len(urls) >= 3, f"video {i:02d}: description has {len(urls)} links (>=3)", f"video {i:02d}: fewer than 3 links in description")
        for u in urls:
            all_urls.add(u)
            check(u.startswith("https://www.example.com/slow-sunday-kitchen/"),
                  f"video {i:02d}: sample link uses reserved example.com path",
                  f"video {i:02d}: non-sample URL {u}")
        # disclosure
        check("Affiliate disclosure:" in desc, f"video {i:02d}: disclosure line present", f"video {i:02d}: disclosure line missing")
        # channel line
        check("fictional sample channel" in desc, f"video {i:02d}: channel line labels the sample channel as fictional",
              f"video {i:02d}: channel line missing fictional sample label")
        # hashtags
        last_line = lines[-1].strip()
        hts = last_line.split()
        check(3 == len(hts) and all(h.startswith("#") and " " not in h for h in hts),
              f"video {i:02d}: description ends with 3 hashtags",
              f"video {i:02d}: hashtags line invalid: {last_line!r}")
        check(hts == [h for h in hts if h.startswith("#")], f"video {i:02d}: hashtags are well formed", f"video {i:02d}: malformed hashtags")
        # primary keyword placement
        pk = re.search(r"Primary keyword:\s*`([^`]+)`", pack)
        primary = pk.group(1) if pk else ""
        check(bool(primary), f"video {i:02d}: primary keyword stated", f"video {i:02d}: primary keyword missing")
        title_rows = re.findall(r"^\|\s*(\d)(?: \(recommended\))?\s*\|\s*(.+?)\s*\|\s*(\d+)\s*\|$", pack, re.M)
        check(len(title_rows) == 3, f"video {i:02d}: three title options listed", f"video {i:02d}: expected 3 title options, found {len(title_rows)}")
        if title_rows:
            t1 = title_rows[0][1]
            check(primary.lower() in t1.lower(), f"video {i:02d}: primary keyword in title option 1", f"video {i:02d}: primary keyword missing from title option 1")
        check(primary.lower() in hook_text.lower(), f"video {i:02d}: primary keyword in hook", f"video {i:02d}: primary keyword missing from hook")
        first100 = " ".join(desc.split()[:100]).lower()
        check(primary.lower() in first100, f"video {i:02d}: primary keyword in first 100 words", f"video {i:02d}: primary keyword missing from first 100 words")
        check(primary.lower() in last_line.lower() or primary.lower() in desc.lower(),
              f"video {i:02d}: primary keyword present in description", f"video {i:02d}: primary keyword not in description")

    # Title options table
    title_rows = re.findall(r"^\|\s*(\d)(?: \(recommended\))?\s*\|\s*(.+?)\s*\|\s*(\d+)\s*\|$", pack, re.M)
    if title_rows:
        check("1 (recommended)" in pack, f"video {i:02d}: recommended title marked", f"video {i:02d}: no recommended title marked")
        for num, title, stated in title_rows:
            check(int(stated) == len(title) and len(title) <= 100,
                  f"video {i:02d}: title option {num} length {len(title)} matches stated and <=100",
                  f"video {i:02d}: title option {num} length mismatch or >100 (actual {len(title)}, stated {stated})")
            title_counts.append(len(title))

    # Tags
    tag_block = fenced_block(pack, "## 6. Tag suggestions")
    tags = [t.strip() for t in tag_block.strip().split(",")] if tag_block else []
    check(8 <= len(tags) <= 15, f"video {i:02d}: {len(tags)} tags (8-15)", f"video {i:02d}: tag count {len(tags)} outside 8-15")
    check(len(tags) == len(set(tags)), f"video {i:02d}: tags unique", f"video {i:02d}: duplicate tags")
    check(all(t == t.lower() and t for t in tags), f"video {i:02d}: tags lowercase", f"video {i:02d}: tags not lowercase")
    tchars = len(", ".join(tags))
    tag_counts.append(len(tags))
    tag_chars.append(tchars)
    tc_match = re.search(r"Tag character count:\s*(\d+)", pack)
    check(tc_match is not None and int(tc_match.group(1)) == tchars,
          f"video {i:02d}: tag character count {tchars} matches stated value",
          f"video {i:02d}: tag character count mismatch (actual {tchars}, stated {tc_match.group(1) if tc_match else 'missing'})")
    check(tchars < 500, f"video {i:02d}: tags {tchars} chars under 500", f"video {i:02d}: tags exceed 500 chars ({tchars})")

    # Secondary keyword placement notes
    sec_line = re.search(r"^- Secondary phrases and where they appear: (.+)$", pack, re.M)
    check(sec_line is not None, f"video {i:02d}: secondary keyword placement listed", f"video {i:02d}: secondary keyword placement missing")
    if sec_line:
        entries = re.findall(r"`([^`]+)` \(([^)]+)\)", sec_line.group(1))
        check(3 <= len(entries) <= 5, f"video {i:02d}: {len(entries)} secondary phrases (3-5)", f"video {i:02d}: secondary phrase count {len(entries)} outside 3-5")
        for phrase, where in entries:
            check("not placed" not in where, f"video {i:02d}: secondary `{phrase}` placed in {where}",
                  f"video {i:02d}: secondary `{phrase}` not placed")

    # Thumbnail notes
    t8 = pack.split("## 8. Thumbnail notes")[-1]
    text_ideas = re.findall(r"^- Text idea \d: \*\*(.+?)\*\* \((\d+) characters\)$", t8, re.M)
    check(len(text_ideas) == 3, f"video {i:02d}: three thumbnail text ideas", f"video {i:02d}: expected 3 thumbnail text ideas, found {len(text_ideas)}")
    for idea, stated in text_ideas:
        check(int(stated) == len(idea), f"video {i:02d}: thumbnail text length matches stated ({len(idea)})",
              f"video {i:02d}: thumbnail text length mismatch for {idea!r}")
    check("- Composition:" in t8, f"video {i:02d}: thumbnail composition notes present", f"video {i:02d}: thumbnail composition notes missing")
    check("written direction only" in t8, f"video {i:02d}: thumbnail notes labelled as direction only", f"video {i:02d}: thumbnail notes not labelled as direction only")

# 4. Summary checks
print(f"Checked {len(required)} required files and {N_VIDEOS} video packs ({len(md_files)} markdown files scanned)")
print(f"Hook lengths: {hook_lens} (target 100-160)")
print(f"Description lengths: {desc_lens} (limit 5000)")
print(f"Title option lengths (min/max): {min(title_counts) if title_counts else 0}/{max(title_counts) if title_counts else 0} (limit 100)")
print(f"Chapter counts: {chapter_counts} (min 3); shortest chapter across packs: {min(min_gaps) if min_gaps else 0}s (min 10s)")
print(f"Tag counts: {tag_counts} (8-15); tag list chars: {tag_chars} (under 500)")
print(f"Distinct sample URLs: {len(all_urls)} (all example.com: {all(u.startswith('https://www.example.com/') for u in all_urls)})")
print(f"Checks passed: {len(checks)}; failed: {len(errors)}")
if errors:
    for e in errors:
        print("FAIL:", e)
    sys.exit(1)
print("ALL CHECKS PASSED")
