// The Back button of a phone closes what is open, one thing at a time, before it leaves the tree.
// Only one extra step is ever kept in the browser's history. Where a browser does not allow it, Back works as it always did.
export function createBack({history, open, shut, framed = false, ready = () => true}) {
  const ours = () => { try { return history.state?.livingTree === 'open'; } catch { return false; } };
  let held = ours(), leaving = false;
  function sync() {
    if (open()) { if (!held && ready()) try { history.pushState({livingTree: 'open'}, ''); held = ours(); } catch { /* fine */ } }
    // Closed by its own button: take the extra step away again. Inside another website the history is shared, so there it stays, and is used next time.
    else if (held && !leaving && !framed && ours()) try { leaving = true; history.back(); } catch { leaving = false; }
  }
  function popped() {
    if (ours()) { held = true; leaving = false; return; } // forward again: nothing opens by itself
    const was = held, mine = leaving; held = leaving = false; if (was && !mine && open()) shut();
  }
  return {sync, popped};
}

const OPEN = '.mk,.ui-box:not(.ui-bye),.lb:not(.lb-ded):not(.lb-out),.ui:not([data-panel=""]),.ui-welcome,html[data-mode=film],html[data-mode=journeys]';
export function watchBack(ui) {
  const find = s => document.querySelector(s);
  const back = createBack({history, framed: parent !== window, open: () => !!find(OPEN),
    // a page nobody has touched yet adds nothing, and #make looks after its own address
    ready: () => navigator.userActivation?.hasBeenActive !== false && location.hash !== '#make',
    // everything here already closes with Escape, the top one first
    shut: () => (find('.mk-shade') || find('.mk') || document.body).dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true, cancelable: true}))});
  let t = 0; const soon = () => { clearTimeout(t); t = setTimeout(back.sync); }, eye = new MutationObserver(soon); // one thing often closes as the next one opens, so look when it has settled
  eye.observe(document.body, {childList: true}); eye.observe(document.documentElement, {attributes: true, attributeFilter: ['data-mode']}); if (ui) eye.observe(ui, {childList: true, attributes: true, attributeFilter: ['data-panel']});
  addEventListener('popstate', () => { back.popped(); soon(); }); soon(); // after a reload the extra step may still be there
}
