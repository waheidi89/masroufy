import { h } from './ui.js';

// One outline family: 24px grid, one stroke weight.
const PATHS = {
  today: 'M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6',
  days: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  compare: 'M7 4L3 8l4 4M3 8h13M17 12l4 4-4 4M21 16H8',
  summary: 'M12 3a9 9 0 1 0 9 9h-9zM15 3.5V9h5.5A9 9 0 0 0 15 3.5z',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4v6M9 14v6',
  food: 'M7 3v7a2 2 0 0 0 4 0V3M9 3v18M17 3c-2 2-3 5-3 9h3v9',
  coffee: 'M4 9h13v5a6 6 0 0 1-12 0zM17 10h1.5a2.5 2.5 0 0 1 0 5H16M8 3v3M12 3v3',
  transport: 'M4 17v-5l2-5h12l2 5v5zM4 12h16M7 17v2.5M17 17v2.5',
  bills: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  shopping: 'M5 8h14l-1 13H6zM9 10V6a3 3 0 0 1 6 0v4',
  health: 'M12 20C5 15 3 12 3 8.5A4.5 4.5 0 0 1 12 6a4.5 4.5 0 0 1 9 2.5C21 12 19 15 12 20zM12 9v5M9.5 11.5h5',
  other: 'M5 12h.01M12 12h.01M19 12h.01',
  home: 'M4 11l8-7 8 7M6 10v10h12V10',
  car: 'M6 21V4a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v17M4 21h13M8 7h5M15 10l3 3v5a1.500 1.500 0 0 0 3 0V9l-3-3',
  phone: 'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2',
  gift: 'M4 9h16v4H4zM6 13v8h12v-8M12 9v12M12 9C10 3 5 5 8 9M12 9c2-6 7-4 4 0',
  family: 'M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM2.500 20a6.500 6.500 0 0 1 13 0M16 5a3 3 0 0 1 0 6M17.500 14a6 6 0 0 1 4 6',
  clothes: 'M8 4L3 7l2 5 2-1v9h10v-9l2 1 2-5-5-3a4 3 0 0 1-8 0z',
  travel: 'M10 4a2 2 0 0 1 4 0v5l7 4v2l-7-2v5l2 2v1l-4-1-4 1v-1l2-2v-5l-7 2v-2l7-4z',
  game: 'M7 8h10a5 5 0 0 1 4 8c-1 2-3 2-5-1H8c-2 3-4 3-5 1a5 5 0 0 1 4-8zM8 10v4M6 12h4M16 11v.01M18 13v.01',
  book: 'M4 5c3-1 5-1 8 1 3-2 5-2 8-1v14c-3-1-5-1-8 1-3-2-5-2-8-1zM12 6v14',
  sport: 'M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12',
  pet: 'M12 13c3 0 6 4 4 6-1 1-3 0-4 0s-3 1-4 0c-2-2 1-6 4-6zM6 11v.01M9 7v.01M15 7v.01M18 11v.01',
  tools: 'M14 7a4 4 0 0 0-5 5l-6 6 3 3 6-6a4 4 0 0 0 5-5l-3 3-3-3z',
  star: 'M12 3l2.800 5.700 6.200.9-4.500 4.400 1 6.200L12 17.300 6.500 20.200l1-6.200L3 9.600l6.200-.9z',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6M14 11v6',
  add: 'M12 5v14M5 12h14',
  camera: 'M4 8h3l2-3h6l2 3h3v12H4zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
  salary: 'M3 7h18v11H3zM12 15a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM6 10v.01M18 15v.01',
  report: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7',
  edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  sound: 'M4 9h4l5-4v14l-5-4H4zM16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11',
  language: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  save: 'M12 3v12M7 10l5 5 5-5M5 20h14',
  restore: 'M12 15V3M7 8l5-5 5 5M5 20h14',
  lock: 'M6 11h12v10H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 15v2',
  face: 'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M9 9v1.5M15 9v1.5M12 9v4h-1M9 16c2 1.5 4 1.5 6 0',
  erase: 'M9 6h11v12H9l-6-6zM12 9.5l5 5M17 9.5l-5 5',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  eyeOff: 'M4 4l16 16M9.5 5.4A10 10 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3 3.6M6 7.5C3.500 9.3 2 12 2 12s4 7 10 7a10 10 0 0 0 4-.8M10 10a3 3 0 0 0 4 4',
  income: 'M12 3v11M7 10l5 5 5-5M4 15v5h16v-5',
  bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
};

// What a person can pick for a category.
export const CHOICES = ['food', 'coffee', 'shopping', 'transport', 'car', 'home', 'bills', 'phone', 'health', 'family', 'clothes', 'gift',
  'travel', 'game', 'book', 'sport', 'pet', 'tools', 'salary', 'star', 'other'];

export const icon = name => h('svg', { class: 'icon', viewBox: '0 0 24 24', 'aria-hidden': 'true' }, h('path', { d: PATHS[name] ?? PATHS.other }));

// The Masrouf mark: a receipt leaving a wallet.
export const logo = () => h('svg', { class: 'logo', viewBox: '0 0 48 48', 'aria-hidden': 'true' },
  h('path', { fill: '#fff', d: 'M14 6l3 2 3.5-2 3.5 2 3.5-2 3.5 2 3-2v18H14z' }),
  h('path', { stroke: '#0c1030', 'stroke-width': '2', 'stroke-linecap': 'round', d: 'M19 13h10M19 18h7' }),
  h('path', { fill: '#171e52', d: 'M7 19h9c1 4 4 6 8 6s7-2 8-6h9v18a5 5 0 0 1-5 5H12a5 5 0 0 1-5-5z' }),
  h('circle', { cx: '35', cy: '33', r: '3.5', fill: '#ffd93d' }));
