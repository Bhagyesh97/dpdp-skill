// How the shop calls it.
import { deleteAccount, purgeDue } from './erasure.mjs';
export async function onDeleteConfirmed(ctx) { await deleteAccount(ctx.db, ctx.vendor, ctx.userId, new Date()); }
export async function daily(ctx) { await purgeDue(ctx.db, ctx.vendor, new Date()); }
