import assert from 'node:assert/strict';
import test from 'node:test';
import { renderHubRecordFormFooter } from './recordWorkflow.js';

test('record actions keep the existing footer portal by default', () => {
  const html = renderHubRecordFormFooter({ flow: 'test' });
  assert.match(html, /class="hub-form-screen-actions hub-record-workflow-footer /);
  assert.match(html, /data-hub-form-footer data-hub-record-flow="test"/);
});

test('inline record actions stay in the header and preserve save and cancel', () => {
  const html = renderHubRecordFormFooter({
    flow: 'rh-collaborator',
    inline: true,
    saveOnClick: 'save()',
    cancelOnClick: 'cancel()'
  });
  assert.doesNotMatch(html, /data-hub-form-footer|hub-form-screen-actions/);
  assert.match(html, /data-hub-record-flow="rh-collaborator"/);
  assert.match(html, /onclick="cancel\(\)"/);
  assert.match(html, /onclick="save\(\)" data-hub-record-shortcut="save" aria-keyshortcuts="Control\+S"/);
});

test('saving disables both inline actions', () => {
  const html = renderHubRecordFormFooter({ flow: 'test', inline: true, saving: true });
  assert.equal(html.match(/aria-disabled="true"/g)?.length, 2);
});
