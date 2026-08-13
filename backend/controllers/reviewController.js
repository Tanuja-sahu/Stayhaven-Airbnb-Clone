const Review = require("../models/Review");
const Listing = require("../models/Listing");
const Booking = require("../models/Booking");

// Recompute and persist a listing's aggregate rating from its reviews.
const syncListingRating = async (listingId) => {
  const stats = await Review.aggregate([
    { $match: { listing: listingId } },
    { $group: { _id: "$listing", avgRating: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);

  await Listing.findByIdAndUpdate(listingId, {
    averageRating: stats.length ? Math.round(stats[0].avgRating * 10) / 10 : 0,
    numReviews: stats.length ? stats[0].count : 0,
  });
};

// @desc  Create a review for a listing
// @route POST /api/reviews
const createReview = async (req, res, next) => {
  try {
    const { listingId, rating, comment } = req.body;

    if (!listingId || !rating || !comment) {
      return res.status(400).json({ message: "listingId, rating and comment are required" });
    }
    if (rating < 1 || rating > 5) {
      return res.status(400).json({ message: "Rating must be between 1 and 5" });
    }

    const listing = await Listing.findById(listingId);
    if (!listing) {
      return res.status(404).json({ message: "Listing not found" });
    }

    // AUTHORIZATION: only guests with at least one completed (past) stay at
    // this listing may review it — prevents drive-by reviews from anyone
    // who never actually booked.
    const hasStayed = await Booking.findOne({
      listing: listingId,
      guest: req.user._id,
      status: "confirmed",
      endDate: { $lt: new Date() },
    });
    if (!hasStayed) {
      return res.status(403).json({ message: "You can only review listings you have stayed at" });
    }

    const existing = await Review.findOne({ listing: listingId, user: req.user._id });
    if (existing) {
      return res.status(400).json({ message: "You have already reviewed this listing" });
    }

    const review = await Review.create({
      listing: listingId,
      user: req.user._id,
      rating,
      comment,
    });

    await syncListingRating(listing._id);

    res.status(201).json(review);
  } catch (err) {
    next(err);
  }
};

// @desc  Get all reviews for a listing
// @route GET /api/reviews/listing/:listingId
const getReviewsForListing = async (req, res, next) => {
  try {
    const reviews = await Review.find({ listing: req.params.listingId })
      .populate("user", "name")
      .sort({ createdAt: -1 });
    res.json(reviews);
  } catch (err) {
    next(err);
  }
};

// @desc  Delete a review (author or admin only)
// @route DELETE /api/reviews/:id
const deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ message: "Review not found" });
    }

    const isAuthor = review.user.toString() === req.user._id.toString();
    if (!isAuthor && req.user.role !== "admin") {
      return res.status(403).json({ message: "You do not have permission to delete this review" });
    }

    const listingId = review.listing;
    await review.deleteOne();
    await syncListingRating(listingId);

    res.json({ message: "Review removed" });
  } catch (err) {
    next(err);
  }
};

module.exports = { createReview, getReviewsForListing, deleteReview };
