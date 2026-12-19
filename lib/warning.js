import * as __m1 from 'fs';
import * as __m2 from 'path';
import { fileURLToPath as __fileURLToPath } from 'node:url';
import { dirname as __dirnameOf } from 'node:path';
const __filename = __fileURLToPath(import.meta.url);
const __dirname = __dirnameOf(__filename);

// lib/warning.js - 𝐒𝐍𝐈𝐏𝐄𝐑-𝐗 Warning System
const fs = __m1.default ?? __m1;
const path = __m2.default ?? __m2;

// Path to warnings.json in lib directory
const warningsPath = path.join(__dirname, 'warnings.json');

// SNIPER-X Design
const HEADER = '╭━━━━◆〔 💎 𝐒𝐍𝐈𝐏𝐄𝐑-𝐗 💎 〕◆━━━━╮';
const FOOTER = '© 𝐏oᴡᴇʀᴇᴅ 𝐁ʏ 𝐀нᴍᴇᴅ';

// Ensure warnings file exists
if (!fs.existsSync(warningsPath)) {
    fs.writeFileSync(warningsPath, JSON.stringify([]));
}

// Auto clear all warnings every WARN_RESET_MINUTES (default 24 hours)
const warningTimer = setInterval(() => {
    try {
        fs.writeFileSync(warningsPath, JSON.stringify([]));
        console.log('[⚠️] All warnings cleared automatically (auto reset)');
    } catch (error) {
        console.error('Error auto-clearing warnings:', error);
    }
}, (Number(process.env.WARN_RESET_MINUTES) || 1440) * 60000);

if (typeof warningTimer.unref === 'function') {
    warningTimer.unref();
}

// ===== LINK WARNINGS (Using JSON file) =====
function getLinkWarnings() {
    try {
        const data = fs.readFileSync(warningsPath, 'utf8');
        const parsed = JSON.parse(data);
        return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
        console.error('Error reading warnings.json:', error);
        return [];
    }
}

function saveLinkWarnings(warningsArray) {
    try {
        if (!Array.isArray(warningsArray)) {
            throw new Error('Warnings must be an array');
        }

        const tempPath = warningsPath + '.tmp';
        fs.writeFileSync(tempPath, JSON.stringify(warningsArray, null, 2));
        fs.renameSync(tempPath, warningsPath);
        return true;
    } catch (error) {
        console.error('Error writing warnings.json:', error);
        return false;
    }
}

function getLinkWarningCount(senderNumber) {
    try {
        const warnings = getLinkWarnings();
        const sender = String(senderNumber);
        let count = 0;

        for (let item of warnings) {
            if (typeof item !== 'string') continue;

            const separator = item.lastIndexOf('-');
            if (separator === -1) continue;

            const number = item.substring(0, separator);
            const warningCount = parseInt(item.substring(separator + 1), 10);

            if (number === sender && Number.isFinite(warningCount)) {
                count = Math.max(count, warningCount);
            }
        }

        return count;
    } catch (error) {
        console.error('Error getting warning count:', error);
        return 0;
    }
}

function addLinkWarning(senderNumber) {
    try {
        const sender = String(senderNumber);
        const warnings = getLinkWarnings();

        const currentCount = getLinkWarningCount(sender);
        const newCount = currentCount + 1;

        const newWarnings = warnings.filter(item => {
            if (typeof item !== 'string') return false;

            const separator = item.lastIndexOf('-');
            if (separator === -1) return true;

            return item.substring(0, separator) !== sender;
        });

        newWarnings.push(`${sender}-${newCount}`);

        if (!saveLinkWarnings(newWarnings)) {
            return currentCount;
        }

        return newCount;
    } catch (error) {
        console.error('Error adding warning:', error);
        return 1;
    }
}

function removeLinkWarning(senderNumber) {
    try {
        const sender = String(senderNumber);
        const warnings = getLinkWarnings();

        const newWarnings = warnings.filter(item => {
            if (typeof item !== 'string') return false;

            const separator = item.lastIndexOf('-');
            if (separator === -1) return true;

            return item.substring(0, separator) !== sender;
        });

        return saveLinkWarnings(newWarnings);
    } catch (error) {
        console.error('Error removing warning:', error);
        return false;
    }
}

// ===== WARNING MESSAGE DESIGN =====
function warningMessage(sender, count, maxWarnings = 2) {
    return `
${HEADER}
┃
┃  ⚠️ ᴡᴀʀɴɪɴɢ ᴀᴅᴅᴇᴅ!
┃
┃  💎 ᴜsᴇʀ: ${sender}
┃  ⚡ ᴡᴀʀɴɪɴɢs: ${count}/${maxWarnings}
┃
┃  ✦ ᴘʟᴇᴀsᴇ ғᴏʟʟᴏᴡ ɢʀᴏᴜᴘ
┃     ʀᴜʟᴇs ᴛᴏ ᴀᴠᴏɪᴅ ʀᴇᴍᴏᴠᴀʟ.
┃
╰━━━━◇━━━━◆━━━━◇━━━━╯
${FOOTER}`;
}

function warningClearedMessage(sender) {
    return `
${HEADER}
┃
┃  💚 ᴡᴀʀɴɪɴɢ ᴄʟᴇᴀʀᴇᴅ!
┃
┃  💎 ᴜsᴇʀ: ${sender}
┃  ✨ ᴀʟʟ ᴡᴀʀɴɪɴɢs ʀᴇᴍᴏᴠᴇᴅ.
┃
╰━━━━◇━━━━◆━━━━◇━━━━╯
${FOOTER}`;
}

// Generic warning functions using senderNumber
function getWarning(senderNumber) {
    return getLinkWarningCount(senderNumber);
}

function addWarning(senderNumber) {
    return addLinkWarning(senderNumber);
}

function clearWarning(senderNumber) {
    return removeLinkWarning(senderNumber);
}

const __defaultExport = {
    getWarning,
    addWarning,
    clearWarning,
    warningMessage,
    warningClearedMessage
};
export default __defaultExport;