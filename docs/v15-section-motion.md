# AD Media OOH v15 — scroll motion and bold product tags

Date: 19 November 2026. Asked for with two reference screen recordings (scroll animations on brahmaastra.ai) and three phone screenshots of the "This is AD Media OOH" and "What we offer" sections: add that kind of animation to these two sections, and show "Outdoor hoardings" and each product tag in a clearly visible font. Built on v14; nothing else changes.

## What moves

| Where | Motion | Like the reference |
|---|---|---|
| "Physical media. Digital planning." and "Every journey. A different canvas." | The words clear from a blur one after another as the heading scrolls into view. | Video 1, the "Every project, lead and conversation" heading |
| "What we offer", phones and small tablets (up to 900 px) | The six offer cards stick under the header and stack as you scroll: each new card slides up over the last one, and the cards underneath ease back and darken slightly, leaving a thin edge showing. | Video 1, the stacked engine cards |
| "What we offer", larger screens | The cards stay in their grid and rise in one after another. | — |
| The three promises (01 Experience the location, 02 Understand the audience potential, 03 Book with confidence), phones (up to 760 px) | A row of cards that moves on by one card every 3.2 seconds while it is on screen, with the next card peeking in; it loops. | Video 2, the sliding workflow cards |
| The three promises, larger screens | Three cards in a row that rise in one after another. | — |

The promise cards now carry an icon (map pin, eye, verified badge) and a large number.

## Product tags

- Each offer photo carries the offer's name in a bold mustard tag (Bricolage Grotesque 800, 15–19 px, uppercase, black outline): OUTDOOR HOARDINGS, DIGITAL OUTDOOR, RAILWAY STATION MEDIA, TRAIN MEDIA, BUS SHELTERS & STREET MEDIA, ATL & BTL SUPPORT.
- The listing status under each card is larger (14 px, 800): 33 LISTED, 29 LISTED, 22 LISTED AT 11 STATIONS, BY ENQUIRY, BY BRIEF.
- The card number (01–06) sits top left on the photo in a black label, and the photo's source (REAL SITE PHOTOGRAPH, PORTFOLIO PHOTOGRAPH, AI-GENERATED CONCEPT) top right.
- The offer name is still in the card text for screen readers; the tag on the photo is hidden from them so it is not read twice.

## Comfort and accessibility

- With "reduce motion" switched on, nothing blurs, rises, eases back or slides on its own; the cards still stack as a plain scroll layout.
- The sliding promises stop for good as soon as the visitor touches, scrolls, hovers over or focuses them, and only move while on screen.
- Without JavaScript everything shows in place.

## Files

- `app/components/Motion.tsx` (new): `BlurText`, `useReveal`, `useStackCards`, `useAutoSlide`.
- `app/motion.css` (new): the motion, the stacked cards, the sliding row and the tags.
- `app/components/Landing.tsx`: the two sections use them; promise icons; the photo tag.

## Checks run

TypeScript and the production build pass; the 74 automated tests pass. Phone (390 × 844) and desktop (1440 × 900) screenshots of both sections in headless Chrome: the heading words clear from the blur over about a second, the promise row moved on by itself, and the offer cards stack with their covered state measured on scroll. The site's browser journeys and the demo's home-page journey were run again. Not tested on physical phones.
