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

export const LOGO_SVG = `<svg viewBox="0 0 640 160" role="img" aria-label="Driftwing GP">
  <g transform="skewX(-12)">
    <path d="M70 92 L140 40 L132 58 L196 34 L178 60 L232 46 L150 104 Z" fill="#33e1ff"/>
    <path d="M60 104 L150 104 L136 118 L46 118 Z" fill="#ffb020"/>
  </g>
  <text x="236" y="104" font-family="'Barlow Condensed', Impact, 'Arial Narrow', sans-serif" font-style="italic" font-weight="800" font-size="76" fill="#f4f1ea" letter-spacing="1">DRIFTWING</text>
  <g transform="translate(560 54) skewX(-12)">
    <rect x="0" y="0" width="72" height="54" rx="3" fill="#ffb020"/>
    <text x="36" y="44" text-anchor="middle" font-family="'Barlow Condensed', Impact, 'Arial Narrow', sans-serif" font-style="italic" font-weight="800" font-size="46" fill="#0e1116">GP</text>
  </g>
</svg>`;
