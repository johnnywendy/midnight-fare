# Midnight Fare

**An Odd Taxi–inspired 8-player real-time WarioWare-style micro-game party game for phones, tablets, and laptops.**

Play live: **https://midnight-fare.cloud.run**

Cruise through late-night Tokyo with up to 8 passengers in rapid-fire 5-second micro-games across **3 party modes** — complete with 4-letter room codes, scannable QR invites, animated Odd Taxi cab transit cutscenes, 16 modular micro-games (including 2 Boss Finales), live reaction stickers, and procedural lo-fi jazz-funk audio.

## Highlights
- **Up to 8 Players Simultaneously**: Create a room, share a 4-letter code / invite link / QR code, and jump straight in from any phone, tablet, or desktop browser—zero login required.
- **3 Party Modes**:
  - **VS — Fare Frenzy**: Compete for the biggest ¥ fare with speed tips, win streaks, Midnight Fever twists (*Golden Hour 2×*, *Turbo Shift*), and a 2× Boss Finale.
  - **CO-OP — Night Shift**: Share 4 Cab Hearts across live **shared-gauge** crew challenges (with teammate spark callouts), **crew-quota** stops, and *Pit Stop Heal* comeback events.
  - **SURVIVAL — Last Cab Standing**: Every passenger starts with 3 personal hearts; eliminated riders become **Backseat Ghosts** who cheer and heckle with live floating sticker reactions.
- **16 Hand-Crafted Micro-Games (14 Regular + 2 Boss Finales)**:
  1. *Brake Check* (`TAP`) · 2. *Ramen Rush* (`TAP` / Co-op Gauge) · 3. *Vending Jam* (`MASH` / Co-op Gauge) · 4. *Rain Wiper* (`SWIPE` / Co-op Gauge) · 5. *Shibuya Dodge* (`DRAG`) · 6. *Exact Fare* (`TAP`) · 7. *Midnight Karaoke* (`RHYTHM`) · 8. *Alley Calico* (`TAP`) · 9. *Last Yamanote* (`HOLD`) · 10. *Midnight Slurp* (`SWIPE` / Co-op Gauge) · 11. *Tip Rain* (`DRAG` / Co-op Gauge) · 12. *Neon Fixer* (`TAP`) · 13. *Flag The Cab* (`MASH` / Co-op Gauge) · 14. *Midnight Sushi* (`SWIPE`) · 15. *Midnight Escape* (`BOSS #1`) · 16. *Storm Dash* (`BOSS #2`).
- **Odd Taxi Neo-Noir Anime Art System**: Crisp cel-shaded SVG cast of 8 original anthropomorphic passengers with 4 live expressions each, animated cab windshield POV transit scenes, touch ripples, hitstop freeze-frames, control tutorial glyphs, and 3-star Practice Lab mastery medals.
- **Audio 2.0 + Mobile Haptics**: Procedural Web Audio lo-fi jazz-funk soundtrack with Gear 3+ midnight sax riff, WarioWare briefing/win/fail jingles, and mobile haptic feedback.
- **Built for Easy Expansion**: Add a new micro-game by dropping one module into `public/js/games/` and registering it in `registry.js` and `server/microgameCatalog.js`. See [docs/ADDING_MICROGAMES.md](docs/ADDING_MICROGAMES.md) and [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md).

## Running Locally

```bash
bun install   # or npm install
npm start     # starts on http://localhost:8080 (respects PORT env var)
```
