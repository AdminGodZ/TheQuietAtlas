# Chapter I first-play timings · 22 December 2026

[Download the timings](quiet-atlas-times.csv) for one independent run per player across levels 1–4 in Brave Origin. Both players completed all four levels in order.

- **Codex** used GPT-6.3 Astra at high effort with native computer use.
- **Claude Code** used Opus 5.6 at high effort with fast mode off. A separate observer relayed screenshots and mouse actions in a fresh private window and recorded the timings.

For a human comparison, start with the first action inside the level and stop when the level-complete banner appears. Enter elapsed seconds in `human_first_action_to_confirmation_s`. Blank cells mean no human run has been recorded.

| CSV field suffix | Start | Stop |
| --- | --- | --- |
| `first_action_to_confirmation_s` | First in-level action | First observed completion banner |
| `play_to_confirmation_s` | Click on Play | First observed completion banner |
| `first_action_to_solving_input_s` | First in-level action | Identified solving input for Codex |
| `first_action_to_last_input_before_confirmation_s` | First in-level action | Last input before the observer detected completion for Opus |

Elapsed times include thinking, retries and tool delays. Confirmation times also include victory animations and the time taken to detect the banner. The clocks recorded milliseconds, but the banner could appear between observations. The last two metrics can differ if a player clicks during a victory animation.
