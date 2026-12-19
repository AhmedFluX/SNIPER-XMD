import * as __m1 from 'fs';
import * as __m2 from 'os';
import * as __m3 from 'path';
import * as __m4 from 'axios';
import * as __m5 from 'cheerio';
import * as __m6 from 'form-data';
import * as __m7 from '@whiskeysockets/baileys';
import * as __m8 from '../common.js';
import * as __cfg from '../config.js';
const __pick = (ns) => { const d = ns.default; return (d && (typeof d === 'object' || typeof d === 'function')) ? new Proxy(ns, { get: (t, k) => (k in t ? t[k] : d[k]) }) : ns; };
// lib/compat.js - AHMED-MD plugin compatibility layer
// Lets plugins written in the `bot(info, async (message, match, ctx) => {})` style
// (and helpers like setVar/getData/textMaker) run without touching index.js.
// Classic `cmd({...}, async (conn, mek, m, context) => {})` plugins keep working as before.

'use strict';

const fs = __m1.default ?? __m1;
const os = __m2.default ?? __m2;
const path = __m3.default ?? __m3;
const axios = __m4.default ?? __m4;
const cheerio = __m5.default ?? __m5;
const FormData = __m6.default ?? __m6;
const { getContentType } = __pick(__m7);
const { cmd } = __pick(__m8);
const config = __cfg.default ?? __cfg;

// ---------------------------------------------------------------
// small helpers
// ---------------------------------------------------------------
const jidToNum = (jid) => String(jid || '').split('@')[0].split(':')[0].replace(/\D/g, '');

async function getJid(jid, id) {
    if (!jid) return jid;
    jid = String(jid);
    if (jid.includes('@lid') && global.AHMED && typeof global.AHMED.lidToPhone === 'function') {
        try {
            const phone = await global.AHMED.lidToPhone(id, jid);
            if (phone) return String(phone).replace(/\D/g, '') + '@s.whatsapp.net';
        } catch (e) { /* fall through */ }
    }
    return jid.replace(/:\d+@/, '@');
}

function sniffKind(buf) {
    if (!Buffer.isBuffer(buf) || buf.length < 12) return 'document';
    const h = buf.slice(0, 12);
    if (h[0] === 0x89 && h[1] === 0x50) return 'image';                                  // png
    if (h[0] === 0xff && h[1] === 0xd8) return 'image';                                  // jpg
    if (h.slice(0, 3).toString() === 'GIF') return 'video';                              // gif -> as gif video
    if (h.slice(0, 4).toString() === 'RIFF' && h.slice(8, 12).toString() === 'WEBP') return 'sticker';
    if (h.slice(4, 8).toString() === 'ftyp') return 'video';                             // mp4/mov
    if (h.slice(0, 4).toString() === 'OggS' || h.slice(0, 3).toString() === 'ID3' || (h[0] === 0xff && (h[1] & 0xe0) === 0xe0)) return 'audio';
    return 'document';
}

function extFromBuffer(buf) {
    const k = sniffKind(buf);
    return { image: 'jpg', video: 'mp4', audio: 'mp3', sticker: 'webp', document: 'bin' }[k];
}

// ---------------------------------------------------------------
// persistent per-bot data (setData / getData) + config (setVar)
// Mongo is used when connected (global.AHMED hooks), local JSON file is the fallback.
// ---------------------------------------------------------------
const DATA_FILE = path.join(process.cwd(), 'session', '.plugin-data.json');
let mem = null;

function loadMem() {
    if (mem) return mem;
    try { mem = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); } catch (e) { mem = {}; }
    return mem;
}
function persistLocal() {
    try {
        fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
        fs.writeFileSync(DATA_FILE, JSON.stringify(mem));
    } catch (e) { /* ignore */ }
}

async function setData(key, value, id = 'global') {
    loadMem();
    mem[id] = mem[id] || {};
    mem[id][key] = value;
    persistLocal();
    if (global.AHMED && typeof global.AHMED.saveData === 'function') {
        try { await global.AHMED.saveData(id, key, value); } catch (e) { /* mongo down: local copy is kept */ }
    }
    return value;
}

