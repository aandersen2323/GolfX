# Run Codex on the GSPro PC

Use the ChatGPT desktop app on the simulator PC in the Windows account that normally runs GSPro and Uneekor. Install it from the official Microsoft Store or follow the Windows installation guide. In app settings choose the **Windows native** agent and **PowerShell**. Open the local GolfX folder as a **Local** project. This gives the agent native commands and local workspace access for inspecting Windows installations, running tests, building the Windows app, and working with display configuration and logs. [OpenAI Windows app guide](https://developers.openai.com/codex/app/windows)

Use workspace permissions for routine development and approve narrowly scoped access if a step needs it. Local shell access does not establish control over every installed app. The agent should verify the tools available in that session. You may need to grant approvals, perform sign-ins, open a test round, hit shots, and physically measure and align the projection. Keep the overhead output off for the baseline. Physical tests require someone at the rig.

## Bring the prototype to Windows

If using the Git bundle, download it onto the simulator PC and run this from native PowerShell, substituting its actual download path.

```powershell
git clone -b work "C:\path\to\GolfX.bundle" GolfX
cd GolfX
git log -1 --oneline
npm.cmd test
.\start-windows.cmd
```

Install Git and Node.js 22+ if absent. Open the **GolfX** folder in the app once cloned. This clone's `origin` is the bundle. Use your normal GitHub checkout and fetch the bundle into it instead if you need to keep an existing GitHub origin. Code in the bundle is distinct from the original GitHub `main` checkout until the work is published to GitHub.

## Starting prompt for the local Codex session

> Continue GolfFX in this repo. Read AGENTS.md, IMPLEMENTATION_PLAN.md, DATA_SOURCES.md, and INTEGRATION_STATUS.md. Run the tests and verify the simulated floor and wall outputs. Run scripts/windows-inventory.ps1 and inspect existing GSPro and Uneekor configuration and logs read-only. Identify exact versions, existing shot data path and screen mapping. Keep the existing launcher connection intact. Prioritize a read-only observer and record sanitized, local fixtures before adding a live adapter. Ask me when I need to open a test round, hit a shot, measure the projected marks, or approve a consequential change. Build, test, and make milestone commits as you go.

## Discovery commands

The inventory reports installed versions, relevant running executables, GPU driver and logical screen bounds. It reads registry and system metadata and produces local JSON on stdout. Display names, scaling, rotation, refresh rate and physical identity still require validation. Keep machine paths and private shot records out of Git.

```powershell
.\scripts\windows-inventory.ps1
```

If PowerShell blocks a downloaded script, review the file and use your normal trusted-script workflow. The Node launcher and tests can be run through `cmd.exe` without changing PowerShell settings.
