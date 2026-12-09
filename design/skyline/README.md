# design/skyline — the UI spec

This is the only folder of Skyline mockups. The old `concept _screens/` folder was merged in here on 2026-11-13. Fifteen of its files were byte-identical copies of the boards below, and the rest were moved and renumbered. Every board is dark mode, 390 × 844 pt, exported at 2x.

**Status key**
- **current**: build to this board.
- **interaction only**: the layout and interaction are right, but the tower art predates the floor-state revision (2026-11-09/10). Draw floors per `22-floor-states-reference.png`, not as this board shows them.
- **replace pending**: the owner has a newer version that isn't in the repo yet.

| # | File | Screen | Phase | Status |
|---|---|---|---|---|
| 01 | `01-skyline.png` | Skyline home, Daily view | 2 | current. Header updated 2026-11-16 with the retired-towers icon (archive) beside chat and profile; the subtitle wraps to two lines. The icon already exists in the build. |
| 02 | `02-hold.png` | Hold to build | 2 | **APPROVED by the owner 2026-11-16.** Redrawn 2026-11-16 with the current floor art (windows, glass Shield Day, see-through open floor). Same layout and words. The old board is in `superseded/`. |
| 03 | `03-towersheet.png` | Tower details | 3 | **current, approved by the owner 2026-11-13.** See-through open floor, glass + shield Shield Day. The eyebrow "TOWER DETAILS" names the page; the habit name is the title (always present, since a name is required); the optional "Why does this matter?" text shows as a muted italic line only when set. A Top out card appears only when the tower is eligible, then a 2-column grid of 6 buttons (Shield Day · count, Add another day, See inside, Ask about tower, Edit, Retire). | **Build gap (2026-11-14):** the build is a full-screen page with a stats row; it must become a bottom sheet over the live sky with the tower picture, run headline and floor legend, as drawn. **2026-11-17:** the "Ready to top out?" card is replaced by an always-shown "Tops out at 30 days · 12 days to go" row with a "Top out now" button, because manual top-out is allowed any day and towers top out on their own at the cap. **APPROVED by the owner 2026-11-17.** Board 24 still shows the old card.
| 04 | `04-topout.png` | Top out confirm | 3 | **APPROVED by the owner 2026-11-16.** Redrawn 2026-11-16 with the current floor art. Same layout and words. The finished tower is drawn with dark windows and a gold cap and flag. |
| 05 | `05-skystates.png` | Sky and weather | 2 | **APPROVED by the owner 2026-11-16.** Redrawn 2026-11-16 with the current floor art on all six skies. Same layout and words. |
| 06 | `superseded/06-insights.png` | Insights | 5 | **superseded** by 28 to 33 (weeks, months, years and detail pages). Kept in `superseded/` as history. |
| 07 | `07-crosssection.png` | Inside view | 3 | **current, approved 2026-11-13** (redrawn 2026-11-13: see-through open floor, glass + shield Shield Day). The title is "Inside view" with the habit name under it; back goes to Tower details. | **Not built yet (2026-11-14):** the build has only the day-by-day list. The visual tower with the drag handle is still to build, and the list stays as the screen-reader version.
| 08 | `08-community.png` | Community, shared habits | 6 | **APPROVED by the owner 2026-11-16.** Redrawn 2026-11-16 with the current floor art. Adds the notification bell (with an unread count) beside add-friend, as decided. The "Sample data" label was a board annotation and is gone. Towers use per-habit colours (the Read card is blue).  | **2026-11-18 (owner): no skybridges anywhere.** The link between towers is removed from this board; the group run status is shown by a chip instead.
| 09 | `09-challenges.png` | Community, challenges | 6 | **APPROVED by the owner 2026-11-16.** Redrawn 2026-11-16. Landmark floors keep the contributor's colour and now have lit windows (owner decision). Bell added to the header. |
| 10 | `10-sharedhabit.png` | Shared habit (skybridge) | 6 | **APPROVED by the owner 2026-11-16.** Redrawn 2026-11-16 with the current floor art.  | **2026-11-18 (owner): no skybridges anywhere.** The link between towers is removed from this board; the group run status is shown by a chip instead.
| 11 | `11-challenge.png` | Challenge (landmark) | 6 | **APPROVED by the owner 2026-11-16.** Redrawn 2026-11-16. Landmark floors keep the contributor's colour and now have windows (the top four lit); the rest follow the dark-window rule. Same layout and words. |
| 12 | `12-newtower.png` | Lay a foundation form (create) | 4 | **APPROVED by the owner 2026-11-16 (redrawn).** The submit button now sits in a pinned footer with a fade, so the last field is no longer drawn under it. The subtitle says "build" instead of "check in" (skyline wording). Same fields as the old board; the real form has more (times per day, weekly/monthly target, remind me) that are not drawn. There is no top-out field on create because the create request does not accept one; it is on the edit form (board 45). | **2026-11-16 (owner):** forms approved as drawn, plus a new "Tower color" picker (12 swatches, one per tower, matching on the skyline and in Insights). The label "Category (sets the tower color)" became "Category". The swatch palette and the default for new and existing towers are **approved by the owner 2026-11-16** (palette and fallback: existing towers keep their category colour until the user picks one). **2026-11-17 (owner):** "Top out after (days)" is now the cap: default 30, 35 at most, set at creation and on edit. The tower tops out on its own at the cap (board 55), and a manual Top out stays available any day. Existing caps above 35 become 35. **2026-11-20 (owner chose an optional unit):** adds "Unit (optional)" under Amount per floor, with the hint "Shown next to amounts, like \"300 words\". Leave it empty for a plain number." Board 78 shows it scrolled into view. **Unit field APPROVED by the owner 2026-11-20 (backend change approved, plan first).**
| 13 | `13-newshared.png` | Build together form | 4 | **APPROVED by the owner 2026-11-16 (redrawn).** Pinned footer; the two hidden "What friends see" options are now drawn (Full details, Status only, from the app). | **2026-11-18 (owner): no skybridges.** The banner no longer draws one and the Streak hint reads "One group run for everyone."
| 14 | `14-newchallenge.png` | Raise a landmark form | 4 | **APPROVED by the owner 2026-11-16 (redrawn).** The subtitle wraps to two lines instead of running under the banner; the time box stays on one row; pinned footer. |
| 15 | `15-profile.png` | Profile | 7 | **APPROVED by the owner 2026-11-16.** Redrawn 2026-11-16 with the current floor art: windows, a gold cap and flag on the finished tower, a grey monument. Same layout and words. | **2026-11-17:** adds a "Skyline · Finished towers: Shown" row after Sky and weather (the page scrolls; the last row is below the fold). **APPROVED by the owner 2026-11-17.**
| 16 | `16-weekly-monthly.png` | Skyline, Weekly and monthly view (per-day heatmap lots) | 2b | current (was `concept _screens/2-weekly-monthly.png`) | Header updated 2026-11-16 with the retired-towers icon; the subtitle stays on one line.
| 17 | `17-lot-sheet-weekly.png` | Lot sheet, weekly | 2b | current (was `3-lot-sheet-weekly.png`) |
| 18 | `18-add-for-another-day.png` | Add for another day | 2b / 3 | current (was `4-add-for-another-day.png`) |
| 19 | `19-lot-sheet-monthly.png` | Lot sheet, monthly | 2b | current (was `5-lot-sheet-monthly.png`) |
| 20 | `20-top-out-result.png` | Top out result | 3 | current (was `6-top-out-result.png`) |
| 21 | `21-topout-fade-reference.png` | Topped-out tower fades behind the new one (~40%) | 3 | reference (was `topped_out_tower_fades_behind_new_tower.png`) |
| 22 | `22-floor-states-reference.png` | Floor states: lit, solid Shield block, open, dark | all | **reference: the source of truth for floor art.** Approved and redrawn 2026-11-13 with a see-through open floor and a glass + shield Shield Day (owner decisions); the old version is in `superseded/`. |
| 23 | `superseded/23-insights-filter-proposal.png` | Insights habit filter (approved, then merged into 28–30) | 5 | superseded: the chips row now lives on boards 28–30. |
| 24 | `24-sheet-tall-tower-A-side.png` | Tower details, tall tower, option A | 3 | **APPROVED by the owner 2026-11-14.** Used when the tower is tall: short towers keep the bottom grid of board 03, tall ones switch to this side layout. Actions sit in a column beside a tall tower; the floor legend collapses behind "What the floors mean". | **SUPERSEDED 2026-12-04: file moved to `superseded/`, see the table at the end.**
| 25 | `superseded/25-sheet-tall-tower-B-pinned.png` | Tower details, tall tower, pinned actions | 3 | **not chosen** by the owner 2026-11-14 (option A, board 24, won). |
| 26 | `26-inside-view-build-open-day.png` | Inside view, build an open day | 3 | **APPROVED by the owner 2026-11-14.** Any past open day since the habit started, but personal habits only; shared habits keep the 7-day limit. The sheet's quick "Add another day" list stays. Selecting an open day shows "Hold to build" in the day tooltip, so any past day can be filled from here. |
| 27 | `27-lot-sheet-day-callout.png` | Lot sheet (monthly), per-day chart callout | 2b | **APPROVED by the owner 2026-11-14.** Tapping a day in the grid or the chart shows the callout; counts also stay inside the grid squares. One callout above the selected day instead of a label on every bar. |
| 28–30 | `28-insights-weeks.png`, `29-insights-months.png`, `30-insights-years.png` | Insights main page, Weeks / Months / Years tabs | 5 | **APPROVED by the owner 2026-11-14.** Replaces the Floors built card of board 06. Tabs read Weeks / Months / Years. There is no subtitle under the title (the owner found it misleading). The "This week / This month / This year" arrows page back through earlier windows, so all history is reachable. Runs is all-time and Shield use covers the last 12 weeks; neither is limited by the chart window. Floors built counts weekly and monthly habits too (their check-ins), tagged "Towers and lots", and the line under the headline splits floors and lot check-ins. Tapping a bar opens the details page. Runs and Shield use are unchanged. |
| 31–33 | `31-insights-week-details.png`, `32-insights-month-details.png`, `33-insights-year-details.png` | Period details (week, month, year) | 5 | **APPROVED by the owner 2026-11-14.** One page for everything about a period: two summary tiles, a day-by-day (month-by-month for years) chart, then a card per habit with its own strip (7 days, a 7-column month grid, or 12 months), floors against the same point last period, current and best run, and Shield Days used. Weekly/monthly habits show a target bar. Previous/next arrows step between periods. Uses the glass Shield Day and see-through open floor. |
| 34 | `34-firstrun-empty-skyline.png` | First run: empty skyline | 7 | **APPROVED by the owner 2026-11-16.** SKYLINE §5 step 3. Three empty lots with plus signs, "Lay a foundation" button. The retired-towers icon is not shown here because there is nothing retired yet (to be confirmed). The wording "Your skyline starts here" and "Lay your first foundation" is mine. |
| 35 | `35-firstrun-templates.png` | First run: Lay a foundation, templates | 7 | **APPROVED by the owner 2026-11-16.** The 6 templates from TemplateHabitsPicker (Drink water, Read 10 minutes, Meditate, Go for a walk, Sleep by 11pm, Tidy up) with their category icon colours, then Custom last (SKYLINE §5 step 3). Subtitle wording is mine. |
| 36 | `36-firstrun-first-hold.png` | First run: first hold | 7 | **APPROVED by the owner 2026-11-16.** SKYLINE §5 step 4: a one-line hint and the ring filling. Mentions Tap to build in Profile, Accessibility. Wording is mine. |
| 37 | `37-firstrun-notification-explainer.png` | First run: notification explainer | 7 | **APPROVED by the owner 2026-11-16, copy corrected 2026-11-16.** Uses the app's existing PushPermissionModal copy word for word ("Stay on track", "Not now" / "Allow notifications"). My first draft's copy was replaced. |
| 38 | `38-firstrun-location-explainer.png` | First run: location explainer | 7 | **APPROVED by the owner 2026-11-16.** SKYLINE §5 step 6. Uses the existing LocationPermissionModal copy word for word, restyled. |
| 39 | `39-retired-towers-list.png` | Retired towers list | 3 | **APPROVED by the owner 2026-11-16.** Restyle of the existing screen: icon tile, name, Restore, delete. The explanatory line under the list is mine. The developer confirms the list already opens from a header icon. |
| 40 | `40-notification-center.png` | Notification center | 7 | **APPROVED by the owner 2026-11-18 (redesigned).** Rows no longer look alike: five categories, each with its own colour, icon and label (Friends, Shared habits, Challenges, Reminders, Summaries); chips at the top filter the list and show their unread counts; rows are grouped Today / Earlier; unread rows are bolder with a category-coloured dot. Requests, invites and the end-early vote get small inline buttons (new behaviour; 32pt tall as drawn at the owner's request, with the tap area padded to 44dp). A Nudge is a Reminder (owner). Sample titles and bodies are mine; the real ones come from the server. The old board is in `superseded/`. | **2026-11-18 (owner):** a cheer notification goes under Shared habits; per-category counts cover the latest 50 notifications (the main unread badge stays exact). Friend-request rows get inline Accept / Decline (the notification now carries the request id); a group invite's Join opens the habit picker (board 73). Sample added: a cheer row. **Added rows APPROVED by the owner 2026-11-18.**
| 41 | `41-ask-habituate-chat.png` | Ask Habituate, conversation | 7 | **APPROVED by the owner 2026-11-16.** Uses the existing strings: "Ask Habituate", "Ask about your routine...", "AI suggestions can be imperfect. You're in control.", "Nothing changes until you confirm.", "Confirm adjustment" / "Keep my goal". The question and answer text are sample copy, written non-causally. |
| 42 | `42-ask-habituate-empty.png` | Ask Habituate, empty state with starter questions | 7 | **APPROVED by the owner 2026-11-16.** Starter questions are generated from the user's habits in the app; the three shown and the heading text are my sample copy. |
| 43 | `43-friend-skyline-public.png` | Friend skyline, public profile | 6 | **PROPOSAL, awaiting approval (revised 2026-11-16 per the owner).** Towers without habit names, each in the habit's own colour, with finished towers shown faded behind the current one (up to two, as on your own skyline). Needs a friendship-gated endpoint returning floors, colour and a finished-tower count, but no names. The developer has sent a plan; backend not yet approved. |
| 44 | `44-friend-skyline-private.png` | Friend skyline, private profile | 6 | **PROPOSAL, awaiting approval.** Only the shared-habit towers you both belong to, joined by a skybridge, plus the existing "keeps their stats private" note. Needs floor and run data for shared towers, which the server does not return today. | **2026-11-18 (owner): no skybridges anywhere.** The link between towers is removed from this board; the group run status is shown by a chip instead.
| 45 | `45-edit-tower.png` | Edit tower form | 4 | **APPROVED by the owner 2026-11-16.** Same fields as board 12 plus "Top out after (days)" (default 30) with its existing sublabel, then Save changes and Delete tower. The subtitle is my wording. The real form has more fields than drawn (times per day, weekly/monthly target, remind me, feature on Goals). | **2026-11-16 (owner):** forms approved as drawn, plus a new "Tower color" picker (12 swatches, one per tower, matching on the skyline and in Insights). The label "Category (sets the tower color)" became "Category". The swatch palette and the default for new and existing towers are **approved by the owner 2026-11-16** (palette and fallback: existing towers keep their category colour until the user picks one). **2026-11-17 (owner):** "Top out after (days)" is now the cap: default 30, 35 at most, set at creation and on edit. The tower tops out on its own at the cap (board 55), and a manual Top out stays available any day. Existing caps above 35 become 35. **2026-11-17:** adds "Finished towers" (Same as Profile / Show / Hide), the per-habit override. **APPROVED by the owner 2026-11-17.** **2026-11-20 (owner chose an optional unit):** adds "Unit (optional)" under Amount per floor, with the hint "Shown next to amounts, like \"300 words\". Leave it empty for a plain number." Board 78 shows it scrolled into view. **Unit field APPROVED by the owner 2026-11-20 (backend change approved, plan first).**
| 46–50 | `46-tour-step-1.png` … `50-tour-step-5.png` | Onboarding tour, 5 steps | 7 | **APPROVED by the owner 2026-11-16.** SKYLINE §5 step 7: the skyline, hold to build, tap a tower, Community, Profile. A dimmed screen with an amber spotlight, a card with "N OF 5", Skip, dots and Next (Done on the last). **All wording is mine.** The spotlight targets must be registered with useTourTarget. |
| 51 | `51-monument-sheet.png` | Retired tower (monument) sheet | 3 | **APPROVED by the owner 2026-11-16.** The owner asked that tapping a grey monument shows that tower's stats and a Restore option. Stats drawn: total built (the tower sheet's existing stat), best run, started date (the app has both best run and the created date). The owner chose Total built over an approximate floors count on 2026-11-16. |
| 52 | `52-full-tower-warning.png` | Pop-up: tower tops out in 3 days | 3 | **APPROVED by the owner 2026-11-17.** Shown once per tower, 3 days before that tower's own cap (day 27 for a 30-day cap), when opening Skyline. "Top out now" or "Not now". All wording is mine. |
| 53 | `superseded/53-full-tower-blocked.png` | Full tower: blocked state | 3 | **dropped by the owner 2026-11-17**: towers now top out on their own at the cap, so there is no block and no run-protection rule. |
| 54 | `superseded/54-full-tower-fit-to-height.png` | Full tower: fit to height | 3 | **not chosen** (2026-11-17). |
| 55 | `55-tower-topped-out-automatically.png` | Announcement: tower topped out on its own | 3 | **APPROVED by the owner 2026-11-17.** Shown when a tower reaches its cap: the finished tower fades behind a fresh one. "Got it" or "Change cap" (opens Edit). All wording is mine. |
| 56 | `56-finished-tower-sheet.png` | Finished tower sheet (tap a faded, topped-out tower) | 3 | **APPROVED by the owner 2026-11-17.** Opens from the Retired and finished list (board 58) only; the faded towers on the skyline are not tappable (owner decision 2026-11-18). Shows the faded gold-capped tower, name, when it topped out and how long it stood, a chip "Topped out on its own at the cap" (or "You topped it out" for a manual top-out), total built, best run in that tower, started date, and See inside (the finished tower's inside view) and Close. Wording is mine. The developer confirms which of these figures exist per finished tower. | **Update 2026-11-17 (owner):** adds "Hide finished towers for <habit>" (the per-habit switch).
| 57 | `57-skyline-settings.png` | Profile, Skyline settings | 7 | **APPROVED by the owner 2026-11-17.** One switch, "Show finished towers", on by default. Reached from the new Profile row. All wording is mine. | Stored on this device only (owner decision 2026-11-18); the per-habit override on board 45 is local too. **SUPERSEDED 2026-12-04: file moved to `superseded/`, see the table at the end.**
| 58 | `58-retired-and-finished-list.png` | Retired and finished list | 3 | **APPROVED by the owner 2026-11-17.** The Retired towers screen (header icon) gains a "Finished towers" section above Retired; each finished row opens the finished-tower sheet (56). This is where finished towers are reached when hidden from the skyline. Titles and dates are sample copy. |
| 59 | `59-community-shared-completed.png` | Community, Shared habits with a Completed section | 6 | **APPROVED by the owner 2026-11-18.** Ongoing cards first, then a collapsible "Completed" section (count, chevron). An ended shared habit is a quieter card with an "Ended" chip, "Ended by <creator> · date", gold-capped towers and the final group run. The app has no "ended" state for a shared habit today (the creator can only delete it, for everyone); this is new scope and needs backend work. All wording is mine. | **2026-11-18 (owner): no skybridges anywhere.** The link between towers is removed from this board; the group run status is shown by a chip instead.
| 60 | `60-community-challenges-completed.png` | Community, Challenges with a Completed section | 6 | **APPROVED by the owner 2026-11-18.** A challenge ends on its end date, whether or not the target was reached (owner decision 2026-11-18). Completed cards show the landmark at its final height, "Ended" or "Target reached" (gold), the end date and floors built. Never "failed" or "missed". |
| 61 | `61-challenge-ended-target-reached.png` | Challenge page, ended, target reached | 6 | **APPROVED by the owner 2026-11-18.** The finished landmark with a gold cap and flag, dark windows, "Target reached", who built what, and the note that it now stands on the skyline as a finished tower. No Hold button. | When it was ended by a vote, the note reads "Ended early by vote: 3 of 4 said yes." (wording is mine).
| 62 | `62-challenge-ended.png` | Challenge page, ended before the target | 6 | **APPROVED by the owner 2026-11-18.** The landmark stays at the height reached with a soft see-through outline above and "Ended at floor 62". Framed gently: no red, no "missed". No Hold button. |
| 63 | `63-shared-habit-ended.png` | Shared habit page, ended | 6 | **APPROVED by the owner 2026-11-18.** Towers finished with gold caps and flags, no skybridge (owner, 2026-11-18: no need to show the link between the towers on an ended shared habit), the final group run, members and their floors, and "This shared habit has ended." No Hold button. The ongoing states remain boards 10 and 11. |
| 64 | `64-challenge-target-reached-ongoing.png` | Challenge page, target reached, still going | 6 | **APPROVED by the owner 2026-11-18.** A challenge that reaches its target keeps going until its end date (owner). Shows "Target reached", Hold to add today's floor, and an "End early" link. |
| 65 | `65-challenge-end-early-start.png` | End early: start the vote | 6 | **APPROVED by the owner 2026-11-18.** Any member can start it (owner). Everyone building gets 24 hours to vote; it ends as soon as more than half of ALL members vote yes; no answer counts as no. Wording is mine. | **2026-11-18 (owner):** the person who starts the vote counts as a yes vote, so their own view of the vote card is the "You voted yes" state (board 67) with the tally already at 1.
| 66 | `66-challenge-end-early-vote.png` | End early: vote card | 6 | **APPROVED by the owner 2026-11-18.** Replaces the Hold button while a vote is open: who proposed, time left, "Needs 3 of 4 yes", a tally bar, Yes, end it and No, keep building. | **2026-11-18 (owner):** the voters are the members at the moment the vote opens (a snapshot). Someone who joins later sees the card without buttons and the line "You joined after this vote opened, so you can't vote on it." (wording is mine, not drawn).
| 67 | `67-challenge-end-early-voted.png` | End early: after voting | 6 | **APPROVED by the owner 2026-11-18.** "You voted yes · tap to change" until the vote closes. |
| 68 | `68-challenge-end-early-not-passed.png` | End early: vote did not pass | 6 | **APPROVED by the owner 2026-11-18.** A gentle note: the challenge keeps going and a new vote can start in 24 hours (owner). No red, no blame. |
| 69 | `69-challenges-list-vote-open.png` | Challenges list with a vote open | 6 | **APPROVED by the owner 2026-11-18.** A gold "Vote open · 18h" chip on the card, plus a one-line explanation. The prompt to members also needs a notification (board 40) and push; not drawn. |
| 70 | `70-notification-center-challenges.png` | Notification center, Challenges filter | 7 | **APPROVED by the owner 2026-11-18 (vote and ended notifications added).** The Challenges chip selected, showing every vote and ended notification: vote opened (Yes, end it / No), the same vote after you voted ("You voted yes"), a challenge ended early by vote, a vote that did not pass, and challenges ended at their end date (target reached or not). All titles and bodies are my wording. Never "failed" or "missed". | **Rows added and APPROVED by the owner 2026-11-18:** "Vote closed: the challenge ended" (the vote was moot because the end date arrived first) and "Walk 100 miles was deleted" (my wording; challenge and group deleted notifications had no design).
| 71 | `71-push-vote-and-ended.png` | Push notifications: vote and challenge ended | 7 | **APPROVED by the owner 2026-11-18.** Lock-screen banners for a vote opened, a challenge ended early, and a challenge ended at its end date. Tapping opens the challenge page. Wording is mine. |
| 72 | `72-end-shared-habit-confirm.png` | End a shared habit: confirm (creator only) | 6 | **APPROVED by the owner 2026-11-18.** Explains that the final group run stays, the habit moves to Completed and nobody can build on it, and that Delete is the way to erase it. The button is amber, not red. Wording is mine. Where the End action lives (next to Delete in the shared habit's settings) is for the developer to confirm. |
| 73 | `73-group-invite-join-picker.png` | Group invite: pick the habit to join with | 7 | **APPROVED by the owner 2026-11-18.** Tapping Join on a group invite in the notification center opens this small picker (your habits, one selected), then Join or Not now. |
| 74 | `74-tower-sheet-repair-run.png` | Tower details: pick your run back up | 3 | **APPROVED by the owner 2026-11-20.** Shown when a tower's run is at 0 and it has check-ins (the app's existing repair condition). Headline "Run paused" (no "broken", no "lost"), a card "Pick your run back up" that restores the missed day, shown as a glass Shield Day floor. Server rules, unchanged: once per tower per calendar month, only one of the last 2 closed days, never today. Wording is mine. |
| 75 | `75-tower-sheet-run-repaired.png` | Tower details after repairing | 3 | **APPROVED by the owner 2026-11-20.** A toast "Your run is back at 9 days.", the run restored, and a note that the missed day is now a Shield Day and the pick-up is available again next month. |
| 76 | `76-tower-sheet-log-amount.png` | Tower details: log an amount, no unit | 3 | **Variant shown when the habit has no unit** (2026-11-20). "3 of 8", the − / + stepper, a typed "Add an amount" field and Add, "Holding the tower adds 1." My first version showed a unit before the app had one. |
| 77 | `77-tower-sheet-log-amount-with-unit.png` | Tower details: log an amount, with a unit | 3 | **APPROVED by the owner 2026-11-20 (optional unit; backend change approved, plan first).** "3 of 8 glasses", the stepper, an "Add an amount" field with the unit, "Holding the tower adds 1 glass." Needs a new optional `unit` field on habits (backend) and the Unit field on the forms (boards 12, 45, 78). Habits without a unit show board 76. |
| 78 | `78-create-form-amount-unit.png` | Lay a foundation, scrolled to the amount fields | 4 | **APPROVED by the owner 2026-11-20.** Shows "Amount per floor", the new "Unit (optional)" field, Best time, Why does this matter, and Top out after. Same field on the edit form (board 45). |

`superseded/` keeps old versions and boards that were not chosen (01, 03, 06, 07, 22, 23, 25, 53, 54). Don't build from them.

## Floor states (from 22, matching `skylineTowerTheme` in `mobile/theme.js`)
| State | Look |
|---|---|
| Built, inside current run | category color, **lit** windows (`windowLit`) |
| Built, past run | category color, **dark** windows (`windowDark`) |
| Shield Day | **glass floor with a small shield icon** (owner decision 2026-11-13, replacing the solid block): tinted fill `#8FB8D8` at 45% (side `#6F98B8`), bright `#DDF2FF` edge, white shield icon centered on the front face when the floor is ≥ 8 pt tall. No windows and **no hatch or diagonal line**. The tint and bright edge are what tell it apart from a see-through open floor at small sizes. |
| Open day | see-through: an `openStroke` outline only, so the sky shows through (owner decision 2026-11-13, matching the build). Never filled dark, never a crack or "missed" label. |
| Today, not yet built | dashed amber outline on top |
| Best run | white ledge |

## Text rules (owner, 2026-11-13)
- Tower names (up to 200 characters) wrap to 2 lines, then end in …; the screen-reader label reads the full name. This applies to the Tower details and Inside view titles.
- "Why does this matter?" (`motivation`) shows on Tower details only when set. Nothing is shown when it's empty.

## Not drawn yet
- Friend skyline (Phase 6)
- First-run empty-lot screens (Phase 7)
- Notification explainer (Phase 7)
- Light mode (Phase 1 open decision)

## Regenerating 03 and 07
`source/screens.html` draws 03, 07, 22 and two comparison views. From `design/skyline/source/`, run `node shot.js towersheet crosssection floorstates`. It uses the Playwright that is preinstalled in the cloud sessions, and writes `<screen>.png` next to the script. Copy each over its board.


## Design system (APPROVED by the owner 2026-11-21)
`DESIGN-SYSTEM.md` and `79-design-system.png` set the type scale, button, card and sheet sizes. All boards drawn from `source/` (every board except those listed below) were re-rendered to the standard on 2026-11-21: no half-point sizes, scale of 12/13/14/16/18/22/28/36. Boards 01 and 16 to 21 (previously owner-supplied images in another font) were redrawn in Nunito from `source/rd.js` on 2026-11-21; the originals are in `superseded/pre-nunito/`. Layout and content are as approved; the lot and tower art was redrawn with the shared tower helper, so small shape differences from the old images are expected. 06 stays superseded by 28 to 30. Component pass done 2026-11-21: button heights 34/38/42/46/50/52 snapped to 36/44/48/54 with pill radii, card radii 17 to 24 snapped to 20, sheets 28. Board 06 (old Insights image) moved to `superseded/`; Insights is 28 to 33.


## Authoritative files for merges (2026-11-23)
On `main`, boards 74, 75, 76, 77 and 78 (`74-tower-sheet-repair-run.png`, `75-tower-sheet-run-repaired.png`, `76-tower-sheet-log-amount.png`, `77-tower-sheet-log-amount-with-unit.png`, `78-create-form-amount-unit.png`) are the current versions: 76 is unitless, 77 and 78 carry the optional unit, and all five were re-rendered to the design system on 2026-11-21. If another branch has different PNGs at these paths, keep main's. The owner's own sign-off on the merge resolution is still needed.


## Share (owner said "everything looks good" 2026-11-24 with two fixes, now applied: richer footer with avatar, and the text chip never overlaps the towers; final look to be confirmed by the owner)
Opened from the tower sheet and from a Share entry for the whole skyline. The card shows the habit name (or "4 towers standing" for the skyline), run length, floors built, the tower or towers in the habit colour on the user's own sky (same sky and weather rules as the Skyline tab), the @username (a switch in the share sheet) and a small Habituate wordmark. Text sits on a dark chip so it never overlaps the art or the sky. No check-in dates; no open or missed floors are drawn.
| Board | File | Notes |
|---|---|---|
| 80 | `80-share-card-square.png` | one tower, 1:1 feed post, export 1080 x 1080 |
| 81 | `81-share-card-story.png` | one tower, 9:16 Stories and Reels, export 1080 x 1920; keep content between 14% and 80% of the height |
| 82 | `82-share-clip-storyboard.png` | 9:16 clip, 5 seconds, no sound needed; Reduce Motion exports the static card |
| 83 | `83-share-skyline-square.png` | whole skyline, 1:1 |
| 84 | `84-share-skyline-story.png` | whole skyline, 9:16 |
| 85 | `85-share-sky-and-colour-variants.png` | night, clear day, dusk, rain; tower uses the habit colour |
| 86 | `86-share-sheet.png` | choose This tower or My whole skyline, format Square / Story / Clip, Show @username switch, preview, Share, Save to photos | **SUPERSEDED 2026-12-04: file moved to `superseded/`, see the table at the end.**

## Share entry points (PROPOSAL 2026-11-24)
Board 03 (tower sheet): a 44 round share icon at the right of the sheet header opens the share sheet (86) for that tower. Apply the same header icon to the other tower sheets (24, 56, 74 to 77). Board 15 (Profile): a "Share my skyline" row, first in the list under the skyline card, opens the share sheet (86) with "My whole skyline" selected.

## Free plan and lifetime unlock (PROPOSAL 2026-11-24, awaiting the owner's approval of the drawings)
Free caps: 5 daily, 1 weekly, 1 monthly, 2 Shield Days. Ask Habituate is not part of any of this and is never named in upgrade copy. Price shown as `$XX.XX`, to be read from RevenueCat at run time (placeholder, not decided).
| Board | File | Notes |
|---|---|---|
| 87 | `87-paywall-cap-hit.png` | Sheet over the filled-in create form when Save hits a cap. Headline "Room for more towers", a line naming the cap, three benefits, Unlock for $XX.XX (54), Not now (48) which returns to the form with everything still filled in, and Restore purchase (store requirement). | **SUPERSEDED 2026-12-04: file moved to `superseded/`, see the table at the end.**
| 88 | `88-paywall-copy-by-cap.png` | Exact lines for daily, weekly, monthly and Shield Day. Nothing says "can't", "limit reached" or "locked". |
| 89 | `89-profile-plan-and-unlock.png` | Quiet usage line inside the skyline card ("Free plan · 4 of 5 daily · 1 of 1 weekly · 0 of 1 monthly · 1 of 2 Shield Days", meta 12) and an amber "Unlock everything" row above "Share my skyline". Paid users see neither. |
| 90 | `90-skyline-add-lot-near-and-at-cap.png` | Skyline tab: near the cap the label under the empty lot reads "1 left" in grey; at the cap the lot outline and label turn amber and read "Unlock". No banner. |


**Update 2026-11-24 (owner decision):** board 87 now offers two plans, Lifetime (selected by default, "Best value" tag, $XX.XX one time) and Monthly ($X.XX / month, cancel any time). The button follows the selection ("Unlock lifetime for $XX.XX" or "Start monthly for $X.XX"). Body copy now ends "Choose a plan to keep growing your skyline." and the third benefit reads "Cancel monthly any time". Prices are placeholders from RevenueCat. Awaiting the owner's confirmation of the drawing.

**Paywall opened from Profile (PROPOSAL 2026-11-24):** board 91 `91-paywall-from-profile.png`. Same sheet as 87, opened from the "Unlock everything" row without a cap hit. Eyebrow "FREE PLAN"; body "The free plan holds 5 daily, 1 weekly and 1 monthly habit, plus 2 Shield Days. Choose a plan to keep growing your skyline." The footer drops "Your form is saved" (there is no form) and reads "Your towers stay exactly as they are." Not now returns to Profile. Board 88 has the new copy card. **SUPERSEDED 2026-12-04: file moved to `superseded/`, see the table at the end.**

## Login and Create account (PROPOSAL 2026-11-25, direction chosen by the owner: skyline hero)
| Board | File | Notes |
|---|---|---|
| 92 | `92-login.png` | Night skyline hero with five towers, "habituate" wordmark and the tagline "Build habits that stick — together." A sheet-style card below: "Welcome back", Username or email, Password (inputs 56), Sign in (54), "or", Google, Facebook, Apple (black, iOS only), Face ID (only when biometrics are set up), "New here? Create an account". An error message (from `err.message`) shows as meta text under the Password field. |
| 93 | `93-create-account.png` | Same look, shorter hero. "Create your account", Name (optional), Email, Password, Create account, the three social sign-ups, "Already have an account? Sign in". Tagline "Start building — no pressure." |
Same fields, order and actions as today's LoginScreen and SignupScreen; only the look changes. Third-party buttons follow each provider's brand rules in the build.

**Login v2 (2026-11-25), full-screen layout (no sheet handle, footer pinned to the bottom):** redrawn to the design system after the owner said v1 was not good. Hero wordmark 36/800 and tagline 16/400 (message), sheet title 22/800, labels 13/600, inputs 56 radius 16, Sign in 54, three equal 48 pills for Google, Facebook and Apple under "or continue with", Face ID as a compact link, footer 14. Towers sit clear of the text. Awaiting the owner's approval.

**Login v4 (2026-11-25), skyline removed at the owner's choice:** plain dark background, wordmark and tagline at the top, no hero block and no card; the form sits directly on the screen and the sign-up link is pinned to the bottom. Awaiting the owner's approval.

**Light mode for 92 and 93 (2026-11-25):** `92-login-light.png` and `93-create-account-light.png`, using the light skyline tokens in theme.js (background #EAF0F7, white inputs, text #15202B, muted #5B6B7A, primary button #B45309 with white text). The Apple button stays black with white text in both modes. Contrast of the muted text and the primary button was not measured; check before build.

**Taglines (owner choice 2026-11-25):** Login "Your skyline is waiting."; Create account "Build habits that stick, together." (the old login line). Replaces "Build habits that stick — together." and "Start building — no pressure."

**Final, approved 2026-11-25:** `92-login.png`/`92-login-light.png`/`93-create-account.png`/`93-create-account-light.png` as they sit in the repo now are the v4, no-skyline, full-screen layout above, with the final taglines from the line above — not the skyline-hero v1 the table row at the top of this section still describes, and not the v2 sheet-card. Built into `mobile/screens/LoginScreen.js`/`SignupScreen.js` 2026-11-26.

## Live-build requests (2026-11-26)
| Board | File | Notes |
|---|---|---|
| 94 | `94-skyline-rain-full-bleed-header.png` | Rain state with the sky running edge to edge behind everything: clouds sit in the header area, the header card is a translucent dark card (about 42% opacity, radius 20) so clouds show through, and rain streaks cover the whole screen down to the list sheet with no visible edge. The date and "N built today" lines are the lighter #E4E7EB for legibility on the sky. Departs from board 01, where the header sits on a solid background. |
| 95 | `95-profile-icon-chips.png`, `95-profile-icon-chips-light.png` | Settings rows get iOS Settings style 36 colour chips (radius 10, white glyph, dark glyph on amber): Share coral, Friends blue, Sky and weather teal, Skyline amber, Accessibility purple, Notifications pink, Privacy green, Account slate. The plan line is now a "FREE PLAN" amber chip plus 13/700 text in the main text colour (was 12 grey), split from the stats by a divider. "Unlock everything" keeps the amber border only, no tint. |
Pattern basis: iOS Settings per-category coloured icon chips and Linear/Notion style coloured squares, from knowledge, not a fresh web search.

**Update 2026-11-26 (owner feedback on 94):** more clouds, in three layers. Back layer: clouds behind the header card text and above the towers, so the translucent header card lets them show through. Front layer: two translucent clouds (about 55% opacity) that pass over the tallest towers, with the towers still visible through them. Applies to every weather state: board 96 `96-skyline-all-weather-cloud-layers.png` shows Dawn, Clear day, Overcast, Rain, Snow and Clear night. Cloud colours: dawn pink, day white, overcast light grey, rain dark grey, snow white, night dark blue at 70%.

**Update 2026-11-26 (owner: too many clouds):** each sky now has 5 clouds at most: 3 back clouds (two behind the header card, one above the towers) and 2 translucent front clouds over the tallest towers. Replaces the seven-back-cloud version in 94 and 96.

**Update 2026-11-26 (owner: no more than 2 clouds below the text boxes):** each sky has 2 clouds behind the header card and 2 below it (one above the towers, one translucent over the tallest towers), 4 in all. Replaces the 5-cloud version.

**APPROVED by the owner 2026-11-26 — boards 95, 94 and 96, all three.** Board 94/96's full spec (cloud layer counts, opacities, hex colours, which lines get #E4E7EB) was relayed to the build session directly rather than retyped here; see the build session's own notes once built. Board 01's header region is superseded for weather states — board 01 remains the reference for the non-weather chrome (title, date line, tab switcher, icons).

## Floating tab bar (2026-11-26)
Owner decisions (2026-11-26): floating bar is the DEFAULT; plain translucent fill, no blur and no new dependency; the setting lives in Profile > Skyline as the first switch, "Floating tab bar".
| Board | File | Notes |
|---|---|---|
| 97 | `97-floating-tab-bar-dark.png` | Skyline tab in rain with the floating bar over the list sheet; list rows scroll under the bar |
| 98 | `98-floating-tab-bar-light.png` | Same in light mode over the clear day sky |
| 99 / 100 | `99-skyline-settings-floating-toggle-dark.png`, `100-...-light.png` | Profile > Skyline settings with the new switch above "Show finished towers". Copy: "Floating tab bar" / "The tab bar floats above your skyline with space around it. Turn off for a bar fixed to the bottom of the screen." Supersedes board 57. | **SUPERSEDED 2026-12-04: file moved to `superseded/`, see the table at the end.**
| 101 | `101-tab-bar-docked-vs-floating-spec.png` | Docked vs floating side by side with the measurements |
Spec: 16 side margin, 12 above the safe-area inset, 64 high, radius 32. Dark fill rgba(22,27,33,.82), 1px rgba(255,255,255,.08) border, soft shadow; light fill rgba(255,255,255,.84), border rgba(15,23,42,.1). Active tab: 48 high amber pill (rgba(242,193,78,.16) dark, rgba(180,83,9,.12) light) with amber icon and 12/800 label; inactive icon and 12/600 label in muted. Each tab 48 high and at least 48 wide. Every screen adds 64 + 12 + the safe-area inset of bottom padding so the last row scrolls clear; on the Skyline tab the sheet peek height grows by the same amount, so the sheet never rests under the bar. The docked bar (today's) stays for users who switch the setting off.

**APPROVED by the owner 2026-11-26 — boards 97-101, all five.**

## Glass or solid tab bar, full-screen Share, count badge (PROPOSAL 2026-12-04, relayed from the reviewer session)

| # | File | What it shows | Notes |
|---|---|---|---|
| 102 | `102-tab-bar-glass-vs-solid.png` | Floating bar in Glass and Solid, dark and light | Owner (2026-12-04): the user chooses glass or solid. Only the fill differs; solid is #161B21 dark / #FFFFFF light, fully opaque, same border and shadow. Docked bar is always solid. |
| 103 | `103-skyline-settings-tab-bar-style-dark/-light.png` | Profile > Skyline: Floating tab bar switch, new "Tab bar style" card with Glass / Solid options, Show finished towers | Style card applies only while Floating is on. **Open: default.** Drawn with Glass selected (what is approved today). |
| 104 | `104-share-full-screen-tower.png`, `-skyline.png`, `-light.png` | Share as a full page, not a sheet: back arrow, "Share" title, This tower / My whole skyline switch, large card preview (350 wide), Square / Story / Clip, Show @username row, Share (54) and Save to photos | Replaces the bottom sheet of board 86 (the choices are the same). No tab bar on this page. Story and Clip show a taller preview in the same area (scrolls if needed). |
| 105 | `105-skyline-list-count-badge-dark/-light.png` | Skyline list rows for count habits: a "3×" amber chip beside the name; a muted outlined "0×" when nothing is logged today | **Open:** whether 0× should show. Button stays Hold so more floors can be added. Habits that are not count mode show no chip. |

## Paywall with three plans (PROPOSAL 2026-12-04, relayed from the reviewer session)

| # | File | What it shows | Notes |
|---|---|---|---|
| 106 | `106-paywall-three-plans-yearly.png` (+ `-light`, `-lifetime-selected`, `-from-profile`) | Plan cards stacked, cheapest to dearest: Monthly $4.99 / month, Yearly $29.99 / year (selected, "Best value", "About $2.50 a month"), Lifetime $69.99 (tag "Pay once"). Button follows the selection: "Subscribe yearly for $29.99", "Subscribe monthly for $4.99", "Unlock lifetime for $69.99". Third benefit reads "Cancel Monthly or Yearly any time"; footer adds "Monthly and Yearly renew until you cancel in your store settings." | Owner chose Yearly as default + Best value and the cheapest-to-dearest order (2026-12-04). Supersedes the two-plan boards 87/91 for the plan cards only. Prices are the reviewer's relayed figures; the owner should confirm them. |

## Superseded boards moved to `superseded/` (2026-12-04)

Replaced by newer approved boards; kept only as history. Do not build from them.

| Old board | Replaced by |
|---|---|
| 24 sheet-tall-tower-A-side | 03 (tower details sheet) |
| 57 skyline-settings | 103 (Skyline settings with floating bar and tab bar style) |
| 86 share-sheet | 104 (full-screen Share) |
| 87 paywall-cap-hit, 91 paywall-from-profile (two plans) | 106 (three plans) |
| 99, 100 floating-toggle | 103 (same switch, plus the Tab bar style card) |

## Text drawn straight on the sky (PROPOSAL 2026-12-04, awaiting owner choice)

| # | File | What it shows | Notes |
|---|---|---|---|
| 107 | `107-sky-text-option-a-vs-b.png` | Tower labels and Weekly and monthly text on six skies, two options. A: text colour follows the sky (dark on clear day, overcast, snow; light on rain, dawn/dusk, night). B: translucent dark pill behind each label, always light text. | Cause: light-theme text was drawn straight on a night sky (fixed in 04e5450 with always-light text, which would fail on a clear day). The sky follows time and weather, not the theme setting. Weak spot of A: meta text on the dawn gradient is the lowest contrast; not measured. |

| 108 | `108-weekly-monthly-sky-text-a-vs-b.png` | The Weekly and monthly tab over a clear-day and a night sky, option A and option B of board 107 side by side. | PROPOSAL 2026-12-04, awaiting owner choice. Lot tiles and calendar cards keep their own dark backing; only the habit name, meta, captions under tiles and the "Add for another day" link are bare-sky text. In A the link is #B45309 on light skies (coral on bright sky is too faint). |

**Decision 2026-12-04 (owner): Option A for boards 107 and 108.** Text drawn straight on the sky follows the sky: dark #15202B (main) and #2E3C4A (meta) on clear day, overcast and snow; light #F2F4F6 and #E4E7EB on rain, dawn/dusk and night. "Add for another day" link: #B45309 on light skies, coral #FF8A5C on dark skies. **Night sky made darker (owner):** top #03050D, bottom #0C102B (was #0B1030 to #232A5A); night clouds #171C3C back and #1F2650 front. Boards 96, 107 and 108 redrawn with it; boards that draw their own night art (share cards, first-run) were not changed.

| 109 | `109-night-sky-by-theme.png` | Night sky per theme. Dark theme: #101A40 to #26356E, clouds #2F3C78 / #3A4A8C. Light theme: #03050D to #0C102B, clouds #171C3C / #1F2650. | PROPOSAL 2026-12-04 after owner screenshots: on device dark-theme night was nearly black and light-theme night was a pale slate. Supersedes the single night gradient of the Option A note. Awaiting owner approval. |

## Choose your sky (PROPOSAL 2026-12-04, relayed from the reviewer session)

| # | File | What it shows | Notes |
|---|---|---|---|
| 110 | `110-sky-choice-automatic.png`, `-manual-rain.png`, `-light-night.png` | Profile > Sky and weather: new "Your sky" card with an Automatic row (radio, "Follows the time of day and the weather") and six preview tiles in a 3x2 grid (Dawn, Day, Overcast, Rain, Snow, Night), each a small painted sky with three towers and a 13/600 label. Selected = amber border and tint. Note under the card changes with the choice. | Awaiting owner approval. Night tile follows the theme's night palette (board 109). The location card below is how it is built today and is not redrawn. **Assumption to confirm:** a chosen sky also applies to share cards (the note says so). |

**Correction 2026-12-04 (reviewer, accepted):** the kind-only table of boards 107/108 is replaced by a rule: bare-sky text colour is chosen from the luminance of the backdrop's bottom gradient stop (where the text sits), per theme. The app has separate sky palettes per theme (for example light-theme dawn and rain are pale, dark-theme day, overcast and snow are dark-ish), which boards 94-96, 107 and 108 do not show: those boards draw one palette for both themes. Per-theme sky palettes for all six kinds are not yet designed; only night is (board 109).

## Profile when subscribed (PROPOSAL 2026-12-08, relayed from the reviewer session)

| # | File | What it shows | Notes |
|---|---|---|---|
| 111 | `111-profile-subscribed-states.png` | Four states: Monthly renewing, Yearly renewing, Yearly cancelled but still active, Lifetime. The stats card's free-plan line becomes an amber PRO chip + plan name + "Renews Nov 14, 2027" / "Ends ..." / "Yours for good". The "Unlock everything" row is replaced by a plan row "Habituate Pro · Yearly" with a one-line sub. | Mechanism: ONE "Manage subscription" row that opens the store's own subscription page (App Store on iOS, Google Play on Android; reviewer's option b, agreed). No in-app plan picker. Lifetime row is not tappable. Calm wording ("Ends", never "expired"). Awaiting owner approval. Restore purchase stays on the paywall. |

## Install line on share images (PROPOSAL 2026-12-08, relayed from the reviewer session)

| # | File | What it shows | Notes |
|---|---|---|---|
| 112 | `112-share-install-line.png` | Square (with and without username) and Story. The footer's plain "Habituate" wordmark becomes the install line "Get Habituate · habituate.app" (icon, 13/800 + 13/600). Username chip stays left, hidden when the toggle is off. | Baked into the image because Instagram strips captions. **Domain is a placeholder**; CLAUDE.md notes habituate.app is unconfirmed live. Awaiting owner approval. |

## Add entry point on the Weekly and monthly tab (PROPOSAL 2026-12-08, relayed from the reviewer session)

| # | File | What it shows | Notes |
|---|---|---|---|
| 113 | `113-weekly-monthly-add-entry.png` | A full-width dashed amber button "+ Add a weekly or monthly habit" (56 high, radius 20, own dark backing so it reads on any sky) at the end of the list, above the legend card. Night and clear day. | Opens the same template picker as the Daily tab's dashed "+ New" tile. Awaiting owner approval. Empty-state version (no weekly or monthly habit yet) not drawn. |

## Clear-day sky, orangish blue (PROPOSAL 2026-12-08, owner request)

| # | File | What it shows | Notes |
|---|---|---|---|
| 114 | `114-clear-day-sky-orangish-blue.png` | Clear-day sky as a blue-to-orange gradient: #2F7BDC at 0%, #6FA6EA at 20%, #FFD0A6 at 42%, #FF9F66 at 62% and below. Clouds #FFF1DE back / #FFE0C2 front (55%). Dark and light theme phones. | Awaiting owner approval. Bare-sky text on it uses the dark colours (#15202B, #2E3C4A, link #B45309). Watch-out: the coral Run tower (#FF8A5C) is close to the orange horizon; the dark ground strip behind the towers keeps it readable, not measured. Supersedes the single clear-day gradient of boards 94-96. |

**2026-12-08:** the approved orangish-blue clear-day sky (board 114) now replaces the old pale-blue day sky wherever a Skyline screen is drawn. Redrawn: 96, 98 (light), 102, 105 (light), 107, 108, 110, 113. Tower labels on light skies (day, overcast, snow) are dark on these boards, per the sky text rule. Board 96's last phone no longer clips at the right edge. Boards that draw their own day art (share cards 80-85, 94 rain) were not changed.

## Weekly and monthly template picker (PROPOSAL 2026-12-08, owner request)

| # | File | What it shows | Notes |
|---|---|---|---|
| 115 | `115-templates-weekly-monthly.png` | "Lay a foundation" opened from the Weekly and monthly tab: its own templates in two sections. Weekly: Gym 3 a week, Long walk 2 a week, Call family 1 a week, Meal prep 1 a week. Monthly: Run 5 km 8 a month, Review budget 1 a month, Date night 2 a month, Deep clean 1 a month. Each tile shows its target. Custom stays last. | Owner chose a separate picker per cadence (2026-12-08). The Daily tab keeps board 35 (six daily templates). Template names are mine. Picking one fills the create form with that target (board 12 fields). The paywall opened from this flow must use the weekly or monthly line of board 88, never the daily one. The tab bar drawn is the old docked one, as on board 35; the picker is a full-screen page. |

**2026-12-08 (owner), boards 35 and 115:** both pickers show the plan usage under the subtitle: an amber outlined "FREE PLAN" chip plus "4 of 5 daily · 1 of 1 weekly · 0 of 1 monthly · 1 of 2 Shield Days" (12/18 muted; the count for the cadence being added is in the main colour and bold). On a paid plan the chip reads "PRO" and the counts are replaced by "No limits". Board 35 was redrawn with it; the six templates are unchanged. Numbers are sample values; the app supplies the real ones.

### 116 Personal info (owner-approved 2026-12-08)
`116-personal-info.png`, `116-personal-info-light.png`: replaces the long Edit Profile form. One row per field, each edited in its own bottom sheet with its own Save; no page-level Save. Sections: ON YOUR PROFILE (Display name, Username, Pronouns, Bio), JUST FOR YOU (Age check read-only, Time zone automatic), ACCOUNT (Login and security, Privacy). Dropped: phone number, home address, gender, editable date of birth. Minimum age 16. Existing phone, address and gender values to be deleted from the database (owner chose delete; developer asks for a final go before running it).

### 117 Couldn't load your skyline (owner-approved 2026-12-09)
`117-load-failed-fallback.png`, `117-load-failed-fallback-light.png`: shown only when the first habits load failed and there is nothing to show (`habitsError` with zero habits). Not the first-run state. One card shared by Daily and Weekly and monthly: cloud-off icon in a tinted circle, title "Couldn't load your skyline", body "Your towers are safe. We just couldn't reach them. Check your connection and try again.", one 54 pill "Try again". While retrying: spinner and "Trying again", same height, static spinner under Reduce Motion. A second failure returns to the resting card and shows `err.message` in a toast. Daily keeps the sky (night dark, orangish-blue day light) with no lots; subtitle "Not loaded yet".

### 118 First login, real layout (owner-approved 2026-12-09)
`118-first-login-skyline.png`, `118-first-login-skyline-light.png`: supersedes the layout of board 117 and the light version of board 34 for the real screen (header card, Daily / Weekly and monthly control, floating tab bar). Phone 1, no towers: three outlined empty lots with plus signs (dark outline #15202B on the light sky, white on night), one card "Lay your first foundation" replacing the empty white sheet, header subtitle "Your skyline starts here". Phone 2, towers failed to load: no lots, one "Couldn't load your skyline" card with Try again (same copy as 117), header subtitle "Not loaded yet". The "0 of 0 built today" line is hidden whenever there are no towers. Also: no cloud behind the header title, and the settings gear must not overlap the avatar chip.
