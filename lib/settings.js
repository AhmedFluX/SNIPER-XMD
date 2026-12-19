import * as __m1 from './compat.js';
const __pick = (ns) => { const d = ns.default; return (d && (typeof d === 'object' || typeof d === 'function')) ? new Proxy(ns, { get: (t, k) => (k in t ? t[k] : d[k]) }) : ns; };
// lib/settings.js - small saved settings for plugins (Mongo when ready, local file otherwise)
//
//   const store = require('../lib').settings('antipm');
//   const s = await store.get(botId);     // live object, change it freely
//   s.enabled = true; await store.save(botId);
'use strict';
const { getData, setData } = __pick(__m1);

function settings(ns) {
    const cache = new Map();   // botId -> { obj, withDb }
    const dbReady = () => !!(global.AHMED && typeof global.AHMED.isDbReady === 'function' && global.AHMED.isDbReady());
    return {
        async get(botId) {
            botId = String(botId);
            const ready = dbReady();
            let entry = cache.get(botId);
            if (entry && (entry.withDb || !ready)) return entry.obj;
            // first read, or Mongo became ready after we only had the local copy -> read again
            const raw = await getData('settings:' + ns, botId);
            if (!entry) { entry = { obj: {}, withDb: false }; cache.set(botId, entry); }
            if (raw && typeof raw === 'object') {
                for (const k of Object.keys(entry.obj)) delete entry.obj[k];
                Object.assign(entry.obj, raw);
            }
            entry.withDb = ready;
            return entry.obj;
        },
        async save(botId) {
            botId = String(botId);
            const entry = cache.get(botId);
            if (entry) await setData('settings:' + ns, entry.obj, botId);
        }
    };
}
const __exports = { settings };
export default __exports;
export { settings };