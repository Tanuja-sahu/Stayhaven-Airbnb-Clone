import axios from "axios";

const API_BASE = process.env.REACT_APP_API_URL || "http://localhost:5000/api";

const api = axios.create({ baseURL: API_BASE });

// Attach the JWT (if present) to every outgoing request.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// If the token is rejected/expired, clear local auth state so the UI can
// react (the AuthContext listens for this via a custom event).
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.dispatchEvent(new Event("auth-expired"));
    }
    return Promise.reject(err);
  }
);

// ---- Auth ----
export const registerUser = (data) => api.post("/auth/register", data);
export const loginUser = (data) => api.post("/auth/login", data);
export const getMe = () => api.get("/auth/me");

// ---- Listings ----
export const getListings = (params) => api.get("/listings", { params });
export const getListingById = (id) => api.get(`/listings/${id}`);
export const getMyListings = () => api.get("/listings/mine/all");
export const createListing = (formData) =>
  api.post("/listings", formData, { headers: { "Content-Type": "multipart/form-data" } });
export const updateListing = (id, formData) =>
  api.put(`/listings/${id}`, formData, { headers: { "Content-Type": "multipart/form-data" } });
export const deleteListing = (id) => api.delete(`/listings/${id}`);

// ---- Bookings ----
export const createBooking = (data) => api.post("/bookings", data);
export const getMyBookings = () => api.get("/bookings/mine");
export const getBookingsForListing = (listingId) => api.get(`/bookings/listing/${listingId}`);
export const cancelBooking = (id) => api.put(`/bookings/${id}/cancel`);

// ---- Reviews ----
export const createReview = (data) => api.post("/reviews", data);
export const getReviewsForListing = (listingId) => api.get(`/reviews/listing/${listingId}`);
export const deleteReview = (id) => api.delete(`/reviews/${id}`);

export default api;
