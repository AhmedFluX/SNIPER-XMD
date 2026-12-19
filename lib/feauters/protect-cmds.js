import * as __m1 from '../../common.js';
import * as __m2 from '../index.js';
import { getContextInfo } from '../msgutils.js';
import * as __m3 from '../protect.js';
import { fileURLToPath as __fileURLToPath } from 'node:url';
import { dirname as __dirnameOf } from 'node:path';
const __pick = (ns) => { const d = ns.default; return (d && (typeof d === 'object' || typeof d === 'function')) ? new Proxy(ns, { get: (t, k) => (k in t ? t[k] : d[k]) }) : ns; };
const __filename = __fileURLToPath(import.meta.url);
const __dirname = __dirnameOf(__filename);
// protect-cmds.js - Anti Pay + Anti Group Status commands (the deleting itself is done by lib/protect.js)
//   .antipay on|off        delete payment-request messages (the fake pay message)
//   .antigstatus on|off    delete every group STATUS (the one shown on the group icon)
//   .protect on|off        both together
//   .delgs                 reply to a group status -> delete it now        .delpay  same for a payment message
//   .deldesc               clear the group description (only when you ask)
const { cmd } = __pick(__m1);
const { brand } = __pick(__m2);
const { initState } = __pick(__m3);

const gate = (isGroup, isAdmins, isCreator, isBotAdmins, reply, needBotAdmin = false) => {
    if (!isGroup) { reply(brand.error('ɢʀᴏᴜᴘ ᴏɴʟʏ ᴄᴏᴍᴍᴀɴᴅ.')); return false; }
    if (!isAdmins && !isCreator) { reply(brand.error('ᴀᴅᴍɪɴ ᴘᴇʀᴍɪssɪᴏɴ ʀᴇǫᴜɪʀᴇᴅ.')); return false; }
    if (needBotAdmin && !isBotAdmins) { reply(brand.error('ᴍᴀᴋᴇ ᴛʜᴇ ʙᴏᴛ ᴀɴ ᴀᴅᴍɪɴ ғɪʀsᴛ.')); return false; }
    return true;
};

function toggle(names, label, keys, icon) {
    cmd({ pattern: names[0], alias: names.slice(1), desc: `${label} on / off`, category: 'group', react: icon, filename: __filename },
        async (conn, mek, m, { from, args, reply, isGroup, isAdmins, isCreator, isBotAdmins }) => {
            if (!gate(isGroup, isAdmins, isCreator, isBotAdmins, reply)) return;
            initState();
            const sub = (args[0] || '').toLowerCase();
            if (sub !== 'on' && sub !== 'off') {
                return reply(brand.card(`${icon} ${brand.smallCaps(label)}`, [brand.field('status', keys.every((k) => global.db[k][from]) ? 'on ✅' : 'off ❌'), isBotAdmins ? 'ʙᴏᴛ ɪs ᴀᴅᴍɪɴ ✅' : '⚠️ ᴍᴀᴋᴇ ᴛʜᴇ ʙᴏᴛ ᴀɴ ᴀᴅᴍɪɴ', '', `.${names[0]} on | off`]));
            }
            for (const k of keys) { if (sub === 'on') global.db[k][from] = true; else delete global.db[k][from]; }
            return reply(brand.card(`${icon} ${brand.smallCaps(label)}`, [brand.field('status', sub === 'on' ? 'on ✅' : 'off ❌'), sub === 'on' && !isBotAdmins ? '⚠️ ᴍᴀᴋᴇ ᴛʜᴇ ʙᴏᴛ ᴀɴ ᴀᴅᴍɪɴ' : null]));
        });
}
toggle(['antipay', 'antipayment'], 'anti pay', ['antipay'], '🛡️');
toggle(['antigstatus', 'antigs', 'antigroupstatus'], 'anti group status', ['antigstatus'], '🛡️');
toggle(['protect'], 'protection', ['antipay', 'antigstatus'], '🛡️');

function deleteReplied(names, label) {
    cmd({ pattern: names[0], alias: names.slice(1), desc: `Reply to a ${label} to delete it`, category: 'group', react: '🗑️', filename: __filename },
        async (conn, mek, m, { from, reply, isGroup, isAdmins, isCreator, isBotAdmins }) => {
            if (!gate(isGroup, isAdmins, isCreator, isBotAdmins, reply, true)) return;
            const ci = mek.message ? getContextInfo(mek.message) : null;
            if (!ci || !ci.stanzaId) {
                return reply(brand.card(`🗑️ ${brand.smallCaps(names[0])}`, [`ʀᴇᴘʟʏ ᴛᴏ ᴛʜᴇ ${label} ᴡɪᴛʜ .${names[0]}`, '', 'ᴛᴏ ᴅᴇʟᴇᴛᴇ ᴇᴠᴇʀʏ ɴᴇᴡ ᴏɴᴇ ᴀᴜᴛᴏᴍᴀᴛɪᴄᴀʟʟʏ: .antigstatus on']));
            }
            try {
                await conn.sendMessage(from, { delete: { remoteJid: from, fromMe: false, id: ci.stanzaId, participant: ci.participant } });
                return reply(brand.success(`${label} ᴅᴇʟᴇᴛᴇᴅ`));
            } catch (e) { return reply(brand.error(`ᴅᴇʟᴇᴛɪᴏɴ ғᴀɪʟᴇᴅ: ${e.message}`)); }
        });
}
deleteReplied(['delgs', 'delgstatus', 'delstatus'], 'ɢʀᴏᴜᴘ sᴛᴀᴛᴜs');
deleteReplied(['delpay', 'delpayment'], 'ᴘᴀʏᴍᴇɴᴛ ᴍᴇssᴀɢᴇ');

cmd({ pattern: 'deldesc', alias: ['cleardesc'], desc: 'Clear the group description', category: 'group', react: '🧹', filename: __filename },
    async (conn, mek, m, { from, reply, isGroup, isAdmins, isCreator, isBotAdmins }) => {
        if (!gate(isGroup, isAdmins, isCreator, isBotAdmins, reply, true)) return;
        await conn.groupUpdateDescription(from, '').catch((e) => reply(brand.error(e.message)));
        return reply(brand.success('ɢʀᴏᴜᴘ ᴅᴇsᴄʀɪᴘᴛɪᴏɴ ᴄʟᴇᴀʀᴇᴅ'));
    });
