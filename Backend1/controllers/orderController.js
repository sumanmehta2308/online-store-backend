import User from "../models/User.js";
import Order from "../models/Order.js";
export const createOrder = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId).populate("cart.productId");
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    if (!user.cart || user.cart.length === 0) {
      return res.status(400).json({ success: false, message: "Cart is empty" });
    }

    let totalAmount = 0;
    const orderItems = user.cart.map((item) => {
      const prod = item.productId;
      totalAmount += prod.price * item.quantity;
      return {
        productId: prod._id,
        name: prod.name,
        price: prod.price,
        quantity: item.quantity,
      };
    });

    const order = await Order.create({
      userId: user._id,
      items: orderItems,
      totalAmount,
      status: "Placed",
    });
    user.cart = [];
    await user.save();

    res.status(201).json({
      success: true,
      message: "Order placed successfully",
      order,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
export const getUserOrders = async (req, res) => {
  try {
    const { userId } = req.params;

    const orders = await Order.find({ userId }).sort({ createdAt: -1 });
    console.log("User Orders:", orders);

    res.status(200).json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
