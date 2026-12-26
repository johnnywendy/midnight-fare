# Midnight Fare

**An Odd Taxi–inspired 8-player real-time WarioWare-style micro-game party game for phones, tablets, and laptops.**

Play live: **https://midnight-fare.cloud.run**

Cruise through late-night Tokyo with up to 8 passengers in rapid-fire 5-second micro-games across **4 party modes** and **4 party mutators** — complete with 4-letter room codes, scannable QR invites, 1-tap `Fill 8` bots, animated Odd Taxi cab windshield POV cutscenes with live GPS & fare odometer, **20 modular micro-games** (including 2 Boss Finales), live reaction stickers, Top-3 Podium ceremony with shareable group-chat scorecards, and procedural lo-fi jazz-funk audio + Tokyo foley.

## Highlights
- **Up to 8 Players Simultaneously**: Share a 4-letter code, invite link (`/?room=XXXX`), or scannable lobby QR code—zero login required on phones, tablets, or laptops.
- **4 Party Modes + 4 Party Mutators**:
  - **VS — Fare Frenzy**: Earn ¥ fare, speed tips, win streaks, Perfect Cab `+¥150` bonuses, and a 2× Boss Finale.
  - **CO-OP — Night Shift**: Share 4 Cab Hearts across live **shared-gauge** crew challenges (with teammate spark callouts), **crew-quota** stops, and *Pit Stop Heal* comeback events.
  - **SURVIVAL — Last Cab Standing**: Every passenger starts with 3 personal hearts; eliminated riders become **Backseat Ghosts** who cheer and heckle with live floating sticker reactions.
  - **ENDLESS RUSH**: Infinite escalating gears (`GEAR 1` → `OVERDRIVE` → `HYPERDRIVE` → `LIGHTSPEED`) with a Boss Stage every 6 stops.
  - **Party Mutators**: *Classic*, *Fever Night* (wild twist every stop), *Turbo Chaos* (starts at Gear 2), and *Boss Rush*.
- **20 Hand-Crafted Micro-Games (18 Regular + 2 Boss Finales)**:
  1. *Brake Check* (`TAP`) · 2. *Ramen Rush* (`TAP` / Co-op) · 3. *Vending Jam* (`MASH` / Co-op) · 4. *Rain Wiper* (`SWIPE` / Co-op) · 5. *Shibuya Dodge* (`DRAG`) · 6. *Exact Fare* (`TAP`) · 7. *Midnight Karaoke* (`RHYTHM`) · 8. *Alley Calico* (`TAP`) · 9. *Last Yamanote* (`HOLD`) · 10. *Midnight Slurp* (`SWIPE` / Co-op) · 11. *Tip Rain* (`DRAG` / Co-op) · 12. *Neon Fixer* (`TAP`) · 13. *Flag The Cab* (`MASH` / Co-op) · 14. *Midnight Sushi* (`SWIPE`) · 15. *Snap The Scoop* (`TAP`) · 16. *Rush Hour Gate* (`DRAG`) · 17. *Gacha Crank* (`SWIPE` / Co-op) · 18. *Taiyaki Flip* (`TAP` / Co-op) · 19. *Midnight Escape* (`BOSS #1`) · 20. *Storm Dash* (`BOSS #2`).
- **Odd Taxi Neo-Noir Anime Art System**: Wet-asphalt neon reflections, distant Tokyo Tower & elevated expressway arches, vertical Japanese signs, 8 original anthropomorphic passengers with **5 live expressions** (`idle`, `happy`, `hyped`, `shocked`, `cool`), diagonal manga-wipe briefings, tactile touch ripples & drag trails, arcade hitstop, and 3-star Practice Lab mastery medals with filter tabs.
- **Audio 3.0 + Mobile Haptics**: Procedural Web Audio city-pop jazz-funk groove with Gear 3+ midnight sax lead, WarioWare jingles, authentic Tokyo foley (Suica IC beep, Yamanote station chime, camera shutter, gacha ratchet, grill sizzle, brake screech), and phone vibration haptics.
- **Built for Easy Expansion**: Drop a single game module in `public/js/games/` and register it in `registry.js` and `server/microgameCatalog.js`. See [docs/ADDING_MICROGAMES.md](docs/ADDING_MICROGAMES.md) and [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md).

## Running Locally

```bash
bun install   # or npm install
npm start     # starts on http://localhost:8080 (respects PORT env var)
```
