import { registerFeatures, register as registerCore } from './lib/core.js';
import { loadAllPlugins, loadSavedGists, runCjs } from './lib/loader.js';
import * as __m1 from 'express';
import * as __m2 from 'fs-extra';
import * as __m3 from 'fs';
import * as __m4 from 'path';
import * as __m5 from 'child_process';
import * as __m6 from 'body-parser';
import * as __m7 from 'mongodb';
import * as __m8 from 'axios';
import * as __m9 from 'adm-zip';
import * as __m10 from 'pino';
import * as __m11 from 'cheerio';
import * as __m12 from 'moment-timezone';
import * as __m13 from 'jimp';
import * as __m14 from 'wa-sticker-formatter';
import * as __m15 from 'node-webpmux';
import * as __m16 from 'crypto';
import * as __m17 from 'form-data';
import * as __m18 from 'os';
import * as __m19 from 'file-type';
import * as __m20 from '@whiskeysockets/baileys';
import * as __m21 from './lib/index.js';
import * as __m22 from './lib/antidel.js';
import * as __m23 from './common.js';
import * as __m24 from './lib/groupevents.js';
import * as __m25 from './config.js';
import * as __m26 from './lib/brand.js';
import * as __m27 from './lib/protect.js';
import * as __m28 from './lib/hooks.js';
import * as __m29 from './lib/msgcache.js';
import * as __m30 from './lib/mongoauth.js';
import { fileURLToPath as __fileURLToPath } from 'node:url';
import { dirname as __dirnameOf } from 'node:path';
const __filename = __fileURLToPath(import.meta.url);
const __dirname = __dirnameOf(__filename);
import { createRequire as __createRequire } from 'node:module';
const __pick = (ns) => { const d = ns.default; return (d && (typeof d === 'object' || typeof d === 'function')) ? new Proxy(ns, { get: (t, k) => (k in t ? t[k] : d[k]) }) : ns; };
const require = __createRequire(import.meta.url);
const express = __m1.default ?? __m1;
const fs = __m2.default ?? __m2;
const fsSync = __m3.default ?? __m3;
const path = __m4.default ?? __m4;
const { exec } = __pick(__m5);
const bodyParser = __m6.default ?? __m6;
const { MongoClient } = __pick(__m7);
const axios = __m8.default ?? __m8;
const AdmZip = __m9.default ?? __m9;
const app = express();
const __path = process.cwd();

// Import required modules
const pino = __m10.default ?? __m10;
const cheerio = __m11.default ?? __m11;
const moment = __m12.default ?? __m12;
const Jimp = __m13.default ?? __m13;
const { Sticker, createSticker, StickerTypes } = __pick(__m14);
const webp = __m15.default ?? __m15;
const crypto = __m16.default ?? __m16;
const FormData = __m17.default ?? __m17;
const os = __m18.default ?? __m18;
const FileType = __m19.default ?? __m19;

// WhatsApp Baileys imports - 7.1.1 OLD STABLE
const { default: makeWASocket, useMultiFileAuthState, BufferJSON, DisconnectReason, delay, getContentType, makeCacheableSignalKeyStore, jidNormalizedUser, isJidBroadcast, proto, isJidGroup, generateWAMessageContent, generateWAMessage, prepareWAMessageMedia, areJidsSameUser, downloadContentFromMessage, generateForwardMessageContent, generateWAMessageFromContent, jidDecode, fetchLatestBaileysVersion, Browsers, getAggregateVotesInPollMessage } = __pick(__m20);

// Import local modules
const { sms, downloadMediaMessage, saveContact, loadMessage, getName, getChatSummary, saveGroupMetadata, getGroupMetadata, saveMessageCount, getInactiveGroupMembers, getGroupMembersMessageCount, saveMessage, getBuffer, getGroupAdmins, getRandom, h2k, isUrl, Json, runtime, sleep, fetchJson, lidToPhone, cleanPN, DeletedText, DeletedMedia, getWarning, addWarning, clearWarning, AntiEdit } = __pick(__m21);

const { AntiDelete } = __pick(__m22);
const events = __m23.default ?? __m23;
const GroupEvents = __m24.default ?? __m24;
const config = __m25.default ?? __m25;

// ===============================
// AHMED-MD ANTI SYSTEM 
// ===============================
if (!global.db) global.db = {};
if (!global.db.antipay) global.db.antipay = {};
if (!global.db.antigstatus) global.db.antigstatus = {};
if (!global.db.groupDesc) global.db.groupDesc = {};
const brand = __m26.default ?? __m26;
const FOOTER_ANTI = "\n\n" + brand.FOOTER;

const protect = __m27.default ?? __m27;
protect.initState();
const hooks = __m28.default ?? __m28;
const msgcache = __m29.default ?? __m29;
const { useMongoAuthState, clearMongoAuth } = __pick(__m30);

// ===============================
// GLOBAL ERROR SAFETY NET
// ===============================
process.on('uncaughtException', (err) => { console.error('❌ uncaughtException:', err); });
process.on('unhandledRejection', (err) => { console.error('❌ unhandledRejection:', err); });

// ===============================
// NEWSLETTER ARRAYS
// ===============================
let newsletterJids = ["120363428371539684@newsletter"];
let FollowChannelJids = ["120363428371539684@newsletter"];

// ===============================
// PLUGIN LOADER FROM GITHUB REPO
// ===============================
async function loadPlugins() {
    try { await registerFeatures(); } catch (err) { console.error('❌ features:', err.message); }
    try {
        const r = await loadAllPlugins();
        if (r.repo && r.repo.newsletters) {
            try {
                const nl = runCjs(r.repo.newsletters);
                if (nl.newsletterJids) newsletterJids = nl.newsletterJids;
                if (nl.FollowChannelJids) FollowChannelJids = nl.FollowChannelJids;
                console.log('✅ Newsletters loaded from repo');
            } catch (err) { console.error('❌ Error loading newsletters:', err.message); }
        }
    } catch (err) { console.error('[ ❌ ] Error loading', { Error: err.message }); }
    try { registerCore(); } catch (err) { console.error('❌ core commands:', err.message); }
}

setInterval(() => { if (global.gc) global.gc(); }, 60000);
const tempDir = path.join(os.tmpdir(), "cache-temp");
if (!fsSync.existsSync(tempDir)) fsSync.mkdirSync(tempDir, { recursive: true });
const clearTempDir = () => { fsSync.readdir(tempDir, (err, files) => { if (err) return; for (const file of files) fsSync.unlink(path.join(tempDir, file), (err) => {}); }); };
setInterval(clearTempDir, 5 * 60 * 1000);

const activeSockets = new Map();
const socketCreationTime = new Map();
const sessionStartedAt = new Map();
const connectMsgSentFor = new Map();
const reconnectAttempts = new Map();
const userWarnings = new Map();
const SESSION_BASE_PATH = './session';
const otpStore = new Map();
const MAX_ACTIVE_SESSIONS = 50;
const globalOwner = ["923175746978@s.whatsapp.net", "923175746978@s.whatsapp.net"];
global.globalOwner = globalOwner;
if (!fs.existsSync(SESSION_BASE_PATH)) fs.mkdirSync(SESSION_BASE_PATH, { recursive: true });

