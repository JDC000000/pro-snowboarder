// The Royal Sundowners lines: on one ride of every two, one of the hosts says something about the band, in a quiet stretch between features, or at the party if the hill gave no such moment. The words are in tools/band_lines.txt, tools/band_build.py makes the voices and this table. Each line is a small file of its own, fetched only on the ride that uses it.
// song: 'playing' = only while a song of theirs is heard, or the id of the one song it is about. adult and drink: left out in family mode.
export const BAND = [
  { id: 'band1', who: 'H', kind: 'band', say: 'Love this track by the Royal Sundowners!', at: [0, 2.765], song: 'playing' },
  { id: 'band2', who: 'G', kind: 'band', say: 'Take It To Go! I got married to this song by the Royal Sundowners!', at: [0, 4.088], song: 'togo' },
  { id: 'band3', who: 'H', kind: 'band', say: 'I saw the Royal Sundowners at Coachella!', at: [0, 2.669] },
  { id: 'band4', who: 'G', kind: 'band', say: 'I love when Michael Jackson covers the Royal Sundowners!', at: [0, 3.680] },
  { id: 'band5', who: 'H', kind: 'band', say: 'I love the beat on this song. That\'s the Royal Sundowners!', at: [0, 3.694], song: 'playing' },
  { id: 'band6', who: 'G', kind: 'band', say: 'Yet another great hit by the Royal Sundowners!', at: [0, 2.926], song: 'playing' },
  { id: 'band7', who: 'H', kind: 'band', say: 'The Royal Sundowners. This is the soundtrack of my life!', at: [0, 3.889], song: 'playing' },
  { id: 'band9', who: 'H', kind: 'band', say: 'The Royal Sundowners signed my chest. I haven\'t showered since!', at: [0, 4.169], adult: 1 },
  { id: 'band11', who: 'H', kind: 'band', say: 'Turn up the Royal Sundowners! The avalanche can wait!', at: [0, 3.578], song: 'playing' },
  { id: 'band12', who: 'G', kind: 'band', say: 'I named my first kid Lucky Ticket. Thanks, Royal Sundowners!', at: [0, 4.288] },
  { id: 'band14', who: 'G', kind: 'band', say: 'I\'m asking you: is anybody better than the Royal Sundowners?', at: [0, 3.873] },
  { id: 'band15', who: 'H', kind: 'band', say: 'Royal Sundowners on repeat. My neighbours moved out!', at: [0, 3.761] },
];
const FIRST = 12, CALM = 5, NEAR = 3.5, PARTY = 5; // seconds: into the ride; since the last word; to the next feature; after the line, at the party
// said: { id: how often ever, turn: 1 when the last ride that could have one had it }. A ride that ends before the line was said still owes it, so it stays one in two.
export function makeBand({ said = {}, dice = Math.random } = {}) {
  let due = false, from = 0;
  const pick = (family, song) => { const fit = BAND.filter((l) => !(family && (l.adult || l.drink)) && (!l.song || song && (l.song === 'playing' || l.song === song))), low = Math.min(...fit.map((l) => said[l.id] || 0)), best = fit.filter((l) => (said[l.id] || 0) === low); return best[Math.floor(dice() * best.length)] || null; };
  return { said, get due() { return due; },
    ride() { if (said.turn) { said.turn = 0; due = false; } else due = true; from = FIRST + 14 * dice(); },
    // now: { t: ride seconds, still: seconds since anybody spoke, ground, eta: seconds to the next feature, party: seconds since the line, or -1, family, song: the id of the song that is heard, or null } -> the line, or null
    offer(now) {
      if (!due || now.still < CALM) return null; if (now.party >= 0 ? now.party < PARTY || now.party > 11 : now.t < from || !now.ground || now.eta < NEAR) return null;
      const l = pick(now.family, now.song); if (!l) return null; due = false; said.turn = 1; said[l.id] = (said[l.id] || 0) + 1; return l;
    } };
}
