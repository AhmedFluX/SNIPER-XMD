// lib/king-shim.js - stands in for MALVIN-XD's internal "king" engine, so MALVIN plugins run on SNIPER-X
import axios from 'axios';
import config from '../config.js';
import { settings } from './settings.js';
import { commands } from '../common.js';
import { mxd } from './compat.js';
import { fakevCard } from './fakevCard.js';

const store = settings('king');
const DEFAULTS = { PREFIX: '.', MODE: 'public', LANGUAGE: 'en' };

export const getSetting = async (key, fallback) => { const s = await store.get('global'); return s[key] !== undefined ? s[key] : (DEFAULTS[key] !== undefined ? DEFAULTS[key] : fallback); };
export const setSetting = async (key, value) => { const s = await store.get('global'); s[key] = value; await store.save('global'); return value; };
export const getAllSettings = async () => ({ ...DEFAULTS, ...(await store.get('global')) });
export const resetSetting = async (key) => { const s = await store.get('global'); delete s[key]; await store.save('global'); };

const groups = settings('king-groups');
export const getGroupSetting = async (jid, key, fallback) => { const s = await groups.get('global'); const g = s[jid] || {}; return g[key] !== undefined ? g[key] : fallback; };
export const setGroupSetting = async (jid, key, value) => { const s = await groups.get('global'); s[jid] = s[jid] || {}; s[jid][key] = value; await groups.save('global'); return value; };
export const getAllGroupSettings = async (jid) => { const s = await groups.get('global'); return s[jid] || {}; };
export const getBadWords = async (jid) => { const v = await getGroupSetting(jid, 'BAD_WORDS', []); return Array.isArray(v) ? v : String(v || '').split(',').filter(Boolean); };

export const getLidMapping = async (lid) => (global.AHMED && global.AHMED.lidToPhone ? global.AHMED.lidToPhone(undefined, lid).catch(() => null) : null);
export const convertLidToJid = async (lid) => { const p = await getLidMapping(lid); return p ? String(p).replace(/\D/g, '') + '@s.whatsapp.net' : lid; };

export const classifyApiError = (status, data) => ({
    type: status === 429 ? 'rate_limit' : status >= 500 ? 'server' : 'client',
    rawMessage: (data && (data.message || data.error)) || `API error (HTTP ${status})`
});

export const mrxd = fakevCard;                      // MALVIN's fake "contact card" used as a quoted message
export const mxdBuffer = async (url) => Buffer.from((await axios.get(url, { responseType: 'arraybuffer', timeout: 60000 })).data);
export const getMediaBuffer = mxdBuffer;
export const formatAudio = async (b) => b;
export const formatVideo = async (b) => b;
export const toAudio = async (b) => b;
export const toVideo = async (b) => b;
export const monospace = (t) => '```' + t + '```';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export const getSudoNumbers = async () => { const s = await settings('king-sudo').get('global'); return s.numbers || []; };
export const setSudo = async (n) => { const st = settings('king-sudo'); const s = await st.get('global'); s.numbers = [...new Set([...(s.numbers || []), String(n).replace(/\D/g, '')])]; await st.save('global'); return true; };
export const delSudo = async (n) => { const st = settings('king-sudo'); const s = await st.get('global'); s.numbers = (s.numbers || []).filter((x) => x !== String(n).replace(/\D/g, '')); await st.save('global'); return true; };

export const formatBytes = (bytes, d = 2) => { if (!+bytes) return '0 B'; const k = 1024, u = ['B', 'KB', 'MB', 'GB', 'TB']; const i = Math.floor(Math.log(bytes) / Math.log(k)); return `${parseFloat((bytes / Math.pow(k, i)).toFixed(d))} ${u[i]}`; };
export const runtime = (sec) => { sec = Number(sec); const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60), x = Math.floor(sec % 60); return `${d}d ${h}h ${m}m ${x}s`; };
export const isUrl = (u) => /^https?:\/\/\S+$/i.test(String(u || ''));
export const logger = { info: (...a) => console.log(...a), warn: (...a) => console.warn(...a), error: (...a) => console.error(...a), debug: () => {}, child: () => logger };
export const emojis = ['😀', '😎', '🔥', '💎', '👑', '⚡', '🎯', '🌟'];
export const MalvinTechApi = process.env.MALVIN_API || 'https://api.malvin.tech';
export const MalvinApiKey = process.env.MALVIN_API_KEY || '';
export const evt = { commands };
export { mxd, commands, config };

const shim = {
    mxd, commands, evt, config, getSetting, setSetting, getAllSettings, resetSetting, getGroupSetting, setGroupSetting, getAllGroupSettings, getBadWords,
    formatBytes, runtime, isUrl, logger, emojis, MalvinTechApi, MalvinApiKey,
    getLidMapping, convertLidToJid, classifyApiError, mrxd, mxdBuffer, getMediaBuffer, formatAudio, formatVideo, toAudio, toVideo, monospace, sleep, getSudoNumbers, setSudo, delSudo
};
export default shim;
