const express = require("express");
const router = express.Router();
const {
  getListings,
  getListingById,
  createListing,
  updateListing,
  deleteListing,
  getMyListings,
} = require("../controllers/listingController");
const { protect, authorize } = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

// Public
router.get("/", getListings);

// Host-only — must come before "/:id" so "mine" isn't parsed as an id
router.get("/mine/all", protect, authorize("host", "admin"), getMyListings);

router.get("/:id", getListingById);

router.post("/", protect, authorize("host", "admin"), upload.array("images", 8), createListing);
router.put("/:id", protect, authorize("host", "admin"), upload.array("images", 8), updateListing);
router.delete("/:id", protect, authorize("host", "admin"), deleteListing);

module.exports = router;
