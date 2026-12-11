import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { inspectOpenConnect } from '../src/open-connect.js';

const args = process.argv.slice(2);
const viewLog = args[0] === '--view-log';
const paths = viewLog ? args.slice(1) : args;
if (paths.length !== 1) {
  console.error('Usage: node scripts/inspect-open-connect.mjs CAPTURE.ndjson | --view-log Player.log');
  process.exit(1);
}

try {
  const lines = createInterface({ input: createReadStream(paths[0], { encoding: 'utf8' }), crlfDelay: Infinity });
  let line = 0;
  for await (const raw of lines) {
    line++;
    if (!viewLog) {
      if (raw.trim()) console.log(JSON.stringify({ line, ...inspectOpenConnect(raw) }));
      continue;
    }

    const frame = raw.match(/^\[([^\]]+)\]\[GSproJsonConnector::(SendJson|CheckinputTelnet):\d+\]\s+(====>|<====)\s*(\{.*)$/);
    if (!frame) continue;
    const [, loggedAt, method, arrow, payload] = frame;
    if ((method === 'SendJson') !== (arrow === '====>')) continue;
    const direction = arrow === '====>' ? 'to-gspro' : 'from-gspro';
    console.log(JSON.stringify({ ...inspectOpenConnect(payload), source: 'uneekor-view-log', line, loggedAt, direction }));
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
