/* eslint-disable @typescript-eslint/no-require-imports */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { EventEmitter } = require("node:events");
const { PassThrough } = require("node:stream");

test("a ready Mac input waits through idle time and still reports a stalled active source", { skip: process.platform !== "darwin" }, t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const commands = new Map();
  const ipc = { handle: (key, action) => commands.set(key, action) };
  const sender = new EventEmitter();
  const origin = "http://127.0.0.1:3147";
  const senderFrame = { url: origin + "/" };
  sender.mainFrame = senderFrame;
  sender.isDestroyed = () => false;
  const messages = [];
  sender.send = (_, value) => messages.push(value);
  let child;
  t.mock.method(require("node:child_process"), "spawn", () => {
    child = Object.assign(new EventEmitter(), {
      stdin: new PassThrough(), stdout: new PassThrough(), stderr: new PassThrough(),
      kill() { this.stopped = true; },
    });
    return child;
  });
  t.mock.method(require("../desktop/now-playing.cjs"), "observe", () => ({ stop() {}, sources() {} }));
  const stop = require("../desktop/system-audio.cjs")(ipc, "", origin, () => ({ webContents: sender }));
  const start = () => commands.get("womp:system-audio:start")({ sender, senderFrame });
  start();
  child.stdout.write("sources []\n");
  t.mock.timers.tick(90000);
  assert.equal(child.stopped, undefined);
  child.stdout.write('sources ["Browser"]\n1 0.8 0.5 0.3 0.2\n');
  t.mock.timers.tick(60000);
  assert.deepEqual(messages, [{ windows: [1, 0.8, 0.5, 0.3, 0.2] }]);
  stop();
  start();
  child.stdout.write('sources []\nsources ["Browser"]\n');
  t.mock.timers.tick(45001);
  assert.equal(child.stopped, true);
  assert.match(messages.at(-1).error, /No audio arrived/);
});
