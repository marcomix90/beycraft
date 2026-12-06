// Minimal hash router. Hash URLs work on GitHub Pages without a 404 fallback.

function current() {
  const path = location.hash.replace(/^#/, '') || '/craft';
  return path.split('/').filter(Boolean);
}

export const route = $state({ parts: current() });

window.addEventListener('hashchange', () => {
  route.parts = current();
  window.scrollTo(0, 0);
});

export function go(path: string) {
  location.hash = path;
}
