// A crumb on the path: where the page is, written down as it goes, and wiped when it is put away. A phone that runs out of memory closes a page without a word and opens it again;
// then the crumb is still there, the next start is lighter, and the owner hears of it through the ordinary crash note. Nothing about the player is in it.
const KEY = 'video-part-crumb', SOON = 180e3, DAY = 864e5; // SOON: a page that ended longer ago than this may have ended any way
// about: what the page can say of itself that helps to find out why, { v: version, l: how light, r: rides so far, z: changes of zone, g: nets, p: pictures }. b: when it was last shown again, h: how many seconds it had been away then.
export function makeCrumb({ about = () => ({}), store = (() => { try { return globalThis.localStorage; } catch { return null; } })(), now = Date.now } = {}) {
  let o = {}; try { o = JSON.parse(store.getItem(KEY)) || {}; } catch { /* storage may be blocked, or this is the first visit */ }
  const live = o.live, twin = live && live.at === 'loading' && now() - live.t0 < 3000 /* Chrome on an iPhone can open the page twice in the same moment: the other one is still loading, and nothing was closed */, gone = live && !twin && now() - live.t >= 0 && now() - live.t < SOON ? { at: String(live.at), zone: String(live.zone || ''), secs: Math.round((live.t - live.t0) / 1000), n: 0, v: String(live.v || ''), more: [live.l >= 0 && `lite ${+live.l}`, live.r >= 0 && `${+live.r} rides`, live.z >= 0 && `${+live.z} zones`, live.g > 0 && `${+live.g} nets, ${+live.p} pictures`, live.b > 0 && `${Math.max(0, Math.round((live.t - live.b) / 1000))} s after it was shown again, ${+live.h || 0} s away`].filter(Boolean).join(', ') } : null;
  let n = Number.isInteger(o.n) && now() - o.last < DAY ? Math.min(3, o.n) : 0, last = o.last || 0, t0 = now(), at = 'loading', zone = '', away = false, left = 0, b = 0, h = 0; if (gone) { gone.n = n = Math.min(3, n + 1); last = now(); }
  const write = () => { let q = {}; try { q = about() || {}; } catch { /* not up yet */ } try { store.setItem(KEY, JSON.stringify({ n, last, live: away ? null : { at, zone, t0, t: now(), ...q, ...(b && { b, h }) } })); } catch { /* then there is no guard */ } };
  write();
  return {
    level: n, gone, // level: how much lighter to start, 0 to 3. gone: { at, zone, secs, n } when the last page ended by itself
    get line() { return gone && `The page was closed by the phone during ${gone.at}${gone.zone ? ` on ${gone.zone}` : ''} after ${gone.secs} s. Time ${gone.n} in a day, started lighter${gone.more ? `. ${gone.more}` : ''}`; },
    lighter() { n = Math.min(3, n + 1); last = now(); write(); }, // the phone took the picture away: it holds too much, so the next start holds less
    say(a, z = zone) { if (a === at && z === zone) return; at = a; zone = z; write(); }, beat: write, // beat: still here, now and then
    away(on = true) { if (on && !away) left = now(); if (!on && away) { b = now(); h = Math.round((b - left) / 1000); } away = on; write(); }, // out of sight or closed: what happens to it now is nobody's fault
  };
}
