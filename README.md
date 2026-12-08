# War Tank: Factory Siege

A mobile-friendly top-down tank battle game where you destroy enemy factories, survive counterattacks, and push through increasingly harder stages.

**Play in browser (GitHub Pages):** https://tronshark.github.io/War-tank/  
**Download Android APK:** https://github.com/Tronshark/War-tank/releases/latest

## Gameplay

- Start as a tank commander and clear each stage by destroying enemy factories.
- Enemy factories produce tanks (including tougher variants/bosses on later stages).
- Collect power-ups, use your special ability, and complete stage objectives to earn up to **3 stars**.

## Features

- **Top-down tank combat** with smooth movement, shooting, and explosions
- **Multiple tank models** (including T-49 Land Battleship and P-1000) with upgrades
- **Enemy variety** (normal, sniper, rammer, boss)
- **Stage objectives + 3-star rating**
  - 1★ stage clear
  - 2★ objective complete
  - 3★ objective complete with low damage taken
- **Power-ups**: health, coins, shield, rapid fire, speed boost, EMP, spread/explosive/pierce weapon pickups
- **Special ability button** (tank-specific skill with cooldown)
- **Terrain & hazards**: lake/water, mud (slow), explosive barrels, destructible cover (walls/sandbags)
- **Minimap + tactical HUD** (objective progress, boss warning/HP bar)
- **Garage upgrades** and tank skin selection
- **Settings**: volume, haptics, aim assist, low-HP warning, music, minimap, control layout presets/calibration
- **Cloud sync support** (Firebase) when signed in

## Controls

### Mobile / Touch
- **Left side:** move (joystick)
- **Right side:** fire
- **Skill button:** activate tank special ability

### Desktop
- **WASD / Arrow keys:** move
- **Mouse:** aim/fire (and on-screen controls support)

## Play Online (Web)

The web version is deployed from this repo via GitHub Pages:

- https://tronshark.github.io/War-tank/

## Run Locally

### Prerequisites
- Node.js 20+

### Setup
```bash
npm install
npm run dev
```

### Build
```bash
npm run build
```

## Android (Capacitor)

This repo includes an Android project (`android/`).

Typical flow:
```bash
npm install
npm run build
npx cap sync android
```

Then build/run from Android Studio, or use Gradle.

## Tech Stack

- React + TypeScript + Vite
- Motion (animations)
- Capacitor (Android)
- Firebase (auth/cloud sync)

## Notes

- This project is actively iterated; gameplay balance and visuals may change.
- If GitHub Pages is enabled for the first time, the site may take a minute to appear after deployment.
