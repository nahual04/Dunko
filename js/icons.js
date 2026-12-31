const S = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const IC = {
  attack: S('<path d="M20 3l-1 5-9.5 9.5-3-3L16 5z"/><path d="M5 13l6 6M7 17l-4 4"/>'), bow: S('<path d="M5 3c9 1 15 7 16 16"/><path d="M5 3l16 16M3 21L14 10M3 21v-4M3 21h4"/>'), block: S('<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/><path d="M12 7v10M8 11h8"/>'),
  roll: S('<path d="M4 12a8 8 0 1 1 3 6.2"/><path d="M3 20l4-2-1-4"/>'), skill: S('<path d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4z"/>'), potion: S('<path d="M9 3h6M10 3v5l-5 8a3.5 3.5 0 0 0 3 5h8a3.5 3.5 0 0 0 3-5l-5-8V3"/><path d="M7 15h10"/>'),
  arrow: S('<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2-7 2 1 3 2 3 4 1-2 1-5 1-9z"/>'), inv: S('<path d="M6 8h12l1.5 13h-15zM9 8V6a3 3 0 0 1 6 0v2M9 13h6"/>'), map: S('<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"/>'), pause: S('<path d="M8 5v14M16 5v14"/>'), x: S('<path d="M5 5l14 14M19 5L5 19"/>'),
  cup: S('<path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H3c0 4 2 5 4 5M17 6h4c0 4-2 5-4 5M12 15v4M8 21h8"/>'), rune: S('<path d="M11 1L4 10l3 5 5 4 6-7-5-5-3 4 3 3 1-2M12 19v4"/>'), hook: S('<path d="M12 2v13a4 4 0 1 1-6-3M9 5h6"/>'),
};
