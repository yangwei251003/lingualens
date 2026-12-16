import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../extension/popup.js', import.meta.url), 'utf8');

function popup(url, response = {ok: true}) {
  const messages = [], fields = {};
  const chrome = {
    tabs: {query: async () => url ? [{id: 17, url}] : []},
    runtime: {sendMessage: async message => { messages.push(message); return response; }},
  };
  const document = {getElementById: id => fields[id] ??= {}};
  vm.runInNewContext(source, {chrome, document, URL});
  return {messages, fields};
}

test('unsupported or absent tab never sends toggle or starts recording', async () => {
  for (const url of [undefined, 'about:blank', 'https://www.youtube.com/watch?v=', 'https://www.bilibili.com/']) {
    const {fields, messages} = popup(url);
    await fields.toggle.onclick();
    assert.match(fields.status.textContent, /视频播放页/);
    fields.consent = {checked: true};
    await fields.record.onclick();
    assert.equal(messages.length, 0);
    assert.equal(fields.record.disabled, false);
  }
});

test('supported tabs can toggle but recording requires consent', async () => {
  for (const url of ['https://www.youtube.com/watch?v=test', 'https://www.youtube.com/shorts/test',
                     'https://www.bilibili.com/video/BVexample/?p=2']) {
    const {fields, messages} = popup(url);
    await fields.toggle.onclick();
    assert.equal(messages[0].tabId, 17);
    assert.equal(messages[0].type, 'toggle');
    await fields.record.onclick();
    assert.match(fields.status.textContent, /同意/);
    assert.equal(messages.length, 1);
  }
});

test('missing receiver offers refresh, discard still works off-video', async () => {
  const absent = popup('https://www.youtube.com/watch?v=test',
    {ok: false, error: 'Could not establish connection. Receiving end does not exist.'});
  await absent.fields.toggle.onclick();
  assert.match(absent.fields.status.textContent, /刷新视频页/);
  const other = popup('about:blank');
  await other.fields.cancel.onclick();
  assert.equal(other.messages[0].discard, true);
});
