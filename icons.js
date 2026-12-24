const paths={
  bag:'<path d="M4 7h16l1 13q0 2-2 2H5q-2 0-2-2L4 7ZM8 10V6a4 4 0 0 1 8 0v4"/>',
  up:'<path d="M12 21V3m-7 7 7-7 7 7"/>',
  search:'<circle cx="10" cy="10" r="7.5"/><path d="m16 16 6 6"/>',
  mail:'<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m3 6 9 7 9-7"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  arrow:'<path d="M12 3v18m-7-7 7 7 7-7"/>',
  right:'<path d="M3 12h18m-7-7 7 7-7 7"/>',
  external:'<path d="M5 19 19 5M5 5h14v14"/>',
  dice:'<g transform="rotate(-15 12 12)"><rect x="3" y="3" width="18" height="18" rx="4"/><path stroke-width="3.2" d="M8 8h.01M16 16h.01M8 16h.01M16 8h.01M12 12h.01"/></g>',
  menu:'<path d="M2 6h20M2 12h20M2 18h20"/>',
  close:'<path d="m5 5 14 14M5 19 19 5"/>',
  grid:'<path fill="currentColor" stroke="none" d="M2 2h9v9H2zm11 0h9v9h-9zM2 13h9v9H2zm11 0h9v9h-9z"/>',
  list:'<path d="M3 5h1m4 0h13M3 12h1m4 0h13M3 19h1m4 0h13"/>',
  link:'<path d="M10 13a5 5 0 0 0 7 0l4-4a5 5 0 0 0-7-7l-2 2m2 7a5 5 0 0 0-7 0l-4 4a5 5 0 0 0 7 7l2-2"/>',
  play:'<path d="M6 3v18l15-9Z" fill="currentColor"/>',
  zoom:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>'
}
export const icon = id => '<svg class="icon i-'+id+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+paths[id]+'</svg>'