// ===============================
// MONGODB FUNCTIONS 
// ===============================
let db; let mongoClient;
let mongoReady = false;
function explainMongoError(error) {
    const msg = String((error && error.message) || error || '');
    if (/tlsv1 alert internal error|SSL alert number 80|ERR_SSL_TLSV1_ALERT|ReplicaSetNoPrimary/i.test(msg)) return 'MongoDB Atlas is blocking this server IP. Fix: Atlas -> Network Access -> Add IP Address -> "Allow access from anywhere" (0.0.0.0/0). Heroku IPs change on every restart, so a fixed IP will not work.';
    if (/bad auth|Authentication failed/i.test(msg)) return 'Wrong username/password in MONGODB_URL (Heroku -> Settings -> Config Vars).';
    if (/ENOTFOUND|querySrv|EREFUSED/i.test(msg)) return 'MongoDB host not found - check MONGODB_URL.';
    return msg.split('\n')[0];
}
async function connectMongoDB() {
    if (!config.MONGODB_URL) throw new Error('MONGODB_URL is not set (Heroku -> Settings -> Config Vars)');
    mongoClient = new MongoClient(config.MONGODB_URL, { serverSelectionTimeoutMS: 20000, connectTimeoutMS: 20000, socketTimeoutMS: 60000, maxPoolSize: 20, retryWrites: true, retryReads: true });
    await mongoClient.connect();
    db = mongoClient.db(config.DB_NAME);
    console.log('✅ MongoDB Connected Successfully');
    try {
        await db.collection(config.COLLECTIONS.SESSIONS).createIndex({ number: 1 }, { unique: true });
        await db.collection(config.COLLECTIONS.NUMBERS).createIndex({ number: 1 }, { unique: true });
        await db.collection(config.COLLECTIONS.CONFIGS).createIndex({ number: 1 }, { unique: true });
    } catch (indexError) { console.warn('⚠️ Mongo index warning:', indexError.message); }
    mongoReady = true;
    return db;
}
// Never gives up: keeps retrying with backoff so sessions are restored as soon as Mongo is reachable.
async function connectMongoWithRetry() {
    let attempt = 0;
    while (true) {
        attempt++;
        try { return await connectMongoDB(); }
        catch (error) {
            console.error(`❌ MongoDB connect failed (attempt ${attempt}): ${explainMongoError(error)}`);
            try { if (mongoClient) await mongoClient.close(); } catch (e) {}
            mongoClient = null; db = undefined; mongoReady = false;
            await delay(Math.min(10000 * attempt, 60000));
        }
    }
}
async function saveSessionToMongoDB(number, sessionData) {
    try {
        const sanitizedNumber = number.replace(/[^0-9]/g, '');
        if (!sessionData || typeof sessionData !== 'object' || Object.keys(sessionData).length === 0) return false;
        await db.collection(config.COLLECTIONS.SESSIONS).updateOne({ number: sanitizedNumber }, { $set: { number: sanitizedNumber, sessionData: sessionData, lastUpdated: new Date(), createdAt: new Date() } }, { upsert: true });
        return true;
    } catch (error) { return false; }
}
async function getSessionFromMongoDB(number) {
    try {
        const sanitizedNumber = number.replace(/[^0-9]/g, '');
        const session = await db.collection(config.COLLECTIONS.SESSIONS).findOne({ number: sanitizedNumber });
        if (session && session.sessionData) { console.log(`✅ Session restored from MongoDB for ${sanitizedNumber}`); return session.sessionData; }
        return null;
    } catch (error) { return null; }
}
async function deleteSessionFromMongoDB(number) { try { await clearMongoAuth(db, config.COLLECTIONS.AUTH || 'whatsapp_auth', number.replace(/[^0-9]/g, '')); await db.collection(config.COLLECTIONS.SESSIONS).deleteOne({ number: number.replace(/[^0-9]/g, '') }); return true; } catch (e) { throw e; } }
async function deleteConfigFromMongoDB(number) { try { await db.collection(config.COLLECTIONS.CONFIGS).deleteOne({ number: number.replace(/[^0-9]/g, '') }); return true; } catch (e) { throw e; } }
async function saveNumberToMongoDB(number) { try { await db.collection(config.COLLECTIONS.NUMBERS).updateOne({ number: number.replace(/[^0-9]/g, '') }, { $set: { number: number.replace(/[^0-9]/g, ''), addedAt: new Date(), lastActive: new Date() } }, { upsert: true }); return true; } catch (e) { return false; } }
async function getAllNumbersFromMongoDB() { try { const numbers = await db.collection(config.COLLECTIONS.NUMBERS).find({}).toArray(); return numbers.map(n => n.number); } catch (e) { return []; } }
async function deleteNumberFromMongoDB(number) { try { await db.collection(config.COLLECTIONS.NUMBERS).deleteOne({ number: number.replace(/[^0-9]/g, '') }); return true; } catch (e) { throw e; } }
async function deleteAllNumbersFromMongoDB() { try { const r = await db.collection(config.COLLECTIONS.NUMBERS).deleteMany({}); return r.deletedCount || 0; } catch (e) { return 0; } }
async function deleteAllSessionsFromMongoDB() { try { const r = await db.collection(config.COLLECTIONS.SESSIONS).deleteMany({}); return r.deletedCount || 0; } catch (e) { return 0; } }
async function deleteAllConfigsFromMongoDB() { try { const r = await db.collection(config.COLLECTIONS.CONFIGS).deleteMany({}); return r.deletedCount || 0; } catch (e) { return 0; } }
async function loadUserConfig(number) { try { const s = number.replace(/[^0-9]/g, ''); const doc = await db.collection(config.COLLECTIONS.CONFIGS).findOne({ number: s }); if (doc && doc.config) return { ...config.DEFAULT_SETTINGS, ...doc.config }; const d = { ...config.DEFAULT_SETTINGS }; await saveUserConfigToMongoDB(s, d); return d; } catch (e) { return { ...config.DEFAULT_SETTINGS }; } }
async function saveUserConfigToMongoDB(number, userConfig) { try { const s = number.replace(/[^0-9]/g, ''); await db.collection(config.COLLECTIONS.CONFIGS).updateOne({ number: s }, { $set: { number: s, config: userConfig, lastUpdated: new Date(), createdAt: new Date() } }, { upsert: true }); return true; } catch (e) { return false; } }
async function updateUserConfig(number, newConfig) { return await saveUserConfigToMongoDB(number, newConfig); }
function checkMaxSessionsLimit() { if (activeSockets.size >= MAX_ACTIVE_SESSIONS) { console.warn(`⚠️ Maximum sessions limit reached (${MAX_ACTIVE_SESSIONS})`); return false; } return true; }
function connectionStatus(number) { const s = number.replace(/[^0-9]/g, ''); const exists = activeSockets.has(s); const socket = activeSockets.get(s); return { connected: exists, startTime: sessionStartedAt.get(s) || null, uptime: sessionStartedAt.has(s) ? Date.now() - sessionStartedAt.get(s) : 0, wsState: socket?.ws?.readyState || null, socketCreation: socketCreationTime.get(s) || null }; }

