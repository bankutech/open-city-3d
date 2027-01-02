# Special-site realism checkpoint - 1 January 2027
The approved compact three-city plan, 650 named site registry, and original assets remain intact. Two special-site geometry candidates were integrated locally. This is not a claim that all 650 sites are individually reviewed or fully playable.

## Airport
- 51,348 triangles; 4,533,460 bytes; SHA256 DF725AAA5D9676A0A4349C28498E8E57E5FB5048FA040CF1EE1CE3562AB2767C.
- Original Blender geometry: runway markings, connected taxiway, four static passenger aircraft, apron, terminal, check-in seating, jet bridges, dropoff, tower, hangar. Dimensions are compact game dimensions, not an accurate real aerodrome.
- Terminal and access path, wall, counter and aircraft blocking tested against compiled local metadata.
## Drift raceway
- 29,084 triangles; 2,601,712 bytes; SHA256 A2317DC4402650BD7A3A75F82BFF06D330CC5E2E1FDDD6519CFC69B680134DE0.
- Original closed curved circuit, runoffs, kerbs, pit branch, garage, grandstand, skid pad, barriers. 182 sampled centerline locations clear; pit entrance open; obstacles block.
## Integration & evidence
- Reproducible Blender script: scripts/build-special-site-realism.py. Editable .blend, report and render previews under blender-assets/compact-special-realism; original CC0 texture provenance in blender-assets/compact-realism-textures/sources.json.
- Both V3 assets are registered in appearance-site-registry.json; older versions retained. Exact oriented terrain grading and footprint-based streaming improve grounding and arrival loading. Metadata collision checks now use local plot bounds, not just broad bounding circles.
- Prior integration build and 163 tests passed. Following the final small collision-bounds guard, typecheck and 16 focused tests passed; full regression/build to rerun. Automated headless development browser smoke timed out before DOMContentLoaded on the laptop. Runtime screenshots and actual walking are still pending; DO NOT mark these candidates fully playable until tested.
- Static aircraft and circuit geometry only; no aircraft boarding/flight or lap race gameplay claimed.
- Next: verify real browser game asset load/streaming and walk, then harbor port and other named sites, systematically with bounded memory and user-approved map preserved.

## Follow-up check, 1 January 2027 14:08 IST
- Final full regression after footprint guard: 45 files, 163 tests passed (146.07 seconds); final production build succeeded (1 minute 39 seconds).
- Isolated dev runtime retry on loopback port 4199 timed out at navigation commit (60 seconds; no assets observed); memory fell to approximately 2.2 GiB free, so further headless graphics tests deferred. Prior smoke preserved, retry saved as runtime-smoke-retry-20270101.json. No confirmed runtime walking or streaming yet. Next: test the already-built production app in an idle, supported browser; do not re-run heavyweight dev builds unnecessarily.
