import * as __m1 from '../../common.js';
import * as __m2 from '../index.js';
import { fileURLToPath as __fileURLToPath } from 'node:url';
import { dirname as __dirnameOf } from 'node:path';
const __pick = (ns) => { const d = ns.default; return (d && (typeof d === 'object' || typeof d === 'function')) ? new Proxy(ns, { get: (t, k) => (k in t ? t[k] : d[k]) }) : ns; };
const __filename = __fileURLToPath(import.meta.url);
const __dirname = __dirnameOf(__filename);
// antipm.js - auto block unknown people who message the bot's number in private chat
// .antipm on|off|status | allow [number] | remove [number] | list | msg <text> | autoallow on|off
const { cmd } = __pick(__m1);
const lib = __m2.default ?? __m2;
const { hooks, brand, isOwner, botId, msgutils } = lib;
const store = lib.settings('antipm');
const num = msgutils.num;

hooks.on('upsert', async (conn, mek) => {
    const jid = mek.key && mek.key.remoteJid;
    if (!jid || jid.endsWith('@g.us') || jid.endsWith('@broadcast') || jid.endsWith('@newsletter')) return;
    const id = botId(conn);
    const s = await store.get(id);
    s.allowed = s.allowed || [];
    const mine = [num(jid), num(mek.key.remoteJidAlt)].filter(Boolean);

    if (mek.key.fromMe) {
        // a chat YOU start/answer by hand is trusted (messages sent by the bot itself do not count)
        if (s.autoAllow === false || !mek.message) return;
        setTimeout(async () => {
            try {
                if (global.AHMED && global.AHMED.isBotSent(mek.key.id)) return;
                let changed = false;
                for (const n of mine) if (!s.allowed.includes(n)) { s.allowed.push(n); changed = true; }
                if (changed) await store.save(id);
            } catch (e) { /* ignore */ }
        }, 1500);
        return;
    }
    if (!s.enabled || !mek.message) return;
    if (await isOwner(conn, jid, mek.key.remoteJidAlt)) return;
    if (mine.some((n) => s.allowed.includes(n))) return;

    mek.__stop = true;                       // do not run any command from an unknown person
    if (s.msg) await conn.sendMessage(jid, { text: s.msg + '\n\n' + brand.FOOTER }).catch(() => {});
    await conn.updateBlockStatus(jid, 'block');
    console.log(`🚫 antipm blocked ${mine[0]}`);
}, 'antipm');

cmd({
    pattern: 'antipm', alias: ['antidm'], desc: 'Auto block unknown users in private chat', category: 'owner', react: '🛡️', filename: __filename
}, async (conn, mek, m, { from, q, args, reply, isCreator, isGroup }) => {
    if (!isCreator) return reply(brand.error('ᴏᴡɴᴇʀ ᴏɴʟʏ ᴄᴏᴍᴍᴀɴᴅ.'));
    const id = botId(conn);
    const s = await store.get(id);
    s.allowed = s.allowed || [];
    const sub = (args[0] || '').toLowerCase();
    const target = () => {
        const given = (args[1] || '').replace(/\D/g, '');
        if (given) return given;
        const quoted = msgutils.getQuoted(mek);
        if (quoted && quoted.participant) return num(quoted.participant);
        if (!isGroup) return num(mek.key.remoteJidAlt || from);
        return '';
    };
    const show = () => reply(brand.card(`🛡️ ${brand.smallCaps('anti-pm')}`, [
        brand.field('status', s.enabled ? 'on ✅' : 'off ❌'),
        brand.field('allowed', s.allowed.length),
        brand.field('auto allow', s.autoAllow === false ? 'off' : 'on'),
        '',
        `${brand.smallCaps('use')} : .antipm on | off | allow | remove | list | msg | autoallow`
    ]));

    if (sub === 'on' || sub === 'off') { s.enabled = sub === 'on'; await store.save(id); return reply(brand.success(`ᴀɴᴛɪᴘᴍ ${sub === 'on' ? 'ᴇɴᴀʙʟᴇᴅ' : 'ᴅɪsᴀʙʟᴇᴅ'}`)); }
    if (sub === 'allow') { const n = target(); if (!n) return reply(brand.error('.antipm allow 923xxxxxxxxx')); if (!s.allowed.includes(n)) s.allowed.push(n); await store.save(id); return reply(brand.success(`ᴀʟʟᴏᴡᴇᴅ: ${n}`)); }
    if (sub === 'remove' || sub === 'del') { const n = target(); s.allowed = s.allowed.filter((x) => x !== n); await store.save(id); return reply(brand.success(`ʀᴇᴍᴏᴠᴇᴅ: ${n}`)); }
    if (sub === 'list') return reply(brand.card(`📋 ${brand.smallCaps('allowed')}`, s.allowed.length ? s.allowed.slice(0, 100).map((n) => `◦ ${n}`) : ['ɴᴏɴᴇ']));
    if (sub === 'msg') { s.msg = args.slice(1).join(' ').trim(); await store.save(id); return reply(brand.success(s.msg ? 'ʙʟᴏᴄᴋ ᴍᴇssᴀɢᴇ sᴇᴛ' : 'ʙʟᴏᴄᴋ ᴍᴇssᴀɢᴇ ʀᴇᴍᴏᴠᴇᴅ')); }
    if (sub === 'autoallow') { s.autoAllow = (args[1] || '').toLowerCase() !== 'off'; await store.save(id); return reply(brand.success(`ᴀᴜᴛᴏ ᴀʟʟᴏᴡ ${s.autoAllow ? 'ᴏɴ' : 'ᴏғғ'}`)); }
    return show();
});
