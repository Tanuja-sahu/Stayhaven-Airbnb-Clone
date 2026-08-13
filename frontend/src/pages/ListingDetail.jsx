import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  getListingById,
  createBooking,
  getReviewsForListing,
  createReview,
} from "../services/api";
import { useAuth } from "../context/AuthContext";
import StarRating from "../components/StarRating";

const API_ORIGIN = (process.env.REACT_APP_API_URL || "http://localhost:5000/api").replace("/api", "");
const resolveImageUrl = (img) => (img.startsWith("http") ? img : `${API_ORIGIN}${img}`);

function ListingDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [listing, setListing] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [guests, setGuests] = useState(1);
  const [bookingMsg, setBookingMsg] = useState("");
  const [bookingError, setBookingError] = useState("");
  const [booking, setBooking] = useState(false);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [reviewMsg, setReviewMsg] = useState("");
  const [reviewError, setReviewError] = useState("");

  const loadData = async () => {
    setLoading(true);
    try {
      const [listingRes, reviewsRes] = await Promise.all([
        getListingById(id),
        getReviewsForListing(id),
      ]);
      setListing(listingRes.data);
      setReviews(reviewsRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const nights =
    startDate && endDate
      ? Math.round((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24))
      : 0;
  const totalPrice = nights > 0 && listing ? nights * listing.price : 0;

  const handleBook = async (e) => {
    e.preventDefault();
    setBookingMsg("");
    setBookingError("");

    if (!user) {
      navigate("/login");
      return;
    }

    setBooking(true);
    try {
      await createBooking({ listingId: id, startDate, endDate, guests });
      setBookingMsg("Booking confirmed! Check My Trips for details.");
      setStartDate("");
      setEndDate("");
    } catch (err) {
      // 409 = date conflict from the backend's overlap check
      setBookingError(err.response?.data?.message || "Could not create booking");
    } finally {
      setBooking(false);
    }
  };

  const handleReview = async (e) => {
    e.preventDefault();
    setReviewMsg("");
    setReviewError("");
    try {
      await createReview({ listingId: id, rating, comment });
      setReviewMsg("Review posted, thanks!");
      setComment("");
      const { data } = await getReviewsForListing(id);
      setReviews(data);
      loadData();
    } catch (err) {
      setReviewError(err.response?.data?.message || "Could not post review");
    }
  };

  if (loading) return <p className="status-text">Loading...</p>;
  if (!listing) return <p className="status-text">Listing not found.</p>;

  const isOwnListing = user && listing.host?._id === user.id;

  return (
    <div className="listing-detail">
      <h1>{listing.title}</h1>
      <p className="listing-detail-location">
        {listing.location.city}, {listing.location.country}
        {listing.numReviews > 0 && (
          <span> · ★ {listing.averageRating.toFixed(1)} ({listing.numReviews} reviews)</span>
        )}
      </p>

      {listing.images?.length > 0 && (
        <div className="listing-gallery">
          {listing.images.map((img, i) => (
            <img key={i} src={resolveImageUrl(img)} alt={`${listing.title} ${i + 1}`} />
          ))}
        </div>
      )}

      <div className="listing-detail-grid">
        <div className="listing-detail-main">
          <p>{listing.description}</p>

          {listing.amenities?.length > 0 && (
            <div className="amenities">
              <h3>Amenities</h3>
              <ul>
                {listing.amenities.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ul>
            </div>
          )}

          <p className="listing-host">Hosted by {listing.host?.name}</p>

          <section className="reviews-section">
            <h3>Reviews ({reviews.length})</h3>
            {reviews.length === 0 && <p className="status-text">No reviews yet.</p>}
            {reviews.map((r) => (
              <div key={r._id} className="review-item">
                <div className="review-item-header">
                  <strong>{r.user?.name}</strong>
                  <StarRating value={r.rating} readOnly />
                </div>
                <p>{r.comment}</p>
              </div>
            ))}

            {user && !isOwnListing && (
              <form className="review-form" onSubmit={handleReview}>
                <h4>Leave a review</h4>
                {reviewMsg && <p className="form-success">{reviewMsg}</p>}
                {reviewError && <p className="form-error">{reviewError}</p>}
                <StarRating value={rating} onChange={setRating} />
                <textarea
                  placeholder="Share your experience..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  required
                />
                <button type="submit" className="btn-secondary">
                  Post review
                </button>
                <p className="form-hint">
                  You can only review listings you've completed a past stay at.
                </p>
              </form>
            )}
          </section>
        </div>

        <div className="booking-widget">
          <p className="booking-widget-price">
            <strong>₹{listing.price}</strong> / night
          </p>

          {isOwnListing ? (
            <p className="status-text">This is your own listing.</p>
          ) : (
            <form onSubmit={handleBook}>
              {bookingMsg && <p className="form-success">{bookingMsg}</p>}
              {bookingError && <p className="form-error">{bookingError}</p>}

              <label>
                Check-in
                <input
                  type="date"
                  value={startDate}
                  min={new Date().toISOString().split("T")[0]}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                />
              </label>
              <label>
                Check-out
                <input
                  type="date"
                  value={endDate}
                  min={startDate || new Date().toISOString().split("T")[0]}
                  onChange={(e) => setEndDate(e.target.value)}
                  required
                />
              </label>
              <label>
                Guests
                <input
                  type="number"
                  min="1"
                  max={listing.maxGuests}
                  value={guests}
                  onChange={(e) => setGuests(Number(e.target.value))}
                />
              </label>

              {nights > 0 && (
                <p className="booking-total">
                  ₹{listing.price} × {nights} night{nights > 1 ? "s" : ""} ={" "}
                  <strong>₹{totalPrice}</strong>
                </p>
              )}

              <button type="submit" className="btn-primary" disabled={booking}>
                {booking ? "Booking..." : user ? "Reserve" : "Log in to book"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export default ListingDetail;