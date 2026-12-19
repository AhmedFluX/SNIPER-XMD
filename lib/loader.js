// lib/loader.js - SNIPER-X plugin loader
//
// Plugins can come from:
//   1) a GitHub repo zip   (PLUGINS_REPO env, several allowed, comma separated)     -> plugins/repo/
//   2) gists / raw links   (.plugin <url>, saved in MongoDB, restored on restart)    -> plugins/gist/
//   3) the local folder    (plugins/local/ - drop a file in and restart)
// Plugin files can be written as:
//   * native SNIPER-X ESM    import { cmd } from '../../common.js'
//   * Levanter style         bot({ pattern: 'x' }, async (message, match) => {})
//   * Raganork / Asena style Module({ pattern: 'x' }, async (message, match) => {})
//   * MALVIN style           mxd({ pattern: 'x' }, async (from, conn, conText) => {})
//   * classic AHMED-MD CJS   const { cmd } = require('../command')   (runs unchanged)
import fs from 'fs-extra';
import path from 'node:path';
import vm from 'node:vm';
import { builtinModules, createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import axios from 'axios';
import AdmZip from 'adm-zip';
import config from '../config.js';
import * as common from '../common.js';
import toolkit, { settings } from './index.js';
import kingShim from './king-shim.js';

const __filename = fileURLToPath(import.meta.url);
const APP_ROOT = path.resolve(path.dirname(__filename), '..');
const PLUGINS_ROOT = path.join(APP_ROOT, 'plugins');
const DEFAULT_REPO = 'https://github.com/AhmedFluX/PLUGINS/archive/refs/heads/main.zip';
const nodeRequire = createRequire(path.join(APP_ROOT, 'package.json'));
const gistStore = settings('gist-plugins');

// ---------------------------------------------------------------
// what a CommonJS plugin gets when it asks for "../command", "../lib", "../config" ...
// ---------------------------------------------------------------
const libCache = new Map();
export async function preloadLib() {
    const names = ['functions', 'converter', 'fetchGif', 'audioeditor', 'fakevCard', 'sticker-maker', 'video-utils', 'emix-utils',
        'msg', 'store', 'warning', 'antidel', 'antiedit', 'groupevents', 'protect', 'brand', 'settings', 'owners', 'hooks', 'msgcache', 'msgutils', 'compat'];
    for (const n of names) {
        try {
            const ns = await import(pathToFileURL(path.join(APP_ROOT, 'lib', `${n}.js`)).href);
            libCache.set(n, interop(ns));
        } catch (e) { /* optional */ }
    }
}
function interop(ns) {
    const d = ns.default;
    if (d && (typeof d === 'object' || typeof d === 'function')) return new Proxy(d, { get: (t, k) => (k in t ? t[k] : ns[k]), has: (t, k) => k in t || k in ns });
    return ns;
}
const API = () => Object.assign({}, toolkit, kingShim, {
    cmd: common.cmd, AddCommand: common.cmd, Function: common.cmd, commands: common.commands, events: common.default
});
const ALIASES = new Set(['command', 'common', 'main', 'events', 'king', 'core', 'arslan', 'sajy', 'set', 'index', 'lib', 'handler', 'Handler']);

// ---------------------------------------------------------------
// tiny CommonJS runner
// ---------------------------------------------------------------
const cjsCache = new Map();
const hasExt = (f) => /\.(c?js|mjs|json|node)$/.test(f);
function tryFile(base) {
    const candidates = [base, base + '.js', base + '.cjs', base + '.json', path.join(base, 'index.js')];
    return candidates.find((c) => { try { return fs.statSync(c).isFile(); } catch (e) { return false; } }) || null;
}
const insidePlugins = (f) => path.resolve(f).startsWith(PLUGINS_ROOT + path.sep);

function appModule(abs, id) {
    const rel = path.relative(APP_ROOT, abs).replace(/\\/g, '/');
    if (rel === 'config.js') return config;
    if (rel === 'common.js' || rel === 'lib/index.js') return API();
    const m = rel.match(/^lib\/([^/]+)\.js$/);
    if (m && libCache.has(m[1])) return libCache.get(m[1]);
    return API();
}

function makeRequire(fromFile) {
    const dir = path.dirname(fromFile);
    return function req(id) {
        if (id.startsWith('node:') || builtinModules.includes(id)) return nodeRequire(id);
        if (id.startsWith('.') || id.startsWith('/')) {
            const abs = path.resolve(dir, id);
            const found = tryFile(abs);
            if (found && insidePlugins(found)) return runCjs(found);
            if (found) return appModule(found, id);
            const base = path.basename(id).replace(/\.js$/, '');
            if (base === 'config') return config;
            if (libCache.has(base) && /lib/.test(id)) return libCache.get(base);
            if (ALIASES.has(base) || /king|main|command|^mxd|^mrxd|msgContext|gameManager|^socket/.test(base) || /(^|\/)king\//.test(id)) return API();
            if (/\/lib\/?$/.test(id)) return API();
            throw new Error(`Cannot find module '${id}' (from ${path.relative(APP_ROOT, fromFile)})`);
        }
        const ALT = { 'mrxd-baileys': '@whiskeysockets/baileys', '@adiwajshing/baileys': '@whiskeysockets/baileys', 'baileys': '@whiskeysockets/baileys', 'raganork-bot': null };
        if (id in ALT && ALT[id]) id = ALT[id];
        if (id === 'pm2') return { connect: (cb) => cb && cb(), disconnect: () => {}, restart: (n, cb) => { setTimeout(() => process.exit(0), 500); cb && cb(); }, stop: (n, cb) => { cb && cb(); }, delete: (n, cb) => { cb && cb(); }, list: (cb) => cb && cb(null, []), start: (o, cb) => cb && cb() };
        if (id === 'mongoose') connectMongoose();
        try { return nodeRequire(id); }
        catch (e) {
            if (e && e.code === 'MODULE_NOT_FOUND') throw new Error(`missing npm package "${id}" - add it to package.json`);
            throw e;
        }
    };
}

let mongooseConnecting = false;
function connectMongoose() {
    if (mongooseConnecting || !config.MONGODB_URL) return;
    mongooseConnecting = true;
    (async () => {
        try {
            const mongoose = nodeRequire('mongoose');
            await mongoose.connect(config.MONGODB_URL, { dbName: (config.DB_NAME || 'sniper-x') + '-rpg' });
            console.log('✅ RPG database (mongoose) connected');
        } catch (e) { console.error('❌ RPG database:', e.message); mongooseConnecting = false; }
    })();
}

export function runCjs(file) {
    if (cjsCache.has(file)) return cjsCache.get(file).exports;
    if (file.endsWith('.json')) { const j = JSON.parse(fs.readFileSync(file, 'utf8')); cjsCache.set(file, { exports: j }); return j; }
    let source = fs.readFileSync(file, 'utf8');
    if (source.startsWith('#!')) source = '//' + source;
    const module_ = { exports: {}, id: file, filename: file, loaded: false };
    cjsCache.set(file, module_);
    try {
        const fn = vm.compileFunction(source, ['exports', 'require', 'module', '__filename', '__dirname'], { filename: file });
        fn.call(module_.exports, module_.exports, makeRequire(file), module_, file, path.dirname(file));
    } catch (e) { cjsCache.delete(file); throw e; }
    module_.loaded = true;
    return module_.exports;
}

// ---------------------------------------------------------------
// load ONE plugin file (ESM or CommonJS, decided from the source)
// ---------------------------------------------------------------
const ESM_MARK = /^\s*(import\s+[\w{*'"]|import\s*\(|export\s+(default|const|let|var|function|async|class|\{|\*))/m;
export function isEsmSource(source, file) {
    if (file.endsWith('.mjs')) return true;
    if (file.endsWith('.cjs')) return false;
    if (/\bmodule\.exports\b|(^|[^.\w])exports\.\w+\s*=|\brequire\s*\(/.test(source) && !/^\s*import\s+[\w{*'"]/m.test(source)) return false;
    return ESM_MARK.test(source);
}

export async function loadPluginFile(file, tag = 'plugin') {
    const before = common.commands.length;
    const source = fs.readFileSync(file, 'utf8');
    try {
        if (isEsmSource(source, file)) await import(pathToFileURL(file).href + '?v=' + Date.now());
        else runCjs(file);
    } catch (e) { return { ok: false, error: e && e.message ? e.message : String(e) }; }
    const added = common.commands.slice(before);   // commands registered by this file (also works for override:true ones)
    const name = path.basename(file);
    for (const c of common.commands) { if (!c.__plugin && c.filename && String(c.filename).endsWith(name)) c.__plugin = name; }
    for (const c of added) { if (!c.__plugin) c.__plugin = name; c.__src = tag; }
    return { ok: true, commands: added.length };
}

async function loadFolder(dir, tag) {
    let ok = 0, fail = 0;
    if (!fs.existsSync(dir)) return { ok, fail };
    const files = fs.readdirSync(dir).filter((f) => /\.(c|m)?js$/.test(f) && fs.statSync(path.join(dir, f)).isFile()).sort();
    for (const f of files) {
        const r = await loadPluginFile(path.join(dir, f), tag);
        if (r.ok) ok++; else { fail++; console.error(`❌ Error loading plugin ${f}: ${r.error}`); }
    }
    return { ok, fail };
}

// ---------------------------------------------------------------
// 1) GitHub repo zip(s)
// ---------------------------------------------------------------
export function repoUrls() {
    const env = (process.env.PLUGINS_REPO || '').split(',').map((s) => s.trim()).filter(Boolean);
    const extra = (global.__extraRepos || []);
    const urls = env.length ? env : [DEFAULT_REPO];
    return [...new Set([...urls, ...extra])];
}

async function downloadRepo(url, target) {
    let data;
    if (/^https?:\/\//i.test(url)) data = Buffer.from((await axios.get(url, { responseType: 'arraybuffer', timeout: 60000, maxContentLength: 100 * 1024 * 1024 })).data);
    else data = await fs.readFile(url.replace(/^file:\/\//, ''));          // a local .zip path works too
    const zip = new AdmZip(data);
    const tmp = path.join(APP_ROOT, '.temp_plugins');
    await fs.remove(tmp); await fs.ensureDir(tmp);
    zip.extractAllTo(tmp, true);
    const top = fs.readdirSync(tmp).filter((f) => fs.statSync(path.join(tmp, f)).isDirectory());
    const root = top.length ? path.join(tmp, top[0]) : tmp;
    const src = fs.existsSync(path.join(root, 'plugins')) ? path.join(root, 'plugins') : root;
    await fs.copy(src, target, { filter: (f) => !/node_modules|\.git/.test(f) });
    const nl = path.join(root, 'lib', 'newsletters.js');
    const newsletters = fs.existsSync(nl) ? await fs.readFile(nl, 'utf8') : null;
    await fs.remove(tmp);
    return { newsletters };
}

export async function loadRepoPlugins() {
    const out = { ok: 0, fail: 0, newsletters: null };
    const repoRoot = path.join(PLUGINS_ROOT, 'repo');
    let i = 0;
    for (const url of repoUrls()) {
        i++;
        const target = path.join(repoRoot, `r${i}`);
        try {
            console.log(`🔄 Loading plugins from ${url.replace(/^https?:\/\//, '').slice(0, 60)} ...`);
            await fs.remove(target); await fs.ensureDir(target);
            const info = await downloadRepo(url, target);
            if (info.newsletters) { await fs.writeFile(path.join(target, '_newsletters.cjs'), info.newsletters); out.newsletters = path.join(target, '_newsletters.cjs'); }
        } catch (e) {
            console.error(`❌ repo ${url}: ${e.message}${fs.existsSync(target) ? ' (using the copy from the last start)' : ''}`);
        }
        let folders = ['.'];
        try { const mf = JSON.parse(fs.readFileSync(path.join(target, 'sniper.json'), 'utf8')); if (Array.isArray(mf.folders) && mf.folders.length) folders = mf.folders; } catch (e) { /* no manifest: top folder only */ }
        for (const f of folders) {
            const r = await loadFolder(path.join(target, f), 'repo');
            out.ok += r.ok; out.fail += r.fail;
        }
    }
    console.log(`✅ Repo plugins loaded: ${out.ok}${out.fail ? `, failed: ${out.fail}` : ''}`);
    return out;
}

// ---------------------------------------------------------------
// 2) gist / raw url plugins (Levanter style:  .plugin <url>)
// ---------------------------------------------------------------
const GIST_DIR = path.join(PLUGINS_ROOT, 'gist');

export async function fetchGistFiles(url) {
    url = String(url).trim();
    const m = url.match(/gist\.github(?:usercontent)?\.com\/(?:[\w.-]+\/)?([0-9a-f]{20,})/i);
    if (m) {
        const { data } = await axios.get(`https://api.github.com/gists/${m[1]}`, { timeout: 20000, headers: { 'User-Agent': 'SNIPER-X' } });
        const files = Object.values(data.files || {}).filter((f) => /\.(c|m)?js$/i.test(f.filename));
        if (!files.length) throw new Error('no .js file in this gist');
        const out = [];
        for (const f of files) out.push({ name: f.filename, code: f.truncated ? (await axios.get(f.raw_url, { timeout: 20000 })).data : f.content });
        return out;
    }
    if (!/^https?:\/\//i.test(url)) throw new Error('send a gist link or a raw .js link');
    const { data } = await axios.get(url, { timeout: 20000, responseType: 'text', transformResponse: (r) => r });
    const name = (url.split('/').pop() || 'plugin.js').split('?')[0];
    return [{ name: /\.(c|m)?js$/i.test(name) ? name : name + '.js', code: String(data) }];
}

const safeName = (n) => n.replace(/[^\w.-]/g, '_');

export async function installGist(url) {
    const files = await fetchGistFiles(url);
    const s = await gistStore.get('global');
    s.plugins = s.plugins || {};
    const results = [];
    await fs.ensureDir(GIST_DIR);
    for (const f of files) {
        const name = safeName(f.name);
        await removeCommandsOf(name);
        const file = path.join(GIST_DIR, name);
        await fs.writeFile(file, f.code);
        cjsCache.delete(file);
        const r = await loadPluginFile(file, 'gist');
        if (!r.ok) { await fs.remove(file); results.push({ name, ok: false, error: r.error }); continue; }
        s.plugins[name] = { url, code: f.code, at: Date.now() };
        results.push({ name, ok: true, commands: r.commands });
    }
    await gistStore.save('global');
    return results;
}

async function removeCommandsOf(name) {
    for (let i = common.commands.length - 1; i >= 0; i--) if (common.commands[i].__plugin === name) common.commands.splice(i, 1);
}

export async function removeGist(name) {
    const s = await gistStore.get('global');
    s.plugins = s.plugins || {};
    const key = Object.keys(s.plugins).find((k) => k === name || k === name + '.js' || k.replace(/\.(c|m)?js$/, '') === name);
    if (!key) return false;
    await removeCommandsOf(key);
    delete s.plugins[key];
    await fs.remove(path.join(GIST_DIR, key));
    cjsCache.delete(path.join(GIST_DIR, key));
    await gistStore.save('global');
    return true;
}

export async function listGist() {
    const s = await gistStore.get('global');
    return Object.entries(s.plugins || {}).map(([name, v]) => ({ name, url: v.url, at: v.at }));
}

// restore gist plugins after a restart (their code is kept in MongoDB, Heroku wipes the disk)
let gistsRestored = false;
export async function loadSavedGists(force = false) {
    if (gistsRestored && !force) return 0;
    const s = await gistStore.get('global');
    const entries = Object.entries(s.plugins || {});
    if (!entries.length) return 0;
    await fs.ensureDir(GIST_DIR);
    let n = 0;
    for (const [name, v] of entries) {
        const file = path.join(GIST_DIR, name);
        await removeCommandsOf(name);
        await fs.writeFile(file, v.code);
        cjsCache.delete(file);
        const r = await loadPluginFile(file, 'gist');
        if (r.ok) n++; else console.error(`❌ gist plugin ${name}: ${r.error}`);
    }
    gistsRestored = true;
    console.log(`✅ Gist plugins restored: ${n}`);
    return n;
}

// ---------------------------------------------------------------
// 3) local folder
// ---------------------------------------------------------------
export async function loadLocalPlugins() {
    const dir = path.join(PLUGINS_ROOT, 'local');
    await fs.ensureDir(dir);
    const r = await loadFolder(dir, 'local');
    if (r.ok || r.fail) console.log(`✅ Local plugins loaded: ${r.ok}${r.fail ? `, failed: ${r.fail}` : ''}`);
    return r;
}

// ---------------------------------------------------------------
// everything, in order:  built-in features -> repo -> saved gists -> local
// ---------------------------------------------------------------
export async function loadAllPlugins() {
    await preloadLib();
    const repo = await loadRepoPlugins();
    const gists = await loadSavedGists().catch((e) => { console.error('gists:', e.message); return 0; });
    const local = await loadLocalPlugins();
    return { repo, gists, local };
}

export function dropRepoCommands() {
    for (let i = common.commands.length - 1; i >= 0; i--) if (common.commands[i].__src === 'repo') common.commands.splice(i, 1);
    for (const k of [...cjsCache.keys()]) if (k.startsWith(path.join(PLUGINS_ROOT, 'repo'))) cjsCache.delete(k);
}

export default { loadAllPlugins, loadRepoPlugins, loadSavedGists, loadLocalPlugins, loadPluginFile, installGist, removeGist, listGist, repoUrls, runCjs, dropRepoCommands };
