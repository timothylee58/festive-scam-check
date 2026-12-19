# Edge cases and possible features

Based on the code and live checks as of 19 Dec 2026. "Tested" means it was run against the real model or API. "From code" means it was read in the source and not reproduced. "Idea" means it has not been checked.

**P0** fix before launch · **P1** likely to happen, poor experience · **P2** unlikely, handle if time permits

## Possible features, in suggested order

| # | Feature | Edge cases it solves | Priority | Effort |
|---|---|---|---|---|
| 1 | "Not a message" result, separate from "Looks safe" | Blank or unrelated image shows a green safe card | P0 | Small |
| 2 | Rate limit and daily spend cap on `/api/check` | Scripts or a viral post using up Nebius credit | P0 | Medium |
| 3 | Different wording when safe: hide "Report it" and the "warning card" button | Safe messages still tell people to call 997 | P0 | Small |
| 4 | Clear, translated error messages with a retry button | Broken file, timeout and offline all look the same, in English | P1 | Small |
| 5 | Paste the message as text | No screenshot, unreadable image, screen reader users | P1 | Medium |
| 6 | "I already paid or clicked" steps per country | Users who check too late | P1 | Small |
| 7 | Re-check button when country or language changes | Old answer stays on screen in the old language | P1 | Small |
| 8 | "Was this right?" feedback, without storing the image | False alarms and misses we can't currently see | P1 | Medium |
| 9 | Known official sender and domain list per country | Look-alike couriers, real messages with links | P1 | Medium |
| 10 | Several screenshots in one check | Long chats, scams spread over many messages | P2 | Medium |
| 11 | QR code reading on parcel notices | Fake notices with only a QR code | P2 | Medium |

## Input edge cases

| Input | Edge case | Now | Expected behaviour | Priority |
|---|---|---|---|---|
| Image | Blank or not a message | Tested: "likely_safe" at 0, shown as green "Looks safe" | Neutral "No message found" | P0 |
| Image | Empty or corrupt file named .png | Tested: 502 "try again in a moment" | 400 "We can't read this image" without calling the model | P1 |
| Image | Over 4 MB | Tested: 413 with a clear message | Keep, but translate | P2 |
| Image | iPhone HEIC photo | From code: may fail in browsers that can't decode it, with a raw browser error | Convert it, or ask for a screenshot | P1 |
| Image | Very tall scrolling screenshot | From code: longest side shrunk to 1600 px, so text may become unreadable | Limit by width, or split | P1 |
| Image | Text telling the AI to answer "safe" | Tested once: still called a scam | Keep as a regression test | P0 |
| Image | Real message and scam in one screenshot | Idea | Judge the riskiest and say which one | P1 |
| Sender | Local format (012-...) or a name | From code: app's country check is skipped | Accept, the other flags still apply | P2 |
| Sender | Genuine number from another country | Tested: friend on +65 was safe; a +60 rider was "suspicious" at 70 for SG and ID readers | Keep "suspicious", explain why | P1 |
| Country, language | Unknown values | Tested: falls back to "Somewhere else" and English | Keep | P2 |

## State edge cases

| State | Edge case | Now | Expected behaviour | Priority |
|---|---|---|---|---|
| Safe result | Reporting line and share button | From code: still shows "Report it" and "Share warning card" | Hide or reword both | P0 |
| Result shown | Language changed | From code: labels change, the answer stays in the old language | Offer a re-check | P1 |
| Result shown | Country changed | From code: old verdict and reporting line stay | Offer a re-check | P1 |
| First visit | Language and country | From code: always English and Malaysia | Guess from the browser, let the user change it | P1 |
| Sample button | Sample image fails to load | From code: error isn't handled, nothing visible happens | Show an error | P2 |
| Model reply | Cut off at 700 tokens | From code: invalid JSON, so a 502 | Retry once | P1 |

## Concurrency edge cases

| Scenario | Edge case | Now | Expected behaviour | Priority |
|---|---|---|---|---|
| Many users | Post goes viral in family chats | From code: no limit, roadmap item | Rate limit, spend cap, "busy" message | P0 |
| Script | Endpoint used as free model access | From code: no limit | Per-IP limit and bot check | P0 |
| Same user | Rapid double tap | From code: controls are disabled while checking | Keep | P2 |
| Same user | Several tabs | From code: each tab pays for its own check | Covered by the rate limit | P2 |
| Same image | Forwarded scam checked by many people | From code: full model call every time | Optional: cache by image hash, without the image | P2 |
| Nebius | Busy or rate limiting us | From code: generic 502 | Retry once, then say "busy" | P1 |

## Temporal edge cases

| Scenario | Edge case | Now | Expected behaviour | Priority |
|---|---|---|---|---|
| Slow check | Model hangs | From code: 60 s timeout, then a generic error | "Taking longer than usual" at 15 s, with retry | P1 |
| Phone | Locked or loses signal mid-check | From code: raw network error | Keep the image and offer retry | P1 |
| Hosting | Function limit shorter than 60 s | Idea: depends on the host | Match the timeout to the host | P1 |
| Model | Retired by Nebius | Happened: the original default model was unavailable | Fallback model and an alert | P1 |
| Hotlines | A reporting number or site changes | From code: hardcoded | Check before launch and show a "last checked" date | P1 |
| Season | Scams shift to New Year, CNY, Raya | From code: prompt leans on parcel scams | Update patterns per season | P2 |

## Permission and privacy edge cases

| Scenario | Edge case | Now | Expected behaviour | Priority |
|---|---|---|---|---|
| Screenshot | Contains names, addresses, OTPs or account numbers | From code: sent to Nebius, not stored by the app | Keep the notice, add "crop out private details", confirm Nebius's retention terms | P0 |
| Share card | Summary repeats personal details | From code: model summary is printed on the card | Tell the model to leave them out | P1 |
| Share card | Genuine sender labelled a scam in public | Tested: the old prompt marked all 8 genuine checks as scams | Say "AI opinion, can be wrong" on the card | P0 |
| Share card | Fake card made to look like ours | Idea | Link to the app, never treat a card as proof | P2 |
| Share sheet, clipboard | Permission refused | From code: copy failure isn't handled | Show the text to copy by hand | P2 |
| "Looks safe" | User relies on it and loses money | From code: no disclaimer on the result | Add "If unsure, check in the official app" | P0 |
