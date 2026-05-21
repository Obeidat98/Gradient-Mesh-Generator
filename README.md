# 🌌 AetherMesh // Premium Animated Gradient Studio

[![License: MIT](https://img.shields.io/badge/License-MIT-purple.svg)](https://opensource.org/licenses/MIT)
[![Build Status](https://img.shields.io/badge/Build-Passing-emerald.svg)]()
[![Platform: Web](https://img.shields.io/badge/Platform-Web-blue.svg)]()
[![Transcoder: ffmpeg.wasm](https://img.shields.io/badge/Transcoder-ffmpeg.wasm-pink.svg)]()

> A beautiful, high-fidelity animated gradient mesh generator built in **React, TypeScript, Vite, and Tailwind CSS (v4)**. Generate organic, fluid mesh patterns and compile them directly into universally compatible **H.264 .mp4** videos **100% in-browser**—no terminal transcoding steps, external servers, or software installations required.

---

## ✨ Features

*   **🎨 Fluid Mesh Rendering Engine**: Generates smooth, canvas-based animated cluster spheres with parameters for speed, point blur, color intensity, and noise seeds.
*   **💾 In-Browser H.264 MP4 Compiler**: Merges frames using `ffmpeg.wasm` directly within WebAssembly. Download highly compatible video outputs directly from your browser.
*   **🛠️ Creative Control Suite**:
    *   Dynamic point system (add up to 10 nodes, pick precise hex colors).
    *   Curated designer palette presets (Aurora, Sunset, Ocean, Neon, Pastel, Dusk).
    *   Export timeline options (HD, Full HD, Square aspect ratios) with adjustable duration sliders.
*   **⚡ Premium Glassmorphic Layout**: Dark theme interface designed with backdrop blurs, glowing ambient elements, responsive layouts, and clean micro-animations.
*   **🚀 Double-Click Batch Launchers**: Automated setup and server boot scripts for Windows users.

---

## ⚙️ How It Works (Under the Hood)

To enable client-side video compilation, AetherMesh orchestrates a high-performance WebAssembly processing pipeline:

```
[ Canvas Animation ] ──> [ WebM Bitrate Stream ] ──> [ ffmpeg.wasm VFS ] ──> [ H.264 MP4 Container ] ──> [ Browser Download ]
```

1.  **Bitrate Frame Recording**: Canvas frames are recorded frame-by-frame (synchronized to the exact target framerate) into a lossless high-bitrate WebM stream inside browser memory.
2.  **WebAssembly File System**: The stream is passed to the virtual file system of `@ffmpeg/ffmpeg`.
3.  **Local Transcoding**: The transcoder compiles the video buffer into an H.264 MP4 container:
    ```bash
    ffmpeg -i input.webm -c:v libx264 -pix_fmt yuv420p -b:v 12M output.mp4
    ```
4.  **Zero-Configuration Security context**: Running `ffmpeg.wasm` mandates strict Cross-Origin isolation for `SharedArrayBuffer` support. AetherMesh is pre-configured with local server headers and bundles a **COI Service Worker (`coi-serviceworker.js`)** to auto-inject those headers seamlessly in arbitrary cloud hosting providers.

---

## 🚀 Quick Start

### For Windows Users (One-Click Launch)
We have packaged automated scripts so you don't have to fiddle with terminals:
1.  **First Time / Updates**: Double-click [setup.bat](setup.bat) to verify Node.js and pull all required dependencies.
2.  **Launch Studio**: Double-click [start.bat](start.bat) to spin up the server and open AetherMesh automatically in your default browser.

### Manual Launch (Cross-Platform)
1.  Install dependencies:
    ```bash
    npm install
    ```
2.  Start the development server:
    ```bash
    npm run dev -- --open
    ```
3.  Compile static production bundle:
    ```bash
    npm run build
    npm run preview
    ```

---

## 🤝 Community & Support

AetherMesh is an open-source tool developed as part of our commitment to release high-quality, high-fidelity developer resources for the creative community. We have many more projects, libraries, and utilities planned!

If you have feedback, feature requests, or would like to integrate AetherMesh into your own production workflow, please get in touch:

*   **📧 Corporate Email**: [contact@arris-it.com](mailto:contact@arris-it.com)
*   **🌐 Project Root**: Developed by ARRIS IT Solutions.

---

## 📄 License
This project is licensed under the **MIT License**. Check out [LICENSE](LICENSE) (or the repository details) for permissions.
