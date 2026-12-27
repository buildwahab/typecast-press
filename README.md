# TYPECAST
## The living letterpress

Run `node assemble.mjs` to join the numbered movie parts into `public/demo.mp4`. The command checks the SHA-256 hash of the complete 31-second recording.

A miniature print shop for a short message. The first pull lays down the mountains and type. The second adds the rising sun on the same sheet.

### Make your first print

1. Download **TYPECAST.html** and open the file in a current browser with JavaScript and WebGL 2. A file preview can show the source or a blank screen. Open the saved file as a webpage. Everything needed for play is in that one file.
2. Click **Message** and type `PRESS ON.` Tap **Undo** once to remove the period. The rack now holds seven pieces of metal type, called *sorts*. The space is a gap.
3. Leave **Anton**, **Alpine**, **Carbon + Vermilion**, **Cotton**, **Pressure 67** and **Second pass** on their initial settings. Choose **Follow** for the moving camera.
4. Select **Run press**. Watch the P travel to the right edge of the bed. The rest of the line runs backwards. The lid presses the paper against the raised letters, reversing the line again.
5. Once the sheet lifts, tap **Inspect proof** or the sheet itself. Tap the paper to magnify it and move over the impression. **Save print** downloads a 3,600 × 2,400 PNG with a 600 dpi size tag. At 100% print scale it is 6 × 4 inches, or 152.4 × 101.6 mm.

There is no server, sign-in, camera or microphone. Sound starts after an interaction. A fresh page starts with a fresh job. Save a print before closing the tab or changing an order.

### Try the machine by hand

| What to try | How to do it |
| --- | --- |
| Set one letter | While setting type, tap the overhead pickup head. Each tap starts the next transfer. |
| Fix a mistake | Tap an active metal sort in the rack or bed to select its character in the message. Replace it, or use Undo and Redo. The history holds up to 100 edits to the job ticket. |
| Ink the type | Choose **Step** to finish typesetting. Drag the lower roller down its rails and back up. A prompt follows the active part. |
| Pull the press | When the roller is home, turn the large red flywheel clockwise through a full circle. Try **Drive train** for a closer view. |
| Register a color | Before a run, open **Register**. Drag the artwork or use the horizontal and vertical sliders, then **Apply**. Positive values move the second impression right and down. Each axis allows ±2.5 mm in 0.1 mm steps. |
| See an earlier moment | Drag the timeline in either direction. On wider screens you can also select a printed stage name. **Step** finishes the current stage. **Resume** continues the cycle. |
| Study a part | Open **Mechanism** using the cube icon. Choose one of four parts to highlight its edges, read its live values and see an excerpt from the source. **Save mechanism PNG** captures the current 3D view without the controls. |
| Change the view | Drag on the background to orbit. Pinch or scroll to zoom. Double-click to reset the orbit. The camera menu has **Follow**, **Whole press**, **Type bed** and **Drive train**. |
| Use a phone | Swipe the job ticket or tap **Inks** to reach the lower controls. **Type** takes you back up. The press stays above the ticket in portrait orientation. |

The speed control cycles through 1×, 1.5×, 2× and 0.5×. The round **?** button opens operating notes and a render-quality selector. Try **Light** if motion is slow or **Fine** for close stills. This setting leaves the exported print resolution unchanged. A reduced-motion preference starts with **Whole press**.

### Compose another job

- The case holds 48 printable characters. Use A–Z, 0–9, spaces and `& ! ? . , ' - + : / ♥ ★`. Type up to two lines of 14 characters each, including spaces. Lowercase becomes uppercase, common accents are removed and unsupported characters are filtered out. Blank lines and outer spaces do not place sorts.
- Choose **Anton** for condensed capitals, **Bodoni** for contrasting strokes, or **Bevan** for a heavy slab serif. The minus and plus buttons change spacing. Each line is fitted separately.
- **Alpine** pairs a mountain engraving with a sun. **Deco** puts the second ink on the corner fans and ornaments. **Type only** strikes the same sorts a second time with an intentional offset. Its zero register setting keeps that designed shadow. Turn off **Second pass** for a single impression.
- Pick among Carbon, Vermilion, Prussian blue, Pine, Aubergine and Ochre. Selecting the other row’s color swaps the two inks. Try Cotton, Porcelain or Kraft stock. Lower pressure lets more paper show through the ink. Higher pressure strengthens the edge relief.
- For a different example, type `INK` on the first line and `& IRON` on the second. Choose **Bevan**, **Deco**, **Prussian blue**, **Porcelain** and **Pressure 68**. Switch off **Second pass**.

