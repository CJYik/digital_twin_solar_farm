import test from 'node:test';
import assert from 'node:assert/strict';
import {displayNames, updateParts} from '../src/plain-language.js';

test('technical locations become plain names without losing panel or string numbers', () => {
  assert.equal(displayNames('INV-12.PV03.M14'), 'Inverter 12, string 3, panel 14');
  for (const range of ['INV-07.PV10–PV15', 'INV-07’s PV10–PV15 strings', 'INV-07.PV10–INV-07.PV15']) {
    assert.equal(displayNames(range), 'Inverter 7, strings 10–15');
  }
});

test('a past rain answer keeps the dates, uncertainty and before-and-after figures', () => {
  const raw = 'Only partly. INV-07’s PV10–PV15 strings rose from 90% to 94% on 22 November. After cleaning on 24 November, they reached 99%.';
  assert.deepEqual(updateParts(raw), {title:'Only partly.', points:[
    'Inverter 7, strings 10–15 rose from 90% to 94% on 22 November.',
    'After cleaning on 24 November, they reached 99%.']});
});

test('authored headlines and bullets keep decimals, times and evidence identifiers', () => {
  assert.deepEqual(updateParts('### Output recovered\n- At 14:15, output reached 99.5%.\n- See chat_01234567:read:1.'),
    {title:'Output recovered', points:['At 14:15, output reached 99.5%.', 'See chat_01234567:read:1.']});
});
