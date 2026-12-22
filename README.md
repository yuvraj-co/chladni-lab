# Chladni Lab

An interactive **acoustic cymatics workbench** and **Web Audio resonance synthesizer**. Vibrate a virtual anodized metal plate—square or circular—and watch up to 24,000 silica grains migrate onto the exact standing-wave nodal lines predicted by plate physics.

Zero runtime dependencies. Pure ES modules, HTML5 Canvas 2D, and Web Audio API.

## Features

- **Dual Plate Geometries**
  - **Square plate**: Classic Ritz/Chladni superposition  
    `Z(x, y) = a·cos(nπx)cos(mπy) − b·cos(mπx)cos(nπy)`
  - **Circular plate**: Cylindrical Bessel eigenmodes  
    `Z(r, θ) = Jₘ(αₘₖ · r) · cos(mθ + φ)`
- **Interactive Particle Physics**: Typed-array simulation with stochastic antinode bounce, gradient drift toward nodal lines, and click/drag bow impulses right on the plate.
- **Web Audio Synthesizer**: Live harmonic plate tone mapped to the active eigenfrequency (`Hz` + nearest musical note) with smooth pitch glides and pluck feedback.
- **16 Curated Presets**: From *Maltese Cross* and *Cathedral* to *Quatrefoil*, *Rosette*, and *Mandala*.
- **Controls & Utilities**: Grain materials (*Quartz, Brass, Copper, Mica*), nodal contour heatmap overlay, *Morph Sweep* auto-cycling, PNG snapshot export, and keyboard shortcuts (`Space` scatter, `A` audio, `M` sweep, `N` nodal map, `R` random mode).

## Run Locally

```bash
# Run physics unit tests
npm test

# Serve the app locally (or open index.html via any static server)
python3 -m http.server 4173
```

Then visit `http://localhost:4173`.

## Project Structure

```text
chladni-lab/
├── index.html            # Semantic app shell
├── styles.css            # Swiss-instrument dark anodized styling
├── src/
│   ├── physics.js        # Square wave, Bessel J_m, eigenfrequency & gradient math
│   ├── presets.js        # Curated harmonic presets & grain palettes
│   ├── audio.js          # Web Audio API harmonic synthesizer
│   ├── renderer.js       # High-DPI Canvas 2D plate & particle engine
│   └── app.js            # UI state, events, sweep & animation loop
├── tests/
│   └── physics.test.mjs  # Node built-in test runner suite
└── package.json
```
