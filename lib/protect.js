import * as __m1 from '../config.js';
import * as __m2 from './brand.js';
import * as __m3 from './compat.js';
const __pick = (ns) => { const d = ns.default; return (d && (typeof d === 'object' || typeof d === 'function')) ? new Proxy(ns, { get: (t, k) => (k in t ? t[k] : d[k]) }) : ns; };
// lib/protect.js - AHMED-MD Anti-Pay + Anti-GStatus (message based, with saved settings)
//
// Plugins (protect.js in the plugins repo) only flip these switches:
//   global.db.antipay[groupJid]     = true | delete
//   global.db.antigstatus[groupJid] = true | delete
// The actual deleting happens here, so plugins never need bot changes.
// Group STATUS (the status shown next to the group icon) is a message of type
// groupStatusMessageV2 - it is deleted like a message. The group description is never touched.

'use strict';

const config = __m1.default ?? __m1;
const brand = __m2.default ?? __m2;
const { getData, setData } = __pick(__m3);

const STATE_KEYS = ['antipay', 'antigstatus'];
const WRAPPERS = [
    'ephemeralMessage', 'viewOnceMessage', 'viewOnceMessageV2', 'viewOnceMessageV2Extension',
    'documentWithCaptionMessage', 'editedMessage', 'associatedChildMessage',
    'groupStatusMessage', 'groupStatusMessageV2', 'deviceSentMessage', 'botInvokeMessage'
];
const PAYMENT_BUTTONS = ['review_and_pay', 'payment_info', 'order_details'];

// ---------------------------------------------------------------
// message helpers
// ---------------------------------------------------------------
// every layer of a message, outermost first (wrappers like ephemeral / viewOnce / groupStatus ...)
function layers(message) {
    const out = [];
    let cur = message;
    for (let i = 0; i < 8 && cur && typeof cur === 'object'; i++) {
        out.push(cur);
        let next = null;
        for (const w of WRAPPERS) {
            if (cur[w] && cur[w].message) { next = cur[w].message; break; }
        }
        cur = next;
    }
    return out;
}

function isGroupStatus(message) {
    return layers(message).some((l) => l.groupStatusMessageV2 || l.groupStatusMessage);
}

function isPaymentMessage(message) {
    return layers(message).some((l) => {
        if (l.requestPaymentMessage || l.sendPaymentMessage || l.paymentInviteMessage ||
            l.cancelPaymentRequestMessage || l.declinePaymentRequestMessage) return true;
        const buttons = l.interactiveMessage && l.interactiveMessage.nativeFlowMessage && l.interactiveMessage.nativeFlowMessage.buttons;
        return Array.isArray(buttons) && buttons.some((b) => PAYMENT_BUTTONS.includes(b && b.name));
    });
}

const num = (jid) => String(jid || '').split('@')[0].split(':')[0].replace(/\D/g, '');

// ---------------------------------------------------------------
// is the bot an admin of this group? (works for phone-number and @lid groups)
// ---------------------------------------------------------------
const adminCache = new Map(); // groupJid -> { at, admin }
async function botIsAdmin(conn, groupJid) {
    const hit = adminCache.get(groupJid);
    if (hit && Date.now() - hit.at < 60 * 1000) return hit.admin;
    let admin = false;
    try {
        const meta = await conn.groupMetadata(groupJid);
        const mine = new Set([num(conn.user && conn.user.id), num(conn.user && conn.user.lid)].filter(Boolean));
        admin = (meta.participants || []).some((p) => {
            if (!p.admin) return false;
            return mine.has(num(p.id)) || mine.has(num(p.phoneNumber)) || mine.has(num(p.lid));
        });
    } catch (e) { admin = false; }
    adminCache.set(groupJid, { at: Date.now(), admin });
    return admin;
}

const warned = new Map(); // groupJid -> last time we said "make me admin"
async function maybeAskAdmin(conn, groupJid) {
    if (Date.now() - (warned.get(groupJid) || 0) < 10 * 60 * 1000) return;
    warned.set(groupJid, Date.now());
    await conn.sendMessage(groupJid, {
        text: brand.card(`🛡️ ${brand.smallCaps('protection')}`, [
            'ɪ ᴄᴀɴ\'ᴛ ᴅᴇʟᴇᴛᴇ ᴛʜɪs ᴍᴇssᴀɢᴇ ʙᴇᴄᴀᴜsᴇ ɪ ᴀᴍ ɴᴏᴛ ᴀɴ ᴀᴅᴍɪɴ.',
            'ᴍᴀᴋᴇ ᴛʜᴇ ʙᴏᴛ ᴀɴ ᴀᴅᴍɪɴ ᴀɴᴅ ɪ ᴡɪʟʟ ᴡᴏʀᴋ ᴀᴜᴛᴏᴍᴀᴛɪᴄᴀʟʟʏ.'
        ])
    }).catch(() => {});
}

