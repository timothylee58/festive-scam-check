# Edge cases and possible features

Based on the code and live checks as of 19 Dec 2026. "Tested" means it was run against the real model or API. "From code" means it was read in the source and not reproduced. "Idea" means it has not been checked.

**P0** fix before launch · **P1** likely to happen, poor experience · **P2** unlikely, handle if time permits

The tables further down describe the app **before** the fixes in the next section.

## Fixed on 19 Dec 2026

| Problem | Solution |
|---|---|
| Blank or unrelated image shown as "Looks safe" | New "No message found" result in grey, with no confidence score or share card |
| Safe results told people to report and share a warning | Both hidden. The label is now "No obvious red flags", with "Still verify with the official courier or your bank." |
| Nothing said the AI can be wrong | Disclaimer on every result, on the share card and in the copied text |
| Text in a screenshot telling the AI to answer "safe" | Treated as a red flag, and the verdict is at least "suspicious" |
| No limit on checks | About 5 a minute per visitor and 30 a minute overall, on Cloudflare. Over 5 MB is refused before it is read |
| The rate limit can be bypassed, so it doesn't cap spending | Hard limit of 500 checks a day for everyone together, counted in one Durable Object |
| Phone's share sheet fails | Downloads the card instead |

## Recommended solutions for the rest

| Order | Problem | Recommended solution | Effort |
|---|---|---|---|
| 1 | The daily limit caps checks, not cost, and one person could use up the whole day | Set a budget or prepaid limit in Nebius. If someone does use up the day, add Cloudflare Turnstile | Small |
| 2 | Slow checks (20 seconds or more at busy times) look frozen | After 10 seconds show "Still checking, this can take up to a minute". Keep the image and offer "Try again" if it fails | Small |
| 3 | Errors are in English and don't say what went wrong | Give each error a code, as the rate limit now has, and translate it on the page | Small |
| 4 | Broken or empty files reach the model | Check the first bytes of the file for PNG, JPEG or WebP and reply "We can't read this image" | Small |
| 5 | Changing language or country leaves the old answer on screen | Keep the last image and show "Check again in this language" | Small |
| 6 | No screenshot, or the text is too small to read | Add a "Paste the message" box that uses the same rules without the image | Medium |
| 7 | Tall scrolling screenshots shrink until unreadable | Limit the width to 1200 px and cut tall images into up to 3 parts | Medium |
| 8 | Someone has already paid or clicked | Add "I already paid or clicked" with 3 steps per country: call the bank, call the hotline, change passwords | Small |
| 9 | Private details in the screenshot | Add "Cover names, addresses and codes first" by the upload box, and tell the model to leave personal details out of the summary | Small |
| 10 | We can't see false alarms | Add "Was this right?" that saves only the verdict, country and language | Medium |
| 11 | A model is retired or down | Try a second Nebius vision model when the first one fails, after testing it on the same messages | Small |
| 12 | Hotline numbers change | Check every number before launch and show the date they were last checked | Small |
| 13 | Several visitors share one mobile network address and block each other | Raise the per-visitor limit if people report it, or add Cloudflare Turnstile | Small |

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
