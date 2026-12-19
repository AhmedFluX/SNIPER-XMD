// config.js - Centralized configuration 
import __dotenv from 'dotenv';
__dotenv.config();

const config = {
    // MongoDB Configuration (only this is from process.env)
    DATABASE_URL: process.env.DATABASE_URL || '',
    MONGODB_URL: process.env.MONGODB_URL || '',
    
    // Fixed Database Name
    DB_NAME: process.env.DB_NAME || 'ahmed-x0',
    
    // Collections Configuration
    COLLECTIONS: {
        SESSIONS: 'whatsapp_sessions',
        NUMBERS: 'active_numbers',
        CONFIGS: 'bot_configs',
        DATA: 'plugin_data',
        AUTH: 'whatsapp_auth'
    },
    
    // Bot Configuration
    AUTO_VIEW_STATUS: 'true',
    AUTO_RECORDING: 'false',
    AUTO_REACT: 'false',
    AUTO_TYPING: 'false',
    ALWAYS_ONLINE: 'false',
    VERSION: '1.1.0 вᴇᴛᴀ',
    DESCRIPTION: '© 𝐏oᴡᴇʀᴇᴅ 𝐁ʏ 𝐀нᴍᴇᴅ',
    ANTI_DELETE_PATH: 'inbox',
    ANTI_DELETE: 'false',
    ANTI_EDIT_PATH: 'inbox',
    ANTI_EDIT: 'false',
    STICKER_NAME: '𝐒𝐍𝐈𝐏𝐄𝐑-𝐗',
    ANTI_LINK: 'true',
    WELCOME: 'false',
    GOODBYE: 'false',
   WELCOME_MESSAGE: `
╭━━━〔 𝐒𝐍𝐈𝐏𝐄𝐑-𝐗 〕━━━╮
┃
┃  ✦ ʜᴇʏ, @user! 🦋
┃
┃  💗 ᴡᴇʟᴄᴏᴍᴇ ᴛᴏ ᴏᴜʀ ᴄᴏᴍᴍᴜɴɪᴛʏ!
┃
┃  ✨ ʏᴏᴜʀ ᴘʀᴇsᴇɴᴄᴇ ᴍᴀᴋᴇs ᴜs
┃     ᴇᴠᴇɴ ᴍᴏʀᴇ sᴘᴇᴄɪᴀʟ.
┃
┃  💎 ʙᴇ ᴋɪɴᴅ • sᴛᴀʏ ᴀᴄᴛɪᴠᴇ
┃     & ᴇɴᴊᴏʏ ᴛʜᴇ ᴠɪʙᴇ!
┃
╰━━━━━━━━━━━━━━━━━━━━╯
   © 𝐏oᴡᴇʀᴇᴅ 𝐁ʏ 𝐀нᴍᴇᴅ
`,
    GOODBYE_MESSAGE: `
╭━━━〔 𝐒𝐍𝐈𝐏𝐄𝐑-𝐗 〕━━━╮
┃
┃  🥀 ɢᴏᴏᴅʙʏᴇ, @user!
┃
┃  💔 ʏᴏᴜʀ ᴘʀᴇsᴇɴᴄᴇ ᴡɪʟʟ ʙᴇ
┃     ᴍɪssᴇᴅ ɪɴ ᴛʜɪs ɢʀᴏᴜᴘ.
┃
┃  🦋 ᴡɪsʜɪɴɢ ʏᴏᴜ ᴀʟʟ ᴛʜᴇ ʙᴇsᴛ!
┃
╰━━━━━━━━━━━━━━━━━━━━╯
   © 𝐏oᴡᴇʀᴇᴅ 𝐁ʏ 𝐀нᴍᴇᴅ
`,
    ADMIN_ACTION: 'false',
    MODE: 'public',
    PREFIX: '.',
    ANTI_CALL: 'false',
    REJECT_MSG: `
╭━━━〔 𝐒𝐍𝐈𝐏𝐄𝐑-𝐗 〕━━━╮
┃
┃  📵 ᴄᴀʟʟ ʀᴇᴊᴇᴄᴛᴇᴅ!
┃
┃  ⚠️ ɪɴᴄᴏᴍɪɴɢ ᴄᴀʟʟ ᴡᴀs
┃     ʀᴇᴊᴇᴄᴛᴇᴅ ᴀᴜᴛᴏᴍᴀᴛɪᴄᴀʟʟʏ.
┃
┃  💎 ᴘʟᴇᴀsᴇ sᴇɴᴅ ᴀ ᴍᴇssᴀɢᴇ
┃     ɪɴsᴛᴇᴀᴅ.
┃
╰━━━━━━━━━━━━━━━━━━━━╯
   © 𝐏oᴡᴇʀᴇᴅ 𝐁ʏ 𝐀нᴍᴇᴅ
`,
    READ_MESSAGE: 'false',
    AUTO_STATUS_SEEN: 'true',
    OWNER_REACT: 'false',
    OWNER_EMOJIS: ['❤️', '🧡', '💛', '💚', '🩵', '💙', '💜', '🩷', '🤎', '🖤', '🩶', '🤍', '❤️‍🔥', '❤️‍🩹', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟', '♥️'],
    REACT_EMOJIS: [
'❤️','🔥','👏','😮','😢','👍','🎉','🙏','😍','😊','🥰','💕','🤩','✨','😎','🥳','🙌',
'💖','💗','💓','💞','💘','💝','💟','❣️','♥️','❤️‍🔥','❤️‍🩹',
'🧡','💛','💚','🩵','💙','💜','🩷','🤍','🤎','🖤','🩶',
'🌹','🌺','🌸','💐','🌷','🪷','🌻','🌼',
'⭐','🌟','💫','✨','⚡','☀️','🌈','☄️',
'👑','💎','🏆','🥇','🎖️','🏅',
'🎁','🎀','🧸','🍫','🍭','🍬',
'🦋','🕊️','🦢','🦚','🦜','🐬','🐳','🐠',
'🍓','🍒','🍑','🍍','🥭','🍉','🍇',
'🎵','🎶','🎤','🎧','🎸','🎹',
'🚀','🛸','🌍','🌎','🌏','🌙','⭐',
'💯','✔️','✅','☑️','💥','💫','🫶','🤝','💪',
'🏖️','🌊','⛱️','🏝️','🌅','🌄',
'🎇','🎆','🎊','🎈','🎂','🍰','🧁',
'💌','📩','📨','💍','💐','🪄',
'🔮','🪙','💠','🔷','🔹','🔸','🔶',
'🕯️','🪔','🏵️','🎗️','🌠','🌌',
'🫰','🤲','🙌','🙏','💐','💝',
'♾️','☘️','🍀','🌿','🌱','🌴','🎋',
'🧿','🪬','💎','👑','🏰','🗝️'
] ,
    
    // Bot Identity
    BOT_NAME: '𝐒𝐍𝐈𝐏𝐄𝐑-𝐗',
    OWNER_NAME: process.env.OWNER_NAME || '𝐀𝐇𝐌𝐄𝐃',
    OWNER_NUMBER: process.env.OWNER_NUMBER || '',
    DEV: process.env.OWNER_NUMBER || '',
    IK_IMAGE_PATH: './lib/sniperx.jpg',
    BOT_IMAGE: 'https://files.catbox.moe/o7qrmz.jpg',
    



    // System Configuration
    MAX_RETRIES: 3,
    OTP_EXPIRY: 300000,
        BANNED: [],
        SUDO: [],
    
    // Default Settings Template
    DEFAULT_SETTINGS: {
        // Status & View Settings
        AUTO_VIEW_STATUS: 'true',
        AUTO_STATUS_SEEN: 'true',
        READ_MESSAGE: 'false',
        
        // Auto Actions
        AUTO_RECORDING: 'false',
        AUTO_REACT: 'false',
        AUTO_TYPING: 'false',
        ALWAYS_ONLINE: 'false',
        OWNER_REACT: 'false',
        
        // Anti Features
        ANTI_DELETE: 'false',
        ANTI_DELETE_PATH: 'inbox',
        ANTI_EDIT: 'false',
        ANTI_EDIT_PATH: 'inbox',
        ANTI_CALL: 'false',
        ANTI_LINK: 'true',
        
        // Group Events
        WELCOME: 'false',
        GOODBYE: 'false',
        ADMIN_ACTION: 'false',
        
        // Message Templates
        WELCOME_MESSAGE: `
╭━━━〔 𝐒𝐍𝐈𝐏𝐄𝐑-𝐗 〕━━━╮
┃
┃  ✦ ʜᴇʏ, @user! 🦋
┃
┃  💗 ᴡᴇʟᴄᴏᴍᴇ ᴛᴏ ᴏᴜʀ ᴄᴏᴍᴍᴜɴɪᴛʏ!
┃
┃  ✨ ʏᴏᴜʀ ᴘʀᴇsᴇɴᴄᴇ ᴍᴀᴋᴇs ᴜs
┃     ᴇᴠᴇɴ ᴍᴏʀᴇ sᴘᴇᴄɪᴀʟ.
┃
┃  💎 ʙᴇ ᴋɪɴᴅ • sᴛᴀʏ ᴀᴄᴛɪᴠᴇ
┃     & ᴇɴᴊᴏʏ ᴛʜᴇ ᴠɪʙᴇ!
┃
╰━━━━━━━━━━━━━━━━━━━━╯
   © 𝐏oᴡᴇʀᴇᴅ 𝐁ʏ 𝐀нᴍᴇᴅ
`,
        GOODBYE_MESSAGE: `
╭━━━〔 𝐒𝐍𝐈𝐏𝐄𝐑-𝐗 〕━━━╮
┃
┃  🥀 ɢᴏᴏᴅʙʏᴇ, @user!
┃
┃  💔 ʏᴏᴜʀ ᴘʀᴇsᴇɴᴄᴇ ᴡɪʟʟ ʙᴇ
┃     ᴍɪssᴇᴅ ɪɴ ᴛʜɪs ɢʀᴏᴜᴘ.
┃
┃  🦋 ᴡɪsʜɪɴɢ ʏᴏᴜ ᴀʟʟ ᴛʜᴇ ʙᴇsᴛ!
┃
╰━━━━━━━━━━━━━━━━━━━━╯
   © 𝐏oᴡᴇʀᴇᴅ 𝐁ʏ 𝐀нᴍᴇᴅ
`,
        REJECT_MSG: `
╭━━━〔 𝐒𝐍𝐈𝐏𝐄𝐑-𝐗 〕━━━╮
┃
┃  📵 ᴄᴀʟʟ ʀᴇᴊᴇᴄᴛᴇᴅ!
┃
┃  ⚠️ ɪɴᴄᴏᴍɪɴɢ ᴄᴀʟʟ ᴡᴀs
┃     ʀᴇᴊᴇᴄᴛᴇᴅ ᴀᴜᴛᴏᴍᴀᴛɪᴄᴀʟʟʏ.
┃
┃  💎 ᴘʟᴇᴀsᴇ sᴇɴᴅ ᴀ ᴍᴇssᴀɢᴇ
┃     ɪɴsᴛᴇᴀᴅ.
┃
╰━━━━━━━━━━━━━━━━━━━━╯
   © 𝐏oᴡᴇʀᴇᴅ 𝐁ʏ 𝐀нᴍᴇᴅ
`,
        // Bot Identity
        VERSION: '1.1.0 вᴇᴛᴀ',
        OWNER_NAME: process.env.OWNER_NAME || '𝐀𝐇𝐌𝐄𝐃',
        OWNER_NUMBER: process.env.OWNER_NUMBER || '',
        DEV: process.env.OWNER_NUMBER || '',
        DESCRIPTION: '© 𝐏oᴡᴇʀᴇᴅ 𝐁ʏ 𝐀нᴍᴇᴅ',
        STICKER_NAME: '𝐒𝐍𝐈𝐏𝐄𝐑-𝐗',
        MODE: 'public',
        PREFIX: '.',
        BOT_NAME: '𝐒𝐍𝐈𝐏𝐄𝐑-𝐗',
        BOT_IMAGE: 'https://files.catbox.moe/o7qrmz.jpg',
        
        REACT_EMOJIS: ['😂', '❤️', '🔥', '👏', '😮', '😢', '🤣', '👍', '🎉', '🤔', '🙏', '😍', '😊', '🥰', '💕', '🤩', '✨', '😎', '🥳', '🙌'],
        OWNER_EMOJIS: ['❤️', '🔥', '👑', '⭐', '💎'],
        
        // Lists
        BANNED: [],
        SUDO: []
    }
};

const __defaultExport = config;
export default __defaultExport;
