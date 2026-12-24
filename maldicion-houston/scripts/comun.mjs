import {existsSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
export const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const local = '/opt/pw-browsers/chromium_headless_shell';
/** undefined = Remotion descarga su propio Chrome */
export const CHROME = process.env.CHROME ?? (existsSync(local) ? local : undefined);
