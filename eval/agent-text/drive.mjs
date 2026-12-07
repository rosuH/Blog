// Launches 18 runs in three waves (one per replicate), all six cells of a wave at once.
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { writeFileSync, existsSync, readFileSync } from 'node:fs';
const keyFile = new URL('runs/key.json', import.meta.url).pathname;
const key = existsSync(keyFile) ? JSON.parse(readFileSync(keyFile)) : {};
if (!Object.keys(key).length) {
  for (const rep of [1, 2, 3]) for (const cond of ['A', 'B', 'C']) for (const task of ['t1', 't2']) key[randomBytes(4).toString('hex')] = { cond, task, rep };
  writeFileSync(keyFile, JSON.stringify(key, null, 2));
}
const only = process.argv[2] ? Number(process.argv[2]) : null;
for (const rep of [1, 2, 3]) {
  if (only && rep !== only) continue;
  const wave = Object.entries(key).filter(([, v]) => v.rep === rep).sort(() => Math.random() - 0.5);
  console.log(new Date().toISOString(), 'wave', rep, wave.map(([id]) => id).join(' '));
  await Promise.all(wave.map(([id, v], i) => new Promise((resolve) => {
    setTimeout(() => {
      const p = spawn('node', ['run.mjs', id, v.cond, v.task], { cwd: new URL('.', import.meta.url).pathname, stdio: 'inherit', env: process.env });
      p.on('exit', resolve);
    }, i * 15000);
  })));
}
console.log(new Date().toISOString(), 'all waves done');
