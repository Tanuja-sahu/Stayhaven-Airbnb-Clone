const jwt = require("jsonwebtoken");
const User = require("../models/User");

/**
 * AUTHENTICATION: verifies the JWT in the Authorization header and attaches
 * the corresponding user document (minus password) to req.user.
 * Any route behind this middleware requires a logged-in user.
 */
const protect = async (req, res, next) => {
  try {
    let token;
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith("Bearer ")) {
      token = authHeader.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({ message: "Not authorized, no token provided" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ message: "Not authorized, user no longer exists" });
    }

    req.user = user;
    next();
  } catch (err) {
    // Covers expired tokens, malformed tokens, and bad signatures.
    return res.status(401).json({ message: "Not authorized, token invalid or expired" });
  }
};

/**
 * AUTHORIZATION (role-based): restricts a route to one or more roles.
 * Usage: router.post("/", protect, authorize("host", "admin"), createListing)
 */
const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: "Not authorized" });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Role '${req.user.role}' is not permitted to perform this action`,
      });
    }
    next();
  };
};

module.exports = { protect, authorize };
