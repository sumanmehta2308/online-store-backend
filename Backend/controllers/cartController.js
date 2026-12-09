import { ObjectId } from "mongodb";
import { getDb } from "../config/db.js";
function isValidObjectId(id) {
  return ObjectId.isValid(id) && String(new ObjectId(id)) === id;
}
export async function deleteCartItem(req, res) {
  try {
    const { userId, productId } = req.params;
    if (!isValidObjectId(userId)) {
      return res.status(400).json({ message: "Invalid user ID" });
    }

    const db = await getDb();
    const usersCollection = db.collection("users");
    const user = await usersCollection.findOne({ _id: new ObjectId(userId) });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    const currentCart = Array.isArray(user.cart) ? user.cart : [];
    const updatedCart = currentCart.filter(
      (item) => String(item.productId ?? item._id) !== String(productId)
    );

    if (updatedCart.length === currentCart.length) {
      return res.status(404).json({ message: "Product not found in cart" });
    }
    await usersCollection.updateOne(
      { _id: new ObjectId(userId) },
      { $set: { cart: updatedCart, updatedAt: new Date() } }
    );

    return res.status(200).json({
      message: "Item deleted from cart",
      cart: updatedCart,
    });
  } catch (err) {
    return res.status(500).json({
      message: "Failed to delete item from cart",
      error: err.message,
    });
  }
}
