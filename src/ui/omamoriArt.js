import { OMAMORI } from '../data.js';

// A pouch is brocade: a ground colour with a pattern woven in gold or a lighter thread.
const WEAVES = {
  waves: '<path d="M0 8a4 4 0 0 1 8 0M2 8a2 2 0 0 1 4 0M-4 4a4 4 0 0 1 8 0M4 4a4 4 0 0 1 8 0" fill="none"/>',
  arrows: '<path d="M0 0 4 4 8 0M0 4 4 8 8 4" fill="none"/>',
  checks: '<path d="M0 0h4v4H0zM4 4h4v4H4z" stroke="none" fill="currentColor"/>',
  scales: '<path d="M4 0 8 8H0z" stroke="none" fill="currentColor"/>',
  blossom: '<g stroke="none" fill="currentColor"><circle cx="4" cy="2.200" r="1.300"/><circle cx="6" cy="3.700" r="1.300"/><circle cx="5.200" cy="6" r="1.300"/><circle cx="2.800" cy="6" r="1.300"/><circle cx="2" cy="3.700" r="1.300"/></g>',
};
const LOOKS = { // ground, thread, weave, cord
  evil:    ['#b3261c', '#e8b04a', 'arrows', '#fff3dc'],
  home:    ['#2f6e4f', '#8fcf9a', 'checks', '#ffd98a'],
  travel:  ['#2a63b8', '#9fd0ff', 'waves', '#fff3dc'],
  healing: ['#f0a9bb', '#fff0f3', 'blossom', '#d63a26'],
  victory: ['#3a2470', '#c9a2ff', 'scales', '#ffd23f'],
  ties:    ['#e2557b', '#ffd0dc', 'waves', '#fff3dc'],
  trade:   ['#c8761b', '#ffdf9a', 'arrows', '#7a1f16'],
  fortune: ['#1d7f8c', '#a6ecdf', 'blossom', '#ffd23f'],
  exams:   ['#f4ead2', '#d9a441', 'checks', '#5b3aa8'],
  wealth:  ['#e0b02c', '#fff2b0', 'scales', '#b3261c'],
};

const POUCH = 'M14 17 24 11 34 17Q38 19 38 24V50Q38 55 33 55H15Q10 55 10 50V24Q10 19 14 17z';

export function omamoriSvg(id) {
  const [ground, thread, weave, cord] = LOOKS[id], [top, bottom] = OMAMORI[id].kanji;
  return `<svg class="omamori" viewBox="0 0 48 58" aria-hidden="true">
    <defs><pattern id="weave-${id}" width="8" height="8" patternUnits="userSpaceOnUse" color="${thread}" stroke="${thread}" stroke-width=".9" opacity=".55">${WEAVES[weave]}</pattern></defs>
    <path d="${POUCH}" fill="${ground}"/><path d="${POUCH}" fill="url(#weave-${id})"/>
    <path d="M38 24V50Q38 55 33 55H30Q34 55 34 50V17Q38 19 38 24z" fill="#1b2350" opacity=".22"/>
    <path d="M24 17Q15 1 11 7T24 17Q33 1 37 7T24 17M24 17 18 24M24 17 30 24" fill="none" stroke="${cord}" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="24" cy="17" r="2.600" fill="${cord}"/>
    <rect x="16.500" y="26" width="15" height="26" rx="1.500" fill="#fdf3de"/><path d="M18 27.500h12v23H18z" fill="none" stroke="${thread}" stroke-width=".7"/>
    <g fill="#2a1a22" font-size="10.500" font-weight="900" text-anchor="middle"><text x="24" y="37.500">${top}</text><text x="24" y="48.500">${bottom}</text></g></svg>`;
}
