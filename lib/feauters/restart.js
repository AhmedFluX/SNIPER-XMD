import * as __m1 from '../../common.js';
import * as __m2 from 'axios';
import * as __m3 from '../index.js';
import { fileURLToPath as __fileURLToPath } from 'node:url';
import { dirname as __dirnameOf } from 'node:path';
const __pick = (ns) => { const d = ns.default; return (d && (typeof d === 'object' || typeof d === 'function')) ? new Proxy(ns, { get: (t, k) => (k in t ? t[k] : d[k]) }) : ns; };
const __filename = __fileURLToPath(import.meta.url);
const __dirname = __dirnameOf(__filename);
// restart.js - .restart  (Heroku / PM2 / VPS)
// Heroku: add Config Vars HEROKU_API_KEY and HEROKU_APP_NAME for a clean dyno restart.
// Without them the process just exits and Heroku / PM2 start it again automatically.
const { cmd } = __pick(__m1);
const axios = __m2.default ?? __m2;
const { brand } = __pick(__m3);

cmd({
    pattern: 'restart', alias: ['reboot'], desc: 'Restart the bot', category: 'owner', react: '🔄', filename: __filename
}, async (conn, mek, m, { reply, isRealOwner, isCreator }) => {
    if (!isRealOwner && !isCreator) return reply(brand.error('ᴏᴡɴᴇʀ ᴏɴʟʏ ᴄᴏᴍᴍᴀɴᴅ.'));
    await reply(brand.card(`🔄 ${brand.smallCaps('restarting')}`, ['ʙᴏᴛ ᴡɪʟʟ ʙᴇ ʙᴀᴄᴋ ɪɴ ᴀ ғᴇᴡ sᴇᴄᴏɴᴅs.']));
    setTimeout(async () => {
        const key = process.env.HEROKU_API_KEY;
        const app = process.env.HEROKU_APP_NAME || process.env.APP_NAME;
        if (key && app) {
            try {
                await axios.delete(`https://api.heroku.com/apps/${app}/dynos`, {
                    headers: { Accept: 'application/vnd.heroku+json; version=3', Authorization: `Bearer ${key}` }, timeout: 15000
                });
                return;
            } catch (e) { console.error('Heroku restart API failed, exiting instead:', e.message); }
        }
        process.exit(0);
    }, 2000);
});
