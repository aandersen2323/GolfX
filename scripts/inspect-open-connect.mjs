import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import { inspectOpenConnect } from '../src/open-connect.js';

const [path] = process.argv.slice(2);
if (!path) {
  console.error('Usage: node scripts/inspect-open-connect.mjs CAPTURE.ndjson');
  process.exit(1);
}

try {
  const lines = createInterface({ input: createReadStream(path, { encoding: 'utf8' }), crlfDelay: Infinity });
  let line = 0;
  for await (const raw of lines) {
    line++;
    if (raw.trim()) console.log(JSON.stringify({ line, ...inspectOpenConnect(raw) }));
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
