// Tiny DOM helpers for the menus and HUD.

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  return e;
}

export function button(label: string, cls = 'btn', onClick?: () => void): HTMLButtonElement {
  const b = el('button', cls);
  b.type = 'button';
  const s = el('span');
  s.textContent = label;
  b.append(s);
  if (onClick) b.addEventListener('click', onClick);
  return b;
}

/** Sets an element's markup only when it changes: writing innerHTML rebuilds the nodes and restyles
 *  them, even with the same string, so per-frame HUD writes go through this. */
const lastHtml = new WeakMap<HTMLElement, string>();
export function setHtml(e: HTMLElement, html: string) {
  if (lastHtml.get(e) === html) return;
  lastHtml.set(e, html);
  e.innerHTML = html;
}

/** Set text only when it changed (the HUD updates every frame). */
export function setText(e: HTMLElement, text: string) {
  if (e.textContent !== text) e.textContent = text;
}

export function fmtTime(ms: number) {
  if (!isFinite(ms)) return '--:--.--';
  const neg = ms < 0;
  ms = Math.abs(ms);
  const m = Math.floor(ms / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  const c = Math.floor((ms % 1000) / 10);
  return `${neg ? '-' : ''}${m}:${s.toString().padStart(2, '0')}.${c.toString().padStart(2, '0')}`;
}

export function fmtDelta(ms: number) {
  const sign = ms < 0 ? '-' : '+';
  const a = Math.abs(ms) / 1000;
  return `${sign}${a.toFixed(2)}`;
}

export function fmtPoints(n: number) {
  return Math.round(n).toLocaleString('en-US');
}

/** The crest lockup (D1, 17 Dec): a shield with a swept wing, the DRIFTWING banner and GP, beside the
 *  wordmark. Classes name the parts the trailer animates (lg-crest, lg-wing, lg-word, lg-sub). */
export const LOGO_SVG = `<svg viewBox="0 0 680 200" role="img" aria-label="Driftwing GP">
  <g class="lg-crest"><g transform="translate(0 4) scale(.68)"><path d="M120 6 L226 40 L214 170 C 204 222, 160 252, 120 274 C 80 252, 36 222, 26 170 L14 40 Z" fill="#141a24" stroke="#ffb020" stroke-width="6"/><g class="lg-wing"><path d="M52 116 C 64 74, 116 40, 204 30 C 178 52, 146 62, 122 68 L 200 58 C 174 80, 142 88, 116 92 L 186 90 C 158 108, 118 118, 52 116 Z" fill="#33e1ff"/><path d="M52 116 C 64 74, 116 40, 204 30 C 150 46, 96 72, 52 116 Z" fill="#ffb020"/></g><path d="M8 128 L232 128 L222 172 L18 172 Z" fill="#ffb020"/><text x="120" y="164" text-anchor="middle" textLength="190" lengthAdjust="spacingAndGlyphs" font-family="'Barlow Condensed', Impact, 'Arial Narrow', sans-serif" font-style="italic" font-weight="900" font-size="40" fill="#0e1116">DRIFTWING</text><text x="120" y="236" text-anchor="middle" font-family="'Barlow Condensed', Impact, 'Arial Narrow', sans-serif" font-style="italic" font-weight="900" font-size="52" fill="#f4f1ea">GP</text></g></g>
  <text class="lg-word" x="186" y="122" textLength="478" lengthAdjust="spacingAndGlyphs" font-family="'Barlow Condensed', Impact, 'Arial Narrow', sans-serif" font-style="italic" font-weight="900" font-size="112" fill="#f4f1ea">DRIFTWING</text>
  <text class="lg-sub" x="192" y="166" textLength="462" lengthAdjust="spacing" font-family="'Barlow Condensed', Impact, 'Arial Narrow', sans-serif" font-weight="700" font-size="28" fill="#ffb020">WORLD TOUR GRAND PRIX</text>
</svg>`;