async function getData(key, id = 'global') {
    loadMem();
    if (global.AHMED && typeof global.AHMED.loadData === 'function') {
        try {
            const v = await global.AHMED.loadData(id, key);
            if (v !== undefined && v !== null) {
                mem[id] = mem[id] || {};
                mem[id][key] = v;
                return v;
            }
        } catch (e) { /* use local copy */ }
    }
    return mem[id] ? mem[id][key] : undefined;
}

async function setVar(vars, id) {
    if (!vars || typeof vars !== 'object') return false;
    if (global.AHMED && typeof global.AHMED.setConfig === 'function') {
        return global.AHMED.setConfig(id, vars);
    }
    return false;
}

// ---------------------------------------------------------------
// match object: works as an array ([full, text]) AND like a string (match.trim(), match.startsWith(...))
// ---------------------------------------------------------------
const STRING_METHODS = [
    'trim', 'trimStart', 'trimEnd', 'startsWith', 'endsWith', 'toLowerCase', 'toUpperCase',
    'replace', 'replaceAll', 'split', 'substring', 'substr', 'charAt', 'padStart', 'padEnd',
    'localeCompare', 'match', 'matchAll', 'search', 'normalize'
];
function makeMatch(execResult, text) {
    const arr = Array.isArray(execResult) ? Array.from(execResult) : ['', text];
    if (arr.length < 2) arr[1] = text;
    for (const name of STRING_METHODS) {
        Object.defineProperty(arr, name, { value: (...a) => String(text)[name](...a), enumerable: false });
    }
    Object.defineProperty(arr, 'toString', { value: () => String(text), enumerable: false });
    Object.defineProperty(arr, Symbol.toPrimitive, { value: () => String(text), enumerable: false });
    return arr;
}

// ---------------------------------------------------------------
// message adapter ( `message` argument of bot-style plugins )
// ---------------------------------------------------------------
function quotedObjectOf(mek, jid) {
    try {
        const type = getContentType(mek.message);
        const ci = mek.message[type] && mek.message[type].contextInfo;
        if (!ci || !ci.quotedMessage) return null;
        return {
            key: { remoteJid: jid, id: ci.stanzaId, participant: ci.participant, fromMe: false },
            message: ci.quotedMessage
        };
    } catch (e) { return null; }
}

function toQuotable(q, jid) {
    if (!q) return undefined;
    if (q.key && q.message) return q;
    if (q.key) return q;
    if (q.id) return { key: { remoteJid: jid, id: q.id, participant: q.sender }, message: { conversation: q.text || '' } };
    return undefined;
}

function quotedObjOrCtx(mek) {
    try {
        const type = getContentType(mek.message);
        return mek.message[type] && mek.message[type].contextInfo;
    } catch (e) { return null; }
}

