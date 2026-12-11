# GolfFX data sources

Public documentation review, 2026-12-10. The four requested GitHub repositories responded successfully. Findings below describe their published documentation. The installed GSPro build, EYE XO support, field availability and live arrival times are pending hardware verification.

| Source | Published behavior and license | GolfFX decision |
| --- | --- | --- |
| [Sim Bay Companions](https://github.com/hunbelievable/sim-bay-companions) | Suite for GSPro. Directs integrators to Bay Capture and Bay API. Code AGPL-3.0-or-later, docs and pictures CC BY-SA 4.0. | Inspect the capture stack first. Keep GolfFX visuals and UI original. |
| [Bay API](https://github.com/hunbelievable/bay-api) | Early read-only HTTP API over Bay Capture and Bay Rules projections. Documents state, history, health and SSE events. Code AGPL-3.0-or-later, docs CC BY-SA 4.0. | Evaluate as an optional separately installed local service in PC-only mode. Verify bind behavior, actual field coverage and latency. Review distribution and license obligations before copying or bundling code. GolfX currently has an MIT license. |
| [Bay Capture](https://github.com/hunbelievable/bay-capture) | Documents release and beta logs plus round files with shot and lie information. Optional Open Connect wire and HUD collectors add different fields. Author's documented rig used EYE MINI. | Start with logs and round files. Determine whether pre-shot lie arrives early enough and whether each shot has a stable identity. Leave wire and HUD collectors out of the first hardware session. |
| [FlightHook](https://github.com/divotmaker/flighthook) | Launch monitor bridge with a GSPro Open Connect output. Repository lists MIT and Apache-2.0 license files. README reports one Open Connect client per window launch. | Use for protocol reference. Confirm device-specific EYE XO support and per-component license before considering reuse. Keep it out of the live shot path during baseline testing. |
| [GSPro Interface](https://github.com/tnbozman/gspro-interface) | MIT C# Open Connect client targeting .NET 5. Documents shot responses and play-information callbacks. | Use as a protocol reference. Its client role does not establish a passive second connection on the simulator. |
| [GSPro Connect V1](https://gsprogolf.com/GSProConnectV1.html) | Official reference URL supplied in the brief. The official page is now reachable. It documents GSPro as the local listener on TCP 921, with the launcher client sending shots, readiness and heartbeats. GSPro returns acknowledgments and player information including hand and club. | Use the offline inspector to check captured packets. The documented reply schema does not establish a separate read-only spectator feed or reliable lie telemetry. |

## Field verification

The Windows inspection identified two local UNEEKOR VIEW sources. The connector log contains outgoing launch packets and incoming GSPro replies. The per-shot `ShotData` directory contains standard and, for some shots, AI JSON with additional fields and per-field assurance values. File timing, units, match keys, and sticker-dependent coverage need on-rig validation before live use. See [Windows integration status](INTEGRATION_STATUS.md) for the observed coverage.

For every field record the source and build, raw key, canonical unit, original sign and coordinate conventions, null or sentinel behavior, observed sample count, and time it becomes available. Use redacted fixtures and keep raw originals local. Map the brief's fields into four groups.

- **Launch monitor** covers ball speed, launch angles, spin components, physical ball position, club delivery, impact offsets, club and hand metadata. Verify provenance per field even within one packet.
- **Simulator result** covers carry, total, offline, apex, landing angle, roll, starting direction and virtual finishing position. Keep virtual coordinates separate from calibrated physical coordinates.
- **Game state** covers player, lie, club, course, hole, par, distance, slope, wind, elevation, ball-ready and shot lifecycle, practice and putting. Measure freshness and pre-shot availability independently from shot history coverage.
- **Derived and inferred** covers calculated metrics, shot-shape explanations, club target comparisons and divot parameters. Store the model version and inputs used. Display missing metrics as unavailable and mark inferred visuals as estimates.

## Offline Open Connect inspection

Run `node scripts/inspect-open-connect.mjs CAPTURE.ndjson` with a previously obtained, local, one-message-per-line JSON capture. The tool preserves the original line text and outputs event types, source metadata and nullable fields. It does not open a socket. The unit-system field and original sign conventions are retained. Confirm field-specific units, actual availability and sign against the rig before adapting readings for floor or analytics. An optional carry value on a launch-monitor packet is input from that client and is not a GSPro simulated result.
