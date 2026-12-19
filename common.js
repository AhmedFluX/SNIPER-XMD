// common.js - SNIPER-X command registry (the ESM version of command.js)
// Plugins:  import { cmd } from '../common.js'   |   cmd({ pattern: 'ping', desc: '...', category: 'main' }, async (conn, mek, m, ctx) => { ... })
export const commands = [];

export function cmd(info, func) {
    const data = info;
    data.function = func;
    if (!data.dontAddCommandList) data.dontAddCommandList = false;
    if (!info.desc) info.desc = '';
    if (!data.fromMe) data.fromMe = false;
    if (!info.category) data.category = 'misc';
    if (!info.filename) data.filename = 'Not Provided';
    // a command with override:true goes first, so it always beats a plugin with the same name
    if (info.override) commands.unshift(data); else commands.push(data);
    return data;
}

export const AddCommand = cmd;
export { cmd as Function };

const registry = { cmd, AddCommand: cmd, Function: cmd, commands };
export default registry;
