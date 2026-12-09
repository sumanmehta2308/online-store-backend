import express from "express";
import {
  createDemoUser,
  addToCart,
  getCart,
  deleteCartItem,
} from "../controllers/cartController.js";
const router = express.Router();
router.post("/user", createDemoUser);
router.post("/:userId", addToCart);
router.get("/:userId", getCart);
router.delete("/:userId/:productId", deleteCartItem);
export default router;
