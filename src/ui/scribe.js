// A tanuki scribe at a low desk, with an incense stick that burns down as a study goes on.
// CSS picks the open or closed eyes and the length of the stick (--left, from 1 to 0).
const FUR = ['#a5764c', '#8f6f5e', '#b98a4e'];

export const scribeSvg = i => `<svg viewBox="0 0 120 96" aria-hidden="true">
<g class="tanuki">
  <path fill="#5b3b2a" d="M31 27 27 10Q38 9 44 20zM69 27l4-17Q62 9 56 20z"/>
  <path fill="#d9a58a" d="M33 22l-2-8Q37 14 40 20zM67 22l2-8Q63 14 60 20z"/>
  <path fill="${FUR[i]}" d="M22 80Q20 52 38 48H62Q80 52 78 80z"/>
  <path fill="#f3e2c3" d="M36 80Q34 56 50 54 66 56 64 80z"/>
  <path fill="#d63a26" d="M35 50Q50 60 65 50L67 56Q50 66 33 56z"/>
  <path fill="${FUR[i]}" d="M50 14C70 14 80 28 77 39 74 50 62 53 50 53S26 50 23 39C20 28 30 14 50 14z"/>
  <path fill="#f3e2c3" d="M50 28Q58 30 64 42 60 52 50 52 40 52 36 42 42 30 50 28zM29 24Q36 18 43 23 37 25 30 29zM71 24Q64 18 57 23 63 25 70 29z"/>
  <path fill="#4a3024" d="M44 30Q36 25 28 34 25 42 32 44 40 44 45 36zM56 30Q64 25 72 34 75 42 68 44 60 44 55 36z"/>
  <g class="awake"><circle cx="38" cy="35" r="3.6" fill="#fff"/><circle cx="62" cy="35" r="3.6" fill="#fff"/><circle cx="39" cy="36.5" r="2" fill="#1d1a2b"/><circle cx="61" cy="36.5" r="2" fill="#1d1a2b"/></g>
  <path class="asleep" fill="none" stroke="#fdf3de" stroke-width="1.8" stroke-linecap="round" d="M34 36q4 3 8 0M58 36q4 3 8 0"/>
  <ellipse cx="50" cy="41" rx="4.5" ry="3.2" fill="#1d1a2b"/><path fill="none" stroke="#1d1a2b" stroke-width="1.5" stroke-linecap="round" d="M50 44v3M45 47q2.5 2.5 5 0 2.5 2.5 5 0"/>
</g>
<path fill="#5a2d25" d="M10 78h100v7H10zM16 85h8v11h-8zM96 85h8v11h-8z"/><path fill="#874538" d="M10 76h100v4H10z"/>
<g class="work">
  <path fill="#fdf3de" d="M30 70h40l5 7H25z"/><path fill="#d63a26" d="M27 69h4l-5 9h-5zM69 69h4l6 9h-5z"/>
  <path stroke="#1b2350" stroke-width="1.3" stroke-linecap="round" d="M38 72.500h9M36 75h14"/>
  <g class="brush"><path stroke="#e0b45c" stroke-width="2.2" stroke-linecap="round" d="M55 71 62 54"/><path fill="#1b2350" d="M53 75l.8-5 3 1.200z"/><circle cx="61" cy="60" r="5.5" fill="#4a3024"/></g>
  <path fill="#7fb8a4" d="M90 70h16l-2 7H92z"/>
  <path class="stick" stroke="#e8c98f" stroke-width="2.2" d="M98 70V26"/>
  <g class="ember"><circle cx="98" cy="26" r="5" fill="#ff6b45" opacity=".35"/><circle cx="98" cy="26" r="2.3" fill="#ffb15c"/><path class="smoke" fill="none" stroke="#fff8f0" stroke-width="1.5" stroke-linecap="round" opacity=".5" d="M98 21q-5-5 0-10t0-9"/></g>
</g>
</svg>`;
