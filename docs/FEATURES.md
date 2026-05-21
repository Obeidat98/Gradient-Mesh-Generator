# FEATURES

AetherMesh Premium Animated Gradient Mesh Studio comes packaged with state-of-the-art WebGL/Canvas rendering tools and fully in-browser transcoding pipelines.

## 🎨 1. Fluid Gradient Mesh Rendering System
- **Dynamic Blob Clustering**: Mathematical points cluster dynamically on a 2D canvas, creating rich, organic organic mesh patterns.
- **Micro-Adjustment Knobs**: Fine-grained sliders to control speed, noise seeds, blob blur values, and scale multipliers.
- **Custom Color Modifiers**: Color selection panel supporting standard hex models and on-the-fly additions of up to 10 points.

## 💾 2. In-Browser Native Export (ffmpeg.wasm)
- **Zero-Terminal Transcoding**: Directly outputs universally compatible high-bitrate `.mp4` (H.264 / AAC) files.
- **Double-Stage Progress Tracking**: Displays real-time percentages for both canvas record streams and final ffmpeg.wasm file encoding.
- **Lossless Frame Capturing**: Capture and render routines operate independently of browser animation frames to ensure exact timing and fluid frame delivery.

## 🛡️ 3. Security Headers Integration
- **COOP & COEP Server Configuration**: Embedded rules for local Vite servers.
- **Service Worker Interceptor (`coi-serviceworker.js`)**: Production-ready scripts ensuring Cross-Origin Isolation in any non-custom hosting environments (Vercel, Netlify, Github Pages, etc.).

## ⚡ 4. Interface Aesthetics
- **Advanced Dark Scheme**: Sleek custom slate-900 background layers with vibrant neon glowing borders.
- **Responsive Layout**: Adapts gracefully to all layout configurations (FHD, HD, Square aspect ratios).

## 🚀 5. Double-Click Setup & Startup (.bat)
- **setup.bat**: Automatically verifies the local Node.js environment and pulls/updates dependencies via npm.
- **start.bat**: Confirms installation integrity, spins up the local Vite dev server, and automatically opens the studio inside the browser window.

