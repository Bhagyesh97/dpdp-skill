import { db } from '../db.js';
import { wa } from '../vendors/whatsapp.js';

// Shipping and delivery messages for orders that have been paid for.
export async function sendOrderUpdate(orderId, status) {
  const order = await db.orders.find(orderId);
  const user = await db.users.find(order.userId);
  await wa.sendTemplate(user.phone, 'order_' + status, { orderId });
}
