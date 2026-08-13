// One-off script to populate the database with sample data so the app
// doesn't look empty on first run. Safe to re-run — it wipes and
// re-creates only the sample records it manages.
//
// Usage: npm run seed   (from inside backend/)
 
require("dotenv").config();
const bcrypt = require("bcryptjs");
const connectDB = require("./config/db");
const mongoose = require("mongoose");
const User = require("./models/User");
const Listing = require("./models/Listing");
 
const sampleUsers = [
  { name: "Asha Rao", email: "asha.host@example.com", password: "password123", role: "host" },
  { name: "Rohan Mehta", email: "rohan.host@example.com", password: "password123", role: "host" },
  { name: "Kavya Reddy", email: "kavya.host@example.com", password: "password123", role: "host" },
  { name: "Arjun Singh", email: "arjun.host@example.com", password: "password123", role: "host" },
  { name: "Priya Nair", email: "priya.guest@example.com", password: "password123", role: "guest" },
];
 
// Building blocks combined below into ~34 varied listings, spread across
// different Indian states/cities.
const propertyTypes = [
  "Lakeview Cottage", "Modern Loft", "Hillside Cabin", "Heritage Haveli",
  "Beachfront Studio", "Downtown Apartment", "Garden Bungalow", "Rooftop Penthouse",
  "Riverside Cottage", "Boutique Homestay", "Treehouse Retreat", "Farmstay Villa",
  "Skyline Condo", "Colonial Bungalow", "Forest Chalet", "Backwater Cottage",
];
 
// City -> state, so listings read like real Indian addresses.
const destinations = [
  { city: "Pune", country: "Maharashtra" },
  { city: "Mumbai", country: "Maharashtra" },
  { city: "Bengaluru", country: "Karnataka" },
  { city: "Mysuru", country: "Karnataka" },
  { city: "Jaipur", country: "Rajasthan" },
  { city: "Udaipur", country: "Rajasthan" },
  { city: "Goa", country: "Goa" },
  { city: "Manali", country: "Himachal Pradesh" },
  { city: "Shimla", country: "Himachal Pradesh" },
  { city: "Rishikesh", country: "Uttarakhand" },
  { city: "Nainital", country: "Uttarakhand" },
  { city: "Chennai", country: "Tamil Nadu" },
  { city: "Ooty", country: "Tamil Nadu" },
  { city: "Kochi", country: "Kerala" },
  { city: "Alleppey", country: "Kerala" },
  { city: "Hyderabad", country: "Telangana" },
  { city: "Kolkata", country: "West Bengal" },
  { city: "Darjeeling", country: "West Bengal" },
  { city: "Amritsar", country: "Punjab" },
  { city: "Varanasi", country: "Uttar Pradesh" },
];
 
const amenityPool = [
  "WiFi", "Kitchen", "Free parking", "Air conditioning", "Washer", "Pool",
  "Fireplace", "Mountain view", "Lake view", "Beach access", "Power backup",
  "Garden", "Elevator", "Pet friendly", "Workspace", "Hot water",
];
 
const descriptions = [
  "A peaceful escape with everything you need for a relaxing stay, close to local attractions and everyday conveniences.",
  "Thoughtfully designed space that blends comfort and style, perfect for both short trips and longer stays.",
  "A memorable home base for exploring the area, with a warm, welcoming atmosphere and easy access to transport.",
  "Quiet and comfortable, this place is ideal for travelers looking to unwind after a day of sightseeing.",
  "A well-loved favorite among returning guests, known for its charm, cleanliness, and attentive hosting.",
];
 
function pickRandom(arr, n) {
  const shuffled = [...arr].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, n);
}
 
function buildListings(count) {
  const listings = [];
  for (let i = 0; i < count; i++) {
    const type = propertyTypes[i % propertyTypes.length];
    const dest = destinations[i % destinations.length];
    // picsum.photos needs no API key and returns a stable image per seed string,
    // so refreshing the page always shows the same photo for the same listing.
    const imageSeed = `${type}-${dest.city}-${i}`.replace(/\s+/g, "-").toLowerCase();
    listings.push({
      title: `${type} in ${dest.city}`,
      description: descriptions[i % descriptions.length],
      price: 1500 + ((i * 437) % 10500), // varied prices roughly ₹1,500–₹12,000/night
      location: { city: dest.city, country: dest.country },
      amenities: pickRandom(amenityPool, 3 + (i % 3)),
      maxGuests: 1 + (i % 6),
      images: [`https://picsum.photos/seed/${imageSeed}/800/600`],
    });
  }
  return listings;
}
 
const sampleListings = buildListings(34);
 
const seed = async () => {
  await connectDB();
 
  console.log("Clearing previous sample data...");
  const sampleEmails = sampleUsers.map((u) => u.email);
  await User.deleteMany({ email: { $in: sampleEmails } });
  await Listing.deleteMany({ title: { $in: sampleListings.map((l) => l.title) } });
 
  console.log("Creating sample users...");
  const createdUsers = [];
  for (const u of sampleUsers) {
    const hashed = await bcrypt.hash(u.password, 10);
    const user = await User.create({ ...u, password: hashed });
    createdUsers.push(user);
  }
  const hosts = createdUsers.filter((u) => u.role === "host");
 
  console.log(`Creating ${sampleListings.length} sample listings...`);
  for (let i = 0; i < sampleListings.length; i++) {
    const host = hosts[i % hosts.length];
    await Listing.create({ ...sampleListings[i], host: host._id });
  }
 
  console.log("\nDone! Sample accounts you can log in with:");
  sampleUsers.forEach((u) => console.log(`  ${u.role.padEnd(6)} ${u.email} / ${u.password}`));
 
  await mongoose.disconnect();
  process.exit(0);
};
 
seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
 