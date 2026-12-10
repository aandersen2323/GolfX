# GolfFX Studio

A local simulator for designing GolfFX floor effects and testing strikes before connecting GSPro and the Uneekor EYE XO.

## Run locally

Use Node.js 22 or newer and a current Chromium-based browser. From the repository root run `npm run dev` and open `http://127.0.0.1:3000` on the machine running the server. The app uses local files and has no package installation or account step. Run `npm test` for the model tests.

1. In **Simulation Lab**, choose the current lie and select **Simulate shot** or **Simulate putt**. Each lie loads a representative test strike. Open **Advanced simulation inputs** to choose a different strike or set a seed for repeatable divots.
2. Select **Projector output** to view the emitted image. Default tee, par-3 tee, fairway, and green terrain emit black. A valid divot can still render after a shot. **Ball ready** resets the surface in Hybrid mode. Practice mode retains up to 50 divots on the current surface until cleared.
3. From **Floor Projection**, save settings for ball origin, intensity, guides, physical dimensions, and four-corner correction. Open the separate output window, move it to the target display, and press **F** to enter fullscreen. Use **B** in either window for blackout and the studio button to restore output. The output window blanks after losing contact with the studio. A physical projector still has a black level.
4. In **Shot History**, replay or export your simulated shots. The latest 500 simulated shots and projection settings persist in the browser. Open **Dashboard** for club-filtered averages, impact and delivery plots, and a separate wall display.

Angles are in degrees. Right of the target is positive for launch, path, and face. Positive demo spin-axis values indicate rightward curvature. Handedness affects shape labels. Divot measurements and floor references use simulated inches. Check physical scale with a ruler before relying on the dimensions.

On the simulator PC, see [Windows and Codex handoff](WINDOWS_HANDOFF.md) for the native PowerShell setup, local launcher and read-only inventory script.

## Current scope

The simulation uses a browser shell and Canvas 2D so it can run offline on the cloud machine and on Windows before native hosting is evaluated. Terrain visuals are original procedural textures generated in code. Live adapters, a Windows installer, on-rig calibration and compatibility testing, and native GSPro and wall-monitor overlays are tracked in the [implementation plan](IMPLEMENTATION_PLAN.md). See the [Windows discovery checklist](INTEGRATION_STATUS.md) before enabling projection around the EYE XO.
