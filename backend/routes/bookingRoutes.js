const express = require("express");
const router = express.Router();
const {
  createBooking,
  getMyBookings,
  getBookingsForListing,
  cancelBooking,
} = require("../controllers/bookingController");
const { protect } = require("../middleware/authMiddleware");

router.post("/", protect, createBooking);
router.get("/mine", protect, getMyBookings);
router.get("/listing/:listingId", protect, getBookingsForListing);
router.put("/:id/cancel", protect, cancelBooking);

module.exports = router;
