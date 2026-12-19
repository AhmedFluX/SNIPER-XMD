import * as __m1 from '../config.js';
import * as __m2 from './functions.js';
const __pick = (ns) => { const d = ns.default; return (d && (typeof d === 'object' || typeof d === 'function')) ? new Proxy(ns, { get: (t, k) => (k in t ? t[k] : d[k]) }) : ns; };
// lib/owners.js - who is an owner? (works with phone jids and @lid)
'use strict';
const config = __m1.default ?? __m1;
const { lidToPhone } = __pick(__m2);

const num = (jid) => String(jid || '').split('@')[0].split(':')[0].replace(/\D/g, '');

function ownerNumbers(conn) {
    const uc = (conn && conn.userConfig) || {};
    const sudo = Array.isArray(uc.SUDO) ? uc.SUDO : (uc.SUDO ? String(uc.SUDO).split(',') : []);
    const cfgSudo = Array.isArray(config.SUDO) ? config.SUDO : [];
    const globalOwner = Array.isArray(global.globalOwner) ? global.globalOwner : [];
    return new Set([
        num(config.OWNER_NUMBER), num(conn && conn.user && conn.user.id), num(conn && conn.user && conn.user.lid),
        ...sudo.map(num), ...cfgSudo.map(num), ...globalOwner.map(num)
    ].filter(Boolean));
}

// jid can be a phone jid or a lid, pn = optional phone jid (participantAlt / authorPn)
async function isOwner(conn, jid, pn) {
    const set = ownerNumbers(conn);
    if (pn && set.has(num(pn))) return true;
    if (jid && set.has(num(jid))) return true;
    if (jid && String(jid).includes('@lid')) {
        try { const p = await lidToPhone(conn, jid); if (p && set.has(num(p))) return true; } catch (e) { /* ignore */ }
    }
    return false;
}

// real phone number of a jid (resolves @lid when possible)
async function phoneOf(conn, jid, pn) {
    if (pn) return num(pn);
    if (jid && String(jid).includes('@lid')) {
        try { const p = await lidToPhone(conn, jid); if (p) return num(p); } catch (e) { /* ignore */ }
    }
    return num(jid);
}

const botId = (conn) => num(conn && conn.user && conn.user.id);

const __exports = { isOwner, ownerNumbers, botId, num, phoneOf };
export default __exports;
export { isOwner, ownerNumbers, botId, num, phoneOf };