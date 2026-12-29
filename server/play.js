// The door of api/play.js: POST { w: 'ride' } gives a ticket, { w: 'count' } counts, { w: 'mail' } keeps or clears an address. Nothing that comes in is ever given back.
const say = (status, body) => Response.json(body, { status, headers: { 'cache-control': 'private, no-store' } }), who = (req) => (req.headers.get('x-vercel-forwarded-for') || req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for') || '').split(',')[0].trim(); // used only to count, never kept
export const makePlay = (fair, count) => async (req) => {
  try {
    const from = req.headers.get('origin'), host = req.headers.get('host'); if (!from || !URL.canParse(from) || new URL(from).host !== host) return say(400, { error: 'only from the game' }); const text = await req.text(); if (text.length > 1200) return say(400, { error: 'too long' }); let b; try { b = JSON.parse(text); } catch { return say(400, { error: 'not a signal' }); }
    if (b?.w === 'ride') { const t = await fair.ticket(who(req), b); return t ? say(200, { t }) : say(429, { error: 'too many, try later' }); }
    if (b?.w === 'count') return say(await count.signal(b, who(req), req.headers.get('user-agent') || '', b.e === 1) ? 200 : 429, {});
    if (b?.w === 'mail') { const no = await count.mail(b, who(req)); return say(no === 'bad' ? 400 : no ? 429 : 200, no ? { error: no } : { ok: true }); } return say(400, { error: 'not a signal' });
  } catch (e) { console.error('play', e?.name, e?.message); return say(503, { error: 'try later' }); }
};
