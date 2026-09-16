# PRODUCT.md — kerimsmailbegovic.ba

Product truth for this project. Visual decisions live in DESIGN.md, not here.

## What this is

The official site of **Kerim Smailbegović**, Zamjenik predsjedavajućeg /
Dopredsjedavajući Općinskog vijeća **Stari Grad Sarajevo**, elected October
2024 for **Narod i Pravda**.

## Who it is for

Residents of Stari Grad — 36.976 people across 16 mjesne zajednice, from
Baščaršija to Mošćanica. Older skew than a typical web audience; a large share
arrive on mid-range Android phones. Most arrive with a **specific local
problem**: a broken staircase, a dark street, an uncollected bin.

Not for: national press, party officials, or a general web audience.

## The single job of the site

**Turn a resident's problem into something the Council can act on.**

Everything else is supporting evidence for why that channel is worth using.

## The thesis that constrains every decision

He sits **in** the Council, not in the mayor's office. He cannot promise
delivery. He can promise **access** — that what a resident reports reaches the
agenda. The site therefore sells a *channel*, never outcomes.

Slogan: **"Vaš glas u Vijeću."**

## Primary actions, in order

1. **Predloži inicijativu** — a formal proposal that can go before the Council.
   Hard-capped at **one per person per 30 days**, stated on the page. Scarcity
   is the point: each one has to be carried into a session by a human.
2. **Postavi pitanje** — everyday contact through the chat widget.
   10/day, 5/minute.
3. Read the priorities, the mandate record, and the official sources.

## Content law — non-negotiable

**Nothing factual ships unsourced.** Every figure on the page carries its
origin. Where a claim could not be verified it is either omitted or the section
is left empty.

Live example: the municipal register of councillor initiatives was scanned in
full — 41 pages, ~198.000 characters — and **no initiative exists under his
name**. The Inicijative section therefore ships with an empty list rather than
a plausible invention. This is the standard, not an accident.

Verified facts in use: 36.976 residents (Popis 2013), 16 mjesne zajednice,
31 councillors, 49,69 km², mandate from October 2024.

## Language

Bosnian throughout. `latin-ext` is mandatory in every font load — č ć ž š đ
appear in almost every sentence, including his own name.

## Technical constraints

Next.js 15 · React 19 · Tailwind v4 · Motion · Lenis. Light/dark themes via
semantic tokens. Prototype is `noindex` until content is signed off.
Citizen messages relay to Slack or Telegram; rate limits are in-memory and
must move to Redis before launch.

## Intro sequence — decisions taken 18 Aug 2026

Confirmed with the client:

- **Plays once per session.** Returning within the session goes straight to the
  site. Rationale: a resident reporting a broken staircase must not be made to
  watch a film twice.
- **~9.7 seconds after the click.** Loader ~1.8s · bang ~0.5s · descent ~3.2s ·
  arrival ~4.2s. The grb before it is untimed — it waits for a click.
  Revised upward from the original ~8s: the arrival was slowed on request,
  twice, because the hand-over into the page is the beat that gets judged.
  The extra length is spent on overlap, not on padding — the pull-back, the
  elements' entrance and the dissolve all run into each other, and no frame
  of the sequence is ever still.
- **Lighter render on mobile** — same beats, fewer particles, simpler 3D.
- **Always skippable**, and skipped entirely under `prefers-reduced-motion`.

The intro is permitted to be spectacular *because* it is bounded. If it ever
starts costing the primary action, it loses.