**Preview** shows the layout. A finished proof includes contact, paper texture, ink variation and pressure. Editing the ticket reloads the press. The small reset arrow returns to the start of the same job.

### Keyboard

| Keys | Action |
| --- | --- |
| Ctrl / Command + Enter | Run, pause or replay, including while editing text |
| Ctrl / Command + Z | Undo |
| Ctrl / Command + Shift + Z or Ctrl / Command + Y | Redo |
| Space | Play or pause when focus is away from a control |
| N | Advance one stage |
| Left / right arrow | Move the playhead by 0.17 seconds when focus is away from a field |
| B | Toggle the mechanism view |
| H | Hide or restore the controls |
| R | Reset the orbit and zoom |
| M | Mute or re-enable the mechanical sounds |
| ? | Open the guide |
| Escape | Close a dialog, leave an inspection view, leave the message field or pause |

### How the impression is made

**Type.** Normalized font outlines produce extruded metal letters. Each sort has one mesh, a well in the rack and a mirrored destination in the chase, the frame that holds the type. The magnetic carrier moves that mesh through space. Repeated letters have separate bodies. The order-specific wells are generated when you edit the ticket.

**Drive.** The crank pin follows the flywheel. Two intersecting circles solve the position of the rocker pin while keeping the connecting rod at a fixed length. This drives the hinged platen. Each roller turns by its travel divided by its radius. During registration the cradle rotates the second roller into place and the sheet moves relative to the bed.

**Contact.** At a pull the app transforms each raised letter’s cap triangles from the scene into the sheet’s local coordinates. It rejects faces outside the contact plane or beyond the ink front. The paper receives these polygons and the registered decorative reliefs. The exporter rasterizes the recorded contacts again at full print resolution. A timeline jump across a pull evaluates the contact pose first. Changing the camera has no effect on the result.

**Paper.** A fixed field of simulated fibers and pores gives both passes the same absorbency pattern. Edge gradients model the light and dark rims of a pressure impression. The inks multiply into the stock. The seeded texture makes repeats consistent in the same browser. Other graphics and font implementations may vary slightly at antialiased edges.

**Limits.** This is an imaginary tabletop press. The guided carrier, return, plate changes, sheet flex and ejection are authored motions. The linkage uses geometry and the machine has no general collision solver. The two decorative dies use drawn relief masks on planar faces. Paper compression, pressure values and ink behavior are visual approximations. The PNG is an RGB image with simulated stock color, without physical embossing or a calibrated CMYK profile. Browser file handling and WebGL support vary. Tests used Chromium on Linux with software graphics and touch emulation. A physical phone and other browser engines were outside that test.

### Source and rebuild

The verified offline app lives at `public/index.html`. Save that file locally to play offline. To rebuild it from the project root, use a current Node.js installation and npm. The reference build used Node 24.24.0 and npm 11.21.3. A network connection is needed to obtain uncached development packages.

```sh
npm ci
npm run typecheck
npm run build
```

Open `build/TYPECAST.html` directly. For a browser that restricts local pages, you can serve just the build directory on your own loopback interface.

```sh
python3 -m http.server --bind 127.0.0.1 --directory build 8000
```

Open `http://127.0.0.1:8000/TYPECAST.html` on the same computer. Stop the server with Ctrl + C.

