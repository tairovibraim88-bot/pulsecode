import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_STATUS_AUTO_DISMISS_MS,
  createCompletedStatusAlert,
  createRunningStatusAlert,
  createSyncStatusAlert,
  dismissStatusAlert,
} from './statusAlert';

test('createRunningStatusAlert stays visible without auto-dismiss while running', () => {
  const alert = createRunningStatusAlert('main', 101);
  assert.equal(alert.visible, true);
  assert.equal(alert.kind, 'running');
  assert.equal(alert.autoDismissMs, null);
  assert.match(alert.title, /main/);
});

test('createCompletedStatusAlert sets 3500ms auto-dismiss for success and failure', () => {
  const ok = createCompletedStatusAlert('success', 'main', '39s', 202);
  assert.equal(ok.visible, true);
  assert.equal(ok.kind, 'success');
  assert.equal(ok.autoDismissMs, 3500);
  assert.match(ok.title, /Deploy Succeeded.*39s/);

  const fail = createCompletedStatusAlert('failure', 'feat/auth', '14s', 203);
  assert.equal(fail.visible, true);
  assert.equal(fail.kind, 'failure');
  assert.equal(fail.autoDismissMs, DEFAULT_STATUS_AUTO_DISMISS_MS);
  assert.match(fail.title, /Deploy Failed.*14s/);
});

test('createSyncStatusAlert and dismissStatusAlert handle sync feedback and manual close', () => {
  const synced = createSyncStatusAlert('vercel/next.js', 'canary', 303);
  assert.equal(synced.visible, true);
  assert.equal(synced.autoDismissMs, DEFAULT_STATUS_AUTO_DISMISS_MS);
  assert.match(synced.title, /vercel\/next\.js/);

  const dismissed = dismissStatusAlert(synced);
  assert.equal(dismissed?.visible, false);
  assert.equal(dismissStatusAlert(null), null);
});
