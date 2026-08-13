const mongoose = require("mongoose");

const listingSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, "Title is required"], trim: true },
    description: { type: String, required: [true, "Description is required"] },
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [1, "Price must be greater than 0"],
    },
    location: {
      city: { type: String, required: true, trim: true },
      country: { type: String, required: true, trim: true },
    },
    amenities: [{ type: String, trim: true }],
    maxGuests: { type: Number, default: 1, min: 1 },
    images: [{ type: String }], // relative URLs served from /uploads

    // Ownership — the host who created this listing. Every mutation route
    // checks that req.user._id matches this field (or the user is admin)
    // before allowing edits/deletes.
    host: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    // Denormalized rating fields, kept in sync by the review controller
    // whenever a review is created/updated/deleted, so listing queries
    // don't need to aggregate reviews on every read.
    averageRating: { type: Number, default: 0 },
    numReviews: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Supports text search on title/description/city and filtering by price/location.
listingSchema.index({ title: "text", description: "text", "location.city": "text" });

module.exports = mongoose.model("Listing", listingSchema);
