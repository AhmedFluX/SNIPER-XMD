import * as __m1 from '../../common.js';
import * as __m2 from '../index.js';
import { fileURLToPath as __fileURLToPath } from 'node:url';
import { dirname as __dirnameOf } from 'node:path';
const __pick = (ns) => { const d = ns.default; return (d && (typeof d === 'object' || typeof d === 'function')) ? new Proxy(ns, { get: (t, k) => (k in t ? t[k] : d[k]) }) : ns; };
const __filename = __fileURLToPath(import.meta.url);
const __dirname = __dirnameOf(__filename);
// pdm.js - promote / demote alert in the group.   .pdm on | off
const { cmd } = __pick(__m1);
const lib = __m2.default ?? __m2;
const { hooks, brand, botId, phoneOf } = lib;
const store = lib.settings('pdm');

hooks.on('participants', async (conn, update) => {
    if (!update || !['promote', 'demote'].includes(update.action)) return;
    if (conn.userConfig && conn.userConfig.ADMIN_ACTION === 'true') return;   // the built-in alert already does it
    const s = await store.get(botId(conn));
    if (!(s.groups && s.groups[update.id])) return;
    const who = await phoneOf(conn, update.author, update.authorPn);
    const promote = update.action === 'promote';
    const mentions = []; const lines = [];
    if (update.author) mentions.push(update.author);
    for (const p of update.participants || []) {
        const jid = typeof p === 'string' ? p : p.id;
        const pn = typeof p === 'string' ? null : p.phoneNumber;
        mentions.push(jid);
        lines.push(brand.field(promote ? 'new admin' : 'removed admin', '@' + await phoneOf(conn, jid, pn)));
    }
    await conn.sendMessage(update.id, {
        text: brand.card(promote ? `👑 ${brand.smallCaps('promoted')}` : `⬇️ ${brand.smallCaps('demoted')}`, [
            brand.field('by', update.author ? '@' + who : 'ᴜɴᴋɴᴏᴡɴ'), ...lines
        ]),
        mentions
    });
}, 'pdm');

cmd({
    pattern: 'pdm', alias: ['promotedemote', 'adminalert'], desc: 'Alert when someone is promoted or demoted', category: 'group', react: '👑', filename: __filename
}, async (conn, mek, m, { from, args, reply, isGroup, isAdmins, isCreator }) => {
    if (!isGroup) return reply(brand.error('ɢʀᴏᴜᴘ ᴏɴʟʏ ᴄᴏᴍᴍᴀɴᴅ.'));
    if (!isAdmins && !isCreator) return reply(brand.error('ᴀᴅᴍɪɴ ᴘᴇʀᴍɪssɪᴏɴ ʀᴇǫᴜɪʀᴇᴅ.'));
    const id = botId(conn);
    const s = await store.get(id);
    s.groups = s.groups || {};
    const sub = (args[0] || '').toLowerCase();
    if (sub === 'on') { s.groups[from] = true; await store.save(id); return reply(brand.success('ᴘʀᴏᴍᴏᴛᴇ / ᴅᴇᴍᴏᴛᴇ ᴀʟᴇʀᴛ ᴏɴ')); }
    if (sub === 'off') { delete s.groups[from]; await store.save(id); return reply(brand.success('ᴘʀᴏᴍᴏᴛᴇ / ᴅᴇᴍᴏᴛᴇ ᴀʟᴇʀᴛ ᴏғғ')); }
    return reply(brand.card(`👑 ${brand.smallCaps('pdm')}`, [brand.field('status', s.groups[from] ? 'on ✅' : 'off ❌'), '', '.pdm on', '.pdm off']));
});
