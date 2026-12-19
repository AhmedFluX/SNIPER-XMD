import * as __m1 from 'crypto';
import * as __m2 from '@whiskeysockets/baileys';
import * as __m3 from '../../common.js';
import * as __m4 from '../index.js';
import { fileURLToPath as __fileURLToPath } from 'node:url';
import { dirname as __dirnameOf } from 'node:path';
const __pick = (ns) => { const d = ns.default; return (d && (typeof d === 'object' || typeof d === 'function')) ? new Proxy(ns, { get: (t, k) => (k in t ? t[k] : d[k]) }) : ns; };
const __filename = __fileURLToPath(import.meta.url);
const __dirname = __dirnameOf(__filename);
// gcss.js - post a GROUP STATUS (the status shown on the group icon)
//   .gcss <text>                      -> text status
//   reply to text / image / video / audio with  .gcss [caption]
//   send an image / video with the caption  .gcss [caption]
const crypto = __m1.default ?? __m1;
const { generateWAMessageContent, generateWAMessageFromContent } = __pick(__m2);
const { cmd } = __pick(__m3);
const lib = __m4.default ?? __m4;
const { brand, msgutils, msgcache } = lib;

const BACKGROUNDS = [0xFF1B5E20, 0xFF0D47A1, 0xFF4A148C, 0xFFB71C1C, 0xFF263238, 0xFFE65100, 0xFF004D40, 0xFF311B92];

async function postGroupStatus(conn, jid, content) {
    const inside = await generateWAMessageContent(content, { upload: conn.waUploadToServer });
    if (content.text && !content.image && !content.video && !content.audio) {
        const ext = inside.extendedTextMessage || (inside.extendedTextMessage = { text: content.text });
        ext.backgroundArgb = BACKGROUNDS[Math.floor(Math.random() * BACKGROUNDS.length)];
        ext.textArgb = 0xFFFFFFFF;
        ext.font = 2;
    }
    const secret = crypto.randomBytes(32);
    const msg = generateWAMessageFromContent(jid, {
        messageContextInfo: { messageSecret: secret },
        groupStatusMessageV2: { message: { ...inside, messageContextInfo: { messageSecret: secret } } }
    }, {});
    await conn.relayMessage(jid, msg.message, { messageId: msg.key.id });
    return msg;
}

const textOf = (message) => {
    for (const { content } of msgutils.layers(message)) {
        const t = content.conversation || (content.extendedTextMessage && content.extendedTextMessage.text);
        if (t) return t;
    }
    return '';
};

async function mediaContent(found, caption) {
    const buffer = await msgutils.downloadMedia(found.media, found.type);
    if (found.type === 'imageMessage') return { image: buffer, caption };
    if (found.type === 'videoMessage') return { video: buffer, caption };
    if (found.type === 'audioMessage') return { audio: buffer, mimetype: 'audio/mp4', ptt: false };
    throw new Error('ᴏɴʟʏ ᴛᴇxᴛ, ɪᴍᴀɢᴇ, ᴠɪᴅᴇᴏ ᴀɴᴅ ᴀᴜᴅɪᴏ ᴄᴀɴ ʙᴇ ᴀ ɢʀᴏᴜᴘ sᴛᴀᴛᴜs.');
}

cmd({
    pattern: 'gcss', alias: ['gstatus', 'groupstatus', 'gcstatus'], desc: 'Post a group status (text / image / video / audio)', category: 'group', react: '📢', filename: __filename
}, async (conn, mek, m, { from, q, reply, isGroup, isAdmins, isCreator, isBotAdmins }) => {
    if (!isGroup) return reply(brand.error('ɢʀᴏᴜᴘ ᴏɴʟʏ ᴄᴏᴍᴍᴀɴᴅ.'));
    if (!isAdmins && !isCreator) return reply(brand.error('ᴀᴅᴍɪɴ ᴘᴇʀᴍɪssɪᴏɴ ʀᴇǫᴜɪʀᴇᴅ.'));
    try {
        const caption = (q || '').trim();
        let content = null;

        const own = msgutils.findMedia(mek.message);                       // media sent together with the command
        if (own && own.type !== 'stickerMessage') content = await mediaContent(own, caption);

        if (!content) {
            const quoted = msgutils.getQuoted(mek);
            if (quoted) {
                let found = msgutils.findMedia(quoted.message);
                if (found && !found.media.mediaKey) {                       // quoted copy has no keys -> use the saved original
                    const orig = msgcache.get(quoted.id);
                    found = (orig && msgutils.findMedia(orig.message)) || found;
                }
                if (found) content = await mediaContent(found, caption || found.media.caption || '');
                else { const t = caption || textOf(quoted.message); if (t) content = { text: t }; }
            }
        }
        if (!content && caption) content = { text: caption };
        if (!content) {
            return reply(brand.card(`📢 ${brand.smallCaps('group status')}`, [
                '.gcss <text>', 'ʀᴇᴘʟʏ ᴛᴏ ᴛᴇxᴛ / ɪᴍᴀɢᴇ / ᴠɪᴅᴇᴏ / ᴀᴜᴅɪᴏ ᴡɪᴛʜ .gcss', 'ᴏʀ sᴇɴᴅ ᴀ ᴘʜᴏᴛᴏ / ᴠɪᴅᴇᴏ ᴡɪᴛʜ ᴛʜᴇ ᴄᴀᴘᴛɪᴏɴ .gcss'
            ]));
        }
        await postGroupStatus(conn, from, content);
        return reply(brand.success('ɢʀᴏᴜᴘ sᴛᴀᴛᴜs ᴘᴏsᴛᴇᴅ'));
    } catch (e) {
        console.error('gcss error:', e);
        return reply(brand.error(`ᴄᴏᴜʟᴅ ɴᴏᴛ ᴘᴏsᴛ ɢʀᴏᴜᴘ sᴛᴀᴛᴜs: ${e.message}`));
    }
});

const __exports = { postGroupStatus };
export default __exports;
export { postGroupStatus };
