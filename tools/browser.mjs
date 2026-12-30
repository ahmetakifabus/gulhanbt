import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const wait = ms => new Promise(done => setTimeout(done, ms));

export const open = async (port = 9333) => {
  const profile = mkdtempSync(join(tmpdir(), 'gulhanbt-firefox-'));
  const child = spawn('systemd-run', ['--user', '--scope', '--quiet', '-p', 'CPUQuota=60%', 'nice', 'firefox', '--headless', '--no-remote', '--profile', profile, `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' });
  let socket;
  for (let i = 0; i < 80 && !socket; i++) {
    await wait(250);
    socket = await new Promise(done => {
      const ws = new WebSocket(`ws://127.0.0.1:${port}/session`);
      ws.onopen = () => done(ws);
      ws.onerror = () => done(null);
    });
  }
  if (!socket) {
    child.kill();
    throw new Error('Firefox did not answer');
  }
  let id = 0;
  const pending = new Map();
  const logs = [];
  socket.onmessage = event => {
    const message = JSON.parse(event.data);
    if (message.id !== undefined) {
      const { done, fail } = pending.get(message.id);
      pending.delete(message.id);
      if (message.type === 'error') fail(new Error(`${message.error}: ${message.message}`));
      else done(message.result);
    } else if (message.method === 'log.entryAdded' && message.params.level === 'error') logs.push(message.params.text);
  };
  const send = (method, params = {}) => new Promise((done, fail) => {
    pending.set(++id, { done, fail });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const stop = async () => {
    await send('browser.close').catch(() => {});
    await wait(300);
    child.kill();
    rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  };
  await send('session.new', { capabilities: {} });
  await send('session.subscribe', { events: ['log.entryAdded'] });
  const { context } = await send('browsingContext.create', { type: 'tab' });
  const run = async source => {
    const result = await send('script.evaluate', { expression: source, target: { context }, awaitPromise: true, resultOwnership: 'none' });
    if (result.type === 'exception') throw new Error(result.exceptionDetails.text);
    return result.result.value;
  };
  const act = actions => send('input.performActions', { context, actions });
  const mouse = steps => act([{ type: 'pointer', id: 'mouse', parameters: { pointerType: 'mouse' }, actions: steps }]);
  const centre = async selector => JSON.parse(await run(`(() => { const n = document.querySelector(${JSON.stringify(selector)}); n.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = n.getBoundingClientRect(); return JSON.stringify({ x: Math.round(r.x + r.width / 2), y: Math.round(r.y + r.height / 2) }); })()`));
  return {
    logs, run, send, act, mouse, centre, context,
    go: url => send('browsingContext.navigate', { context, url, wait: 'complete' }),
    size: (width, height) => send('browsingContext.setViewport', { context, viewport: { width, height } }),
    shot: async (path, full = false) => writeFileSync(path, Buffer.from((await send('browsingContext.captureScreenshot', { context, origin: full ? 'document' : 'viewport' })).data, 'base64')),
    click: async (selector, button = 0, times = 1) => {
      const { x, y } = await centre(selector);
      const steps = [{ type: 'pointerMove', x, y }];
      for (let i = 0; i < times; i++) steps.push({ type: 'pointerDown', button }, { type: 'pointerUp', button });
      await mouse(steps);
    },
    key: value => act([{ type: 'key', id: 'keys', actions: [{ type: 'keyDown', value }, { type: 'keyUp', value }] }]),
    close: stop
  };
};
