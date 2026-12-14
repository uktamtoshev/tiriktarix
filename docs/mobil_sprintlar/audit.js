(() => {
  const iw = innerWidth, de = document.documentElement;
  const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && !el.closest('[aria-hidden=true],.sr-only'); };
  const lbl = (el) => (el.tagName.toLowerCase() + ':' + ((el.getAttribute('aria-label') || el.innerText || el.value || el.getAttribute('href') || '').trim().replace(/\s+/g, ' ').slice(0, 28)));
  const wide = [];
  for (const el of document.querySelectorAll('main *, header *, footer *')) {
    const r = el.getBoundingClientRect();
    if (r.right > iw + 2 && r.width > 0 && vis(el)) {
      let p = el.parentElement, clipped = false;
      while (p && p !== document.body) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden' || o === 'clip') { clipped = true; break; } p = p.parentElement; }
      if (!clipped) wide.push(lbl(el) + '@' + Math.round(r.right));
    }
  }
  const small = [];
  for (const el of document.querySelectorAll('a,button,[role=button],input,select,summary')) {
    if (!vis(el)) continue; const r = el.getBoundingClientRect();
    if ((r.height < 32 || r.width < 32) && !(el.tagName === 'A' && el.closest('p,li') && getComputedStyle(el).display === 'inline')) small.push(lbl(el) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
  }
  let tiny = 0; const tinyEx = [];
  for (const el of document.querySelectorAll('main *')) {
    if (!el.childNodes.length || ![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    if (!vis(el)) continue; const fs = parseFloat(getComputedStyle(el).fontSize);
    if (fs < 12) { tiny++; if (tinyEx.length < 3) tinyEx.push(fs + 'px:' + el.innerText.trim().slice(0, 20)); }
  }
  const zoomInputs = [...document.querySelectorAll('input:not([type=checkbox]):not([type=radio]):not([type=range]),textarea,select')].filter(vis).filter(e => parseFloat(getComputedStyle(e).fontSize) < 16).length;
  const fixed = [...document.querySelectorAll('body *')].filter(e => { const p = getComputedStyle(e).position; return (p === 'fixed' || p === 'sticky') && vis(e); }).map(e => { const r = e.getBoundingClientRect(); return lbl(e).slice(0, 22) + '[' + Math.round(r.top) + '-' + Math.round(r.bottom) + ']'; });
  return JSON.stringify({ url: location.pathname, h1: (document.querySelector('main h1')?.innerText || '').slice(0, 40), sw: de.scrollWidth, iw, H: de.scrollHeight, wide: wide.slice(0, 6), wideN: wide.length, smallN: small.length, small: small.slice(0, 6), tiny, tinyEx, zoomInputs, fixed: fixed.slice(0, 6) });
})()