function buildMessage(conn, mek, m, ctx) {
    const jid = mek.key.remoteJid;
    const quotedObj = quotedObjectOf(mek, jid);
    const rq = m && m.quoted ? m.quoted : null;

    const downloadBuffer = async () => {
        if (rq && typeof rq.download === 'function') return rq.download();
        throw new Error('No media found in the replied message');
    };

    const reply_message = rq ? {
        id: rq.id,
        jid: rq.sender,
        sender: rq.sender,
        text: rq.text || '',
        mtype: rq.mtype,
        mimetype: rq.mimetype,
        key: quotedObj ? quotedObj.key : undefined,
        message: quotedObj ? quotedObj.message : undefined,
        image: /image/i.test(rq.mtype || ''),
        video: /video/i.test(rq.mtype || ''),
        audio: /audio/i.test(rq.mtype || ''),
        sticker: /sticker/i.test(rq.mtype || ''),
        document: /document/i.test(rq.mtype || ''),
        downloadMediaMessage: downloadBuffer,
        download: downloadBuffer,
        downloadAndSaveMediaMessage: async (name = 'temp') => {
            const buf = await downloadBuffer();
            const ext = extFromBuffer(buf);
            const file = path.join(os.tmpdir(), `${name}_${Date.now()}.${ext}`);
            fs.writeFileSync(file, buf);
            return file;
        }
    } : false;

    const message = {
        id: ctx.sanitizedNumber || String(conn.user.id).split(':')[0],   // bot id (used by setVar/getData)
        jid,
        chat: jid,
        key: mek.key,
        data: mek,
        isGroup: jid.endsWith('@g.us'),
        sender: ctx.sender,
        fromMe: !!mek.key.fromMe,
        text: ctx.body,
        pushName: mek.pushName,
        quoted: quotedObj || undefined,
        reply_message,
        mtype: m && m.mtype,
        conn,
        raw: m
    };

    message.send = async (content, options = {}, type) => {
        options = options || {};
        const sendOpts = options.quoted ? { quoted: toQuotable(options.quoted, jid) } : {};
        const target = options.jid || jid;
        let payload;
        if (Buffer.isBuffer(content)) {
            const kind = type || options.type || sniffKind(content);
            const common = {};
            if (options.caption) common.caption = options.caption;
            if (options.mentions) common.mentions = options.mentions;
            if (kind === 'image') payload = { image: content, ...common };
            else if (kind === 'video') payload = { video: content, mimetype: options.mimetype || 'video/mp4', ...common };
            else if (kind === 'audio') payload = { audio: content, mimetype: options.mimetype || 'audio/mpeg', ptt: !!options.ptt };
            else if (kind === 'sticker') payload = { sticker: content };
            else payload = { document: content, mimetype: options.mimetype || 'application/octet-stream', fileName: options.fileName || 'file', ...common };
        } else if (content && typeof content === 'object') {
            payload = content;
        } else {
            payload = { text: String(content), ...(options.mentions ? { mentions: options.mentions } : {}) };
        }
        return conn.sendMessage(target, payload, sendOpts);
    };
    message.reply = (text) => message.send(text, { quoted: mek });
    message.edit = (text, key) => conn.sendMessage(jid, { text: String(text), edit: key || mek.key });
    message.react = (emoji) => conn.sendMessage(jid, { react: { text: emoji, key: mek.key } });
    message.forwardMessage = (to, msg) => conn.copyNForward(to, msg && msg.key ? msg : (quotedObj || mek), true);

    // Raganork / Asena style names
    message.client = conn;
    message.data = mek;
    message.fromOwner = !!(ctx.isRealOwner || ctx.isCreator);
    message.myjid = String(conn.user.id).split(':')[0] + '@s.whatsapp.net';
    message.participant = mek.key.participant || jid;
    message.mention = (() => { const ci = quotedObjOrCtx(mek); return (ci && ci.mentionedJid) || []; })();
    message.sendReply = (content, opts = {}) => (typeof content === 'string'
        ? message.send(content, { quoted: mek, ...opts })
        : conn.sendMessage(jid, content, { quoted: mek, ...opts }));
    message.sendMessage = (content, type, options = {}) => message.send(content, options && options.quoted ? options : { ...(options || {}) }, typeof type === 'string' ? type : undefined);

    return message;
}

