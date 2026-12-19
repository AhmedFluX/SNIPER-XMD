import * as __m1 from '@whiskeysockets/baileys';
const __pick = (ns) => { const d = ns.default; return (d && (typeof d === 'object' || typeof d === 'function')) ? new Proxy(ns, { get: (t, k) => (k in t ? t[k] : d[k]) }) : ns; };
// lib/msgutils.js - helpers for reading WhatsApp messages (unwrap, media, view once, quoted)
'use strict';
const { downloadContentFromMessage } = __pick(__m1);

const VIEW_ONCE_WRAPPERS = ['viewOnceMessage', 'viewOnceMessageV2', 'viewOnceMessageV2Extension'];
const OTHER_WRAPPERS = [
    'ephemeralMessage', 'documentWithCaptionMessage', 'editedMessage', 'associatedChildMessage',
    'groupStatusMessage', 'groupStatusMessageV2', 'deviceSentMessage', 'botInvokeMessage'
];
const MEDIA_TYPES = ['imageMessage', 'videoMessage', 'audioMessage', 'stickerMessage', 'documentMessage'];

// every layer of a message, outermost first, with a flag if it came through a view-once wrapper
function layers(message) {
    const out = [];
    let cur = message;
    let viaViewOnce = false;
    for (let i = 0; i < 8 && cur && typeof cur === 'object'; i++) {
        out.push({ content: cur, viaViewOnce });
        let next = null;
        for (const w of VIEW_ONCE_WRAPPERS) { if (cur[w] && cur[w].message) { next = cur[w].message; viaViewOnce = true; break; } }
        if (!next) for (const w of OTHER_WRAPPERS) { if (cur[w] && cur[w].message) { next = cur[w].message; break; } }
        cur = next;
    }
    return out;
}

// first image / video / audio / sticker / document inside the message
function findMedia(message) {
    for (const { content, viaViewOnce } of layers(message)) {
        for (const type of MEDIA_TYPES) {
            if (content[type]) return { type, media: content[type], viewOnce: viaViewOnce || content[type].viewOnce === true };
        }
    }
    return null;
}
const isViewOnce = (message) => { const f = findMedia(message); return !!(f && f.viewOnce); };

async function downloadMedia(media, type) {
    if (global.__sxTestDownload) return global.__sxTestDownload(media, type);   // used by the offline self-test
    const kind = String(type).replace('Message', '');
    const stream = await downloadContentFromMessage(media, kind);
    const chunks = [];
    for await (const c of stream) chunks.push(c);
    return Buffer.concat(chunks);
}

// the contextInfo (reply / mentions) of a message, whatever the wrapper
function getContextInfo(message) {
    for (const { content } of layers(message)) {
        for (const key of Object.keys(content)) {
            const ci = content[key] && content[key].contextInfo;
            if (ci) return ci;
        }
    }
    return null;
}

// the message that was replied to: { id, participant, message }
function getQuoted(mek) {
    const ci = mek && mek.message ? getContextInfo(mek.message) : null;
    if (!ci || !ci.quotedMessage) return null;
    return { id: ci.stanzaId, participant: ci.participant, message: ci.quotedMessage };
}

const num = (jid) => String(jid || '').split('@')[0].split(':')[0].replace(/\D/g, '');

const __exports = { layers, findMedia, isViewOnce, downloadMedia, getContextInfo, getQuoted, num, MEDIA_TYPES };
export default __exports;
export { layers, findMedia, isViewOnce, downloadMedia, getContextInfo, getQuoted, num, MEDIA_TYPES };