// pluginmgr.js - install plugins from gists / links (Levanter style) and manage repo plugins
//   .plugin <gist or raw .js link>     install (saved in MongoDB, comes back after every restart)
//   .plugin                            list installed gist plugins
//   .remove <name>                     remove one          .plugins   overview
//   .reloadplugins                     download the plugin repo(s) again
//   .setrepo <zip link>  /  .delrepo <zip link>      extra plugin repos (GitHub  .../archive/refs/heads/main.zip)
import { cmd, commands } from '../../common.js';
import { brand, settings } from '../index.js';
import { installGist, removeGist, listGist, loadRepoPlugins, repoUrls, dropRepoCommands } from '../loader.js';

const repoStore = settings('plugin-repos');
export async function restoreRepos() {
    const s = await repoStore.get('global');
    global.__extraRepos = s.repos || [];
}

const ownerOnly = (reply, isCreator) => { if (!isCreator) { reply(brand.error('ᴏᴡɴᴇʀ ᴏɴʟʏ ᴄᴏᴍᴍᴀɴᴅ.')); return false; } return true; };

cmd({ pattern: 'plugin', alias: ['install', 'addplugin'], desc: 'Install a plugin from a gist / raw link', category: 'owner', react: '🔌', filename: import.meta.url, override: true },
    async (conn, mek, m, { q, reply, isCreator }) => {
        if (!ownerOnly(reply, isCreator)) return;
        if (!q) {
            const list = await listGist();
            return reply(brand.card(`🔌 ${brand.smallCaps('plugins')}`, [
                ...(list.length ? list.map((p) => `◆ ${p.name}`) : ['ɴᴏ ɢɪsᴛ ᴘʟᴜɢɪɴs ɪɴsᴛᴀʟʟᴇᴅ']), '',
                '.plugin <gist link>', '.remove <name>'
            ]));
        }
        try {
            const results = await installGist(q.trim());
            return reply(brand.card(`🔌 ${brand.smallCaps('plugin install')}`, results.map((r) => r.ok ? `✅ ${r.name} (${r.commands} commands)` : `❌ ${r.name}: ${r.error}`)));
        } catch (e) { return reply(brand.error(e.message)); }
    });

cmd({ pattern: 'remove', alias: ['uninstall', 'rmplugin', 'delplugin'], desc: 'Remove an installed gist plugin', category: 'owner', react: '🗑️', filename: import.meta.url, override: true },
    async (conn, mek, m, { q, reply, isCreator }) => {
        if (!ownerOnly(reply, isCreator)) return;
        if (!q) return reply(brand.error('.remove <plugin name>'));
        return reply((await removeGist(q.trim())) ? brand.success(`${q.trim()} ʀᴇᴍᴏᴠᴇᴅ`) : brand.error('ᴘʟᴜɢɪɴ ɴᴏᴛ ғᴏᴜɴᴅ'));
    });

cmd({ pattern: 'plugins', alias: ['pluginlist'], desc: 'Plugin overview', category: 'owner', react: '🔌', filename: import.meta.url, override: true },
    async (conn, mek, m, { reply, isCreator }) => {
        if (!ownerOnly(reply, isCreator)) return;
        const by = {};
        for (const c of commands) { const k = c.__src || 'built-in'; by[k] = (by[k] || 0) + 1; }
        const gist = await listGist();
        return reply(brand.card(`🔌 ${brand.smallCaps('plugins')}`, [
            ...Object.entries(by).map(([k, v]) => brand.field(k, `${v} commands`)),
            brand.field('gist plugins', gist.length), '',
            ...repoUrls().map((u) => `◆ ${u.replace(/^https?:\/\//, '').slice(0, 48)}`)
        ]));
    });

cmd({ pattern: 'reloadplugins', alias: ['updateplugins'], desc: 'Download the plugin repo again', category: 'owner', react: '🔄', filename: import.meta.url, override: true },
    async (conn, mek, m, { reply, isCreator }) => {
        if (!ownerOnly(reply, isCreator)) return;
        dropRepoCommands();
        const r = await loadRepoPlugins();
        return reply(brand.card(`🔄 ${brand.smallCaps('reloaded')}`, [brand.field('loaded', r.ok), brand.field('failed', r.fail)]));
    });

cmd({ pattern: 'setrepo', alias: ['addrepo'], desc: 'Add an extra plugin repo (zip link)', category: 'owner', react: '📦', filename: import.meta.url, override: true },
    async (conn, mek, m, { q, reply, isCreator }) => {
        if (!ownerOnly(reply, isCreator)) return;
        if (!/^https?:\/\/.+\.zip/i.test(q || '')) return reply(brand.error('.setrepo https://github.com/user/repo/archive/refs/heads/main.zip'));
        const s = await repoStore.get('global'); s.repos = s.repos || [];
        if (!s.repos.includes(q.trim())) s.repos.push(q.trim());
        await repoStore.save('global'); global.__extraRepos = s.repos;
        return reply(brand.success('ʀᴇᴘᴏ ᴀᴅᴅᴇᴅ. ᴜsᴇ .reloadplugins'));
    });

cmd({ pattern: 'delrepo', desc: 'Remove an extra plugin repo', category: 'owner', react: '📦', filename: import.meta.url, override: true },
    async (conn, mek, m, { q, reply, isCreator }) => {
        if (!ownerOnly(reply, isCreator)) return;
        const s = await repoStore.get('global'); s.repos = (s.repos || []).filter((u) => u !== (q || '').trim());
        await repoStore.save('global'); global.__extraRepos = s.repos;
        return reply(brand.success('ʀᴇᴘᴏ ʀᴇᴍᴏᴠᴇᴅ'));
    });

restoreRepos().catch(() => {});
