import * as __m1 from 'axios';
import * as __m2 from '@whiskeysockets/baileys';
import * as __m3 from '../../common.js';
import * as __m4 from '../index.js';
import { fileURLToPath as __fileURLToPath } from 'node:url';
import { dirname as __dirnameOf } from 'node:path';
const __pick = (ns) => { const d = ns.default; return (d && (typeof d === 'object' || typeof d === 'function')) ? new Proxy(ns, { get: (t, k) => (k in t ? t[k] : d[k]) }) : ns; };
const __filename = __fileURLToPath(import.meta.url);
const __dirname = __dirnameOf(__filename);
// antimod.js - anti modification: nobody (except you / the bot) can change the group
// Protects: group name, description, icon, "only admins can send" and "only admins can edit info".
// .antimod on | off | status | refresh      (the bot must be an admin of the group)
const axios = __m1.default ?? __m1;
const { proto } = __pick(__m2);
const { cmd } = __pick(__m3);
const lib = __m4.default ?? __m4;
const { hooks, brand, isOwner, botId, groupInfo, phoneOf } = lib;
const store = lib.settings('antimod');

async function snapshot(conn, jid) {
    const meta = await conn.groupMetadata(jid);
    let icon = null;
    try {
        const url = await conn.profilePictureUrl(jid, 'image');
        const r = await axios.get(url, { responseType: 'arraybuffer', timeout: 20000 });
        icon = Buffer.from(r.data).toString('base64');
    } catch (e) { icon = null; }
    return { on: true, subject: meta.subject || '', desc: meta.desc || '', announce: !!meta.announce, restrict: !!meta.restrict, icon };
}

const lastNotice = new Map();
async function notify(conn, jid, author, authorPn, what) {
    if (Date.now() - (lastNotice.get(jid) || 0) < 8000) return;
    lastNotice.set(jid, Date.now());
    const who = await phoneOf(conn, author, authorPn);
    await conn.sendMessage(jid, {
        text: brand.card(`🔒 ${brand.smallCaps('anti modification')}`, [`@${who} ᴛʀɪᴇᴅ ᴛᴏ ᴄʜᴀɴɢᴇ ᴛʜᴇ ɢʀᴏᴜᴘ ${what}.`, 'ᴄʜᴀɴɢᴇ ʀᴇᴠᴇʀᴛᴇᴅ.']),
        mentions: author ? [author] : []
    }).catch(() => {});
}

hooks.on('group.update', async (conn, updates) => {
    for (const u of updates || []) {
        const s = await store.get(botId(conn));
        const g = s.groups && s.groups[u.id];
        if (!g || !g.on) continue;
        if (!u.author) continue;                                            // unknown author: never guess
        if (await isOwner(conn, u.author, u.authorPn)) {                    // YOUR changes become the new normal
            if (u.subject !== undefined) g.subject = u.subject;
            if (u.desc !== undefined) g.desc = u.desc || '';
            if (u.announce !== undefined) g.announce = !!u.announce;
            if (u.restrict !== undefined) g.restrict = !!u.restrict;
            await store.save(botId(conn));
            continue;
        }
        const gi = await groupInfo(conn, u.id, 0);
        if (!gi.botIsAdmin) continue;
        const done = [];
        if (u.subject !== undefined && u.subject !== g.subject) { await conn.groupUpdateSubject(u.id, g.subject).catch(() => {}); done.push('ɴᴀᴍᴇ'); }
        if (u.desc !== undefined && (u.desc || '') !== g.desc) { await conn.groupUpdateDescription(u.id, g.desc).catch(() => {}); done.push('ᴅᴇsᴄʀɪᴘᴛɪᴏɴ'); }
        if (u.announce !== undefined && !!u.announce !== g.announce) { await conn.groupSettingUpdate(u.id, g.announce ? 'announcement' : 'not_announcement').catch(() => {}); done.push('sᴇɴᴅ sᴇᴛᴛɪɴɢ'); }
        if (u.restrict !== undefined && !!u.restrict !== g.restrict) { await conn.groupSettingUpdate(u.id, g.restrict ? 'locked' : 'unlocked').catch(() => {}); done.push('ᴇᴅɪᴛ sᴇᴛᴛɪɴɢ'); }
        if (done.length) await notify(conn, u.id, u.author, u.authorPn, done.join(' / '));
    }
}, 'antimod');

