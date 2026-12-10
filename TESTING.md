# GolfFX verification

## Reproduce locally

Run `npm test` from the repository root with Node.js 22 or newer. The tests exercise seeded divot generation (including materials and suppression), shot shape and handedness, zero-intensity defaults, event deduplication, practice/replay behavior, quadrilateral calibration, history round-trips, filtered analytics and offline Open Connect classification.

Run `npm run dev` and open the studio in Chrome or Edge. Use a clean browser profile for repeatable shot counts.

1. Choose **Fairway** and simulate its default iron and confirm the phase moves from **Impact animation** to **Shot analysis**. The metrics show a generated divot length and the supplied simulated speeds and angles.
2. Enable **Projector output**, clear the surface, and confirm the default Fairway frame is black. Choose **Bunker** and confirm a visible stationary sand surface at the configured intensity. Test **Blackout** during a bunker shot.
3. Open **Floor Projection** and the separate output window. Change the top-left corner X to 10%, save, and confirm the projection footprint changes. Toggle delivery guides, simulate a valid iron, and confirm the guides appear only after impact. Confirm the projector window responds to blackout.
4. Reload the studio. In **Shot History**, confirm the archived shot remains, replay it and verify the shot count does not increase. Simulate a Wedge. In **Dashboard**, filter on Wedge, open the wall display, and change the filter to Mid iron. The wall window should update to match.
5. Close both display windows and export the history. Verify the export preserves simulation provenance and raw inputs. Run the application at a narrow browser width and confirm the controls remain accessible.

The cloud Chromium run verified baseline shot animation, fairway black output, bunker rendering, blackout on both canvases, saved configuration, non-identity corner transform, replay, archive persistence, club filtering and synchronized wall output. Native Windows behavior, physical calibration and EYE XO compatibility are tracked in [the Windows discovery checklist](INTEGRATION_STATUS.md).
