import express from "express";
import { getProducts, getProductByIdOrSlug, getFeaturedProducts, addReview } from "../controllers/productController.js";
import { protect } from "../middleware/auth.js";

const router = express.Router();

router.get("/", getProducts);
router.get("/featured/list", getFeaturedProducts);
router.get("/:idOrSlug", getProductByIdOrSlug);
router.post("/:id/reviews", protect, addReview);

export default router;
