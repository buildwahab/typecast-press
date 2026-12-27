# TYPECAST verification

The reference browser was Chromium 141.0.7390.0 on Linux with SwiftShader. The phone uses Chromium touch and viewport emulation. All measurements here describe that environment.

## Entry point and rebuild

- The standalone file weighs 872,176 bytes. The browser opened it directly from disk.
- An independent copy regenerated the outlines and passed TypeScript checking. A second fresh directory installed the pinned npm dependencies from a local cache and rebuilt the project. The HTML, outline data and license texts matched the release bytes.
- All six embedded WOFF2 resources matched their Fontsource files. The three type cases include 144 normalized outlines in total. No external HTTP request or browser error was observed in acceptance testing.
- The reference HTML SHA-256 is `d41b1793be6f894e9d9285563f0dca9face7085e01a904f589235d5678a23d90`.

## Mechanical and print checks

| Check | Result |
| --- | --- |
| Four-bar linkage | 8,193 crank positions, maximum rod or radius deviation 2.66e-15 scene units |
| Type fitting | 58,320 placements across 5,184 jobs, including 14-character rows and all faces |
| Timing | 10,459 poses and 728 boundary checks for one- and two-color jobs |
| Contact masks | 12 tests, largest normalized alpha difference 0.668% from the vector design at 1,152 pixels wide |
| Registration | Requested +2.5 / −2.5 mm. The geometry moved by the requested amount. The 3,600-pixel mask’s ink centroid moved +2.4980 / -2.4901 mm. The first mask stayed byte-identical. |
| Pressure | Pressure 10 and 100 gave different paper pixels with the same two face masks. Undo after shifting the second ink restored the earlier proof pixels. |
| Desktop | 1,280 × 800 viewport. PRESS ON, two impressions, matched first and repeat 3,600 × 2,400 PNG files. Mechanism export measured 2,680 × 2,247. |
| Touch | 390 × 844 viewport. INK / & IRON, one Prussian blue impression, 3,600 × 2,400 PNG. A separate emulated touch run exercised a single pickup, roller travel, flywheel turn, pinch, orbit and layout at 12 sizes. |
| Print size | PNG pHYs stores 23,622 pixels per meter along each axis, which rounds to 600 dpi. |

Mask error is the sum of the absolute alpha differences divided by total reference alpha. The reference uses curves while the printed letter faces use triangles. These comparisons measure rendered pixels.

## One continuous take

The browser capture contains 744 decoded frames at 24 fps, 1360 × 850, lasting 31 seconds. It starts in the workshop, switches the live mechanism display on and off, enters PRESS ON with a trailing period and removes the period through Undo.

At 6.25 seconds the operator starts the press. The recording covers all seven pickup indices and the block count climbs from zero to seven. The first contact is visible in the scene state at 17.292 seconds with 815 metal cap triangles and one decorative die. The second contact at 24.833 seconds has one decorative die. Both contacts belong to the same sheet. The downloaded PNG matches the desktop repeat exactly.

The browser clock advances in fixed steps. Chromium renders the full page at each step. This method measures the timeline independently of live GPU performance. The recording script extracts the app's own mechanical audio buffers, timestamps them and adds 3 dB during encoding. The decoded track peaks at -2.4 dBFS. FFmpeg decoded the whole take without an error.

Each of the 526 moving clock advances resulted in a new browser draw. Consecutive frames during motion had distinct image hashes. For a separate encoding check, both the MP4 and the browser captures were decoded at 136 × 85. Mean absolute error across all 744 matching frames was 0.472 on an 8-bit RGB scale. The decoded audio and the browser PCM had a normalized correlation of 0.9973 at zero delay.

To repeat the media comparison, run `node tools/check-media.mjs` after the two recording commands in the README. The same `MOVIE_DIR` and `MP4` variables select the take. You can re-encode the original captured frames with `node tools/encode.mjs` and a fresh output path.

- Print SHA-256 `a35568029040b171c2348ad018a2854526ccd553a758cec69e4cf8a9e7892a5b`
- MP4 SHA-256 `d930c5582044d56700d33c39246a8c314c0a5e959e0e5f6b0837a1b4d65cb848`

