# Demo upload files (for testing the admin)

All of these are made-up test files, labelled "DEMO". They are not real footage or real sites, so don't put them on
the live site. Recorded in Chrome on 2 Dec 2026.

| File | Use it in | Expected result |
|---|---|---|
| `demo-opening.mp4` (8 s, 1920×1080, H.264, 2.3 MB) | Network admin → Home opening → Upload video | Accepted; the home page opens with it |
| `demo-opening.webm` (8 s, 1920×1080, VP9, 2.8 MB) | Home opening → Replace video | Accepted; replaces the MP4 |
| `not-really-a-video.mp4` (a PNG renamed) | Home opening → Upload video | Refused: "Video type does not match its contents" |
| `demo-photo.jpg` (1920×1080) | Inventory → Listing → photos | Accepted |
| `demo-photo-portrait.png` (1080×1350, 1.1 MB) | Inventory → Listing → photos | Accepted (over 1 MB, so it also shows the v39 upload-limit fix works) |

To see the opening video again after the first view, open the home page in a new private window. It plays once per
browser session.
