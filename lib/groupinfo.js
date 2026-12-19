
// lib/groupinfo.js - cached group admin info:  const g = await groupInfo(conn, jid); g.botIsAdmin, g.isAdmin(jid, pn)
'use strict';
const num = (jid) => String(jid || '').split('@')[0].split(':')[0].replace(/\D/g, '');
const cache = new Map();

async function groupInfo(conn, jid, maxAgeMs = 30000) {
    const hit = cache.get(jid);
    if (hit && Date.now() - hit.at < maxAgeMs) return hit.info;
    let meta = null;
    try { meta = await conn.groupMetadata(jid); } catch (e) { meta = null; }
    const adminNums = new Set();
    for (const p of (meta && meta.participants) || []) {
        if (!p.admin) continue;
        [p.id, p.phoneNumber, p.lid].forEach((x) => { const n = num(x); if (n) adminNums.add(n); });
    }
    const mine = [num(conn.user && conn.user.id), num(conn.user && conn.user.lid)].filter(Boolean);
    const info = {
        meta,
        admins: adminNums,
        botIsAdmin: mine.some((n) => adminNums.has(n)),
        isAdmin: (jid1, pn) => adminNums.has(num(jid1)) || (pn ? adminNums.has(num(pn)) : false)
    };
    cache.set(jid, { at: Date.now(), info });
    return info;
}
groupInfo.forget = (jid) => cache.delete(jid);

const __exports = { groupInfo };
export default __exports;
export { groupInfo };