import express from "express";
import {
  createPaymentOrder, verifyPaymentAndPlaceOrder, placeCodOrder,
  getMyOrders, getOrderById,
} from "../controllers/orderController.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();
router.use(protect);
router.post("/create-payment", createPaymentOrder);
router.post("/verify-payment", verifyPaymentAndPlaceOrder);
router.post("/cod", placeCodOrder);
router.get("/my", getMyOrders);
router.get("/:id", getOrderById);

export default router;
