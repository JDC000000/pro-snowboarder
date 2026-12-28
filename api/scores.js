// The shared leaderboard: GET ?m=seymour, or ?m=daily&day=2026-12-25, or ?c=WASHED-20261226 for everybody's week and ?c=SENDIT-20261226 for a private one, or ?who=1 for who rides in this browser, and POST a score. The rules are in server/table.js; this keeps the boards in one private Vercel Blob store.
import { readFile, writeFile } from '../server/blob.js';
import { makeTable, makeDoor, WAS } from '../server/table.js';

const path = (id) => (id.startsWith('week/') ? `${id}.json` : `boards/${id}.json`);
const store = {
  async read(id) { const now = await readFile(path(id)); return now.file || !WAS[id] ? now : { file: (await readFile(path(WAS[id]))).file, tag: null }; },
  write: (id, file, tag) => writeFile(path(id), file, tag),
};
const door = makeDoor(makeTable(store), { log: console.log });
export async function GET(req) { return door.GET(req); }
export async function POST(req) { return door.POST(req); }