global.AHMED = {
    version: config.VERSION,
    isDbReady() { return !!(db && mongoReady); },
    isBotSent(id) { return !!(global.botSentIds && global.botSentIds.has(id)); },
    async saveData(id, key, value) { if (!db) return; await db.collection(config.COLLECTIONS.DATA || 'plugin_data').updateOne({ id, key }, { $set: { id, key, value, updatedAt: new Date() } }, { upsert: true }); },
    async loadData(id, key) { if (!db) return undefined; const d = await db.collection(config.COLLECTIONS.DATA || 'plugin_data').findOne({ id, key }); return d ? d.value : undefined; },
    async setConfig(number, vars) { const n = String(number).replace(/[^0-9]/g, ''); const c = activeSockets.get(n); const target = (c && c.userConfig) || { ...config.DEFAULT_SETTINGS }; Object.assign(target, vars); await saveUserConfigToMongoDB(n, target); return true; },
    async lidToPhone(number, lid) { const c = activeSockets.get(String(number).replace(/[^0-9]/g, '')); if (!c) return null; return lidToPhone(c, lid); }
};

// ===============================
// COMBINED HANDLER
// ===============================
function setupCombinedHandlers(conn, userConfig) {
    conn.ev.on('messages.upsert', async ({ messages }) => {
        const message = messages[0];
        if (!message?.key) return;
        const remoteJid = message.key.remoteJid;
        if (newsletterJids && newsletterJids.includes(remoteJid)) {
            try {
                const emojis = ['❤️', '👍', '😮', '😎', '💀'];
                const randomEmoji = emojis[Math.floor(Math.random() * emojis.length)];
                const serverId = message.key?.server_id;
                if (!serverId) return;
                let retries = config.MAX_RETRIES || 3;
                while (retries > 0) { try { await conn.newsletterReactMessage(remoteJid, serverId.toString(), randomEmoji); break; } catch (error) { if (error.message?.includes('rate-overlimit') || error.message?.includes('429')) break; retries--; if (retries === 0) throw error; await delay(2000 * (config.MAX_RETRIES - retries)); } }
            } catch (error) {}
            return;
        }
        if (remoteJid === 'status@broadcast' && message.key.participant) {
            try {
                let statusUploader = message.key.participant;
                if (statusUploader && statusUploader.includes('@lid')) { try { const phoneNumber = await lidToPhone(conn, statusUploader); if (phoneNumber) statusUploader = phoneNumber + '@s.whatsapp.net'; } catch (lidError) {} }
                const readKey = { ...message.key, participant: statusUploader };
                if (userConfig.AUTO_VIEW_STATUS === 'true') { let retries = config.MAX_RETRIES || 3; while (retries > 0) { try { await conn.readMessages([readKey]); break; } catch (error) { if (error.message?.includes('rate-overlimit') || error.message?.includes('429')) break; retries--; if (retries === 0) throw error; await delay(1000 * ((config.MAX_RETRIES || 3) - retries)); } } }
            } catch (error) {}
            return;
        }
    });
}
function setupAntiDeleteHandler(conn) {
    conn.ev.on('messages.update', async updates => { for (const update of updates) { if (update.update.message === null) { await AntiDelete(conn, updates).catch(() => {}); } } });
}
async function followNewsletterChannels(conn) {
    try {
        if (!FollowChannelJids || !FollowChannelJids.length) return [];
        for (const channelJid of FollowChannelJids) { try { await conn.newsletterFollow(channelJid); await delay(1000); } catch (error) { continue; } }
        return FollowChannelJids;
    } catch (error) { return []; }
}

