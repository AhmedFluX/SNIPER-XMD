
// lib/msgcache.js - keeps the last messages in memory WITH their media keys (JSON files lose them)
'use strict';
const MAX = 3000;
const cache = new Map();

function put(mek) {
    try {
        const id = mek && mek.key && mek.key.id;
        if (!id || !mek.message) return;
        cache.delete(id);
        cache.set(id, { mek, at: Date.now() });
        while (cache.size > MAX) cache.delete(cache.keys().next().value);
    } catch (e) { /* ignore */ }
}
const get = (id) => { const h = cache.get(id); return h ? h.mek : null; };

const __exports = { put, get };
export default __exports;
export { put, get };