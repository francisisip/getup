const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
} as const

export const Plus = () => (
  <svg {...base}>
    <path d="M12 5v14M5 12h14" />
  </svg>
)
export const Close = () => (
  <svg {...base}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
)
export const Search = () => (
  <svg {...base}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="M16 16l4.5 4.5" />
  </svg>
)
export const Person = () => (
  <svg {...base}>
    <circle cx="12" cy="8" r="3.8" />
    <path d="M4.5 20c.8-4 3.700-6 7.500-6s6.700 2 7.500 6" />
  </svg>
)
export const Camera = () => (
  <svg {...base}>
    <path d="M4 8h3.500L9 5.500h6L16.500 8H20v11H4z" />
    <circle cx="12" cy="13" r="3.400" />
  </svg>
)
export const Photos = () => (
  <svg {...base}>
    <rect x="4" y="5" width="16" height="14" rx="1.500" />
    <path d="M4 16l4.500-4.500 4 4 2.500-2.500 5 5" />
    <circle cx="15.500" cy="9.500" r="1.200" />
  </svg>
)
export const Lock = () => (
  <svg {...base}>
    <rect x="5" y="11" width="14" height="9" rx="1.500" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
)
export const Unlock = () => (
  <svg {...base}>
    <rect x="5" y="11" width="14" height="9" rx="1.500" />
    <path d="M8 11V8a4 4 0 0 1 7.500-2" />
  </svg>
)
export const Back = () => (
  <svg {...base}>
    <path d="M14.500 5.500L8 12l6.500 6.500" />
  </svg>
)
export const Next = () => (
  <svg {...base}>
    <path d="M9.500 5.500L16 12l-6.500 6.500" />
  </svg>
)
export const Front = () => (
  <svg {...base}>
    <path d="M12 12V3M8.500 6.500L12 3l3.500 3.500" />
    <path d="M7.500 10L3.500 12.200 12 17l8.500-4.800-4-2.200M3.500 16.500L12 21.300l8.500-4.800" />
  </svg>
)
export const Minus = () => (
  <svg {...base}>
    <path d="M5 12h14" />
  </svg>
)
export const Bin = () => (
  <svg {...base}>
    <path d="M5 7h14M10 4h4M7 7l1 13h8l1-13" />
  </svg>
)
export const Mannequin = () => (
  <svg className="mannequin" viewBox="0 0 60 130" fill="currentColor" aria-hidden="true">
    <ellipse cx="30" cy="11" rx="7.500" ry="9.500" />
    <path d="M27 19h6v5c9 1 13 4 14 11l3 27c.300 3-3.500 3.500-4 .500L42 41l-2 21c5 20 3 42 0 63h-7l-3-52-3 52h-7c-3-21-5-43 0-63l-2-21-4 21.500c-.500 3-4.300 2.500-4-.500l3-27c1-7 5-10 14-11z" />
  </svg>
)
