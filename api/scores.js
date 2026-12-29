// The shared leaderboard: GET ?m=seymour, or ?m=daily&day=2026-12-25, or ?c=WASHED-20261226 for everybody's week and ?c=SENDIT-20261226 for a private one, or ?who=1 for who rides in this browser, and POST a score. The rules are in server/table.js; server/fair.js rides every score again before it counts. All of it lies in one private Vercel Blob store.
import { readFile, writeFile } from '../server/blob.js'; import { boards } from '../server/boards.js'; import { makeTable, makeDoor } from '../server/table.js'; import { makeFair } from '../server/fair.js';
const table = makeTable(boards), door = makeDoor(table, { log: console.log, fair: makeFair({ read: readFile, write: writeFile }, table, { log: (o) => console.log(JSON.stringify({ washed: 'fair', ...o })) }) });
export async function GET(req) { return door.GET(req); }
export async function POST(req) { return door.POST(req); }
