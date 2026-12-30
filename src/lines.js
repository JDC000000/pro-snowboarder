// More of what the hosts say, each with a small voice file of its own in assets/lines, fetched when it is said. The words are in tools/win_lines.txt; tools/band_build.py makes the voices and this table. src/host.js puts them among its own LINES.
export const MORE = [
  { id: 'win12', who: 'G', kind: 'win', say: 'Don\'t forget: second place is the first loser!', at: [0, 3.008], own: 1 },
  { id: 'win13', who: 'H', kind: 'win', say: 'Limits? We don\'t need no stinking limits. Party is on!', at: [0, 3.723], own: 1 },
  { id: 'win14', who: 'G', kind: 'win', say: 'If you can\'t win, don\'t play. Shirts off, party on!', at: [0, 3.217], own: 1, adult: 1 },
  { id: 'win15', who: 'H', kind: 'win', say: 'Lessons come from competition. Fear isn\'t one. Boots off, party on!', at: [0, 4.854], own: 1 },
  { id: 'win16', who: 'G', kind: 'win', say: 'Fear kills more people than time. Let\'s get wild!', at: [0, 3.218], own: 1 },
  { id: 'win17', who: 'H', kind: 'win', say: 'All men are legends in their own heads. And now, we rock!', at: [0, 3.909], own: 1 },
  { id: 'win18', who: 'G', kind: 'win', say: 'Champion only precedes pain in the dictionary. No fear!', at: [0, 3.925], own: 1 },
  { id: 'win19', who: 'H', kind: 'win', say: 'I fear no beer. Turn it up!', at: [0, 2.254], own: 1, drink: 1 },
  { id: 'win20', who: 'G', kind: 'win', say: 'You don\'t need luck if you\'re good. Nice run!', at: [0, 2.549], own: 1 },
];
