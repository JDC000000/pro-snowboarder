// Where each board lies in the store. An old mountain's board stands on the zone that took its place until that has one of its own.
import { readFile, writeFile } from './blob.js'; import { WAS } from './table.js';
const path = (id) => (id.startsWith('week/') ? `${id}.json` : `boards/${id}.json`);
export const boards = { async read(id) { const now = await readFile(path(id)); return now.file || !WAS[id] ? now : { file: (await readFile(path(WAS[id]))).file, tag: null }; }, write: (id, file, tag) => writeFile(path(id), file, tag) };
