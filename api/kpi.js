// The owner's numbers: GET with the key in x-washed-key gives them all, POST { ride, do: 'let' | 'out' } settles one ride. The rules are in server/kpi.js and server/fair.js.
import { readFile, writeFile } from '../server/blob.js'; import { makeTable } from '../server/table.js'; import { makeFair } from '../server/fair.js'; import { makeOwner } from '../server/owner.js'; import { KEY_HASH } from '../server/kpi-key.js';
import { boards } from '../server/boards.js';
const store = { read: readFile, write: writeFile }, owner = makeOwner(store, makeFair(store, makeTable(boards)), KEY_HASH);
export async function GET(req) { return owner(req); }
export async function POST(req) { return owner(req); }
