// Dedicated prompt-started farm. Only this process's private platform and agents are reset.
import {constants} from 'node:fs';
import {copyFile, mkdir, mkdtemp, readFile, rename, rm, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {randomUUID} from 'node:crypto';
import {demoServer, liveOps} from './demo-control.mjs';
import {createGateway, readToken} from '../command-centre/gateway.mjs';

const ids = ['dust', 'crack', 'rain'];
const available = ids.map(id => ({name: 'story-' + id}));
const dir = resolve(process.env.STORY_DEMO_DIR || 'data/story-demo');
const platformPort = Number(process.env.PLATFORM_PORT || 8031);
const appPort = Number(process.env.APP_PORT || 8030);
const demoPort = Number(process.env.DEMO_PORT || 8092);
const port = Number(process.env.PORT || 8082);
const local = p => 'http://127.0.0.1:' + p;
const creds = process.env.SOLAR_VSF_CREDENTIALS_FILE;
const token = readToken({VSF_CREDENTIALS: creds});
await mkdir(dir, {recursive:true});

let active, ops, busy = false, error = null;
const config = (directory, story, id) => liveOps({...process.env,
  PLATFORM_PORT:String(platformPort), APP_PORT:String(appPort), VSF_SCENARIO:story === 'rain' ? 'rain' : 'main',
  VSF_CLOCK_START:'2026-12-05T09:45:00+08:00', PLATFORM_DATABASE:join(directory, 'farm.sqlite'),
  SOLAR_DB_PATH:join(directory, 'agents.sqlite'), DEMO_LOG_DIR:join(directory, 'logs'),
  SOLAR_STORY_ID:story, SOLAR_STORY_RUN_ID:id, SOLAR_VSF_HOLD_CLOCK:'1',
});
async function reset(checkpoint) {
  const story = checkpoint.slice(6);
  if (!ids.includes(story) || busy) throw new Error('Story selection unavailable.');
  busy = true; error = null;
  try {
    if (ops) await ops.stopAll();
    const branch = story === 'rain' ? 'rain' : 'main';
    const seed = join(dir, 'seeds', branch);
    await mkdir(seed, {recursive:true});
    const baseline = join(seed, 'start.sqlite');
    try { await readFile(join(seed, 'ready'), 'utf8'); }
    catch (err) {
      if (err.code !== 'ENOENT') throw err;
      const prepare = config(seed, story, 'prepare');
      try { await prepare.startPlatform(); } finally { await prepare.stopAll(); }
      await rename(join(seed,'farm.sqlite'),baseline);
      await writeFile(join(seed,'ready'), '09:45 MYT\n');
    }
    const directory = await mkdtemp(join(dir,'run-'));
    const next = {story, id:randomUUID(), directory};
    await copyFile(baseline,join(directory,'farm.sqlite'),constants.COPYFILE_FICLONE);
    ops = config(directory,story,next.id);
    await ops.startPlatform(); await ops.startApp();
    await writeFile(join(dir,'active.tmp'),JSON.stringify(next));
    await rename(join(dir,'active.tmp'),join(dir,'active.json'));
    const previous = active;
    active = next;
    if (previous && previous.directory.startsWith(dir + '/run-')) await rm(previous.directory,{recursive:true,force:true});
  } catch (err) {
    error = err.message;
    throw err;
  } finally { busy = false; }
}
const control = {
  state: () => ({interactive:true, status:busy ? 'rewinding' : error ? 'failed' : 'running', error,
    story:active?.story, run:active?.id}),
  checkpoints:async () => available,
  rewind:reset,
};
const server = demoServer(control);
await new Promise((res,rej) => server.once('error',rej).listen(demoPort,'127.0.0.1',res));
const gateway = createGateway({backend:local(platformPort), agents:local(appPort), demo:local(demoPort), token});
await new Promise((res,rej) => gateway.once('error',rej).listen(port,'127.0.0.1',res));
for (const signal of ['SIGINT','SIGTERM']) process.once(signal, async () => {
  server.close(); gateway.close(); await ops?.stopAll(); process.exit(0);
});
try { active = JSON.parse(await readFile(join(dir,'active.json'),'utf8')); }
catch (err) { if (err.code !== 'ENOENT') throw err; }
if (active) {
  busy = true;
  ops = config(active.directory,active.story,active.id); await ops.startPlatform(); await ops.startApp();
  busy = false;
} else await reset('story-dust');
console.log('Interactive Helio ready at ' + local(port) + '/helio.html');