// ---------------------------------------------------------------
// bot(): registers a command in the same list the classic cmd() uses
// ---------------------------------------------------------------
function bot(info = {}, handler) {
    if (typeof handler !== 'function') return null;
    const raw = String(info.pattern || '').trim();
    const baseName = raw ? raw.split(/[\s(?\\^$*+[|]/)[0].toLowerCase() : '';
    let regex = null;
    if (raw) {
        try { regex = new RegExp('^(?:' + raw + ')$', 'i'); } catch (e) { regex = null; }
    }
    const isBodyHook = !raw && (info.on || info.onMessage);
    const meta = {
        pattern: baseName,
        alias: info.alias || [],
        desc: info.desc || '',
        category: info.type || info.category || 'misc',
        filename: info.filename || 'plugin',
        react: info.react,
        fromMe: !!info.fromMe,
        dontAddCommandList: !!info.dontAddCommandList
    };
    if (isBodyHook) { meta.on = 'body'; meta.pattern = undefined; }

    return cmd(meta, async (conn, mek, m, ctx) => {
        if (info.fromMe && !(ctx.isRealOwner || ctx.isCreator || ctx.isMe)) return;
        if (info.onlyGroup && !ctx.isGroup) return;
        if (info.isGroup && !ctx.isGroup) return;

        const message = buildMessage(conn, mek, m, ctx);
        const bodyNoPrefix = ctx.prefix && ctx.body && ctx.body.startsWith(ctx.prefix)
            ? ctx.body.slice(ctx.prefix.length).trim()
            : String(ctx.body || '').trim();
        const text = ctx.q || '';
        const exec = regex ? regex.exec(bodyNoPrefix) : null;
        const match = makeMatch(exec, exec && exec[1] !== undefined ? exec[1] : text);
        try {
            return await handler(message, match, ctx);
        } catch (e) {
            console.error(`[plugin ${meta.pattern || 'body'}]`, e && e.message ? e.message : e);
            if (!isBodyHook) { try { await message.send(`⚠️ ${e && e.message ? e.message : 'Command failed'}`); } catch (_) { /* ignore */ } }
        }
    });
}

// ---------------------------------------------------------------
// Module(): Raganork / WhatsAsena style   Module({ pattern: 'x ?(.*)', fromMe: true }, async (message, match) => {})
// ---------------------------------------------------------------
function Module(info = {}, handler) {
    return bot({ ...info, type: info.use || info.type || info.category, desc: info.desc || info.usage || '' }, handler);
}

// ---------------------------------------------------------------
// mxd(): MALVIN style   mxd({ pattern, aliases, category, description, react }, async (from, conn, conText) => {})
// ---------------------------------------------------------------
const i18nCache = {};
function translate(key, vars = {}) {
    const dir = global.__i18nDir;
    let dict = i18nCache.en;
    if (!dict) {
        dict = {};
        try { if (dir) dict = JSON.parse(fs.readFileSync(path.join(dir, 'en.json'), 'utf8')); } catch (e) { dict = {}; }
        i18nCache.en = dict;
    }
    let value = key.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), dict);
    if (value === undefined) value = dict[key];
    if (typeof value !== 'string') return key;
    return value.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : `{${k}}`));
}

