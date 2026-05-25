# CHANGELOG

All notable changes to the Gradient Mesh Studio project will be documented in this file.

## [V.01.04.00.00] - 2026-05-26

### Added
- **Directional Motion Lock**: Implemented physical layout constraint modes (`free`, `horizontal`, `vertical`, `circular`, `diagonal`) to lock blob vectors along clean geometry paths.
- **Custom Easing Curves**: Added mathematical easing calculations (`sine`, `smooth`, `elastic`, `bounce`) with strength sliders to fine-tune non-linear animation velocity.
- **Pulse & Breathe Mechanics**: Developed a swelling animation module to rhythmic-breathe blobs over configurable sizes and rate intervals (`Slow`, `Medium`, `Fast`).
- **Lossless Fade In & Fade Out transitions**: Integrated customizable color-based canvas opacity fade-ins/outs that gracefully complete alongside the recording window.
- **Harmonized Frequency Variance**: Snapped frequencies to distinct harmonic multipliers based on total duration & speed, allowing asynchronous blob behaviors while maintaining perfectly seamless loops.

### Changed
- Re-architected rendering engine interpolation loops in `canvas.ts` to support multi-faceted motion properties.

## [V.01.03.00.00] - 2026-05-25

### Added
- **Theme Library System**: Created a high-fidelity interactive presets drawer supporting categorized categories (`Cosmic`, `Nature`, `Neon`, `Pastel`, `Fire`, `Ice`, `Dark`, `Custom`).
- **Custom LocalStorage Themes**: Developed standard hooks `useCustomThemes.ts` allowing users to save, modify, and delete personalized gradient mesh configurations locally.
- **In-App Video Previewer**: Designed `VideoPlayer.tsx`, a premium glassmorphic multimedia player with precise play/pause state synchronization, seeking timeline, volume cues, and loop configurations.
- **Animated GIF Export support**: Extended rendering pipelines to support compiling 256-color palette-dithered high-quality animated GIFs natively alongside existing H.264 MP4 files.
- **Collapsible Export Rail**: Optimized desktop screen real estate with dynamic right-panel toggling, introducing smooth spring-like transition rails and minimalistic fallback preview specs.
- **Advanced Canvas Math Module**: Extracted core rendering and math utilities to `src/utils/canvas.ts` to manage high-efficiency point wave phase alignment.

### Changed
- Refactored `App.tsx` controls and split-action export layouts to elegantly toggle between MP4/GIF export workflows.

## [V.01.02.00.00] - 2026-05-22

### Added
- Created brand-new React + Vite + TypeScript application scaffolding to wrap the legacy script.
- Integrated Tailwind CSS for elite glassmorphic UI controls and dark ambient backdrop blurs.
- Added `@ffmpeg/ffmpeg` and `@ffmpeg/util` pipeline for native in-browser `.mp4` transcoding.
- Implemented dual progress bars reflecting frame capturing and WebAssembly transcoding completion.
- Packaged `coi-serviceworker.js` to enable SharedArrayBuffer headers fallback in cloud deployment.
- Integrated premium typography system with Inter and JetBrains Mono fonts.
- Created `setup.bat` and `start.bat` scripts for double-click dependency installation and development server launching.

### Changed
- Migrated legacy `gradient-generator.jsx` to strongly typed `App.tsx` containing modular rendering layers.
- Modified default dev server rules to append COOP and COEP headers natively.

### Removed
- Deprecated single-threaded legacy script `gradient-generator.jsx` in favor of TypeScript architecture.
