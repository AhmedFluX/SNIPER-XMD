import * as __m1 from '../config.js';
// lib/brand.js - SNIPER-X look for every built-in message (frame + small caps + footer)
'use strict';
const config = __m1.default ?? __m1;

const MAP = Object.fromEntries('abcdefghijklmnopqrstuvwxyz'.split('').map((c, i) => [c, 'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ'[i]]));
// links, @mentions, `code` and ```blocks``` stay exactly as they are (small caps would break them)
const KEEP = /(```[\s\S]*?```|`[^`\n]*`|https?:\/\/\S+|www\.\S+|@\d{5,})|([a-z])/g;
const smallCaps = (text) => String(text).replace(KEEP, (m, keep, ch) => (keep ? keep : (MAP[ch] || ch)));

const NAME = config.BOT_NAME;
const FOOTER = config.DESCRIPTION;          // © 𝐏oᴡᴇʀᴇᴅ 𝐁ʏ 𝐀нᴍᴇᴅ
const VERSION = config.VERSION;             // 1.1.0 вᴇᴛᴀ
const FOOTER_CORE = String(FOOTER).replace(/^©\s*/, '');
const TOP = `╭━━━━◆〔 💎 ${NAME} 💎 〕◆━━━━╮`;
const BOTTOM = '╰━━━━◇━━━━◆━━━━◇━━━━╯';

// used for EVERY text / caption the bot sends
function brandText(value) {
    if (typeof value !== 'string' || !value.trim()) return value;
    let out = smallCaps(value.trimEnd());
    if (!out.includes(FOOTER_CORE)) out += `\n\n${FOOTER}`;
    if (!out.includes(NAME)) {
        const lines = out.split('\n');
        out = `${TOP}\n┃\n${lines.map((l) => (l ? `┃  ${l}` : '┃')).join('\n')}\n${BOTTOM}`;
    }
    return out;
}

function card(title, rows = [], footer = true) {
    const body = rows.filter((r) => r !== null && r !== undefined).map((r) => (r === '' ? '┃' : `┃  ${r}`)).join('\n');
    return `${TOP}\n┃\n┃  ${title}\n┃${body ? `\n${body}\n┃` : ''}\n${BOTTOM}${footer ? `\n${FOOTER}` : ''}`;
}
const field = (label, value) => `◆ ${smallCaps(label)} : ${value}`;
const error = (message) => card(`⚠️ ${smallCaps('error')}`, [String(message || 'Command failed')]);
const success = (message) => card(`✅ ${smallCaps('done')}`, [String(message)]);

const __exports = { smallCaps, brandText, card, field, error, success, FOOTER, VERSION, NAME };
export default __exports;
export { smallCaps, brandText, card, field, error, success, FOOTER, VERSION, NAME };