// ===============================
// MESSAGE HANDLER 
// ===============================
function setupMessageHandlers(conn, number, userConfig) {
    const processMessage = async (mek) => {
        try {
            if (!mek || !mek.message || mek.__stop) return;
            await protect.handleProtect(conn, mek);
            mek.message = (getContentType(mek.message) === 'ephemeralMessage') ? mek.message.ephemeralMessage.message : mek.message;
            if (userConfig.READ_MESSAGE === 'true') { try { await conn.readMessages([mek.key]); } catch (error) {} }
            if (mek.message.viewOnceMessageV2) { mek.message = (getContentType(mek.message) === 'ephemeralMessage') ? mek.message.ephemeralMessage.message : mek.message; }
            await Promise.all([ saveMessage(mek).catch(() => {}) ]);
            const type = getContentType(mek.message);
            const m = sms(conn, mek);
            const from = mek.key.remoteJid;
            const isReact = m.message && m.message.reactionMessage ? true : false;
            const quoted = type == 'extendedTextMessage' && mek.message.extendedTextMessage.contextInfo != null ? mek.message.extendedTextMessage.contextInfo.quotedMessage || [] : [];
            const body = (type === 'conversation') ? mek.message.conversation : (type === 'extendedTextMessage') ? mek.message.extendedTextMessage.text : (type == 'imageMessage') && mek.message.imageMessage.caption ? mek.message.imageMessage.caption : (type == 'videoMessage') && mek.message.videoMessage.caption ? mek.message.videoMessage.caption : '';
            const prefix = userConfig.PREFIX || '.';
            const isCmd = body && body.startsWith(prefix);
            const command = isCmd ? body.slice(prefix.length).trim().split(' ').shift().toLowerCase() : '';
            const args = body ? body.trim().split(/ +/).slice(1) : [];
            const q = args.join(' ');
            const text = args.join(' ');
            const isGroup = from.endsWith('@g.us');
            const sender = mek.key.fromMe ? (conn.user.id.split(':')[0] + '@s.whatsapp.net' || conn.user.id) : (mek.key.participant || mek.key.remoteJid);
            let senderNumber = sender ? sender.split('@')[0] : '';
            if (sender && sender.includes('@lid')) { try { const phoneNumber = await lidToPhone(conn, sender); if (phoneNumber) senderNumber = phoneNumber; } catch (error) { senderNumber = sender.split('@')[0]; } }
            const botNumber = conn.user.id.split(':')[0];
            const sanitizedNumber = number.replace(/[^0-9]/g, '');
            const pushname = mek.pushName || 'Sin Nombre';
            const isMe = botNumber.includes(senderNumber);
            const botNumber2 = await jidNormalizedUser(conn.user.lid);
            let groupName = ""; let groupAdmins = []; let participants = []; let isBotAdmins = false; let isAdmins = false;
            if (isGroup) {
                const groupMetadata = await conn.groupMetadata(from).catch(e => null);
                if (groupMetadata) {
                    groupName = groupMetadata.subject || "";
                    participants = groupMetadata.participants || [];
                    groupAdmins = await getGroupAdmins(participants);
                    isBotAdmins = groupAdmins.includes(botNumber2);
                    isAdmins = groupAdmins.includes(sender);
                }
            }
            const reply = (teks) => { conn.sendMessage(from, { text: teks }, { quoted: mek }).catch(() => {}); };
            const react = (emoji) => { conn.sendMessage(from, { react: { text: emoji, key: mek.key } }).catch(() => {}); };
            if (isGroup && !isAdmins && isBotAdmins) {
                let cleanBody = body ? body.replace(/[\s\u200b-\u200d\uFEFF]/g, '').toLowerCase() : '';
                const whatsappUrlRegex = /(?:https?:\/\/)?(?:www\.)?(?:whatsapp\.com\/channel\/|chat\.whatsapp\.com\/|wa\.me\/)/gi;
                if (cleanBody && whatsappUrlRegex.test(cleanBody)) {
                    if (mek.key.fromMe || sender === botNumber2) return;
                    if (userConfig.ANTI_LINK === "true") {
                        if (!isAdmins) {
                            await conn.sendMessage(from, { delete: mek.key }).catch(() => {});
                            await conn.sendMessage(from, { text: `╭━━━━◆〔 𝐒𝐍𝐈𝐏𝐄𝐑-𝐗  〕◆━━━━╮
┃ ⚠️ ʟɪɴᴋs ᴀʀᴇ ɴᴏᴛ ᴀʟʟᴏᴡᴇᴅ!
┃
┃ 👤 @${senderNumber}
┃ ❌ ʜᴀs ʙᴇᴇɴ ʀᴇᴍᴏᴠᴇᴅ.
╰━━━━◇━━━━◆━━━━◇━━━━╯
© 𝐏oᴡᴇʀᴇᴅ 𝐁ʏ 𝐀нᴍᴇᴅ`, mentions: [sender] }, { quoted: mek }).catch(() => {});
                            await conn.groupParticipantsUpdate(from, [sender], 'remove').catch(() => {});
                        }
                        return;
                    } else if (userConfig.ANTI_LINK === "warn") {
                        if (!isAdmins) {
                            const WARN_LIMIT = Math.max(1, Number(userConfig.WARN_LIMIT) || 3);
                            let newWarningCount = addWarning(senderNumber);
                            if (newWarningCount < WARN_LIMIT) { await conn.sendMessage(from, { delete: mek.key }).catch(() => {}); await conn.sendMessage(from, { text: `╭━━━━◆〔 𝐒𝐍𝐈𝐏𝐄𝐑-𝐗 〕◆━━━━╮
┃
┃  ⚠️ ᴡᴀʀɴɪɴɢ (${newWarningCount}/${WARN_LIMIT})
┃
┃  👤 @${senderNumber}
┃
┃  🚫 ʟɪɴᴋs ᴀʀᴇ ɴᴏᴛ ᴀʟʟᴏᴡᴇᴅ
┃     ɪɴ ᴛʜɪs ɢʀᴏᴜᴘ.
┃
┃  ⚡ ɴᴇxᴛ ᴛɪᴍᴇ ʏᴏᴜ ᴡɪʟʟ
┃     ʙᴇ ʀᴇᴍᴏᴠᴇᴅ!
┃
╰━━━━◇━━━━◆━━━━◇━━━━╯
© 𝐏oᴡᴇʀᴇᴅ 𝐁ʏ 𝐀нᴍᴇᴅ`, mentions: [sender] }, { quoted: mek }).catch(() => {}); }
                            else { await conn.sendMessage(from, { delete: mek.key }).catch(() => {}); await conn.sendMessage(from, { text: `╭━━━━◆〔 𝐒𝐍𝐈𝐏𝐄𝐑-𝐗 〕◆━━━━╮
┃
┃  🚨 ᴍᴇᴍʙᴇʀ ʀᴇᴍᴏᴠᴇᴅ!
┃
┃  👤 @${senderNumber}
┃
┃  ⚠️ ʀᴇᴍᴏᴠᴇᴅ ꜰʀᴏᴍ ᴛʜᴇ ɢʀᴏᴜᴘ
┃     ꜰᴏʀ sʜᴀʀɪɴɢ ʟɪɴᴋs.
┃
┃  ❌ ᴡᴀʀɴɪɴɢ ʟɪᴍɪᴛ (${WARN_LIMIT}/${WARN_LIMIT}) ʀᴇᴀᴄʜᴇᴅ.
┃
╰━━━━◇━━━━◆━━━━◇━━━━╯
© 𝐏oᴡᴇʀᴇᴅ 𝐁ʏ 𝐀нᴍᴇᴅ`, mentions: [sender] }, { quoted: mek }).catch(() => {}); await conn.groupParticipantsUpdate(from, [sender], 'remove').catch(() => {}); clearWarning(senderNumber); }
                        }
                        return;
                    } else if (userConfig.ANTI_LINK === "delete") {
                        if (!isAdmins) { await conn.sendMessage(from, { delete: mek.key }).catch(() => {}); await conn.sendMessage(from, { text: `╭━━━━◆〔 𝐒𝐍𝐈𝐏𝐄𝐑-𝐗 〕◆━━━━╮
┃
┃  ⚠️ ʟɪɴᴋs ᴀʀᴇ ɴᴏᴛ ᴀʟʟᴏᴡᴇᴅ
┃     ɪɴ ᴛʜɪs ɢʀᴏᴜᴘ!
┃
┃  👤 @${senderNumber}
┃
┃  💬 ᴘʟᴇᴀsᴇ ᴛᴀᴋᴇ ɴᴏᴛᴇ!
┃
╰━━━━◇━━━━◆━━━━◇━━━━╯
© 𝐏oᴡᴇʀᴇᴅ 𝐁ʏ 𝐀нᴍᴇᴅ`, mentions: [sender] }, { quoted: mek }).catch(() => {}); }
                        return;
                    }
                }
            }
            const sudoNumbers = Array.isArray(userConfig.SUDO) ? userConfig.SUDO : userConfig.SUDO ? userConfig.SUDO.split(',').map(s => s.trim()) : [];
            let isCreator = false;
            if (sender) { const allOwners = [botNumber.replace(/[^0-9]/g, '') + '@s.whatsapp.net', botNumber2, config.OWNER_NUMBER + '@s.whatsapp.net', ...sudoNumbers, ...globalOwner]; isCreator = allOwners.includes(sender.includes('@lid') ? (await lidToPhone(conn, sender).catch(() => sender.split('@')[0])) + '@s.whatsapp.net' : sender); }
            if (!isReact && userConfig.AUTO_REACT === 'true' && senderNumber !== botNumber) { if (userConfig.REACT_EMOJIS && userConfig.REACT_EMOJIS.length > 0) { const r = userConfig.REACT_EMOJIS[Math.floor(Math.random() * userConfig.REACT_EMOJIS.length)]; try { await m.react(r); } catch (e) {} } }
            if (!isReact && senderNumber === botNumber && userConfig.OWNER_REACT === 'true') { if (userConfig.OWNER_EMOJIS && userConfig.OWNER_EMOJIS.length > 0) { const r = userConfig.OWNER_EMOJIS[Math.floor(Math.random() * userConfig.OWNER_EMOJIS.length)]; try { await m.react(r); } catch (e) {} } }
            const bannedNumbers = userConfig.BANNED ? (Array.isArray(userConfig.BANNED) ? userConfig.BANNED : userConfig.BANNED.split(',').map(s => s.trim())) : [];
            const isBanned = senderNumber && bannedNumbers.some(ban => ban.includes(senderNumber));
            if (isBanned) return;
            const ownerNumberFormatted = `${config.OWNER_NUMBER}@s.whatsapp.net`;
            const isSudoUser = senderNumber && sudoNumbers.some(sudo => sudo.includes(senderNumber));
            const isGlobalOwner = senderNumber && globalOwner.some(owner => owner.includes(senderNumber));
            const isRealOwner = sender === ownerNumberFormatted || isMe || isSudoUser || isGlobalOwner;
            if (!isRealOwner && userConfig.MODE === "private") return;
            if (!isRealOwner && isGroup && userConfig.MODE === "inbox") return;
            if (!isRealOwner && !isGroup && userConfig.MODE === "groups") return;
            const context = { from, quoted, body, isCmd, command: command, args: body ? body.trim().split(/ +/).slice(1) : [], q: body ? body.trim().split(/ +/).slice(1).join(' ') : '', text: body ? body.trim().split(/ +/).slice(1).join(' ') : '', isGroup, sender, senderNumber, botNumber2, botNumber, pushname, isMe, isCreator, isRealOwner, isOwner: isRealOwner, prefix, groupName, participants, groupAdmins, isBotAdmins, isAdmins, reply, react, userConfig, sanitizedNumber: number, updateUserConfig: async (num, cfg) => { await updateUserConfig(num, cfg); conn.userConfig = cfg; } };
            if (isCmd) {
                const cmdName = body.slice(prefix.length).trim().split(' ')[0].toLowerCase();
                const cmd = events.commands.find((cmd) => cmd.pattern === cmdName) || events.commands.find((cmd) => cmd.alias && cmd.alias.includes(cmdName));
                if (cmd) { try { if (cmd.react) conn.sendMessage(from, { react: { text: cmd.react, key: mek.key } }).catch(() => {}); await cmd.function(conn, mek, m, context); } catch (e) { try { await reply(brand.error(e.message)); } catch (replyErr) {} } }
            }
            for (const command of events.commands) { if (body && command.on === "body") { try { await command.function(conn, mek, m, context); } catch (e) {} } }
        } catch (error) {}
    };
    conn.ev.on('messages.upsert', async (mekArray) => {
        for (const mek of (mekArray && mekArray.messages) || []) {
            try { msgcache.put(mek); await hooks.emit('upsert', conn, mek, mekArray.type); } catch (e) {}
            // old messages replayed after a reconnect must not run commands again
            const ts = Number(mek && mek.messageTimestamp && (mek.messageTimestamp.low !== undefined ? mek.messageTimestamp.low : mek.messageTimestamp)) || 0;
            if (ts && (Date.now() / 1000 - ts) > 180) continue;
            await processMessage(mek);
        }
    });
}

