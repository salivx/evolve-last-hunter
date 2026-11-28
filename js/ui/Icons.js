// Icons.js — petites icônes SVG utilisées par le HUD, les cartes d'amélioration et le menu.
const ICONS = {
  sword:'<svg viewBox="0 0 48 48"><path d="M38 6l4 0 0 4-20 20-4-4z" fill="#9fe8ff"/><path d="M14 30l4 4-6 6-4-4z" fill="#ffc547"/><path d="M10 26l12 12" stroke="#ffc547" stroke-width="3"/></svg>',
  eye:'<svg viewBox="0 0 48 48"><path d="M4 24c8-12 32-12 40 0-8 12-32 12-40 0z" fill="#3a1a6a" stroke="#ff4fd8" stroke-width="2.5"/><circle cx="24" cy="24" r="7" fill="#ffd34d"/><circle cx="24" cy="24" r="3" fill="#200"/></svg>',
  bolt:'<svg viewBox="0 0 48 48"><path d="M28 3L10 27h12l-4 18 20-26H26z" fill="#7fd8ff" stroke="#fff" stroke-width="1.5"/></svg>',
  drone:'<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="13" fill="#e6ecff"/><circle cx="24" cy="24" r="7" fill="#1a1a40"/><circle cx="24" cy="24" r="4" fill="#5fe1ff"/><path d="M8 14l6 5M40 14l-6 5M8 34l6-5M40 34l-6-5" stroke="#9fe8ff" stroke-width="3"/></svg>',
  glass:'<svg viewBox="0 0 48 48"><path d="M12 5h24M12 43h24M14 5c0 12 20 12 20 19S14 31 14 43M34 5c0 12-20 12-20 19s20 7 20 19" stroke="#7fd8ff" stroke-width="3" fill="none"/><path d="M18 40c2-6 10-6 12 0z" fill="#ffc547"/></svg>',
  magnet:'<svg viewBox="0 0 48 48"><path d="M10 8v16a14 14 0 0028 0V8h-9v16a5 5 0 01-10 0V8z" fill="#ff3355"/><path d="M10 8h9v6h-9zM29 8h9v6h-9z" fill="#e6ecff"/></svg>',
  heart:'<svg viewBox="0 0 48 48"><path d="M24 42S5 30 5 17a9 9 0 0119-3 9 9 0 0119 3c0 13-19 25-19 25z" fill="#ff3355"/><path d="M14 14a5 5 0 016-2" stroke="#ffb0c0" stroke-width="3" fill="none"/></svg>',
  dash:'<svg viewBox="0 0 48 48"><path d="M6 12l14 12-14 12zM22 12l14 12-14 12z" fill="#5fe1ff"/><path d="M36 10v28" stroke="#fff" stroke-width="3"/></svg>',
  wave:'<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="6" fill="#fff"/><circle cx="24" cy="24" r="12" stroke="#5fe1ff" stroke-width="3" fill="none"/><circle cx="24" cy="24" r="19" stroke="#9d5cff" stroke-width="2.5" fill="none" stroke-dasharray="6 4"/></svg>',
  fang:'<svg viewBox="0 0 48 48"><path d="M8 8c8 6 10 20 8 32 6-8 8-18 8-18s2 10 8 18c-2-12 0-26 8-32-6 2-12 6-16 12C20 14 14 10 8 8z" fill="#ff3355"/></svg>',
  shatter:'<svg viewBox="0 0 48 48"><path d="M24 4l5 14 15-2-11 10 9 13-14-6-4 13-4-13-14 6 9-13L4 16l15 2z" fill="#ffc547"/></svg>',
  scythe:'<svg viewBox="0 0 48 48"><path d="M6 30C10 12 30 4 44 10 30 10 18 18 14 32z" fill="#ff4fd8"/><path d="M14 30l-6 14" stroke="#e6ecff" stroke-width="3"/></svg>',
  spiral:'<svg viewBox="0 0 48 48"><path d="M24 24m-3 0a3 3 0 106 0 7 7 0 10-14 0 11 11 0 1022 0 15 15 0 10-30 0" stroke="#b388ff" stroke-width="3.5" fill="none"/></svg>',
  shield:'<svg viewBox="0 0 48 48"><path d="M24 4l16 6v12c0 10-7 18-16 22C15 40 8 32 8 22V10z" fill="#3a6bff" stroke="#9fe8ff" stroke-width="2.5"/></svg>',
  crown:'<svg viewBox="0 0 48 48"><path d="M6 36l4-22 9 10 5-14 5 14 9-10 4 22z" fill="#ffc547"/></svg>'
};
