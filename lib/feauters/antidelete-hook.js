import * as __m1 from '../../common.js';
import * as __m2 from '../index.js';
import * as __m3 from '../antidel.js';
import { fileURLToPath as __fileURLToPath } from 'node:url';
import { dirname as __dirnameOf } from 'node:path';
const __pick = (ns) => { const d = ns.default; return (d && (typeof d === 'object' || typeof d === 'function')) ? new Proxy(ns, { get: (t, k) => (k in t ? t[k] : d[k]) }) : ns; };
const __filename = __fileURLToPath(import.meta.url);
const __dirname = __dirnameOf(__filename);
// antidelete-hook.js - Anti Delete part 2: revoke messages arrive as a protocolMessage in newer WhatsApp
// versions, and view-once messages are saved for you the moment they arrive.
//   .antidelete on|off|inbox|chat      (inbox = send to your own chat, chat = send in the same chat)
//   .antivv on|off                     (view once only; works even when anti delete is off)
const { cmd } = __pick(__m1);
const lib = __m2.default ?? __m2;
const { hooks, brand, msgutils, botId, settings } = lib;
const { handleDeleted, sendRecovered, savedViewOnce } = __pick(__m3);
const vvStore = settings('antivv');

hooks.on('upsert', async (conn, mek) => {
    if (!mek || !mek.message || !mek.key) return;
    // 1) someone deleted a message for everyone
    for (const { content } of msgutils.layers(mek.message)) {
        const pm = content.protocolMessage;
        if (pm && pm.type === 0 && pm.key) {                   // 0 = REVOKE
            const key = { ...pm.key, remoteJid: pm.key.remoteJid || mek.key.remoteJid };
            await handleDeleted(conn, key);
            return;
        }
    }
    // 2) a view-once message arrived -> keep a copy for the owner
    if (mek.key.fromMe) return;
    const found = msgutils.findMedia(mek.message);
    if (!found || !found.viewOnce) return;
    const uc = conn.userConfig || {};
    const s = await vvStore.get(botId(conn));
    if (!(uc.ANTI_DELETE === 'true' || s.enabled)) return;
    savedViewOnce.add(mek.key.id);
    if (savedViewOnce.size > 2000) savedViewOnce.delete(savedViewOnce.values().next().value);
    const copy = { ...mek, key: { ...mek.key, id: mek.key.id + ':vv' } };
    await sendRecovered(conn, copy, mek.key.remoteJid, { ...uc, ANTI_DELETE_PATH: s.mode || uc.ANTI_DELETE_PATH || 'inbox' });
}, 'antidelete');

cmd({
    pattern: 'antidelete', alias: ['antidel'], desc: 'Recover deleted messages and view once', category: 'owner', react: '🗑️', filename: __filename
}, async (conn, mek, m, { args, reply, isCreator, userConfig }) => {
    if (!isCreator) return reply(brand.error('ᴏᴡɴᴇʀ ᴏɴʟʏ ᴄᴏᴍᴍᴀɴᴅ.'));
    const sub = (args[0] || '').toLowerCase();
    const set = async (vars) => { await lib.setVar(vars, botId(conn)); return reply(brand.success('sᴀᴠᴇᴅ')); };
    if (sub === 'on') return set({ ANTI_DELETE: 'true' });
    if (sub === 'off') return set({ ANTI_DELETE: 'false' });
    if (sub === 'inbox' || sub === 'chat') return set({ ANTI_DELETE: 'true', ANTI_DELETE_PATH: sub });
    return reply(brand.card(`🗑️ ${brand.smallCaps('anti delete')}`, [
        brand.field('status', (userConfig && userConfig.ANTI_DELETE === 'true') ? 'on ✅' : 'off ❌'),
        brand.field('send to', (userConfig && userConfig.ANTI_DELETE_PATH) || 'inbox'), '',
        '.antidelete on | off | inbox | chat'
    ]));
});

