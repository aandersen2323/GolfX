import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectOpenConnect } from '../src/open-connect.js';

test('shot inspection preserves raw values, source units, and availability flags', () => {
  const raw = '{ "DeviceID": "synthetic", "Units": "Yards", "ShotNumber": 9, "APIversion": "1", "BallData": {"Speed": 120, "HLA": 0, "SpinAxis": -6, "CarryDistance": 175}, "ClubData": {"Path": 4}, "ShotDataOptions": {"ContainsBallData": true, "ContainsClubData": false}}';
  const shot = inspectOpenConnect(raw);
  assert.equal(shot.raw, raw);
  assert.equal(shot.kind, 'shot');
  assert.equal(shot.unitSystem, 'Yards');
  assert.equal(shot.ball.speed, 120);
  assert.equal(shot.ball.horizontalLaunch, 0);
  assert.equal(shot.ball.spinAxis, -6);
  assert.equal(shot.ball.reportedCarry, 175);
  assert.equal(shot.ball.totalSpin, null);
  assert.equal(shot.club, null);
  assert.equal(shot.ready, null);
});

test('heartbeats, readiness, player, success and malformed input stay distinct', () => {
  assert.equal(inspectOpenConnect('{"ShotDataOptions":{"IsHeartBeat":true,"ContainsBallData":true},"BallData":{"Speed":99}}').kind, 'heartbeat');
  assert.equal(inspectOpenConnect('{"ShotDataOptions":{"LaunchMonitorIsReady":false}}').ready, false);
  assert.equal(inspectOpenConnect('{"Code":201,"Player":{"Handed":"LH","Club":"DR"}}').hand, 'left');
  assert.equal(inspectOpenConnect('{"Code":200}').kind, 'response');
  assert.equal(inspectOpenConnect('broken').kind, 'invalid');
  assert.equal(inspectOpenConnect('[]').kind, 'invalid');
});
