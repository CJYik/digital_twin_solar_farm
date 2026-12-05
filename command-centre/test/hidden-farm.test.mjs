// A hidden farm page (Helio's other tab, or a closed card) must not keep rendering 3D: it starves the visible page.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { isFrameVisible } from '../src/shared/visibility.js';
const view = (parent, shown = true) => ({
  document: { hidden: false }, innerWidth: 1280, parent,
  frameElement: parent ? { getClientRects: () => shown ? [{}] : [] } : null,
});
test('visibility handles active, background, paused and nested hidden frames', () => {
  const top = view(), outer = view(top), inner = view(outer);
  assert.equal(isFrameVisible(inner), true);
  top.document.hidden = true;
  assert.equal(isFrameVisible(inner), false);
  top.document.hidden = false;
  outer.__vsfPaused = true;
  assert.equal(isFrameVisible(inner), false);
  assert.equal(isFrameVisible(inner, { respectPause: false }), true);
  outer.__vsfPaused = false;
  outer.frameElement.getClientRects = () => [];
  assert.equal(isFrameVisible(inner), false);
  assert.equal(isFrameVisible({ ...view(), innerWidth: 0 }), false);
});
test('hidden frame returns before animation and polls four times per second', () => {
  const src = fs.readFileSync(new URL('../src/farm/frag_frame.js', import.meta.url), 'utf8');
  assert.match(src, /if \(!isFrameVisible\(window\)\) \{ setTimeout\(frame, 250\); return; \}/);
  assert.ok(src.indexOf('if (!isFrameVisible') < src.indexOf('realT += rdt'));
});
