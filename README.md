# Astra · VIGA Construction Group

A static, scroll-driven recreation of the supplied VIGA construction website recording. It runs without a build step, package manager, external font host or video player.

## Explore

- Scroll to lower the cargo from the VIGA wordmark onto the truck. The hinged doors open as the camera turns from the cab to the rear.
- **About** and **Services** jump into the horizontal company and capabilities sequence. Open a trade for details or to preselect it in a project brief.
- **Work** follows construction from day 001 to 640. Use the slider or select a milestone. At handover the fifteen floors can be selected by pointer or keyboard. A level selector provides an alternative at any stage.
- Continue scrolling through the balcony to the 14-day interior fit-out. Floor links such as `#level-07` open a representative four-stage fit-out. All floors share the same illustrated apartment. Back and Escape close the view.
- **Fleet** reveals the loader, tractor details and selectable equipment callouts. Continue through the track record and the concrete and steel drawings to **Contact**.
- People who prefer reduced motion see the sections in normal document order with manual construction controls.

## Content and media

The interface, SVG crane and interactive CSS 3D assembly are implemented in HTML, CSS and JavaScript. The locally stored tower, hook and equipment images are reconstructed artwork. The build, fly-through and room animations use perspective-corrected architectural imagery from the supplied recording with interface overlays removed. Each WebP sheet in `assets/reel/` contains a 3 by 3 grid of frames. The scroll controller draws a single frame at a time and preloads nearby sheets. There is no music or audio track.

This is a design study. Small copy, metrics, locations, dates and technical specifications that could not be read in the reference are illustrative. Verify these and the rights to use the artwork before presenting it as a real contractor's site. **Get a quote** and **Start a project** prepare a local text download. The page does not send enquiries, retain submissions or call a customer database.

The older Blender generator in `tools/render.py` and its original plates are preserved for reference. They are separate from the new frame sheets. Barlow Condensed and DM Mono are self-hosted under the SIL Open Font License. See `assets/OFL-Barlow.txt` and `assets/OFL-DMMono.txt`.

## Run

Serve the repository root with any static host. For local development run `python -m http.server 48627` and open http://127.0.0.1:48627/ . All asset paths are relative, so subdirectory hosting works.

## Browser checks

With the server running, install Playwright in a Python environment and run the browser suite.

```sh
python -m pip install playwright
python -m playwright install chromium
python test/browser.py
```

Set `ASTRA_URL` to test another served copy, or `CHROMIUM` to use a system browser executable. The browser suite runs `test/acceptance.js` across desktop, portrait, landscape and reduced-motion layouts. It also checks native clicks and keyboard actions, the project worksheet, direct floor links and missing resources.
