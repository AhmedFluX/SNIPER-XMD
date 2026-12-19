import * as __m1 from './store.js';
import * as __m2 from '@whiskeysockets/baileys';
import * as __m3 from '../config.js';
const __pick = (ns) => { const d = ns.default; return (d && (typeof d === 'object' || typeof d === 'function')) ? new Proxy(ns, { get: (t, k) => (k in t ? t[k] : d[k]) }) : ns; };
//  XMD - Updated with userConfig support and rate limit handling

const __localModule1 = __m1.default ?? __m1;
const { isJidGroup } = __pick(__m2);
const { loadMessage } = __localModule1;
const __localModule2 = __m3.default ?? __m3;
const config = __localModule2;

// Function to get message content from various message types
const getMessageContent = (msg) => {
    if (!msg) return '';
    
    // Handle protocol message editedMessage structure
    if (msg.conversation) return msg.conversation;
    if (msg.extendedTextMessage?.text) return msg.extendedTextMessage.text;
    if (msg.imageMessage?.caption) return msg.imageMessage.caption;
    if (msg.videoMessage?.caption) return msg.videoMessage.caption;
    
    // If msg has .message property (like stored messages)
    if (msg.message) {
        if (msg.message.conversation) return msg.message.conversation;
        if (msg.message.extendedTextMessage?.text) return msg.message.extendedTextMessage.text;
        if (msg.message.imageMessage?.caption) return msg.message.imageMessage.caption;
        if (msg.message.videoMessage?.caption) return msg.message.videoMessage.caption;
    }
    
    return '';
};

const AntiEdit = async (conn, msg) => {
    if (!msg.message?.protocolMessage?.editedMessage) return;

    // Get userConfig from connection object
    const userConfig = conn.userConfig || { ...config.DEFAULT_SETTINGS };
    
    // Check if ANTI_EDIT is enabled in userConfig
    if (userConfig.ANTI_EDIT !== "true") return;

    const protocolMsg = msg.message.protocolMessage;
    const messageId = protocolMsg.key.id;
    
    const originalMsg = await loadMessage(messageId);
    
    // Check if originalMsg exists and has message property
    if (!originalMsg || !originalMsg.message) return;

    const originalMessageObj = originalMsg.message;
    
    // Skip if message was sent by bot
    if (originalMessageObj.key?.fromMe) return;

    // Skip if bot is editing
    const editorJid = msg.key.participant || msg.key.remoteJid;
    const botNumber = conn.user.id.split(':')[0] + '@s.whatsapp.net';
    if (editorJid === botNumber) return;

    // Get text content
    const originalText = getMessageContent(originalMessageObj);
    
    // Get edited text directly from protocolMsg.editedMessage
    const editedText = getMessageContent(protocolMsg.editedMessage);
    
    if (!originalText && !editedText) return;

    // Get sender correctly
    const sender = originalMessageObj.key?.participant || originalMessageObj.key?.remoteJid;
    if (!sender) return;
    
    const senderNumber = sender.split('@')[0];
    
    const isGroup = isJidGroup(originalMsg.jid);

    // Determine target JID and create alert info using userConfig
    let alertInfo, jid;
    
    if (isGroup) {
        // For group messages
        try {
            alertInfo = `*╭────⬡ SNIPER-X ⬡────*
*├▢ SENDER :* @${senderNumber}
*├▢ ACTION :* Edited a Message*`;
            jid = userConfig.ANTIEDIT_PATH === "inbox" 
                ? conn.user.id.split(':')[0] + "@s.whatsapp.net"  // Send to bot's inbox
                : originalMsg.jid;                                 // Send to same group
        } catch (e) {
            // Silent fail
            return;
        }
    } else {
        // For private messages
        alertInfo = `┃
┃  👤 sᴇɴᴅᴇʀ: @${senderNumber}
┃  ⚡ ᴀᴄᴛɪᴏɴ: ᴇᴅɪᴛᴇᴅ ᴀ ᴍᴇssᴀɢᴇ`;

jid = userConfig.ANTIEDIT_PATH === "inbox" 
    ? conn.user.id.split(':')[0] + "@s.whatsapp.net"
    : originalMsg.jid;
}

const alertText = `╭━━━━◆〔 💎 𝐒𝐍𝐈𝐏𝐄𝐑-𝐗 💎 〕◆━━━━╮
┃
┃  🚨 ᴇᴅɪᴛᴇᴅ ᴍᴇssᴀɢᴇ ᴀʟᴇʀᴛ!
${alertInfo}
┃
╠━━〔 📄 ᴏʀɪɢɪɴᴀʟ 〕━━
┃
${originalText || '[Empty]'}
┃
╠━━〔 ✏️ ᴇᴅɪᴛᴇᴅ ᴛᴏ 〕━━
┃
${editedText || '[Empty]'}
┃
╰━━━━◇━━━━◆━━━━◇━━━━╯
© 𝐏oᴡᴇʀᴇᴅ 𝐁ʏ 𝐀нᴍᴇᴅ`;

    const mentionedJid = [sender];
    if (msg.key.participant && msg.key.participant !== sender) {
        mentionedJid.push(msg.key.participant);
    }

    // Send with rate limit handling
    try {
        await conn.sendMessage(jid, {
            text: alertText,
            contextInfo: { mentionedJid: mentionedJid.length ? mentionedJid : undefined }
        }, { quoted: originalMessageObj }).catch(e => {
            // Silent fail on rate limit
            if (e.message?.includes('rate-overlimit') || e.message?.includes('429')) return;
        });
    } catch (error) {
        // Silent fail
    }
};

const __defaultExport = { AntiEdit };
export default __defaultExport;