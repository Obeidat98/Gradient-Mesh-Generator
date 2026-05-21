# CHANGELOG

All notable changes to the Gradient Mesh Studio project will be documented in this file.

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