// group icon changes arrive as a "stub" message
hooks.on('upsert', async (conn, mek) => {
    if (!mek || mek.message || mek.messageStubType !== proto.WebMessageInfo.StubType.GROUP_CHANGE_ICON) return;
    const jid = mek.key && mek.key.remoteJid;
    if (!jid || !jid.endsWith('@g.us')) return;
    const s = await store.get(botId(conn));
    const g = s.groups && s.groups[jid];
    if (!g || !g.on) return;
    const author = mek.participant || mek.key.participant;
    if (!author) return;
    if (await isOwner(conn, author, mek.key.participantAlt)) {
        const fresh = await snapshot(conn, jid).catch(() => null);
        if (fresh) { g.icon = fresh.icon; await store.save(botId(conn)); }
        return;
    }
    const gi = await groupInfo(conn, jid, 0);
    if (!gi.botIsAdmin) return;
    try {
        if (g.icon) await conn.updateProfilePicture(jid, Buffer.from(g.icon, 'base64'));
        else await conn.removeProfilePicture(jid);
        await notify(conn, jid, author, mek.key.participantAlt, 'ɪᴄᴏɴ');
    } catch (e) { console.error('antimod icon revert failed:', e.message); }
}, 'antimod-icon');

cmd({
    pattern: 'antimod', alias: ['antimodify', 'gclock'], desc: 'Nobody can change group name / description / icon / settings', category: 'group', react: '🔒', filename: __filename
}, async (conn, mek, m, { from, args, reply, isGroup, isAdmins, isCreator, isBotAdmins }) => {
    if (!isGroup) return reply(brand.error('ɢʀᴏᴜᴘ ᴏɴʟʏ ᴄᴏᴍᴍᴀɴᴅ.'));
    if (!isAdmins && !isCreator) return reply(brand.error('ᴀᴅᴍɪɴ ᴘᴇʀᴍɪssɪᴏɴ ʀᴇǫᴜɪʀᴇᴅ.'));
    const id = botId(conn);
    const s = await store.get(id);
    s.groups = s.groups || {};
    const sub = (args[0] || '').toLowerCase();
    if (sub === 'on' || sub === 'refresh') {
        if (!isBotAdmins) return reply(brand.error('ᴍᴀᴋᴇ ᴛʜᴇ ʙᴏᴛ ᴀɴ ᴀᴅᴍɪɴ ғɪʀsᴛ.'));
        s.groups[from] = await snapshot(conn, from);
        await store.save(id);
        const g = s.groups[from];
        return reply(brand.card(`🔒 ${brand.smallCaps('anti modification on')}`, [
            brand.field('name', g.subject), brand.field('description', g.desc ? 'saved' : 'empty'),
            brand.field('icon', g.icon ? 'saved' : 'none'), brand.field('only admins send', g.announce ? 'yes' : 'no'),
            brand.field('only admins edit', g.restrict ? 'yes' : 'no')
        ]));
    }
    if (sub === 'off') { delete s.groups[from]; await store.save(id); return reply(brand.success('ᴀɴᴛɪ ᴍᴏᴅɪғɪᴄᴀᴛɪᴏɴ ᴏғғ')); }
    const g = s.groups[from];
    return reply(brand.card(`🔒 ${brand.smallCaps('anti modification')}`, [brand.field('status', g && g.on ? 'on ✅' : 'off ❌'), '', '.antimod on', '.antimod off', '.antimod refresh']));
});