cmd({
    pattern: 'antivv', alias: ['antiviewonce'], desc: 'Auto save view once photos / videos / voice notes', category: 'owner', react: '👁️', filename: __filename
}, async (conn, mek, m, { args, reply, isCreator }) => {
    if (!isCreator) return reply(brand.error('ᴏᴡɴᴇʀ ᴏɴʟʏ ᴄᴏᴍᴍᴀɴᴅ.'));
    const id = botId(conn);
    const s = await vvStore.get(id);
    const sub = (args[0] || '').toLowerCase();
    if (sub === 'on' || sub === 'off') { s.enabled = sub === 'on'; await vvStore.save(id); return reply(brand.success(`ᴀɴᴛɪ ᴠɪᴇᴡ ᴏɴᴄᴇ ${sub}`)); }
    if (sub === 'inbox' || sub === 'chat') { s.enabled = true; s.mode = sub; await vvStore.save(id); return reply(brand.success(`ᴠɪᴇᴡ ᴏɴᴄᴇ ɪs sᴇɴᴛ ᴛᴏ: ${sub}`)); }
    return reply(brand.card(`👁️ ${brand.smallCaps('anti view once')}`, [brand.field('status', s.enabled ? 'on ✅' : 'off ❌'), brand.field('send to', s.mode || 'inbox'), '', '.antivv on | off | inbox | chat']));
});

// .vv  -> reply to a view once message, the bot sends it again in this chat.   .vv2 -> to your own chat
async function fetchViewOnce(mek) {
    const q = msgutils.getQuoted(mek);
    if (!q) throw new Error('ʀᴇᴘʟʏ ᴛᴏ ᴀ ᴠɪᴇᴡ ᴏɴᴄᴇ ᴍᴇssᴀɢᴇ.');
    let found = msgutils.findMedia(q.message);
    let buffer = null;
    if (found && found.media.mediaKey) { try { buffer = await msgutils.downloadMedia(found.media, found.type); } catch (e) { buffer = null; } }
    if (!buffer) {
        const original = lib.msgcache.get(q.id);
        const f2 = original && msgutils.findMedia(original.message);
        if (f2) { found = f2; buffer = await msgutils.downloadMedia(f2.media, f2.type); }
    }
    if (!buffer) throw new Error('ᴍᴇᴅɪᴀ ɴᴏᴛ ᴀᴠᴀɪʟᴀʙʟᴇ. ᴛʜᴇ ʙᴏᴛ ᴍᴜsᴛ ʜᴀᴠᴇ ʙᴇᴇɴ ᴏɴʟɪɴᴇ ᴡʜᴇɴ ɪᴛ ᴡᴀs sᴇɴᴛ.');
    return { buffer, found };
}
async function sendOut(conn, dest, { buffer, found }, quotedMek) {
    const caption = found.media.caption || '';
    const o = quotedMek ? { quoted: quotedMek } : {};
    if (found.type === 'imageMessage') return conn.sendMessage(dest, { image: buffer, caption }, o);
    if (found.type === 'videoMessage') return conn.sendMessage(dest, { video: buffer, caption }, o);
    if (found.type === 'audioMessage') return conn.sendMessage(dest, { audio: buffer, mimetype: found.media.mimetype || 'audio/mpeg', ptt: !!found.media.ptt }, o);
    return conn.sendMessage(dest, { document: buffer, mimetype: found.media.mimetype || 'application/octet-stream', fileName: 'file' }, o);
}
for (const [pattern, toOwner] of [['vv', false], ['vv2', true]]) {
    cmd({ pattern, alias: toOwner ? ['vvowner'] : ['viewonce'], desc: toOwner ? 'Send view once to your own chat' : 'Open a view once message', category: 'owner', react: '👁️', filename: __filename },
        async (conn, mek, m, { from, reply, isCreator }) => {
            if (!isCreator) return reply(brand.error('ᴏᴡɴᴇʀ ᴏɴʟʏ ᴄᴏᴍᴍᴀɴᴅ.'));
            try {
                const media = await fetchViewOnce(mek);
                const dest = toOwner ? conn.user.id.split(':')[0] + '@s.whatsapp.net' : from;
                await sendOut(conn, dest, media, toOwner ? null : mek);
            } catch (e) { return reply(brand.error(e.message)); }
        });
}
