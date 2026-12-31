# Astra — VIGA Construction Study

A cinematic, scroll-operated construction website built for the Astra repository. VIGA is used here as a fictional design study, not a contractor listing. No customer enquiries are transmitted. The contact control downloads a local project brief.

## Explore

- A hoist lowers its hook, attaches to the orange steel **I** and swings it out of the wordmark.
- A freight tractor crosses a moving road above a four-part horizontally scrubbed service index. Scroll into the rear of the container as both doors open through 110°.
- Scrub six original matching-camera renders across simulated days 001–640. On the finished tower, hover, tap or keyboard-select any of the fifteen storeys. A native selector offers the same route without pointing.
- Each floor opens the study's four-stage sample fit-out (shell, first fix, finishes, furnished). The plate is representative rather than a unique architectural plan for every floor.
- Explore the articulated loader and export a project worksheet without a network submission. No soundtrack, video, analytics, remote font host or external runtime is required.
- Native page scrolling, deep links to floors, Back/Escape to close and reduced-motion controls are supported.

## Run and publish

Serve this repository root using any static web server. Example: `python -m http.server 48627`, then open `http://127.0.0.1:48627/`. No compilation or dependency installation is necessary. In GitHub **Settings → Pages**, choose **Deploy from a branch → main → /(root)**.

## Reproducibility and tests

The art is original geometry rendered offline in Blender; the introduction is native SVG/CSS. The road sequence uses a small original 3D mesh renderer: the camera orbits the same model, its wheels roll, and both hinged doors swing. An SVG/CSS fallback is included. `tools/render.py` reproduces the 11 WebP plates:

```sh
blender -b -t 7 -P tools/render.py -- assets
```

Use Python with Playwright and Chromium for the browser acceptance suite. Start the static server first. `ASTRA_URL` may instead point at a deployed site. Set `CHROMIUM` if using a system Chromium executable.

```sh
python -m pip install playwright
python -m playwright install chromium
python test/browser.py
```

Font subsets are self-hosted Barlow Condensed and DM Mono, with their SIL Open Font Licenses in `assets/`. The website is an independently implemented interpretation of the supplied visual reference, not original-source extraction.