// ---------------------------------------------------------------
// main entry: call for EVERY incoming message
// ---------------------------------------------------------------
async function handleProtect(conn, mek) {
    try {
        if (!mek || !mek.message || !mek.key) return;
        const from = mek.key.remoteJid;
        if (!from || !from.endsWith('@g.us') || mek.key.fromMe) return;
        const db = global.db || {};
        const payOn = !!(db.antipay && db.antipay[from]);
        const gsOn = !!(db.antigstatus && db.antigstatus[from]);
        if (!payOn && !gsOn) return;

        let kind = null;
        if (gsOn && isGroupStatus(mek.message)) kind = 'gstatus';
        else if (payOn && isPaymentMessage(mek.message)) kind = 'pay';
        if (!kind) return;

        const sender = mek.key.participant || mek.participant || '';
        // never touch the owner
        if (sender && num(sender) === num(config.OWNER_NUMBER)) return;

        if (!(await botIsAdmin(conn, from))) { await maybeAskAdmin(conn, from); return; }

        await conn.sendMessage(from, { delete: mek.key });
        const text = kind === 'pay'
            ? brand.card(`🛡️ ${brand.smallCaps('anti-pay')}`, [`@${num(sender)} ᴛʀɪᴇᴅ ᴛᴏ sᴇɴᴅ ᴀ ᴘᴀʏᴍᴇɴᴛ ᴍᴇssᴀɢᴇ.`, 'ᴍᴇssᴀɢᴇ ᴅᴇʟᴇᴛᴇᴅ.'])
            : brand.card(`🛡️ ${brand.smallCaps('anti-gstatus')}`, [`@${num(sender)} ᴘᴏsᴛᴇᴅ ᴀ ɢʀᴏᴜᴘ sᴛᴀᴛᴜs.`, 'sᴛᴀᴛᴜs ᴅᴇʟᴇᴛᴇᴅ.']);
        await conn.sendMessage(from, { text, mentions: sender ? [sender] : [] }).catch(() => {});
    } catch (e) {
        console.error('❌ protect:', e && e.message ? e.message : e);
    }
}

// ---------------------------------------------------------------
// saved settings: switches survive restarts (Mongo + local file)
// ---------------------------------------------------------------
let saveTimer = null;
function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
        const snapshot = {};
        for (const k of STATE_KEYS) snapshot[k] = { ...(global.db[k] || {}) };
        try { await setData('protect-state', snapshot, 'global'); } catch (e) { /* ignore */ }
    }, 1500);
}

function persistent(target) {
    return new Proxy(target, {
        set(obj, prop, value) { obj[prop] = value; scheduleSave(); return true; },
        deleteProperty(obj, prop) { delete obj[prop]; scheduleSave(); return true; }
    });
}

function initState() {
    global.db = global.db || {};
    for (const k of STATE_KEYS) {
        const cur = global.db[k];
        // already wrapped? keep it
        if (cur && cur.__persistent) continue;
        const base = cur && typeof cur === 'object' ? cur : {};
        Object.defineProperty(base, '__persistent', { value: true, enumerable: false });
        global.db[k] = persistent(base);
    }
    if (!global.db.groupDesc) global.db.groupDesc = {};   // kept only so old plugins do not crash
}

async function loadState() {
    initState();
    try {
        const saved = await getData('protect-state', 'global');
        if (saved && typeof saved === 'object') {
            for (const k of STATE_KEYS) {
                for (const [jid, v] of Object.entries(saved[k] || {})) {
                    if (global.db[k][jid] === undefined) global.db[k][jid] = v;
                }
            }
        }
    } catch (e) { /* ignore */ }
}

const __exports = { handleProtect, initState, loadState, isGroupStatus, isPaymentMessage, botIsAdmin };
export default __exports;
export { handleProtect, initState, loadState, isGroupStatus, isPaymentMessage, botIsAdmin };