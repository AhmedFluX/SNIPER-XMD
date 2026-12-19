import * as __m1 from '../common.js';
import * as __m2 from '../config.js';
import * as __m3 from './brand.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath as __fileURLToPath, pathToFileURL } from 'node:url';
import { dirname as __dirnameOf } from 'node:path';
const __pick = (ns) => { const d = ns.default; return (d && (typeof d === 'object' || typeof d === 'function')) ? new Proxy(ns, { get: (t, k) => (k in t ? t[k] : d[k]) }) : ns; };
const __filename = __fileURLToPath(import.meta.url);
const __dirname = __dirnameOf(__filename);
// lib/core.js - built-in fallback commands.
// Registered AFTER plugins load, and only for names no plugin already provides,
// so your plugins always win and you never need to edit the bot to override them.
const { cmd, commands } = __pick(__m1);
const config = __m2.default ?? __m2;
const brand = __m3.default ?? __m3;

function has(name) {
    return commands.some((c) => c.pattern === name || (Array.isArray(c.alias) && c.alias.includes(name)));
}
function fmtUptime(sec) {
    const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60), s = Math.floor(sec % 60);
    return `${d}d ${h}h ${m}m ${s}s`;
}

// every file in lib/features registers its commands / hooks. Loaded before plugins, so these always win.
export async function registerFeatures() {
    const dir = path.join(__dirname, 'features');
    if (!fs.existsSync(dir)) return;
    for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.js')).sort()) {
        try { await import(pathToFileURL(path.join(dir, file)).href); }
        catch (e) { console.error(`❌ feature ${file}:`, e.message); }
    }
}

export function register() {
    if (!has('menu')) {
        cmd({ pattern: 'menu', alias: ['help', 'commands'], desc: 'Show all commands', category: 'main', filename: __filename }, async (conn, mek, m, { from, reply, userConfig }) => {
            const prefix = (userConfig && userConfig.PREFIX) || '.';
            const groups = {};
            for (const c of commands) {
                if (!c.pattern || c.dontAddCommandList) continue;
                const cat = String(c.category || 'misc').toLowerCase();
                (groups[cat] = groups[cat] || []).push(c.pattern);
            }
            const total = Object.values(groups).reduce((n, a) => n + a.length, 0);
            let text = brand.card(brand.NAME, [
                brand.field('version', brand.VERSION),
                brand.field('prefix', prefix),
                brand.field('commands', total),
                brand.field('uptime', fmtUptime(process.uptime()))
            ], false) + '\n';
            for (const cat of Object.keys(groups).sort()) {
                const list = [...new Set(groups[cat])].sort();
                text += `\n╭─〔 ${brand.smallCaps(cat)} 〕\n${list.map((n) => `│ ◦ ${prefix}${n}`).join('\n')}\n╰──────────\n`;
            }
            text += `\n${brand.FOOTER}`;
            await conn.sendMessage(from, { text }, { quoted: mek });
        });
    }
    if (!has('ping')) {
        cmd({ pattern: 'ping', desc: 'Check bot speed', category: 'main', filename: __filename }, async (conn, mek, m, { reply }) => {
            const ms = Math.max(0, Date.now() - Number(mek.messageTimestamp || 0) * 1000);
            reply(brand.card(`🏓 ${brand.smallCaps('pong')}`, [brand.field('speed', `${ms} ms`)]));
        });
    }
    if (!has('alive')) {
        cmd({ pattern: 'alive', desc: 'Check if bot is online', category: 'main', filename: __filename }, async (conn, mek, m, { reply }) => {
            reply(brand.card(`🤖 ${brand.NAME}`, [
                brand.field('status', 'online'),
                brand.field('version', brand.VERSION),
                brand.field('uptime', fmtUptime(process.uptime()))
            ]));
        });
    }
    if (!has('runtime')) {
        cmd({ pattern: 'runtime', alias: ['uptime'], desc: 'Bot uptime', category: 'main', filename: __filename }, async (conn, mek, m, { reply }) => {
            reply(brand.card(`⏱️ ${brand.smallCaps('runtime')}`, [brand.field('uptime', fmtUptime(process.uptime()))]));
        });
    }
    if (!has('version')) {
        cmd({ pattern: 'version', alias: ['ver'], desc: 'Bot version', category: 'main', filename: __filename }, async (conn, mek, m, { reply }) => {
            reply(brand.card(`📦 ${brand.smallCaps('version')}`, [brand.field('bot', brand.NAME), brand.field('version', brand.VERSION), brand.field('owner', config.OWNER_NAME)]));
        });
    }
}

export default { register, registerFeatures };
