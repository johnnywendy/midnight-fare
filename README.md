# Midnight Fare

**An Odd Taxi–inspired 8-player real-time micro-game party game for phones, tablets, and laptops.**

Cruise through late-night Tokyo with up to 8 passengers in rapid-fire 5-second micro-games across **VS Mode (Fare Frenzy)** and **CO-OP Mode (Night Shift)** — complete with room codes, QR invites, live animated portraits, procedural lo-fi jazz-funk audio, and an extensible micro-game architecture.

## Highlights
- **Up to 8 Players Simultaneously**: Create a room, share a 4-letter code / invite link / QR code, and jump straight in from any phone, tablet, or desktop browser.
- **VS Mode (*Fare Frenzy*)**: Compete for the biggest taxi fare across escalating speed gears with speed-clear tips, streaks, and a 2× Boss Finale.
- **CO-OP Mode (*Night Shift*)**: Share 4 Cab Hearts and work together on live shared-gauge and crew-quota challenges to survive Tokyo until dawn.
- **10 Hand-Crafted Micro-Games (including Boss Finale)**: Touch-first controls (tap, mash, swipe, drag, hold, rhythm) that work seamlessly with mouse and keyboard too.
- **Odd Taxi Neo-Noir Anime Art System**: Crisp cel-shaded SVG cast of 8 original anthropomorphic passengers with live facial expressions, parallax night Tokyo backdrops, halftone comic stamps, and speedline cut-ins.
- **Built for Easy Expansion**: Add a new micro-game by dropping one module into `public/js/games/` and registering it in `registry.js` and `server/microgameCatalog.js`. See [docs/ADDING_MICROGAMES.md](docs/ADDING_MICROGAMES.md) and [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md).

## Running Locally

```bash
bun install   # or npm install
npm start     # starts on http://localhost:8080 (respects PORT env var)
```

## Architecture
- `server.js` — Express static server + WebSocket server (`ws`) on `PORT` (default `8080`)
- `server/` — Room management, deterministic round engine, co-op/VS scoring, optional AI passenger bots, and micro-game catalog
- `public/css/` — Odd Taxi design tokens, responsive viewport-locked layouts, cel-shaded components, and keyframe animations
- `public/js/art/` — Color palette, 8 expressive SVG characters, Canvas cel-shading toolkit, and particle/stamp FX
- `public/js/audio/` — Zero-asset Web Audio lo-fi jazz-funk soundtrack & SFX synthesizer
- `public/js/games/` — 10 modular micro-games + shared base utilities + plug-and-play registry
- `public/js/ui/` — Title screen, Lobby (with QR code & avatar picker), Cast & Art Guide, Practice Lab, Transit Cutscenes, HUD, and Final Podium
