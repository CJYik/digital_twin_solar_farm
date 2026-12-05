// CSS-hidden ancestor iframes can still report a nonzero innerWidth.
export function isFrameVisible(view, { respectPause = true } = {}) {
  try {
    while (view) {
      if (view.document.hidden || (respectPause && view.__vsfPaused) || view.innerWidth <= 0) return false;
      const frame = view.frameElement;
      if (!frame) return true;
      if (!frame.getClientRects().length) return false;
      view = view.parent;
    }
  } catch { /* A cross-origin embed cannot inspect its parent. */ }
  return true;
}
