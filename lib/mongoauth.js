import * as __m1 from '@whiskeysockets/baileys';
const __pick = (ns) => { const d = ns.default; return (d && (typeof d === 'object' || typeof d === 'function')) ? new Proxy(ns, { get: (t, k) => (k in t ? t[k] : d[k]) }) : ns; };
// lib/mongoauth.js - WhatsApp auth state kept in MongoDB (creds AND signal keys).
// Heroku wipes local files on every restart. The old setup only saved creds.json, so the encryption
// keys were lost on restart and sessions broke. This keeps everything in the database.
'use strict';
const { initAuthCreds, proto, BufferJSON } = __pick(__m1);

async function useMongoAuthState(db, collectionName, number, legacyCreds) {
    const col = db.collection(collectionName);
    try { await col.createIndex({ number: 1 }); } catch (e) { /* ignore */ }
    const mem = new Map();                                   // write-through memory cache
    const id = (k) => `${number}:${k}`;

    const read = async (k) => {
        if (mem.has(k)) return mem.get(k);
        const d = await col.findOne({ _id: id(k) });
        const v = d ? JSON.parse(d.data, BufferJSON.reviver) : null;
        if (v !== null) mem.set(k, v);
        return v;
    };
    const writeOp = (k, v) => ({ updateOne: { filter: { _id: id(k) }, update: { $set: { number, data: JSON.stringify(v, BufferJSON.replacer), at: new Date() } }, upsert: true } });
    const flush = async (ops) => {
        if (!ops.length) return;
        try { await col.bulkWrite(ops, { ordered: false }); }
        catch (e) { console.warn(`⚠️ auth save failed for ${number}: ${e.message}`); }
    };

    let creds = await read('creds');
    if (!creds) creds = legacyCreds ? JSON.parse(JSON.stringify(legacyCreds), BufferJSON.reviver) : initAuthCreds();

    const state = {
        creds,
        keys: {
            get: async (type, ids) => {
                const out = {};
                const need = [];
                for (const i of ids) {
                    const k = `${type}-${i}`;
                    if (mem.has(k)) out[i] = mem.get(k); else need.push(i);
                }
                if (need.length) {
                    let docs = [];
                    try { docs = await col.find({ _id: { $in: need.map((i) => id(`${type}-${i}`)) } }).toArray(); }
                    catch (e) { console.warn(`⚠️ auth read failed for ${number}: ${e.message}`); }
                    const byId = new Map(docs.map((d) => [d._id, d]));
                    for (const i of need) {
                        const d = byId.get(id(`${type}-${i}`));
                        if (!d) continue;
                        let v = JSON.parse(d.data, BufferJSON.reviver);
                        if (type === 'app-state-sync-key' && v) v = proto.Message.AppStateSyncKeyData.fromObject(v);
                        mem.set(`${type}-${i}`, v);
                        out[i] = v;
                    }
                }
                return out;
            },
            set: async (data) => {
                const ops = [];
                for (const category of Object.keys(data)) {
                    for (const i of Object.keys(data[category])) {
                        const k = `${category}-${i}`;
                        const v = data[category][i];
                        if (v) { mem.set(k, v); ops.push(writeOp(k, v)); }
                        else { mem.delete(k); ops.push({ deleteOne: { filter: { _id: id(k) } } }); }
                    }
                }
                await flush(ops);
            }
        }
    };

    const saveCreds = async () => { mem.set('creds', state.creds); await flush([writeOp('creds', state.creds)]); };
    return { state, saveCreds };
}

async function clearMongoAuth(db, collectionName, number) {
    try { await db.collection(collectionName).deleteMany({ number: String(number) }); } catch (e) { /* ignore */ }
}

const __exports = { useMongoAuthState, clearMongoAuth };
export default __exports;
export { useMongoAuthState, clearMongoAuth };