// warn-system.js - warnings with a limit YOU choose
//   .warnlimit <1-20>       set the limit (default 3)         .warn @user [reason]   or reply
//   .warns [@user]          show warnings                      .resetwarn @user
import { cmd } from '../../common.js';
import { brand, getWarning, addWarning, clearWarning, setVar, botId, phoneOf, getContextInfo } from '../index.js';

const limitOf = (userConfig) => Math.max(1, Number(userConfig && userConfig.WARN_LIMIT) || 3);

async function target(conn, mek) {
    const ci = mek.message ? getContextInfo(mek.message) : null;
    const jid = (ci && ci.mentionedJid && ci.mentionedJid[0]) || (ci && ci.participant) || null;
    if (!jid) return null;
    return { jid, number: await phoneOf(conn, jid) };
}
const admin = (reply, isGroup, isAdmins, isCreator) => {
    if (!isGroup) { reply(brand.error('ɢʀᴏᴜᴘ ᴏɴʟʏ ᴄᴏᴍᴍᴀɴᴅ.')); return false; }
    if (!isAdmins && !isCreator) { reply(brand.error('ᴀᴅᴍɪɴ ᴘᴇʀᴍɪssɪᴏɴ ʀᴇǫᴜɪʀᴇᴅ.')); return false; }
    return true;
};

cmd({ pattern: 'warnlimit', alias: ['setwarn', 'warnlimits'], desc: 'Set how many warnings before removal', category: 'group', react: '⚙️', filename: import.meta.url, override: true },
    async (conn, mek, m, { args, reply, userConfig, isCreator }) => {
        if (!isCreator) return reply(brand.error('ᴏᴡɴᴇʀ ᴏɴʟʏ ᴄᴏᴍᴍᴀɴᴅ.'));
        const n = parseInt(args[0], 10);
        if (!n) return reply(brand.card(`⚙️ ${brand.smallCaps('warn limit')}`, [brand.field('current', limitOf(userConfig)), '', '.warnlimit 5']));
        if (n < 1 || n > 20) return reply(brand.error('ʟɪᴍɪᴛ ᴍᴜsᴛ ʙᴇ ʙᴇᴛᴡᴇᴇɴ 1 ᴀɴᴅ 20'));
        await setVar({ WARN_LIMIT: String(n) }, botId(conn));
        return reply(brand.success(`ᴡᴀʀɴ ʟɪᴍɪᴛ = ${n}`));
    });

cmd({ pattern: 'warn', desc: 'Warn a member (kick at the limit)', category: 'group', react: '⚠️', filename: import.meta.url, override: true },
    async (conn, mek, m, { from, args, reply, userConfig, isGroup, isAdmins, isCreator, isBotAdmins }) => {
        if (!admin(reply, isGroup, isAdmins, isCreator)) return;
        const t = await target(conn, mek);
        if (!t) return reply(brand.error('ᴍᴇɴᴛɪᴏɴ ᴏʀ ʀᴇᴘʟʏ ᴛᴏ ᴛʜᴇ ᴜsᴇʀ.'));
        const limit = limitOf(userConfig);
        const count = addWarning(t.number);
        const reason = args.filter((a) => !a.startsWith('@')).join(' ');
        if (count >= limit) {
            clearWarning(t.number);
            await conn.sendMessage(from, { text: brand.card(`🚨 ${brand.smallCaps('removed')}`, [`@${t.number}`, brand.field('warnings', `${limit}/${limit}`), reason ? brand.field('reason', reason) : null]), mentions: [t.jid] });
            if (isBotAdmins) await conn.groupParticipantsUpdate(from, [t.jid], 'remove').catch(() => {});
            return;
        }
        return conn.sendMessage(from, { text: brand.card(`⚠️ ${brand.smallCaps('warning')} ${count}/${limit}`, [`@${t.number}`, reason ? brand.field('reason', reason) : null, brand.field('left', limit - count)]), mentions: [t.jid] });
    });

cmd({ pattern: 'warns', alias: ['checkwarn'], desc: 'Show warnings', category: 'group', react: '📋', filename: import.meta.url, override: true },
    async (conn, mek, m, { from, reply, userConfig, isGroup }) => {
        if (!isGroup) return reply(brand.error('ɢʀᴏᴜᴘ ᴏɴʟʏ ᴄᴏᴍᴍᴀɴᴅ.'));
        const t = await target(conn, mek);
        if (!t) return reply(brand.error('ᴍᴇɴᴛɪᴏɴ ᴏʀ ʀᴇᴘʟʏ ᴛᴏ ᴛʜᴇ ᴜsᴇʀ.'));
        return conn.sendMessage(from, { text: brand.card(`📋 ${brand.smallCaps('warnings')}`, [`@${t.number}`, brand.field('count', `${getWarning(t.number) || 0}/${limitOf(userConfig)}`)]), mentions: [t.jid] });
    });

cmd({ pattern: 'resetwarn', alias: ['clearwarn', 'unwarn'], desc: 'Clear a member\'s warnings', category: 'group', react: '♻️', filename: import.meta.url, override: true },
    async (conn, mek, m, { reply, isGroup, isAdmins, isCreator }) => {
        if (!admin(reply, isGroup, isAdmins, isCreator)) return;
        const t = await target(conn, mek);
        if (!t) return reply(brand.error('ᴍᴇɴᴛɪᴏɴ ᴏʀ ʀᴇᴘʟʏ ᴛᴏ ᴛʜᴇ ᴜsᴇʀ.'));
        clearWarning(t.number);
        return reply(brand.success(`ᴡᴀʀɴɪɴɢs ᴄʟᴇᴀʀᴇᴅ ғᴏʀ ${t.number}`));
    });
