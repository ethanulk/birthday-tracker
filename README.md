# birthdays

A quiet, local-first birthday tracker for **family**, **friends**, and **online friends** — built with vanilla HTML, CSS, and JavaScript in a strict monochrome editorial aesthetic (`v1.1.0`).

Zero build step, zero frameworks, zero servers.

## Features

- **Three circles** — Organize people into `family`, `friends`, and `online`, or view `all circles` together.
- **Upcoming & Calendar views** — Switch between a prioritized upcoming feed (`Today`, `Next Up`, `Everyone`) and a 12-month calendar grid.
- **Calm countdown hierarchy** — Phase-aligned 1-second live ticking countdowns appear only on `Today`, `#1 Next Up`, and the Detail Modal; secondary cards and directory entries stay calm (`Xd HHh` / `in X days`).
- **IANA timezones & DST** — Online friends support full IANA timezones (auto-filled from country or chosen manually) with automatic DST handling via `Intl.DateTimeFormat`, plus a **Their Time / My Time** countdown toggle.
- **Rich person details** — Optional birth year, age, leap-day handling (Feb 29 celebrated Feb 28 in common years), zodiac sign, milestone callouts, birth weekday, days since last birthday, notes, likes, favorite food, searchable country/flag picker, platform, and one-click copyable `@username`.
- **Search & country filters** — Instant search across names, notes, likes, food, zodiac signs, platforms, countries, and timezones, combined with clickable country-flag filter chips and one-click filter reset.
- **Light, Dark & System themes** — Monochrome palette with View Transition circular reveal and `prefers-reduced-motion` support.
- **Sample data & safe resets** — Load sample data to explore, or wipe entries via two-step inline confirmation (`clear all` or `replace all` on import) with no native `confirm()` dialogs.

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `/` | Focus search |
| `n` | Add a new person |
| `e` | Edit the current person (while detail modal is open) |
| `Esc` | Close country dropdown, modal (with unsaved-changes guard), inline confirm, mobile menu, or clear active search / country filter |
| `←` `→` `↑` `↓` | Move between segmented controls (`theme`, `sort`, `countdowns`) or country picker options |
| `Tab` / `Shift+Tab` | Cycle focus (trapped inside open modals and the mobile overlay menu) |

## Local-First Privacy & Storage Safety

- **Stays in your browser** — All entries and preferences are stored locally in `localStorage` and never uploaded anywhere:
  - `bt:people:v1` — saved people list
  - `bt:theme` — `light`, `dark`, or `system`
  - `bt:view` — `upcoming` or `calendar`
  - `bt:sort` — `date` or `name`
  - `bt:tzMode` — `their` or `local`
- **Live storage check** — The sidebar status probes `localStorage` before reporting `saved locally`, and alerts you if storage is unavailable.
- **Corrupted JSON protection** — If `bt:people:v1` ever contains unreadable JSON, the app surfaces a recovery alert instead of silently wiping your data, letting you **download raw backup**, **copy raw**, or explicitly reset storage via two-step confirmation.
- **Assets** — `Geist Pixel` and `Twemoji Country Flags` are bundled locally in `fonts/`. `Geist`, `Geist Mono`, and `Source Serif 4` are loaded from Google Fonts with system font fallbacks.

## JSON Backup Format

Use **export json** to download a backup and **import json** to merge with or replace existing entries.

```json
{
  "app": "birthday-tracker",
  "version": "1.1.0",
  "exportedAt": "2026-12-22T14:00:00.000Z",
  "people": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "name": "pixelmoth",
      "circle": "online",
      "birthMonth": 12,
      "birthDay": 27,
      "birthYear": 2001,
      "description": "Duo partner since the ranked grind.",
      "likes": ["valorant", "lofi", "cats"],
      "favoriteFood": "Takoyaki",
      "onlineMeta": {
        "username": "pixelmoth",
        "platform": "Discord",
        "timezone": "Asia/Tokyo",
        "country": "JP"
      }
    }
  ]
}
```

### Field notes

- **Required:** `name` (string), `circle` (`"family"` | `"friends"` | `"online"`), `birthMonth` (`1`–`12`), `birthDay` (valid calendar day for the month/year).
- **Optional:** `id` (auto-generated if omitted), `birthYear` (`1900`–current year, or `null`), `description`, `likes` (string array or comma-separated string), `favoriteFood`, `onlineMeta` (`username`, `platform`, IANA `timezone`, ISO 3166-1 alpha-2 `country`).
- **Import compatibility:** Both the wrapped `{ "people": [...] }` export object and a bare JSON array `[...]` of person objects are accepted. When entries already exist, import prompts you to **merge** (by `id`) or **replace all** (two-step inline confirmation).

## Running Locally

Open `index.html` directly in any modern browser, or serve the folder with any static file server:

```bash
python -m http.server 8000
```

## Credits

- **Country flags:** [Twemoji](https://github.com/twitter/twemoji) graphics via Twemoji Country Flags font, licensed under [CC-BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- **Typography:** Geist, Geist Mono, Geist Pixel, and Source Serif 4.
