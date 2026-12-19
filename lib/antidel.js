import * as __m1 from '@whiskeysockets/baileys';
import * as __m2 from '../config.js';
import * as __m3 from './brand.js';
import * as __m4 from './msgcache.js';
import * as __m5 from './msgutils.js';
import * as __m6 from './store.js';
const __pick = (ns) => { const d = ns.default; return (d && (typeof d === 'object' || typeof d === 'function')) ? new Proxy(ns, { get: (t, k) => (k in t ? t[k] : d[k]) }) : ns; };
// lib/antidel.js - Anti Delete (text, images, videos, audio, documents, stickers AND view once)
// Reads the original message from the memory cache first (it still has the media keys),
// downloads the media again and sends it as a fresh message, so deleted view-once photos/videos come back too.
'use strict';
const { isJidGroup } = __pick(__m1);
const config = __m2.default ?? __m2;
const brand = __m3.default ?? __m3;
const msgcache = __m4.default ?? __m4;
const msgutils = __m5.default ?? __m5;
const { loadMessage } = __pick(__m6);

const handled = new Set();
const savedViewOnce = new Set();   // view once messages already sent to the owner when they arrived
const num = (jid) => String(jid || '').split('@')[0].split(':')[0];

async function destination(conn, chatJid, userConfig) {
    if (userConfig.ANTI_DELETE_PATH === 'inbox') return conn.user && conn.user.id ? conn.user.id.split(':')[0] + '@s.whatsapp.net' : null;
    return chatJid;
}

async function sendRecovered(conn, mek, chatJid, userConfig, why) {
    const dest = await destination(conn, chatJid, userConfig);
    if (!dest) return;
    const isGroup = isJidGroup(chatJid);
    const sender = isGroup ? (mek.key.participant || '') : (mek.key.remoteJid || chatJid);
    const found = msgutils.findMedia(mek.message);
    const tag = found && found.viewOnce ? '👁️ ᴠɪᴇᴡ ᴏɴᴄᴇ' : '🚨 ᴅᴇʟᴇᴛᴇᴅ ᴍᴇssᴀɢᴇ';
    const rows = [brand.field('sender', `@${num(sender)}`), brand.field('chat', isGroup ? 'group' : 'private')];
    const mentions = sender ? [sender] : [];

    if (found) {
        const buffer = await msgutils.downloadMedia(found.media, found.type);
        const caption = brand.card(tag, [...rows, found.media.caption ? brand.field('caption', found.media.caption) : null]);
        if (found.type === 'imageMessage') return conn.sendMessage(dest, { image: buffer, caption, mentions });
        if (found.type === 'videoMessage') return conn.sendMessage(dest, { video: buffer, caption, mentions, mimetype: found.media.mimetype || 'video/mp4' });
        if (found.type === 'audioMessage') {
            await conn.sendMessage(dest, { text: brand.card(tag, rows), mentions });
            return conn.sendMessage(dest, { audio: buffer, mimetype: found.media.mimetype || 'audio/mpeg', ptt: !!found.media.ptt });
        }
        if (found.type === 'stickerMessage') { await conn.sendMessage(dest, { text: brand.card(tag, rows), mentions }); return conn.sendMessage(dest, { sticker: buffer }); }
        return conn.sendMessage(dest, { document: buffer, mimetype: found.media.mimetype || 'application/octet-stream', fileName: found.media.fileName || 'file', caption, mentions });
    }
    let text = '';
    for (const { content } of msgutils.layers(mek.message)) {
        text = content.conversation || (content.extendedTextMessage && content.extendedTextMessage.text) || text;
        if (text) break;
    }
    if (!text) return;
    return conn.sendMessage(dest, { text: brand.card(tag, [...rows, '', text]), mentions });
}

// called with the key of the deleted message
async function handleDeleted(conn, key) {
    try {
        const userConfig = conn.userConfig || { ...config.DEFAULT_SETTINGS };
        if (!key || !key.id || userConfig.ANTI_DELETE !== 'true') return;
        if (handled.has(key.id)) return;
        handled.add(key.id);
        if (handled.size > 2000) handled.delete(handled.values().next().value);

        let mek = msgcache.get(key.id);
        if (!mek) { const stored = await loadMessage(key.id).catch(() => null); mek = stored && stored.message; }
        if (!mek || !mek.message || (mek.key && mek.key.fromMe)) return;
        const chatJid = (mek.key && mek.key.remoteJid) || key.remoteJid;
        const f = msgutils.findMedia(mek.message);
        if (f && f.viewOnce && savedViewOnce.has(key.id)) return;   // you already have it
        await sendRecovered(conn, mek, chatJid, userConfig);
    } catch (e) { console.error('antidelete:', e && e.message ? e.message : e); }
}

// messages.update events (classic delete-for-everyone)
const AntiDelete = async (conn, updates) => {
    if (!conn || !Array.isArray(updates)) return;
    for (const update of updates) {
        if (update && update.key && update.update && update.update.message === null) await handleDeleted(conn, update.key);
    }
};

// kept for old callers
const DeletedText = async () => {};
const DeletedMedia = async () => {};

const __exports = { DeletedText, DeletedMedia, AntiDelete, handleDeleted, sendRecovered, savedViewOnce };
export default __exports;
export { DeletedText, DeletedMedia, AntiDelete, handleDeleted, sendRecovered, savedViewOnce };