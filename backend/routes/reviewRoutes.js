const express = require("express");
const router = express.Router();
const { createReview, getReviewsForListing, deleteReview } = require("../controllers/reviewController");
const { protect } = require("../middleware/authMiddleware");

router.post("/", protect, createReview);
router.get("/listing/:listingId", getReviewsForListing);
router.delete("/:id", protect, deleteReview);

module.exports = router;
