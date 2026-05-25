# FEATURES

AetherMesh Premium Animated Gradient Mesh Studio comes packaged with state-of-the-art WebGL/Canvas rendering tools and fully in-browser transcoding pipelines.

## 🎨 1. Fluid Gradient Mesh Rendering System
- **Dynamic Blob Clustering**: Mathematical points cluster dynamically on a 2D canvas, creating rich, organic mesh patterns.
- **Micro-Adjustment Knobs**: Fine-grained sliders to control speed, noise seeds, blob blur values, and scale multipliers.
- **Custom Color Modifiers**: Color selection panel supporting standard hex models and on-the-fly additions of up to 10 points.
- **Modular Canvas Math Utilities**: Math calculations abstracted into highly efficient rendering helpers for sine wave coordinate transformation and frequency manipulation.
- **Directional Motion Alignment**: Constraints to lock movement axis along `horizontal`, `vertical`, `circular`, or `diagonal` paths.
- **Velocity Easing Configurations**: Acceleration profile modes (`sine`, `smooth`, `elastic`, `bounce`) coupled with strength controls to change the speed curves of mesh points.
- **Swelling Pulse / Breathe mechanics**: Rhythmic volumetric expansion toggles that breath-pulsate individual point radii on discrete speed rates.
- **Graceful Fade In & Fade Out Transitions**: Opacity canvas fade overlays on customizable hex colors that sync directly with loop recordings.

## 🌈 2. Preset & Custom Theme Library
- **Pre-Curated Aesthetic Themes**: Integrated multi-category high-fidelity theme cards (`Cosmic`, `Nature`, `Neon`, `Pastel`, `Fire`, `Ice`, `Dark`) featuring premium customized colors and coordinate mappings.
- **User-Defined Local Presets**: Complete state saving features. Users can save their customized speed, radius, colors, and intensity under a named preset backed by `localStorage` persistence.

## 💾 3. Multi-Format In-Browser Export Pipeline (ffmpeg.wasm)
- **Zero-Terminal Transcoding**: Directly outputs universally compatible high-bitrate `.mp4` (H.264 / AAC) files.
- **High-Fidelity Animated GIFs**: High-performance GIF rendering complete with 256-color palette building and Floyd-Steinberg dithering.
- **Split-Action Export Panel**: Dropdown toggles supporting seamless transitions between GIF and H.264 H.264 rendering.
- **Double-Stage Progress Tracking**: Displays real-time percentages for both canvas record streams and final WebAssembly compilation.
- **Lossless Frame Capturing**: Capture and render routines operate independently of browser animation frames to ensure exact timing and fluid frame delivery.

## 🎬 4. Premium In-App Video Previewer
- **Interactive Multimedia Interface**: Integrated a custom glassmorphic Video preview window to immediately verify files.
- **Full Player Mechanics**: Offers active time seeking sliders, exact frame tracking, repeat loop switches, interactive volume control, and direct download actions.

## 🛡️ 5. Security Headers Integration
- **COOP & COEP Server Configuration**: Embedded rules for local Vite servers.
- **Service Worker Interceptor (`coi-serviceworker.js`)**: Production-ready scripts ensuring Cross-Origin Isolation in any non-custom hosting environments (Vercel, Netlify, Github Pages, etc.).

## ⚡ 6. Dynamic Glassmorphism Interface
- **Advanced Dark Scheme**: Sleek custom slate-900 background layers with vibrant neon glowing borders.
- **Collapsible Control Panels**: Double panel drawers (both Theme Library left panel and Export Configuration right panel) that smoothly slide out of view to focus on canvas interaction.
- **Responsive Layout**: Adapts gracefully to all layout configurations (FHD, HD, Square aspect ratios).

## 🚀 7. Double-Click Setup & Startup (.bat)
- **setup.bat**: Automatically verifies the local Node.js environment and pulls/updates dependencies via npm.
- **start.bat**: Confirms installation integrity, spins up the local Vite dev server, and automatically opens the studio inside the browser window.

