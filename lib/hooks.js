
// lib/hooks.js - event bus for plugins.  A plugin can listen to bot events without touching index.js
//
//   const { hooks } = require('../lib');
//   hooks.on('upsert', async (conn, mek, type) => { ... }, 'my-plugin');   // every incoming message (also group stubs)
//   hooks.on('group.update', async (conn, updates) => { ... }, 'my-plugin');
//   hooks.on('participants', async (conn, update) => { ... }, 'my-plugin'); // promote / demote / add / remove
//   hooks.on('connect', async (conn, number) => { ... }, 'my-plugin');
//
// Inside an 'upsert' handler set  mek.__stop = true  to stop the normal command handling of that message.
'use strict';

const handlers = Object.create(null);

function on(event, fn, name) {
    if (typeof fn !== 'function') return;
    handlers[event] = handlers[event] || [];
    if (name) handlers[event] = handlers[event].filter((h) => h.name !== name);   // re-loading a plugin never duplicates it
    handlers[event].push({ fn, name });
}

async function emit(event, ...args) {
    for (const h of handlers[event] || []) {
        try { await h.fn(...args); }
        catch (e) { console.error(`[hook ${event}${h.name ? ':' + h.name : ''}]`, e && e.message ? e.message : e); }
    }
}

const count = (event) => (handlers[event] || []).length;

const __exports = { on, emit, count };
export default __exports;
export { on, emit, count };