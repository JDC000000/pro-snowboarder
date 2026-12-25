// Two players: a score to beat, carried in the address after the #, and Pass the board, taking turns on one laptop. Plain sums, no page.
import { HEIR } from './terrain.js';
const TOP = 9999999;
export const cleanNick = (s) => String(s ?? '').normalize('NFD').replace(/[^A-Za-z]/g, '').slice(0, 10).toUpperCase(); // plain letters only: it comes from a stranger's address bar
// '#beat=seymour.31200.sunset.ACE'. The light and the name may be left out. Anything else in it is dropped, anything odd is refused.
export function readBeat(hash, mountains, moods, day = '') {
  const m = /(?:^#|[#&])beat=([a-z0-9-]{1,40})\.(\d{1,7})((?:\.[A-Za-z]{1,16}){0,2})(?:&|$)/.exec(String(hash || '').slice(0, 200)); if (!m) return null; const id = HEIR[m[1]] || m[1], n = m[2], points = Math.min(TOP, parseInt(n, 10)), more = m[3].split('.').filter(Boolean); if (!(points > 0)) return null;
  const daily = /^daily-(\d{4})(\d\d)(\d\d)$/.exec(id), date = daily ? daily.slice(1).join('-') : ''; if (!daily && !mountains.some((q) => q.id === id)) return null; let mood = ''; if (more.length && moods.includes(more[0].toLowerCase())) mood = more.shift().toLowerCase();
  return { id: daily ? 'daily' : id, date, points, mood, nick: cleanNick(more[0]), old: !!daily && date !== day };
}
export const beatHash = ({ id, date = '', points, mood = '', nick = '' }) => `#beat=${[id === 'daily' ? `daily-${date.replaceAll('-', '')}` : id, Math.max(0, Math.min(TOP, Math.round(points))), mood, cleanNick(nick)].filter((v) => v !== '').join('.')}`;
export const beatLink = (href, what) => (/^https?:/.test(href) ? href.split(/[?#]/)[0] + beatHash(what) : ''); // a copy opened from a file has no address to share
// Two players, the same mountain, best of three. The one who lost a round goes first in the next, so the last word is earned.
export function makeDuel(names = [], best = 3) {
  const who = [0, 1].map((i) => String(names[i] || '').replace(/[^\p{L}\p{N} .'-]/gu, '').trim().slice(0, 12) || `Player ${i + 1}`), rounds = [[null, null]], wins = [0, 0]; if (who[0] === who[1]) who[1] = `${who[1].slice(0, 10)} 2`; let first = 0, turn = 0, need = Math.ceil(best / 2);
  const d = {
    names: who, rounds, wins, get round() { return rounds.length; }, get best() { return best; }, get up() { return turn ? 1 - first : first; }, get target() { return turn ? rounds.at(-1)[first] : 0; }, get winner() { return wins[0] >= need ? 0 : wins[1] >= need ? 1 : -1; },
    // files a score. Returns { who, points, over: the round is done, won: 0 or 1, -1 a tie, winner }
    score(points) { if (d.winner >= 0) return null; const r = rounds.at(-1), me = d.up; r[me] = Math.max(0, Math.round(points) || 0); if (!turn) { turn = 1; return { who: me, points: r[me], over: false, won: -1, winner: -1 }; }
      const won = r[0] === r[1] ? -1 : r[0] > r[1] ? 0 : 1; if (won >= 0) { wins[won]++; first = 1 - won; } turn = 0; const winner = d.winner, out = { who: me, points: r[me], over: true, won, winner, last: [...r] }; if (winner < 0) rounds.push([null, null]); return out; }, // a tied round is ridden again
  }; return d;
}
