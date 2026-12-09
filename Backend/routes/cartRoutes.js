import express from "express";
import { deleteCartItem } from "../controllers/cartController.js";
const router = express.Router();
router.delete("/:userId/:productId", deleteCartItem);
export default router;
