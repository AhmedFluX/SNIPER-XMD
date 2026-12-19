import * as __m1 from '../config.js';
// lib/fakevCard.js - fake contact card used as a "quoted" message by some plugins
const config = __m1.default ?? __m1;

const fakevCard = {
    key: { fromMe: false, participant: '0@s.whatsapp.net', remoteJid: 'status@broadcast' },
    message: {
        contactMessage: {
            displayName: config.BOT_NAME,
            vcard: `BEGIN:VCARD\nVERSION:3.0\nN:;${config.BOT_NAME};;;\nFN:${config.BOT_NAME}\nitem1.TEL;waid=${config.OWNER_NUMBER}:+${config.OWNER_NUMBER}\nitem1.X-ABLabel:Owner\nEND:VCARD`
        }
    }
};

const __exports = { fakevCard };
export default __exports;
export { fakevCard };