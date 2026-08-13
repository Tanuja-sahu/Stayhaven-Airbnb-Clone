const Listing = require("../models/Listing");

// @desc  Get listings with search, filters, and pagination
// @route GET /api/listings?keyword=&city=&minPrice=&maxPrice=&guests=&page=&limit=
const getListings = async (req, res, next) => {
  try {
    const { keyword, city, minPrice, maxPrice, guests, page = 1, limit = 12 } = req.query;

    const query = {};

    if (keyword) {
      query.$text = { $search: keyword };
    }
    if (city) {
      query["location.city"] = { $regex: city, $options: "i" };
    }
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }
    if (guests) {
      query.maxGuests = { $gte: Number(guests) };
    }

    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.min(50, Math.max(1, Number(limit)));
    const skip = (pageNum - 1) * limitNum;

    const [listings, total] = await Promise.all([
      Listing.find(query)
        .populate("host", "name email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Listing.countDocuments(query),
    ]);

    res.json({
      listings,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum),
      totalResults: total,
    });
  } catch (err) {
    next(err);
  }
};

// @desc  Get a single listing by id
// @route GET /api/listings/:id
const getListingById = async (req, res, next) => {
  try {
    const listing = await Listing.findById(req.params.id).populate("host", "name email");
    if (!listing) {
      return res.status(404).json({ message: "Listing not found" });
    }
    res.json(listing);
  } catch (err) {
    next(err);
  }
};

// @desc  Create a listing (host only)
// @route POST /api/listings
const createListing = async (req, res, next) => {
  try {
    const { title, description, price, city, country, amenities, maxGuests } = req.body;

    if (!title || !description || !price || !city || !country) {
      return res.status(400).json({
        message: "title, description, price, city and country are required",
      });
    }

    const images = (req.files || []).map((f) => `/uploads/${f.filename}`);

    const listing = await Listing.create({
      title,
      description,
      price,
      location: { city, country },
      amenities: amenities ? amenities.split(",").map((a) => a.trim()) : [],
      maxGuests: maxGuests || 1,
      images,
      host: req.user._id, // ownership is set from the authenticated user, never from the request body
    });

    res.status(201).json(listing);
  } catch (err) {
    next(err);
  }
};

// @desc  Update a listing (owner or admin only)
// @route PUT /api/listings/:id
const updateListing = async (req, res, next) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) {
      return res.status(404).json({ message: "Listing not found" });
    }

    // AUTHORIZATION: only the listing's host or an admin may edit it.
    const isOwner = listing.host.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") {
      return res.status(403).json({ message: "You do not have permission to edit this listing" });
    }

    const { title, description, price, city, country, amenities, maxGuests } = req.body;
    if (title !== undefined) listing.title = title;
    if (description !== undefined) listing.description = description;
    if (price !== undefined) listing.price = price;
    if (city !== undefined) listing.location.city = city;
    if (country !== undefined) listing.location.country = country;
    if (amenities !== undefined) listing.amenities = amenities.split(",").map((a) => a.trim());
    if (maxGuests !== undefined) listing.maxGuests = maxGuests;

    if (req.files && req.files.length > 0) {
      const newImages = req.files.map((f) => `/uploads/${f.filename}`);
      listing.images = [...listing.images, ...newImages];
    }

    const updated = await listing.save();
    res.json(updated);
  } catch (err) {
    next(err);
  }
};

// @desc  Delete a listing (owner or admin only)
// @route DELETE /api/listings/:id
const deleteListing = async (req, res, next) => {
  try {
    const listing = await Listing.findById(req.params.id);
    if (!listing) {
      return res.status(404).json({ message: "Listing not found" });
    }

    const isOwner = listing.host.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") {
      return res.status(403).json({ message: "You do not have permission to delete this listing" });
    }

    await listing.deleteOne();
    res.json({ message: "Listing removed" });
  } catch (err) {
    next(err);
  }
};

// @desc  Get all listings owned by the logged-in host
// @route GET /api/listings/mine/all
const getMyListings = async (req, res, next) => {
  try {
    const listings = await Listing.find({ host: req.user._id }).sort({ createdAt: -1 });
    res.json(listings);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getListings,
  getListingById,
  createListing,
  updateListing,
  deleteListing,
  getMyListings,
};
