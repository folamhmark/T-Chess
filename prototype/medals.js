// The face and its bevels sit on the rounded hexagonal plates from the mockup.
// Separate paths let the same die cast a silver preview and a coloured medal.
const symbols = {
  pawn: '<path d="M12 14a6.6 6.6 0 1 1 8 0h2a1.6 1.6 0 0 1 0 3.2h-1c0 3.6 1.4 5.7 4 7.5H7c2.6-1.8 4-3.9 4-7.5h-1a1.6 1.6 0 0 1 0-3.2Z M6 26h20a1.7 1.7 0 0 1 0 3.4H6A1.7 1.7 0 0 1 6 26"/>',
  target:
    '<path fill-rule="evenodd" d="M16 2a14 14 0 1 1 0 28 14 14 0 1 1 0-28m0 4a10 10 0 1 0 0 20 10 10 0 1 0 0-20m0 3a7 7 0 1 1 0 14 7 7 0 1 1 0-14m0 3a4 4 0 1 0 0 8 4 4 0 1 0 0-8"/><circle cx="16" cy="16" r="2"/>',
  book: '<path d="M2 5c4-1.5 9-.7 13 2v21c-4-2.7-8-3.5-13-2ZM30 5c-4-1.5-9-.7-13 2v21c4-2.7 8-3.5 13-2Z"/>',
  knight:
    '<path fill-rule="evenodd" d="M5 26h22l1 4H4ZM8 24c1-5 7-6 7-11l-7 5-4-3 6-9 4-1 1-4 4 3C27 7 27 16 26 24Zm4-16a1.4 1.4 0 1 0 0 2.8A1.4 1.4 0 1 0 12 8"/>',
  rook: '<path d="M4 3h5v5h4V3h6v5h4V3h5v9l-4 3H8l-4-3Zm5 13.5h14l1.5 8h-17ZM6 26h20l1.5 4h-23Z"/>',
  swords:
    '<path d="m3 2 6 2 16 17-4 4L4 8Zm26 0-6 2-6 6 4 4 7-6ZM11 17l-5 5 4 4 5-5Z"/><path d="m18 26 8-8M6 18l8 8m-5-3-5 5m19-5 5 5" stroke="inherit" stroke-width="3.7" stroke-linecap="round" fill="none"/>',
  queen:
    '<path d="m2 10 8 5 6-11 6 11 8-5-5 13H7ZM7 25h18v4H7Z"/><circle cx="2.5" cy="9" r="2.4"/><circle cx="29.5" cy="9" r="2.4"/><circle cx="16" cy="4" r="2.4"/>',
  cup: '<path fill-rule="evenodd" d="M7 3h18v3h6c0 9-3 12-10 13l-3 2v4h4l3 4H7l3-4h4v-4l-3-2C4 18 1 15 1 6h6Zm0 6H4c0 4 2 6 5 7Zm18 0h3c0 4-2 6-5 7Z"/>',
  bishop:
    '<path d="M14 5a2.5 2.5 0 1 1 4 0l2 2-6 7 2 1.6 6-6.5c4 5.5 3 9.5-1 12H11C5 17 7 11 14 5ZM9 22.5h14l1 3H8ZM5 27h22l1 3H4Z"/>',
  bolt: '<path d="M17 1h9l-7 11h9L10 31l4-13H5Z"/>',
};

export function medal(title, detail = false) {
  const { id, goal, glyph, earned, metal } = title;
  const won = earned != null;
  const plate = !glyph ? 'special-hex' : id === 'games' ? 'monthly-hex' : 'monthly-base';
  const uid = (detail ? 'large-' : 'medal-') + id;
  const colour = won ? metal : glyph ? '#afbed0' : '#ffcc47';
  const hex =
    'M31 2Q35 0 39 2L65 17Q69 19 69 23V55Q69 59 65 61L39 76Q35 78 31 76L5 61Q1 59 1 55V23Q1 19 5 17Z';
  const gradient = (name, stops) =>
    `<linearGradient id="${uid}-${name}" x2="0.45" y2="1">${stops.map(([offset, c]) => `<stop offset="${offset}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  const paint = (name) => 'url(#' + uid + '-' + name + ')';
  const stamp = glyph
    ? `<g transform="translate(15 19) scale(1.25)">${symbols[glyph]}</g>`
    : `<text x="35" y="51" text-anchor="middle" font-family="Inter,sans-serif" font-size="32" letter-spacing="-.5" font-weight="830">${goal}</text>`;
  return `<span aria-hidden="true" class="medal ${glyph ? '' : 'big'} ${won ? 'earned' : ''}" style="--metal:${colour}">
    <img alt="" src="assets/${plate}.svg" draggable="false">
    <svg viewBox="0 0 70 78" xmlns="http://www.w3.org/2000/svg">
    <defs>
      ${gradient('edge', [
        [0, 'var(--dark)'],
        [0.12, 'var(--light)'],
        [0.26, 'white'],
        [0.43, 'var(--metal)'],
        [0.64, 'var(--dark)'],
        [0.84, 'var(--light)'],
        [1, 'var(--dark)'],
      ])}
      ${gradient('face', [
        [0, 'var(--light)'],
        [0.36, 'var(--metal)'],
        [0.68, 'var(--mid)'],
        [1, 'var(--light)'],
      ])}
      ${gradient('highlight', [
        [0, 'white'],
        [0.6, 'var(--light)'],
        [1, 'var(--metal)'],
      ])}
      <path id="${uid}-hex" d="${hex}"/>
      <g id="${uid}-stamp">${stamp}</g>
    </defs>
    <use href="#${uid}-hex" fill="${paint('edge')}" stroke="var(--mid)" stroke-width="1.25"/>
    <g transform="translate(35 39) scale(.91) translate(-35 -39)">
      <use href="#${uid}-hex" fill="${paint('face')}" stroke="var(--dark)" stroke-width="1.3"/>
      <use href="#${uid}-hex" transform="translate(2 2.4) scale(.94)" fill="none" stroke="var(--light)" stroke-width="1.4"/>
    </g>
    <path d="M7 23Q7 22 10 20L33 7Q35 6 37 7L60 20L7 43Z" fill="white" opacity=".19"/>
    <g stroke-width="${glyph ? '.55' : '1'}" stroke-linejoin="round">
      <use href="#${uid}-stamp" y="3" fill="var(--dark)" stroke="var(--dark)"/>
      <use href="#${uid}-stamp" y="1.4" fill="var(--mid)" stroke="var(--mid)"/>
      <use href="#${uid}-stamp" fill="${paint('highlight')}" stroke="var(--light)"/>
    </g>
    <path d="M31 9 10 21Q7 22 7 25V32" fill="none" stroke="white" stroke-opacity=".8" stroke-linecap="round" stroke-width="1.6"/>
    </svg>
    ${won ? '<i>✓</i>' : ''}
  </span>`;
}
