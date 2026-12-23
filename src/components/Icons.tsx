const base = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const

export const Plus = () => <svg {...base}><path d="M12 5v14M5 12h14" /></svg>
export const Close = () => <svg {...base}><path d="M6 6l12 12M18 6L6 18" /></svg>
export const Search = () => <svg {...base}><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></svg>
export const Person = () => <svg {...base}><circle cx="12" cy="8" r="3.8" /><path d="M4.5 20c.8-4 3.700-6 7.500-6s6.700 2 7.500 6" /></svg>
export const Camera = () => <svg {...base}><path d="M4 8h3.500L9 5.500h6L16.500 8H20v11H4z" /><circle cx="12" cy="13" r="3.400" /></svg>
export const Photos = () => <svg {...base}><rect x="4" y="5" width="16" height="14" rx="1.500" /><path d="M4 16l4.500-4.500 4 4 2.500-2.500 5 5" /><circle cx="15.500" cy="9.500" r="1.200" /></svg>
export const Iron = () => <svg {...base}><path d="M3 18h18c0-5-2.500-8-7.500-8H9.500C5.500 10 3.500 13 3 18z" /><path d="M9 10V7.500C9 6.500 9.700 6 10.500 6H18" /></svg>
export const Hook = () => (
  <svg className="hook" viewBox="0 0 80 34" fill="none" stroke="currentColor" strokeWidth="2.500" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M33 8a7 7 0 1 1 9 6.700c-1.500 .6-2 1.500-2 3L8 31h64L40 17.700" />
  </svg>
)
