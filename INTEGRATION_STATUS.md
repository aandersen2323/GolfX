# First session on the GSPro computer

**Status**

The Windows baseline found GSPro 4.2.4 in its application log, Uneekor Launcher 2.4.3 in the Windows inventory, and one active 3440×1440 display. An existing Uneekor VIEW log recorded 40 outgoing shot packets in `Yards` mode, 42 readiness messages, 45 incoming player messages, and 81 other incoming responses. GSPro's Unity log and `currentRound.dat` are additional candidates for round and result data. The VIEW log provides an offline source for launch-monitor packets. Live write timing, pre-shot lie, result matching, and physical projector alignment still require an observed session. The browser studio runs with simulated inputs and output.

Inspect a completed Uneekor VIEW log with the existing Open Connect inspector. The command reads the file and emits one JSON record per connector packet with direction, log timestamp, line number, and raw JSON. Keep the output local because raw records can contain device or player details.

```powershell
node scripts/inspect-open-connect.mjs --view-log "$env:USERPROFILE\AppData\LocalLow\UNEEKOR\VIEW\Player.log"
```

## Uneekor VIEW saved shots

VIEW stores per-shot files under `%USERPROFILE%\AppData\LocalLow\UNEEKOR\VIEW\ShotData`. Among the 40 most recent standard `shotinfo.json` files inspected, club speed, path, and face angle each had a nonzero assurance value in 30 files. Attack angle and both face-impact offsets had zero assurance in all 40. One older saved shot contained an attack angle of +7.592° and an assurance value of 95 in both its standard and AI files. Sticker use for that shot is unknown. The VIEW window did not open during inspection, so the evidence comes from disk.

A comparison session with a stickered wedge can verify when VIEW writes these values and whether the saved fields match the UI. Preserve assurance alongside the associated value. Zero assurance in the inspected samples accompanied placeholder values. Physical calibration and separate projector output on the simulator setup remain unverified. The Studio floor preview rendered a simulated bunker divot on the current display.

## Discovery checklist

1. **Record the working baseline.** Identify GSPro and Uneekor software versions, the EYE XO connection path, GSPro mode and its active client, and accessible log/round-file locations. Record Windows version, GPU driver, display identity, resolution, refresh, scaling, rotation, physical projector placement and an ordinary shot-to-result sequence. Read settings and existing logs before changing any settings or starting third-party software.
2. **Verify the least intrusive reader.** Watch documented logs and round files for an observed shot, a lie change, a player change and a putting transition. Check file rotation and read access while GSPro runs. Evaluate Bay Capture and, if warranted, the Bay Rules/Bay API stack from a reviewed revision. Keep any evaluation local to the PC. Compare event payloads and timing with what appears in GSPro. Confirm the reader can be closed without affecting play.
3. **Check launch data without taking over the connection.** Review official GSPro and Uneekor interfaces for a supported read-only output. Inventory exactly which measured fields are available. Preserve the normal launch-monitor client and avoid opening a competing Open Connect session. If logs and supported outputs cannot provide timely or complete data, keep the manual/simulation fallback and document the gap before considering passive capture or any connector change.
4. **Build fixtures and set a go/no-go for live projection.** With the overhead projector off, collect actual samples for driver, iron/wedge, and putter, plus a lie transition and an invalid/missed shot if observed. Record local timestamps for event arrival, shot matching, and state freshness using a common clock. Keep player names and other private values out of repo fixtures. Approve a field as live-capable only after verifying values, units, null handling and when it arrives. Keep missing ready signals on a configurable manual/timer reset and missing or stale lie on a conservative fallback.
5. **Validate projector safety after the graphics milestone.** Confirm emergency blackout and physical scale first. Compare matched, interleaved sets using projector off, black output, static fairway test texture, static rough, bright bunker, and post-impact particles. Keep club, ball, lighting and hitting location as consistent as practical. Record attempts, misses, invalid reads, missing club fields, speed/spin spread and event latency. Account for swing variation. If a mode causes repeatable degradation, disable it in live use and retest with strip/ball masking or post-impact-only projection. Measure software event-to-first-frame time separately from launch-monitor detection and transport delay.