| Source | Purpose |
| --- | --- |
| `src/type.ts`, `src/outlines.json`, `src/case.ts` | Typesetting, letter solids, rack and carrier |
| `src/forge.ts`, `src/press.ts`, `src/foundry.ts`, `src/bench.ts` | Castings, turned parts, moving hardware and workbench |
| `src/kinematics.ts`, `src/cycle.ts`, `src/studio.ts` | Four-bar solution, timing, contact events and camera |
| `src/form.ts`, `src/contact.ts`, `src/art.ts`, `src/print.ts` | Dies, sheet placement, transfer and high-resolution export |
| `src/surface.ts`, `src/foley.ts` | Materials, lighting, depth, surface wear and sound synthesis |
| `src/drafting.ts`, `src/gestures.ts`, `src/ticket.ts`, `src/main.ts` | Inspection, manual operation, job history and playback |
| `src/index.html`, `src/style.css`, `tools/build.mjs` | Controls, responsive layout and self-contained bundling |

The outlines are included. To regenerate them, run `python3 tools/outlines.py` after installing the npm packages and Python fontTools. The reference extraction used fontTools 4.61.1. The script reads the Latin WOFF files, normalizes coordinates to cap height and adds the original heart and star.

### Verification and recording

`npm test` checks the types, rebuilds the app and exercises the file directly from disk. For just the desktop and phone acceptance run, use `npm run test:browser`. The browser helper uses a packaged Linux Chromium binary, or the path supplied in `TYPECAST_CHROME`. The tests use local software WebGL and should be run against this trusted project only. See `TEST-RESULTS.md` for the reference run.

- `node tests/offline.mjs` verifies the licenses and font bytes embedded in the standalone HTML.
- `node tests/mechanics.mjs` samples the crank, rod lengths, line placement, timeline and generated sound.
- `node tests/contact.mjs` compares transferred alpha masks to design outlines at 1,152 pixels wide, including every character in all three faces and the one- and two-ink layouts.
- `node tests/printing.mjs` checks pressure, measures registration at the sheet and in the ink raster, and compares proof pixels after Undo.
- `node tests/touch.mjs` uses emulated finger events for a single pickup, roller stroke, wheel turn, pinch and orbit. It also measures the layout at twelve viewport sizes.
- `node tests/gestures.mjs` selects and edits a metal sort, drags the roller and turns the wheel with browser pointer events.
- `node tests/acceptance.mjs` tests the ordinary entry point at desktop and phone sizes, including the PNG downloads, undo and repeatability. HTTP requests and browser errors fail the check.
- `node tools/screens.mjs` writes browser screenshots to `qa/stills/`.
- `node tools/record.mjs` records a continuous 31-second take. Use an empty `MOVIE_DIR` and an unused `MP4` path for another run. A full take needs FFmpeg with H.264 and AAC encoders, and can be slow on software graphics. The default capture uses Fine quality. Set `QUALITY=normal` for Native rendering. Run `node tools/verify-capture.mjs` with the same paths for the FFprobe and FFmpeg checks.

The movie uses real keyboard and pointer events in the offline app. Playwright advances the browser clock in 1/24-second steps so slow software rendering can finish every frame. A diagnostic URL fragment exposes the scene for readback. Chrome captures the visible page at each timestamp. The audio track uses the app’s own Web Audio buffers, placed at the corresponding action times and raised by 3 dB. Capture speed is independent of interactive frame rate. The take contains no substituted scene, composited titles or music.

### Credits and provenance

The workshop geometry, woodcut artwork, ornaments, interface, materials, simulated paper, sound effects and camera choreography were created for TYPECAST. There are no downloaded models, photographs, recordings or sound samples.

- Three.js 0.180.0 is distributed under MIT. Copyright © 2010–2025 three.js authors.
- Anton 400, Bodoni Moda 900, Bevan 400, IBM Plex Mono 500 and DM Sans 500 / 700 come from the pinned Fontsource packages under SIL Open Font License 1.1. The derived outline data retains the same font licensing. The fonts retain their original author notices. IBM Plex Mono carries Copyright 2017 IBM Corp. All rights reserved.
- `NOTICES.txt` and the HTML’s embedded notices template contain the license texts. The package lock records the build and test dependency versions. Only the bundled application, Three.js code and embedded font data are needed to play.
