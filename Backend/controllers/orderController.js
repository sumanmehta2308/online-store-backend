import { ObjectId } from "mongodb";
import { getDb } from "../config/db.js";
function isValidObjectId(id) {
  return ObjectId.isValid(id) && String(new ObjectId(id)) === id;
}
export async function getAndLogUserOrders(userId) {
  const db = await getDb();
  const ordersCollection = db.collection("orders");

  const query = isValidObjectId(userId)
    ? { $or: [{ userId: new ObjectId(userId) }, { userId: String(userId) }] }
    : { userId: String(userId) };

  const orders = await ordersCollection
    .find(query)
    .sort({ createdAt: -1 })
    .toArray();
  console.log(`Orders for user ${userId}:`, JSON.stringify(orders, null, 2));
  return orders;
}
export async function placeOrder(req, res) {
  try {
    const { userId } = req.params;

    if (!isValidObjectId(userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const db = await getDb();
    const usersCollection = db.collection("users");
    const ordersCollection = db.collection("orders");
    const userObjectId = new ObjectId(userId);
    const user = await usersCollection.findOne({ _id: userObjectId });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    const cartItems = Array.isArray(user.cart) ? user.cart : [];
    if (cartItems.length === 0) {
      return res.status(400).json({ message: "Cart is empty" });
    }
    const totalAmount = cartItems.reduce((sum, item) => {
      const price = Number(item.price) || 0;
      const qty = Number(item.quantity) || 1;
      return sum + price * qty;
    }, 0);

    const newOrder = {
      userId: userObjectId,
      items: cartItems,
      totalAmount,
      status: "Placed",
      createdAt: new Date(),
    };
    const orderResult = await ordersCollection.insertOne(newOrder);
    await usersCollection.updateOne(
      { _id: userObjectId },
      { $set: { cart: [], updatedAt: new Date() } }
    );

    return res.status(201).json({
      message: "Order placed successfully and cart emptied",
      orderId: orderResult.insertedId,
      order: { _id: orderResult.insertedId, ...newOrder },
    });
  } catch (err) {
    return res.status(500).json({
      message: "Failed to place order",
      error: err.message,
    });
  }
}
export async function getUserOrders(req, res) {
  try {
    const { userId } = req.params;

    if (!isValidObjectId(userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const orders = await getAndLogUserOrders(userId);

    return res.status(200).json({
      count: orders.length,
      orders,
    });
  } catch (err) {
    return res.status(500).json({
      message: "Failed to fetch user orders",
      error: err.message,
    });
  }
}