function mxd(info = {}, handler) {
    if (typeof handler !== 'function') return null;
    const meta = {
        pattern: String(info.pattern || '').toLowerCase(),
        alias: info.aliases || info.alias || [],
        desc: info.description || info.desc || '',
        category: info.category || 'misc',
        react: undefined,
        filename: info.filename || 'mxd',
        fromMe: false
    };
    return cmd(meta, async (conn, mek, m, ctx) => {
        const from = ctx.from;
        const rawReply = (text, opts = {}) => conn.sendMessage(from, typeof text === 'string' ? { text, ...(opts.mentions ? { mentions: opts.mentions } : {}) } : text, { quoted: mek });
        const conText = {
            reply: rawReply,
            react: (emoji) => conn.sendMessage(from, { react: { text: emoji, key: mek.key } }),
            sender: ctx.sender, q: ctx.q || '', args: ctx.args || [], mek, m, pushName: mek.pushName || '',
            botId: String(conn.user.id).split(':')[0], botPrefix: (ctx.userConfig && ctx.userConfig.PREFIX) || '.', botName: config.BOT_NAME,
            botFooter: config.DESCRIPTION, botMode: ctx.userConfig && ctx.userConfig.MODE, botVersion: config.VERSION,
            botPic: config.BOT_IMAGE || config.MENU_IMAGE_URL || '', ownerName: config.OWNER_NAME, ownerNumber: config.OWNER_NUMBER,
            isGroup: !!ctx.isGroup, isAdmin: !!ctx.isAdmins, isSuperAdmin: !!ctx.isAdmins, isBotAdmin: !!ctx.isBotAdmins,
            isSuperUser: !!(ctx.isRealOwner || ctx.isCreator), superUser: !!(ctx.isRealOwner || ctx.isCreator),
            groupMetadata: ctx.groupMetadata, groupName: ctx.groupName, participants: ctx.participants, groupAdmins: ctx.groupAdmins,
            mentionedJid: ((quotedObjOrCtx(mek) || {}).mentionedJid) || [],
            quoted: m && m.quoted, quotedMsg: m && m.quoted && m.quoted.message, quotedUser: m && m.quoted && m.quoted.sender,
            quotedKey: m && m.quoted && { remoteJid: from, id: m.quoted.id, participant: m.quoted.sender },
            MalvinTechApi: process.env.MALVIN_API || 'https://api.malvin.tech', MalvinApiKey: process.env.MALVIN_API_KEY || '',
            newsletterUrl: config.NEWSLETTER_URL || '', newsletterJid: config.NEWSLETTER_JID || '', timeZone: config.TIME_ZONE || 'Africa/Nairobi',
            packName: config.STICKER_NAME || config.BOT_NAME, packAuthor: config.OWNER_NAME || '',
            t: translate, lang: 'en',
            mxdBuffer: async (url) => Buffer.from((await axios.get(url, { responseType: 'arraybuffer', timeout: 60000 })).data),
            getMediaBuffer: async (url) => Buffer.from((await axios.get(url, { responseType: 'arraybuffer', timeout: 60000 })).data),
            formatAudio: async (b) => b, formatVideo: async (b) => b, toAudio: async (b) => b, toVideo: async (b) => b
        };
        if (info.react) { try { await conn.sendMessage(from, { react: { text: info.react, key: mek.key } }); } catch (e) { /* ignore */ } }
        return handler(from, conn, conText);
    });
}

// ---------------------------------------------------------------
// textMaker(): ephoto360 style text effects  ->  { status, url }
// ---------------------------------------------------------------
async function textMaker(effectUrl, text) {
    try {
        const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36';
        const page = await axios.get(effectUrl, { headers: { 'User-Agent': UA }, timeout: 20000 });
        const cookie = (page.headers['set-cookie'] || []).map((c) => c.split(';')[0]).join('; ');
        const $ = cheerio.load(page.data);
        const form = new FormData();
        form.append('text[]', text);
        form.append('token', $('input[name=token]').val() || '');
        form.append('build_server', $('input[name=build_server]').val() || '');
        form.append('build_server_id', $('input[name=build_server_id]').val() || '');
        const origin = new URL(effectUrl).origin;
        const step = await axios.post(effectUrl, form, {
            headers: { 'User-Agent': UA, Cookie: cookie, ...form.getHeaders() }, timeout: 25000
        });
        const $2 = cheerio.load(step.data);
        const value = $2('input[name=form_value_input]').val();
        if (!value) return { status: false, url: null };
        const data = JSON.parse(value);
        data['text[]'] = data.text;
        delete data.text;
        const done = await axios.post(origin + '/effect/create-image', new URLSearchParams(data).toString(), {
            headers: { 'User-Agent': UA, Cookie: cookie, 'Content-Type': 'application/x-www-form-urlencoded' }, timeout: 30000
        });
        const out = done.data;
        if (!out || !out.success) return { status: false, url: null };
        return { status: true, url: (out.fullsize_image || (data.build_server + out.image)) };
    } catch (e) {
        return { status: false, url: null, error: e.message };
    }
}

const __exports = { bot, Module, mxd, jidToNum, getJid, setData, getData, setVar, textMaker };
export default __exports;
export { bot, Module, mxd, jidToNum, getJid, setData, getData, setVar, textMaker };