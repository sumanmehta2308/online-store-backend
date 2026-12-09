import express from "express";
import { createOrder, getUserOrders } from "../controllers/orderController.js";
const router = express.Router();
router.post("/:userId", createOrder);
router.get("/:userId", getUserOrders);
export default router;
