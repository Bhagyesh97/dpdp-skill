import { db } from '../db.js';

// Called when the user confirms "Delete my account".
export async function deleteUser(userId) {
  const user = await db.users.find(userId);
  const orders = await db.orders.byUser(userId);
  await db.hold.insert({ userId, user, orders, processedAt: lastActivity(orders, user), heldAt: new Date() });
  await db.payments.deleteMany({ userId });
  await db.orders.deleteMany({ userId });
  await db.users.delete(userId);
}

const lastActivity = (orders, user) => new Date(Math.max(user.lastSeenAt, ...orders.map(o => o.deliveredAt)));
