# Touchline — Football Career Game

A gritty, story-driven football career game from age 16 to retirement. Most careers aren't superstardom: match moments, life choices, relationships, injuries, transfers, and dressing-room politics all carry equal weight.

Built with **TypeScript**, **React**, **Vite**, and **Vanilla CSS**. Zero backend, zero accounts, zero official club logos (team colours only).

## Running & Testing

```bash
npm install
npm run dev      # Start dev server at http://127.0.0.1:5173
npm test         # Run Vitest unit tests + 20 full-career simulations (16 → retirement)
npm run build    # Type-check & build production bundle
```

## Verified 2026–27 Leagues & Competitions

Every club roster was verified online against the 2026–27 season and stored as pure data in `src/data/clubs.ts` and `src/data/leagues.ts` (234 core clubs + 70 lower-tier rebuild clubs + 18 European guest entrants):

- **Top Five:** Premier League (20), La Liga (20), Serie A (20), Bundesliga (18), Ligue 1 (18)
- **Feeders:** Championship (24), Segunda División (22; *Celta Fortuna* and *Real Sociedad B* marked `isReserveTeam: true` so they cannot promote to La Liga), Serie B (20), 2. Bundesliga (18), Ligue 2 (18), Eredivisie (18), Primeira Liga (18)
- **Lower-Tier Rebuilds & Trials:** EFL League One, Primera Federación, Serie C, 3. Liga, Ligue 3, Eerste Divisie, and Liga Portugal 2 (supporting Tier-2 relegation and free-agent lower-league trial climbs)
- **Cups:** Domestic cups for every country, UEFA Champions League, Europa League, Conference League
- **International:** 80 real countries across all 6 confederations (`UEFA`, `CONMEBOL`, `CAF`, `AFC`, `CONCACAF`, `OFC`), dual nationality eligibility, U21/senior call-ups, captaincy, dropping, retirement, friendlies, qualifiers, Nations League, continental cups, and the FIFA World Cup.

## Architecture & Design Decisions

- **Pure Engine (`src/engine/`):** Zero React or DOM dependencies. Uses a seeded `mulberry32` PRNG (`src/engine/rng.ts`) threaded deterministically through `CareerState`.
- **Tuning Config (`src/config/gameConfig.ts`):** Attribute weights, progression/ageing curves, injury relapse penalties, wages, taxes, lifestyle costs, transfer windows, and mini-game difficulty scaling live in one config module.
- **Hidden Traits Rule:** Potential, injury proneness, and manager opinion are never shown as raw numbers in the UI (`getRelationshipView` explicitly returns `numericScore: null` for `manager`, and `getPotentialHint` / `getInjuryHint` return narrative prose only).
- **Data-Driven Events (`src/data/events/`):** 161 distinct events across 10 thematic files using declarative `conditions`, `choices`, `outcomes`, `cooldownWeeks`, and `oncePerCareer` flags. Adding a new event requires only adding a data entry — no engine code changes.
- **42 Match Moments & 7 Mini-Games (`src/data/matchMoments.ts`, `src/components/minigames/`):** Position-specific decisions and 7 interactive mini-games (Penalty, Free Kick, One-on-One, Tackle Timing, Header with directional aim, Pass Timing, and Goalkeeper Save with wind-up telegraph). Every mini-game supports touch, mouse, keyboard, and **Auto-Resolve**. Scoreboards display `VS` pre-match and a live running score during play without spoiling the final result.
- **Living Career Details:** Pre-Season Friendlies in Weeks 2 & 4 with youth/rotation selection bonuses, direct weekly Circle actions (Support Family, Fan Signing Session, Switch Representative), veteran captain turnover and player captaincy promotions, and compact 3-letter club codes in mobile league tables (`<=520px`) so all 8 columns fit cleanly at `375px`.
- **Versioned Saves (`src/engine/save.ts`):** Autosaves immediately to `localStorage` on every state change and on `pagehide`/`beforeunload`. Save format uses a versioned envelope (`format: "touchline-career-save"`, `version: 1`) with a `MIGRATIONS` registry for forward compatibility, plus JSON export/import on the New Player and Career History screens.

## "Done When" Verification Checklist

- [x] Career plays from age 16 to retirement across all 4 positions (`GK`, `DEF`, `MID`, `STR`), on phone (`375px`) and desktop (`1280px+`).
- [x] All 12 verified 2026–27 leagues, domestic cups, European competitions, and all 6 international confederations work.
- [x] 20 simulated full careers (`tests/careerSimulation.test.ts`) complete with zero crashes/NaNs and realistic non-superstar spreads.
- [x] Choices visibly feed selection, fitness, training, morale, relationships, and story events (`tests/engine.test.ts`).
- [x] Autosave persists seamlessly in `localStorage`, plus JSON export/import.