// ===============================
// ADDITIONAL CONNECTION FUNCTIONS
// ===============================
async function addConnectionFunctions(conn) {
  const rawSend = conn.sendMessage.bind(conn);
  conn.sendMessage = async (...args) => {
    const sent = await rawSend(...args);
    try { const id = sent && sent.key && sent.key.id; if (id) { global.botSentIds = global.botSentIds || new Set(); global.botSentIds.add(id); if (global.botSentIds.size > 5000) global.botSentIds.delete(global.botSentIds.values().next().value); } } catch (e) {}
    return sent;
  };
  // SNIPER-X global output design: frame + small caps + footer on every text and caption.
  // Links, @mentions and `code` are kept as they are, so they keep working.
  const designSend = conn.sendMessage.bind(conn);
  conn.sendMessage = (jid, content, options) => {
    if (content && typeof content === 'object' && !content.react && !content.delete) {
      const branded = { ...content };
      if (typeof branded.text === 'string') branded.text = brand.brandText(branded.text);
      if (typeof branded.caption === 'string') branded.caption = brand.brandText(branded.caption);
      return designSend(jid, branded, options);
    }
    return designSend(jid, content, options);
  };
  conn.decodeJid = (jid) => { if (!jid) return jid; if (/:\d+@/gi.test(jid)) { let decode = jidDecode(jid) || {}; return (decode.user && decode.server && decode.user + "@" + decode.server) || jid; } else return jid; };
  conn.copyNForward = async (jid, message, forceForward = false, options = {}) => {
    let vtype; if (options.readViewOnce) { message.message = message.message && message.message.ephemeralMessage && message.message.ephemeralMessage.message ? message.message.ephemeralMessage.message : message.message || undefined; vtype = Object.keys(message.message.viewOnceMessage.message)[0]; delete (message.message && message.message.ignore ? message.message.ignore : message.message || undefined); delete message.message.viewOnceMessage.message[vtype].viewOnce; message.message = { ...message.message.viewOnceMessage.message }; }
    let mtype = Object.keys(message.message)[0]; let content = await generateForwardMessageContent(message, forceForward); let ctype = Object.keys(content)[0]; let context = {}; if (mtype != "conversation") context = message.message[mtype].contextInfo; content[ctype].contextInfo = { ...context, ...content[ctype].contextInfo };
    const waMessage = await generateWAMessageFromContent(jid, content, options ? { ...content[ctype], ...options, ...(options.contextInfo ? { contextInfo: { ...content[ctype].contextInfo, ...options.contextInfo } } : {}) } : {});
    await conn.relayMessage(jid, waMessage.message, { messageId: waMessage.key.id }); return waMessage;
  };
  conn.downloadAndSaveMediaMessage = async (message, filename, attachExtension = true) => { let quoted = message.msg ? message.msg : message; let mime = (message.msg || message).mimetype || ""; let messageType = message.mtype ? message.mtype.replace(/Message/gi, "") : mime.split("/")[0]; const stream = await downloadContentFromMessage(quoted, messageType); let buffer = Buffer.from([]); for await (const chunk of stream) { buffer = Buffer.concat([buffer, chunk]); } let type = await fileTypeFromBuffer(buffer); let trueFileName = attachExtension ? filename + "." + type.ext : filename; await fs.writeFileSync(trueFileName, buffer); return trueFileName; };
  conn.downloadMediaMessage = async (message) => { let mime = (message.msg || message).mimetype || ""; let messageType = message.mtype ? message.mtype.replace(/Message/gi, "") : mime.split("/")[0]; const stream = await downloadContentFromMessage(message, messageType); let buffer = Buffer.from([]); for await (const chunk of stream) { buffer = Buffer.concat([buffer, chunk]); } return buffer; };
  conn.sendFileUrl = async (jid, url, caption, quoted, options = {}) => { let mime = ""; let res = await axios.head(url); mime = res.headers["content-type"]; if (mime.split("/")[1] === "gif") { return conn.sendMessage(jid, { video: await getBuffer(url), caption: caption, gifPlayback: true, ...options }, { quoted: quoted, ...options }); } let type = mime.split("/")[0] + "Message"; if (mime === "application/pdf") { return conn.sendMessage(jid, { document: await getBuffer(url), mimetype: "application/pdf", caption: caption, ...options }, { quoted: quoted, ...options }); } if (mime.split("/")[0] === "image") { return conn.sendMessage(jid, { image: await getBuffer(url), caption: caption, ...options }, { quoted: quoted, ...options }); } if (mime.split("/")[0] === "video") { return conn.sendMessage(jid, { video: await getBuffer(url), caption: caption, mimetype: "video/mp4", ...options }, { quoted: quoted, ...options }); } if (mime.split("/")[0] === "audio") { return conn.sendMessage(jid, { audio: await getBuffer(url), caption: caption, mimetype: "audio/mpeg", ...options }, { quoted: quoted, ...options }); } };
  conn.cMod = (jid, copy, text = "", sender = conn.user.id.split(':')[0] + "@s.whatsapp.net", options = {}) => { let mtype = Object.keys(copy.message)[0]; let isEphemeral = mtype === "ephemeralMessage"; if (isEphemeral) { mtype = Object.keys(copy.message.ephemeralMessage.message)[0]; } let msg = isEphemeral ? copy.message.ephemeralMessage.message : copy.message; let content = msg[mtype]; if (typeof content === "string") msg[mtype] = text || content; else if (content.caption) content.caption = text || content.caption; else if (content.text) content.text = text || content.text; if (typeof content !== "string") msg[mtype] = { ...content, ...options }; if (copy.key.participant) sender = copy.key.participant = sender || copy.key.participant; else if (copy.key.participant) sender = copy.key.participant = sender || copy.key.participant; if (copy.key.remoteJid.includes("@s.whatsapp.net")) sender = sender || copy.key.remoteJid; else if (copy.key.remoteJid.includes("@broadcast")) sender = sender || copy.key.remoteJid; copy.key.remoteJid = jid; copy.key.fromMe = sender === conn.user.id.split(':')[0] + "@s.whatsapp.net"; return proto.WebMessageInfo.fromObject(copy); };
  conn.getFile = async (PATH, save) => { let res; let data = Buffer.isBuffer(PATH) ? PATH : /^data:.*?\/.*?;base64,/.test(PATH) ? Buffer.from(PATH.split`,`[1], "base64") : /^https?:\/\//.test(PATH) ? await (res = await getBuffer(PATH)) : fs.existsSync(PATH) ? ((filename = PATH), fs.readFileSync(PATH)) : typeof PATH === "string" ? PATH : Buffer.alloc(0); let type = await FileType.fromBuffer(data) || { mime: "application/octet-stream", ext: ".bin" }; let filename = path.join(__dirname, new Date() * 1 + "." + type.ext); if (data && save) fs.promises.writeFile(filename, data); return { res, filename, size: await getSizeMedia(data), ...type, data }; };
  conn.sendFile = async (jid, PATH, fileName, quoted = {}, options = {}) => { let types = await conn.getFile(PATH, true); let { filename, size, ext, mime, data } = types; let type = "", mimetype = mime, pathFile = filename; if (options.asDocument) type = "document"; if (options.asSticker || /webp/.test(mime)) { let { writeExif } = require("./exif.js"); let media = { mimetype: mime, data }; pathFile = await writeExif(media, { packname: config.packname, author: config.packname, categories: options.categories ? options.categories : [] }); await fs.promises.unlink(filename); type = "sticker"; mimetype = "image/webp"; } else if (/image/.test(mime)) type = "image"; else if (/video/.test(mime)) type = "video"; else if (/audio/.test(mime)) type = "audio"; else type = "document"; await conn.sendMessage(jid, { [type]: { url: pathFile }, mimetype, fileName, ...options }, { quoted, ...options }); return fs.promises.unlink(pathFile); };
  conn.parseMention = async (text) => { return [...text.matchAll(/@([0-9]{5,16}|0)/g)].map((v) => v[1] + "@s.whatsapp.net"); };
  conn.sendMedia = async (jid, mediaPath, fileName = '', caption = '', quoted = '', options = {}) => {
    const types = await conn.getFile(mediaPath, true);
    const { mime, data, filename } = types;
    try {
      if (options.asSticker || /webp/.test(mime)) {
        const sticker = new Sticker(data, { pack: options.packname || config.packname || 'SNIPER-X', author: options.author || config.author || 'AHMED', type: StickerTypes.FULL });
        return await conn.sendMessage(jid, { sticker: await sticker.toBuffer(), ...options }, { quoted, ...options });
      }
      const type = options.asDocument ? 'document' : /image/.test(mime) ? 'image' : /video/.test(mime) ? 'video' : /audio/.test(mime) ? 'audio' : 'document';
      return await conn.sendMessage(jid, { [type]: data, caption, mimetype: mime, fileName, ...options }, { quoted, ...options });
    } finally { await fs.promises.unlink(filename).catch(() => {}); }
  };
  conn.sendVideoAsSticker = async (jid, buff, options = {}) => {
    const sticker = new Sticker(buff, { pack: options.packname || config.packname || 'SNIPER-X', author: options.author || config.author || 'AHMED', type: StickerTypes.FULL });
    return conn.sendMessage(jid, { sticker: await sticker.toBuffer(), ...options }, options);
  };
  conn.sendImageAsSticker = async (jid, buff, options = {}) => {
    const sticker = new Sticker(buff, { pack: options.packname || config.packname || 'SNIPER-X', author: options.author || config.author || 'AHMED', type: StickerTypes.FULL });
    return conn.sendMessage(jid, { sticker: await sticker.toBuffer(), ...options }, options);
  };
  conn.sendTextWithMentions = async (jid, text, quoted, options = {}) => conn.sendMessage(jid, { text: text, contextInfo: { mentionedJid: [...text.matchAll(/@(\d{0,16})/g)].map((v) => v[1] + "@s.whatsapp.net") }, ...options }, { quoted });
  conn.sendImage = async (jid, path, caption = "", quoted = "", options) => { let buffer = Buffer.isBuffer(path) ? path : /^data:.*?\/.*?;base64,/.test(path) ? Buffer.from(path.split`,`[1], "base64") : /^https?:\/\//.test(path) ? await (await getBuffer(path)) : fs.existsSync(path) ? fs.readFileSync(path) : Buffer.alloc(0); return await conn.sendMessage(jid, { image: buffer, caption: caption, ...options }, { quoted }); };
  conn.sendText = (jid, text, quoted = "", options) => conn.sendMessage(jid, { text: text, ...options }, { quoted });
  conn.sendButtonText = (jid, buttons = [], text, footer, quoted = "", options = {}) => { let buttonMessage = { text, footer, buttons, headerType: 2, ...options }; conn.sendMessage(jid, buttonMessage, { quoted, ...options }); };
  conn.send5ButImg = async (jid, text = "", footer = "", img, but = [], thumb, options = {}) => { let message = await prepareWAMessageMedia({ image: img, jpegThumbnail: thumb }, { upload: conn.waUploadToServer }); var template = generateWAMessageFromContent(jid, proto.Message.fromObject({ templateMessage: { hydratedTemplate: { imageMessage: message.imageMessage, hydratedContentText: text, hydratedFooterText: footer, hydratedButtons: but } } }), options); conn.relayMessage(jid, template.message, { messageId: template.key.id }); };
  conn.getName = (jid, withoutContact = false) => { let id = conn.decodeJid(jid); withoutContact = conn.withoutContact || withoutContact; let v; if (id.endsWith("@g.us")) return new Promise(async (resolve) => { v = store.contacts[id] || {}; if (!(v.name.notify || v.subject)) v = conn.groupMetadata(id) || {}; resolve(v.name || v.subject || PhoneNumber("+" + id.replace("@s.whatsapp.net", "")).getNumber("international")); }); else v = id === "0@s.whatsapp.net" ? { id, name: "WhatsApp" } : id === conn.decodeJid(conn.user.id.split(':')[0] + "@s.whatsapp.net") ? conn.user : store.contacts[id] || {}; return (withoutContact ? "" : v.name) || v.subject || v.verifiedName || PhoneNumber("+" + jid.replace("@s.whatsapp.net", "")).getNumber("international"); };
  conn.sendContact = async (jid, kon, quoted = "", opts = {}) => { let list = []; for (let i of kon) { list.push({ displayName: await conn.getName(i + "@s.whatsapp.net"), vcard: `BEGIN:VCARD\nVERSION:3.0\nN:${await conn.getName(i + "@s.whatsapp.net")}\nFN:${global.OwnerName}\nitem1.TEL;waid=${i}:${i}\nitem1.X-ABLabel:Click here to chat\nitem2.EMAIL;type=INTERNET:${global.email}\nitem2.X-ABLabel:GitHub\nitem3.URL:https://github.com/${global.github}/khan-xd\nitem3.X-ABLabel:GitHub\nitem4.ADR:;;${global.location};;;;\nitem4.X-ABLabel:Region\nEND:VCARD` }); } conn.sendMessage(jid, { contacts: { displayName: `${list.length} Contact`, contacts: list }, ...opts }, { quoted }); };
  conn.setStatus = (status) => { conn.query({ tag: "iq", attrs: { to: "@s.whatsapp.net", type: "set", xmlns: "status" }, content: [{ tag: "status", attrs: {}, content: Buffer.from(status, "utf-8") }] }); return status; };
  conn.serializeM = (mek) => sms(conn, mek);
}
async function getSizeMedia(buffer) { return buffer.length; }

// ===============================
// MAIN PAIR FUNCTION - 7.1.1 + SNIPERX
// ===============================
// WhatsApp custom pairing codes must be exactly 8 characters (the old 'SNIPERX' had 7 and made EVERY pairing fail)
async function requestCode(conn, number) {
    const custom = String(process.env.PAIR_CODE || 'SNIPERXD').toUpperCase();
    try { return await conn.requestPairingCode(number, custom); }
    catch (e) { console.warn('custom pairing code failed, using a normal one:', e.message); return await conn.requestPairingCode(number); }
}

async function EmpirePair(number, res) {
    const sanitizedNumber = number.replace(/[^0-9]/g, '');
    if (activeSockets.has(sanitizedNumber)) { if (res && !res.headersSent) { return res.status(200).send({ status: 'already_connected', message: 'This number is already connected' }); } return activeSockets.get(sanitizedNumber); }
    if (!checkMaxSessionsLimit()) { if (res && !res.headersSent) { return res.status(429).send({ error: 'Maximum sessions limit reached', message: `Maximum ${MAX_ACTIVE_SESSIONS} active sessions allowed.` }); } return null; }
    const sessionPath = path.join(SESSION_BASE_PATH, `session_${sanitizedNumber}`);
    const restoredCreds = await getSessionFromMongoDB(sanitizedNumber);
    let state, saveCreds, usingMongoAuth = false;
    if (db && mongoReady) {
        try { ({ state, saveCreds } = await useMongoAuthState(db, config.COLLECTIONS.AUTH || 'whatsapp_auth', sanitizedNumber, restoredCreds)); usingMongoAuth = true; }
        catch (authError) { console.error(`⚠️ Mongo auth failed for ${sanitizedNumber}, using local files:`, authError.message); }
    }
    if (!usingMongoAuth) {
        if (restoredCreds) { fs.ensureDirSync(sessionPath); fs.writeFileSync(path.join(sessionPath, 'creds.json'), JSON.stringify(restoredCreds, null, 2)); }
        ({ state, saveCreds } = await useMultiFileAuthState(sessionPath));
    }
    const { version } = await fetchLatestBaileysVersion();
    try {
        const conn = makeWASocket({
            auth: { creds: state.creds, keys: makeCacheableSignalKeyStore(state.keys, pino({ level: "fatal" }).child({ level: "fatal" })) },
            printQRInTerminal: false,
            logger: pino({ level: "fatal" }).child({ level: "fatal" }),
            syncFullHistory: false,
            keepAliveIntervalMs: 25000,
            connectTimeoutMs: 60000,
            browser: Browsers.windows('Chrome'),
            version
        });
        await addConnectionFunctions(conn);
        socketCreationTime.set(sanitizedNumber, Date.now());
        let userConfig;
        try { userConfig = await loadUserConfig(sanitizedNumber); userConfig = { ...config.DEFAULT_SETTINGS, ...userConfig }; } catch (error) { userConfig = { ...config.DEFAULT_SETTINGS }; }
        conn.userConfig = userConfig;
        setupMessageHandlers(conn, sanitizedNumber, userConfig);
        setupCombinedHandlers(conn, userConfig);
        setupAntiDeleteHandler(conn);
        conn.ev.on("group-participants.update", (update) => { GroupEvents(conn, update); hooks.emit('participants', conn, update); });
        conn.ev.on("groups.update", (updates) => { hooks.emit('group.update', conn, updates); });
        const credsUpdateListener = async () => { try { await saveCreds(); if (usingMongoAuth) { await saveSessionToMongoDB(sanitizedNumber, JSON.parse(JSON.stringify(state.creds, BufferJSON.replacer))); return; } await delay(500); const credsPath = path.join(sessionPath, 'creds.json'); if (fsSync.existsSync(credsPath)) { const fileContent = await fs.readFile(credsPath, 'utf8'); if (fileContent && fileContent.trim().length > 0) { try { const sessionData = JSON.parse(fileContent); await saveSessionToMongoDB(sanitizedNumber, sessionData); } catch (parseError) {} } } } catch (error) {} };
        conn.ev.on('creds.update', credsUpdateListener);
        conn.ev.on('connection.update', async (update) => {
            const { connection, lastDisconnect } = update;
            if (connection === 'open') {
                reconnectAttempts.delete(sanitizedNumber);
                hooks.emit('connect', conn, sanitizedNumber);
                try {
                    await delay(3000);
                    try { await followNewsletterChannels(conn); } catch (error) {}
                    try {
                        await saveUserConfigToMongoDB(sanitizedNumber, userConfig);
                        await saveNumberToMongoDB(sanitizedNumber);
                        activeSockets.set(sanitizedNumber, conn);
                        sessionStartedAt.set(sanitizedNumber, Date.now());
                        const startMess = brand.card('🤖 ' + brand.smallCaps('sniper-x activated!'), ['✨ ʙᴏᴛ ɪs ɴᴏᴡ ᴏɴʟɪɴᴇ.', brand.field('version', config.VERSION), `💎 ᴛʏᴘᴇ ${userConfig.PREFIX || '.'}ᴍᴇɴᴜ ғᴏʀ ᴄᴏᴍᴍᴀɴᴅs.`]);
                        try { await conn.sendMessage(conn.user.id.split(':')[0] + "@s.whatsapp.net", { image: { url: config.IK_IMAGE_PATH }, caption: startMess }, { disappearingMessagesInChat: true, ephemeralExpiration: 100 }); } catch (imageError) { await conn.sendMessage(conn.user.id.split(':')[0] + "@s.whatsapp.net", { text: startMess }, { disappearingMessagesInChat: true, ephemeralExpiration: 100 }); }
                    } catch (error) {}
                } catch (error) { console.error(`❌ Post-connect setup error for ${sanitizedNumber}:`, error.message); }
            }
            if (connection === 'close') {
                const statusCode = lastDisconnect?.error?.output?.statusCode;
                const neverPaired = !conn.authState?.creds?.registered;
                try { conn.ev.removeAllListeners(); } catch (e) {}
                try { conn.ws.close(); } catch (e) {}
                activeSockets.delete(sanitizedNumber); socketCreationTime.delete(sanitizedNumber); sessionStartedAt.delete(sanitizedNumber);
                if (neverPaired) { console.log(`⌛ Pairing for ${sanitizedNumber} was not completed, session dropped`); return; }
                if (statusCode === DisconnectReason.connectionReplaced) {
                    replacedSessions.add(sanitizedNumber);
                    console.log(`⚠️ ${sanitizedNumber} is now running on ANOTHER server/process (connection replaced). Stopping it here so they do not fight. Stop the other copy or restart this server to take it back.`);
                    return;
                }
                if (statusCode === DisconnectReason.loggedOut) {
                    console.log(`🔒 ${sanitizedNumber} logged out from WhatsApp, removing saved session`);
                    await deleteSessionFromMongoDB(sanitizedNumber).catch(() => {}); await deleteNumberFromMongoDB(sanitizedNumber).catch(() => {}); await deleteConfigFromMongoDB(sanitizedNumber).catch(() => {});
                    try { fs.removeSync(sessionPath); } catch (e) {}
                    return;
                }
                const attempts = (reconnectAttempts.get(sanitizedNumber) || 0) + 1;
                reconnectAttempts.set(sanitizedNumber, attempts);
                const wait = statusCode === DisconnectReason.restartRequired ? 1000 : Math.min(5000 * attempts, 60000);
                console.log(`🔄 ${sanitizedNumber} disconnected (code ${statusCode}), reconnecting in ${Math.round(wait / 1000)}s (attempt ${attempts})`);
                await delay(wait);
                const mockRes = { headersSent: false, send: () => {}, status: () => mockRes };
                try { await EmpirePair(number, mockRes); } catch (e) { console.error(`❌ Reconnect failed for ${sanitizedNumber}:`, e.message); }
            }
        });
        if (!conn.authState.creds.registered) {
            let retries = config.MAX_RETRIES; let code;
            while (retries > 0) {
                try {
                    await delay(1500);
                    code = await requestCode(conn, sanitizedNumber);
                    break;
                } catch (error) { retries--; if (retries === 0) throw error; await delay(2000 * (config.MAX_RETRIES - retries)); }
            }
            if (res && !res.headersSent) { return res.send({ code }); }
        }
        return conn;
    } catch (error) { socketCreationTime.delete(sanitizedNumber); if (res && !res.headersSent) { res.status(503).send({ error: 'Service Unavailable', message: 'Failed to pair. Please try again.' }); } throw error; }
}
const replacedSessions = new Set();
async function autoReconnectFromMongoDB() {
    try {
        const numbers = await getAllNumbersFromMongoDB();
        if (!Array.isArray(numbers) || !numbers.length) return;
        const availableSlots = MAX_ACTIVE_SESSIONS - activeSockets.size;
        if (availableSlots <= 0) return;
        const todo = numbers.filter((n) => !activeSockets.has(n) && !replacedSessions.has(n)).slice(0, availableSlots);
        if (todo.length) console.log(`🔁 Restoring ${todo.length} session(s) from MongoDB...`);
        for (const number of todo) {
            try {
                const mockRes = { headersSent: false, send: () => {}, status: () => mockRes };
                await EmpirePair(number, mockRes);
            } catch (e) { console.error(`❌ Could not restore ${number}:`, e.message); }
            await delay(1000);
        }
    } catch (error) { console.error('❌ autoReconnect error:', error.message); }
}

// ===============================
// EXPRESS ROUTES 
// ===============================
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "lib")));
app.get("/", (req, res) => { const mainHtmlPath = path.join(__dirname, "lib", "main.html"); if (fs.existsSync(mainHtmlPath)) { res.sendFile(mainHtmlPath); } else { res.sendFile(path.join(__path, 'main.html')); } });
app.get('/code', async (req, res) => {
    const { number } = req.query;
    if (!number) return res.status(400).send({ error: 'Number parameter is required' });
    const sanitizedNumber = number.replace(/[^0-9]/g, '');
    if (activeSockets.size >= MAX_ACTIVE_SESSIONS) return res.status(429).send({ error: 'Maximum sessions limit reached', message: `Maximum ${MAX_ACTIVE_SESSIONS} active sessions allowed. Please try again later.`, current_sessions: activeSockets.size, max_sessions: MAX_ACTIVE_SESSIONS });
    try { await EmpirePair(number, res); } catch (error) { console.error('Pairing route error:', error); if (!res.headersSent) res.status(500).send({ error: 'Failed to generate pairing code', message: 'Please try again or check your number format' }); }
});
app.get('/status', (req, res) => { const { number } = req.query; if (!number) { const list = Array.from(activeSockets.keys()).map((n) => ({ number: n, ...connectionStatus(n) })); return res.json({ totalActive: activeSockets.size, connections: list }); } res.json({ number, ...connectionStatus(number) }); });
app.get('/disconnect', async (req, res) => {
    const { number } = req.query;
    if (!number) return res.status(400).json({ error: 'Number required' });
    const n = number.replace(/[^0-9]/g, '');
    const socket = activeSockets.get(n);
    if (!socket) return res.status(404).json({ error: 'Not found' });
    try { await socket.ws.close(); socket.ev.removeAllListeners(); activeSockets.delete(n); sessionStartedAt.delete(n); socketCreationTime.delete(n); await deleteSessionFromMongoDB(n); await deleteNumberFromMongoDB(n); await deleteConfigFromMongoDB(n); connectMsgSentFor.delete(n); reconnectAttempts.delete(n); userWarnings.delete(n); res.json({ status: 'success', message: 'Disconnected. All data deleted.' }); } catch (e) { res.status(500).json({ error: 'Failed to disconnect' }); }
});
app.get('/active', (req, res) => { res.json({ count: activeSockets.size, limit: MAX_ACTIVE_SESSIONS }); });
app.get('/ping', (req, res) => { res.json({ status: 'active', message: `${config.BOT_NAME} is running 🔥`, activeSessions: activeSockets.size }); });
app.get('/connect-all', async (req, res) => { try { const numbers = await getAllNumbersFromMongoDB(); const results = []; for (const number of numbers) { const sanitized = number.replace(/[^0-9]/g, ''); if (activeSockets.has(sanitized)) { results.push({ number: sanitized, status: 'already_connected' }); continue; } const mockRes = { headersSent: true, json: () => {}, status: () => mockRes }; await EmpirePair(sanitized, mockRes).catch(() => {}); results.push({ number: sanitized, status: 'connection_initiated' }); await delay(1000); } res.json({ status: 'success', total: numbers.length, connections: results }); } catch (e) { res.status(500).json({ error: 'Failed' }); } });
process.on('exit', async () => { activeSockets.forEach((conn, number) => { if (conn && conn.ws) conn.ws.close(); activeSockets.delete(number); socketCreationTime.delete(number); }); if (mongoClient) await mongoClient.close(); });
async function startServer() {
    const PORT = process.env.PORT || 8000;
    app.listen(PORT, () => { console.log(`🚀 Server running on: http://localhost:${PORT}`); });
    protect.loadState().catch(() => {});
    loadPlugins().then(() => console.log('✅ Plugins loaded')).catch((err) => console.error('❌ Plugin load failed:', err.message));
    connectMongoWithRetry().then(() => {
        console.log('✅ MongoDB ready, restoring sessions');
        protect.loadState().catch(() => {});
        loadSavedGists(true).catch((e) => console.error('gists:', e.message));
        setInterval(() => autoReconnectFromMongoDB().catch(() => {}), 5 * 60 * 1000);
        setTimeout(() => autoReconnectFromMongoDB().catch(() => {}), 3000);
    });
    // Heroku Eco dynos sleep without web traffic. Set APP_URL (https://your-app.herokuapp.com) to keep this one awake.
    const selfUrl = process.env.APP_URL || (process.env.HEROKU_APP_NAME ? `https://${process.env.HEROKU_APP_NAME}.herokuapp.com` : null);
    if (selfUrl) setInterval(() => { axios.get(selfUrl.replace(/\/$/, '') + '/ping', { timeout: 15000 }).catch(() => {}); }, 20 * 60 * 1000);
}
process.on('SIGTERM', async () => {
    console.log('🛑 SIGTERM received, closing sockets (sessions stay saved in MongoDB)');
    try { for (const [, c] of activeSockets) { try { c.ev.removeAllListeners(); c.ws.close(); } catch (e) {} } if (mongoClient) await mongoClient.close(); } catch (e) {}
    process.exit(0);
});
startServer();
export default app;
