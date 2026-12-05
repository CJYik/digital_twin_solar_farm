import { test } from 'node:test';
import assert from 'node:assert/strict';
import { userMessage } from '../src/shared/uiText.js';

test('ordinary error messages never expose commands, paths, routes, runtime codes or setup details', () => {
  for (const message of ['Run node scripts/demo-control.mjs', 'HTTP 502', '/agent/settings is missing',
    'Start the backend at http://127.0.0.1:8000', 'sqlite3.OperationalError: no such table',
    'TypeError: cannot read properties', 'Set SOLAR_MODEL_URL', 'revision_conflict']) {
    assert.equal(userMessage(new Error(message), 'Please try again later.'), 'Please try again later.');
  }
});
test('business constraints and actionable configuration failures retain their meaning', () => {
  const business = 'Cleaning requires approval because the cost is above RM300.';
  assert.equal(userMessage(new Error(business)), business);
  assert.match(userMessage({ code: 'revision_conflict' }), /Reload the saved settings/);
  assert.match(userMessage({ code: 'source_auth' }), /credentials/);
  assert.match(userMessage({ code: 'schema_changed' }), /approve its tools again/);
  assert.match(userMessage(new Error('Failed to fetch')), /connection was lost/);
  assert.equal(userMessage({status: 404, code: 'not_found', message: 'Not an agent route.'},
    'Activity history is unavailable right now.'), 'Activity history is unavailable right now.');
});
