import * as __m1 from '../../common.js';
import * as __m2 from '../index.js';
import { fileURLToPath as __fileURLToPath } from 'node:url';
import { dirname as __dirnameOf } from 'node:path';
const __pick = (ns) => { const d = ns.default; return (d && (typeof d === 'object' || typeof d === 'function')) ? new Proxy(ns, { get: (t, k) => (k in t ? t[k] : d[k]) }) : ns; };
const __filename = __fileURLToPath(import.meta.url);
const __dirname = __dirnameOf(__filename);
// antigroupmention.js - someone mentions this group in their STATUS -> delete / warn / kick
// .antigroupmention delete | warn | kick | off | limit <n> | status
const { cmd } = __pick(__m1);
const lib = __m2.default ?? __m2;
const { hooks, brand, isOwner, botId, groupInfo, msgutils, phoneOf } = lib;
const store = lib.settings('antigroupmention');

const isGroupMention = (message) => msgutils.layers(message).some(({ content }) =>
    content.groupStatusMentionMessage || content.statusMentionMessage || content.groupMentionedMessage);

const asked = new Map();
hooks.on('upsert', async (conn, mek) => {
    const jid = mek.key && mek.key.remoteJid;
    if (!jid || !jid.endsWith('@g.us') || mek.key.fromMe || !mek.message) return;
    if (!isGroupMention(mek.message)) return;
    const id = botId(conn);
    const s = await store.get(id);
    const g = s.groups && s.groups[jid];
    if (!g || !g.mode) return;
    const sender = mek.key.participant;
    const senderPn = mek.key.participantAlt;
    if (await isOwner(conn, sender, senderPn)) return;
    const gi = await groupInfo(conn, jid);
    if (gi.isAdmin(sender, senderPn)) return;
    if (!gi.botIsAdmin) {
        if (Date.now() - (asked.get(jid) || 0) > 600000) {
            asked.set(jid, Date.now());
            await conn.sendMessage(jid, { text: brand.card(`🛡️ ${brand.smallCaps('protection')}`, ['ᴍᴀᴋᴇ ᴛʜᴇ ʙᴏᴛ ᴀɴ ᴀᴅᴍɪɴ ᴛᴏ ᴅᴇʟᴇᴛᴇ ɢʀᴏᴜᴘ ᴍᴇɴᴛɪᴏɴs.']) }).catch(() => {});
        }
        return;
    }
    await conn.sendMessage(jid, { delete: mek.key }).catch(() => {});
    const n = await phoneOf(conn, sender, senderPn);
    const mentions = sender ? [sender] : [];
    if (g.mode === 'delete') {
        return conn.sendMessage(jid, { text: brand.card(`🚫 ${brand.smallCaps('group mention')}`, [`@${n} ᴅᴏ ɴᴏᴛ ᴍᴇɴᴛɪᴏɴ ᴛʜɪs ɢʀᴏᴜᴘ ɪɴ sᴛᴀᴛᴜs.`, 'ᴍᴇssᴀɢᴇ ᴅᴇʟᴇᴛᴇᴅ.']), mentions });
    }
    if (g.mode === 'kick') {
        await conn.sendMessage(jid, { text: brand.card(`🚫 ${brand.smallCaps('group mention')}`, [`@${n} ʀᴇᴍᴏᴠᴇᴅ ғᴏʀ ᴍᴇɴᴛɪᴏɴɪɴɢ ᴛʜɪs ɢʀᴏᴜᴘ.`]), mentions }).catch(() => {});
        return conn.groupParticipantsUpdate(jid, [sender], 'remove').catch(() => {});
    }
    // warn
    g.warns = g.warns || {};
    g.warns[n] = (g.warns[n] || 0) + 1;
    const limit = g.limit || 3;
    if (g.warns[n] >= limit) {
        delete g.warns[n]; await store.save(id);
        await conn.sendMessage(jid, { text: brand.card(`🚨 ${brand.smallCaps('removed')}`, [`@${n} ʀᴇᴀᴄʜᴇᴅ ${limit}/${limit} ᴡᴀʀɴɪɴɢs.`]), mentions }).catch(() => {});
        return conn.groupParticipantsUpdate(jid, [sender], 'remove').catch(() => {});
    }
    await store.save(id);
    return conn.sendMessage(jid, { text: brand.card(`⚠️ ${brand.smallCaps('warning')} ${g.warns[n]}/${limit}`, [`@${n} ᴅᴏ ɴᴏᴛ ᴍᴇɴᴛɪᴏɴ ᴛʜɪs ɢʀᴏᴜᴘ ɪɴ sᴛᴀᴛᴜs.`]), mentions });
}, 'antigroupmention');

cmd({
    pattern: 'antigroupmention', alias: ['antigm', 'antigmention', 'antimention'], desc: 'Action on status group mentions: delete / warn / kick',
    category: 'group', react: '🛡️', filename: __filename
}, async (conn, mek, m, { from, args, reply, isGroup, isAdmins, isCreator, isBotAdmins }) => {
    if (!isGroup) return reply(brand.error('ɢʀᴏᴜᴘ ᴏɴʟʏ ᴄᴏᴍᴍᴀɴᴅ.'));
    if (!isAdmins && !isCreator) return reply(brand.error('ᴀᴅᴍɪɴ ᴘᴇʀᴍɪssɪᴏɴ ʀᴇǫᴜɪʀᴇᴅ.'));
    const id = botId(conn);
    const s = await store.get(id);
    s.groups = s.groups || {};
    const g = s.groups[from] = s.groups[from] || {};
    const sub = (args[0] || '').toLowerCase();
    if (['delete', 'warn', 'kick'].includes(sub)) {
        g.mode = sub; await store.save(id);
        return reply(brand.card(`🛡️ ${brand.smallCaps('anti group mention')}`, [brand.field('mode', sub), isBotAdmins ? 'ʙᴏᴛ ɪs ᴀᴅᴍɪɴ ✅' : '⚠️ ᴍᴀᴋᴇ ᴛʜᴇ ʙᴏᴛ ᴀᴅᴍɪɴ']));
    }
    if (sub === 'on') { g.mode = g.mode || 'delete'; await store.save(id); return reply(brand.success(`ᴀɴᴛɪ ɢʀᴏᴜᴘ ᴍᴇɴᴛɪᴏɴ ᴏɴ (${g.mode})`)); }
    if (sub === 'off') { g.mode = null; await store.save(id); return reply(brand.success('ᴀɴᴛɪ ɢʀᴏᴜᴘ ᴍᴇɴᴛɪᴏɴ ᴏғғ')); }
    if (sub === 'limit') { const n = parseInt(args[1], 10); if (!n || n < 1 || n > 10) return reply(brand.error('.antigroupmention limit 3')); g.limit = n; await store.save(id); return reply(brand.success(`ᴡᴀʀɴ ʟɪᴍɪᴛ: ${n}`)); }
    return reply(brand.card(`🛡️ ${brand.smallCaps('anti group mention')}`, [
        brand.field('mode', g.mode || 'off'), brand.field('warn limit', g.limit || 3), '',
        '.antigroupmention delete', '.antigroupmention warn', '.antigroupmention kick', '.antigroupmention off', '.antigroupmention limit 3'
    ]));
});
