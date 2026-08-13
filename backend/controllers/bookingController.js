const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Listing = require("../models/Listing");

// @desc  Create a booking for a listing
// @route POST /api/bookings
//
// CONCURRENCY NOTE: this checks for overlapping confirmed bookings before
// inserting a new one. Under concurrent requests for the same dates there is
// a small race window between the check and the insert (classic
// check-then-act TOCTOU). For a resume project at this scale that's an
// acceptable, well-understood limitation — see README "Hard Parts" for the
// two ways to close it in production (DB transaction with a serializable
// read, or a separate "date-range lock" collection with a unique index).
const createBooking = async (req, res, next) => {
  try {
    const { listingId, startDate, endDate, guests } = req.body;

    if (!listingId || !startDate || !endDate) {
      return res.status(400).json({ message: "listingId, startDate and endDate are required" });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start >= end) {
      return res.status(400).json({ message: "Invalid date range" });
    }
    if (start < new Date(new Date().toDateString())) {
      return res.status(400).json({ message: "Start date cannot be in the past" });
    }

    const listing = await Listing.findById(listingId);
    if (!listing) {
      return res.status(404).json({ message: "Listing not found" });
    }

    if (listing.host.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: "You cannot book your own listing" });
    }

    const requestedGuests = guests || 1;
    if (requestedGuests > listing.maxGuests) {
      return res.status(400).json({ message: `This listing allows a maximum of ${listing.maxGuests} guests` });
    }

    // Overlap condition: existing.start < new.end AND new.start < existing.end
    const conflict = await Booking.findOne({
      listing: listingId,
      status: "confirmed",
      startDate: { $lt: end },
      endDate: { $gt: start },
    });

    if (conflict) {
      return res.status(409).json({ message: "These dates are no longer available for this listing" });
    }

    const nights = Math.round((end - start) / (1000 * 60 * 60 * 24));
    const totalPrice = nights * listing.price;

    const booking = await Booking.create({
      listing: listingId,
      guest: req.user._id,
      startDate: start,
      endDate: end,
      guests: requestedGuests,
      totalPrice,
    });

    res.status(201).json(booking);
  } catch (err) {
    next(err);
  }
};

// @desc  Get bookings made by the logged-in guest
// @route GET /api/bookings/mine
const getMyBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({ guest: req.user._id })
      .populate("listing", "title images location price")
      .sort({ startDate: -1 });
    res.json(bookings);
  } catch (err) {
    next(err);
  }
};

// @desc  Get all bookings for a listing the logged-in host owns
// @route GET /api/bookings/listing/:listingId
const getBookingsForListing = async (req, res, next) => {
  try {
    const listing = await Listing.findById(req.params.listingId);
    if (!listing) {
      return res.status(404).json({ message: "Listing not found" });
    }

    // AUTHORIZATION: only the host who owns the listing (or an admin) can see its bookings.
    const isOwner = listing.host.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") {
      return res.status(403).json({ message: "You do not have permission to view these bookings" });
    }

    const bookings = await Booking.find({ listing: req.params.listingId })
      .populate("guest", "name email")
      .sort({ startDate: 1 });
    res.json(bookings);
  } catch (err) {
    next(err);
  }
};

// @desc  Cancel a booking (the guest who booked, the listing's host, or an admin)
// @route PUT /api/bookings/:id/cancel
const cancelBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id).populate("listing", "host");
    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    const isGuest = booking.guest.toString() === req.user._id.toString();
    const isHost = booking.listing.host.toString() === req.user._id.toString();
    if (!isGuest && !isHost && req.user.role !== "admin") {
      return res.status(403).json({ message: "You do not have permission to cancel this booking" });
    }

    booking.status = "cancelled";
    await booking.save();
    res.json(booking);
  } catch (err) {
    next(err);
  }
};

module.exports = { createBooking, getMyBookings, getBookingsForListing, cancelBooking };
