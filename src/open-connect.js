const ballFields = {
  speed: 'Speed', spinAxis: 'SpinAxis', totalSpin: 'TotalSpin', backSpin: 'BackSpin',
  sideSpin: 'SideSpin', horizontalLaunch: 'HLA', verticalLaunch: 'VLA', reportedCarry: 'CarryDistance',
};
const clubFields = {
  speed: 'Speed', attack: 'AngleOfAttack', face: 'FaceToTarget', lie: 'Lie', loft: 'Loft',
  path: 'Path', speedAtImpact: 'SpeedAtImpact', verticalImpact: 'VerticalFaceImpact',
  horizontalImpact: 'HorizontalFaceImpact', closureRate: 'ClosureRate',
};
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const string = (value) => typeof value === 'string' && value.trim() ? value : null;
const number = (value) => Number.isFinite(value) ? value : null;
const flag = (value) => typeof value === 'boolean' ? value : null;
const fields = (record, names) => Object.fromEntries(Object.entries(names).map(([key, name]) => [key, number(record?.[name])]));

// Inspect an already captured record. Preserve native units and sign conventions.
export function inspectOpenConnect(raw) {
  const result = { source: 'open-connect-v1-capture', raw };
  let packet;
  try {
    packet = JSON.parse(raw);
  } catch {
    return { ...result, kind: 'invalid', reason: 'Malformed JSON' };
  }
  if (!isRecord(packet)) return { ...result, kind: 'invalid', reason: 'Expected one JSON object' };

  if (packet.Code === 201) {
    const hand = packet.Player?.Handed;
    return { ...result, kind: 'player', hand: hand === 'RH' ? 'right' : hand === 'LH' ? 'left' : null,
      clubCode: string(packet.Player?.Club) };
  }
  if (Number.isInteger(packet.Code)) return { ...result, kind: 'response', code: packet.Code };

  const options = packet.ShotDataOptions;
  const identity = {
    device: string(packet.DeviceID), shotNumber: Number.isSafeInteger(packet.ShotNumber) ? packet.ShotNumber : null,
    apiVersion: string(packet.APIversion), unitSystem: string(packet.Units),
  };
  const readiness = { ready: flag(options?.LaunchMonitorIsReady), ballDetected: flag(options?.LaunchMonitorBallDetected) };
  const common = { ...result, ...identity, ...readiness };
  if (options?.IsHeartBeat === true) return { ...common, kind: 'heartbeat' };
  if (options?.ContainsBallData === true && isRecord(packet.BallData)) {
    return { ...common, kind: 'shot', ball: fields(packet.BallData, ballFields),
      club: options.ContainsClubData === true && isRecord(packet.ClubData) ? fields(packet.ClubData, clubFields) : null };
  }
  if (readiness.ready !== null || readiness.ballDetected !== null) return { ...common, kind: 'readiness' };
  return { ...common, kind: 'unknown' };
}
