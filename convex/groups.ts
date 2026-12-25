/* Groups: a name, one admin, and members. The admin writes when and what, the members say "I'm in" or "Can't".
   Only the admin writes, everybody else answers with a button. So a group never becomes a chat with strangers. */
import { mutationGeneric as mutation, queryGeneric as query, type DocumentByName } from 'convex/server';
import { v } from 'convex/values';
import { rightLength } from './meeting';
import { blocked } from './pairs';
import { here } from './phones';
import { makeRoom, MOST } from './rooms';
import { activity, type Model, type Read, type Write } from './schema';
import { cleanText, newCode } from './words';

type Group = DocumentByName<Model, 'groups'>;
const TITLE = 24;
const mine = { key: v.string(), code: v.string() };

const groupOf = (ctx: Read, code: string) => ctx.db.query('groups').withIndex('by_code', (q) => q.eq('code', code.toUpperCase())).unique();
const membersOf = (ctx: Read, g: Group) => ctx.db.query('members').withIndex('by_group', (q) => q.eq('group', g._id)).take(100);
const memberOf = (ctx: Read, g: Group, key: string) => ctx.db.query('members').withIndex('by_group', (q) => q.eq('group', g._id).eq('key', key)).unique();
/** The group, but only for its admin. */
async function asAdmin(ctx: Read, code: string, key: string) {
  const g = await groupOf(ctx, code);
  return g?.admin === key ? g : null;
}

export const create = mutation({
  args: { key: v.string(), name: v.string(), title: v.string() },
  handler: async (ctx: Write, { key, name, title }) => {
    const phone = await here(ctx, key, name);
    let code = '';
    do code = newCode();
    while (await groupOf(ctx, code));
    const group = await ctx.db.insert('groups', { code, name: cleanText(title).slice(0, TITLE) || 'Our group', admin: key, plan: null, call: null });
    await ctx.db.insert('members', { group, key, phone, name: (await ctx.db.get(phone))!.name, joined: true, coming: null });
    return code;
  },
});

/** People you moved with before get an invite inside the app. `phones` = their ids. */
export const invite = mutation({
  args: { ...mine, phones: v.array(v.string()) },
  handler: async (ctx: Write, { key, code, phones }) => {
    const g = await asAdmin(ctx, code, key);
    if (!g) return;
    let free = MOST - (await membersOf(ctx, g)).length;
    for (const one of phones.slice(0, MOST)) {
      const id = ctx.db.normalizeId('phones', one);
      const phone = id && (await ctx.db.get(id));
      if (!phone || free < 1 || (await memberOf(ctx, g, phone.key)) || (await blocked(ctx, key, phone.key))) continue;
      await ctx.db.insert('members', { group: g._id, key: phone.key, phone: phone._id, name: phone.name, joined: false, coming: null });
      free--;
    }
  },
});

/** Yes to an invite, or somebody opened the link of the group. */
export const join = mutation({
  args: { ...mine, name: v.string() },
  handler: async (ctx: Write, { key, code, name }) => {
    const g = await groupOf(ctx, code);
    if (!g) return;
    const phone = await here(ctx, key, name);
    const me = await memberOf(ctx, g, key);
    const now = { name: (await ctx.db.get(phone))!.name, joined: true };
    if (me) return ctx.db.patch(me._id, now);
    if ((await membersOf(ctx, g)).length >= MOST) throw new Error('This group is full');
    await ctx.db.insert('members', { group: g._id, key, phone, ...now, coming: null });
  },
});

/** Going away, or a no to an invite. When the admin goes, the next one takes over. */
export const leave = mutation({
  args: mine,
  handler: async (ctx: Write, { key, code }) => {
    const g = await groupOf(ctx, code);
    const me = g && (await memberOf(ctx, g, key));
    if (me) await leaveGroup(ctx, g, me);
  },
});
export async function leaveGroup(ctx: Write, g: Group, me: DocumentByName<Model, 'members'>) {
  await ctx.db.delete(me._id);
  if (g.admin !== me.key) return;
  const rest = await membersOf(ctx, g);
  const next = rest.find((m) => m.joined);
  if (next) return ctx.db.patch(g._id, { admin: next.key });
  for (const m of rest) await ctx.db.delete(m._id);
  await ctx.db.delete(g._id);
}
export const remove = mutation({
  args: { ...mine, phone: v.string() },
  handler: async (ctx: Write, { key, code, phone }) => {
    const g = await asAdmin(ctx, code, key);
    const one = g && (await membersOf(ctx, g)).find((m) => m.phone === phone && m.key !== key);
    if (one) await ctx.db.delete(one._id);
  },
});

/** The admin says when and what. Everybody answers again. */
export const plan = mutation({
  args: { ...mine, at: v.number(), text: v.string(), activity, minutes: v.number() },
  handler: async (ctx: Write, { key, code, at, text, activity, minutes }) => {
    const g = await asAdmin(ctx, code, key);
    if (!g || !rightLength(minutes)) return;
    await ctx.db.patch(g._id, { plan: { at, text: cleanText(text), activity, minutes, said: Date.now() } });
    for (const m of await membersOf(ctx, g)) await ctx.db.patch(m._id, { coming: m.key === key ? true : null });
  },
});
export const coming = mutation({
  args: { ...mine, yes: v.boolean() },
  handler: async (ctx: Write, { key, code, yes }) => {
    const g = await groupOf(ctx, code);
    const me = g && (await memberOf(ctx, g, key));
    if (me?.joined) await ctx.db.patch(me._id, { coming: yes });
  },
});

/** "Come now": a room where the admin leads, and a notice for everybody who has the app open. */
export const call = mutation({
  args: { ...mine, activity, minutes: v.number() },
  handler: async (ctx: Write, { key, code, activity, minutes }) => {
    const g = await asAdmin(ctx, code, key);
    if (!g) return '';
    const room = await makeRoom(ctx, minutes, key, activity);
    await ctx.db.patch(g._id, { call: { at: Date.now(), room } });
    return room;
  },
});

export const view = query({
  args: mine,
  handler: async (ctx: Read, { key, code }) => {
    const g = await groupOf(ctx, code);
    if (!g) return null;
    const members = await membersOf(ctx, g);
    const me = members.find((m) => m.key === key);
    const list = [];
    for (const m of members) {
      const phone = await ctx.db.get(m.phone);
      list.push({ id: m.phone as string, name: phone?.name ?? m.name, me: m.key === key, admin: m.key === g.admin, joined: m.joined, coming: m.coming, seen: phone?.seen ?? 0 });
    }
    // somebody with the link sees the name and who is in it, and can say yes
    return { code: g.code, name: g.name, admin: g.admin === key, joined: !!me?.joined, plan: me?.joined ? g.plan : null, call: me?.joined ? g.call : null, members: list };
  },
});
