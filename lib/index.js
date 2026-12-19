// lib/index.js - SNIPER-X toolkit.  import { hooks, brand, settings, isOwner, ... } from '../lib/index.js'
import * as store from './store.js';
import * as functions from './functions.js';
import * as msg from './msg.js';
import * as antidel from './antidel.js';
import * as warning from './warning.js';
import * as antiedit from './antiedit.js';
import * as compat from './compat.js';
import * as hooksMod from './hooks.js';
import * as msgcacheMod from './msgcache.js';
import { settings } from './settings.js';
import * as owners from './owners.js';
import { groupInfo } from './groupinfo.js';
import * as msgutils from './msgutils.js';
import * as protect from './protect.js';
import * as brand from './brand.js';

export const { saveContact, loadMessage, getName, getChatSummary, saveGroupMetadata, getGroupMetadata, saveMessageCount, getInactiveGroupMembers, getGroupMembersMessageCount, saveMessage } = store;
export const { getBuffer, getGroupAdmins, getRandom, h2k, isUrl, Json, runtime, sleep, fetchJson, lidToPhone, cleanPN, delay } = functions;
export const { sms, downloadMediaMessage } = msg;
export const { DeletedText, DeletedMedia, AntiDelete } = antidel;
export const { getWarning, addWarning, clearWarning } = warning;
export const { AntiEdit } = antiedit;
export const { bot, Module, mxd, jidToNum, getJid, setData, getData, setVar, textMaker } = compat;
export const hooks = hooksMod;
export const msgcache = msgcacheMod;
export { settings, groupInfo, msgutils, protect, brand };
export const { isOwner, ownerNumbers, botId, phoneOf } = owners;
export const { layers: unwrapLayers, findMedia, isViewOnce, downloadMedia, getContextInfo, getQuoted } = msgutils;

const toolkit = {
    saveContact, loadMessage, getName, getChatSummary, saveGroupMetadata, getGroupMetadata, saveMessageCount, getInactiveGroupMembers, getGroupMembersMessageCount, saveMessage,
    getBuffer, getGroupAdmins, getRandom, h2k, isUrl, Json, runtime, sleep, fetchJson, lidToPhone, cleanPN, delay,
    sms, downloadMediaMessage, DeletedText, DeletedMedia, AntiDelete, getWarning, addWarning, clearWarning, AntiEdit,
    bot, Module, mxd, jidToNum, getJid, setData, getData, setVar, textMaker,
    hooks, msgcache, settings, groupInfo, msgutils, protect, brand,
    isOwner, ownerNumbers, botId, phoneOf, unwrapLayers, findMedia, isViewOnce, downloadMedia, getContextInfo, getQuoted
};
export default toolkit;
