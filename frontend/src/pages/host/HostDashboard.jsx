import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMyListings, deleteListing, getBookingsForListing } from "../../services/api";

function HostDashboard() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [bookingsByListing, setBookingsByListing] = useState({});

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await getMyListings();
      setListings(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this listing? This cannot be undone.")) return;
    await deleteListing(id);
    load();
  };

  const toggleBookings = async (id) => {
    if (expandedId === id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(id);
    if (!bookingsByListing[id]) {
      const { data } = await getBookingsForListing(id);
      setBookingsByListing((prev) => ({ ...prev, [id]: data }));
    }
  };

  if (loading) return <p className="status-text">Loading...</p>;

  return (
    <div className="page-container">
      <div className="page-header">
        <h2>Your Listings</h2>
        <Link to="/host/new" className="btn-primary">
          + New Listing
        </Link>
      </div>

      {listings.length === 0 && <p className="status-text">You haven't created any listings yet.</p>}

      <div className="host-listing-list">
        {listings.map((listing) => (
          <div key={listing._id} className="host-listing-row">
            <div className="host-listing-info">
              <strong>{listing.title}</strong>
              <p>
                {listing.location.city}, {listing.location.country} · ₹{listing.price}/night
                {listing.numReviews > 0 && ` · ★ ${listing.averageRating.toFixed(1)}`}
              </p>
            </div>
            <div className="host-listing-actions">
              <button className="btn-secondary" onClick={() => toggleBookings(listing._id)}>
                {expandedId === listing._id ? "Hide bookings" : "View bookings"}
              </button>
              <Link to={`/host/edit/${listing._id}`} className="btn-secondary">
                Edit
              </Link>
              <button className="btn-danger" onClick={() => handleDelete(listing._id)}>
                Delete
              </button>
            </div>

            {expandedId === listing._id && (
              <div className="host-bookings-panel">
                {(bookingsByListing[listing._id] || []).length === 0 ? (
                  <p className="status-text">No bookings for this listing yet.</p>
                ) : (
                  bookingsByListing[listing._id].map((b) => (
                    <div key={b._id} className="host-booking-item">
                      <span>{b.guest?.name}</span>
                      <span>
                        {new Date(b.startDate).toLocaleDateString()} → {new Date(b.endDate).toLocaleDateString()}
                      </span>
                      <span>₹{b.totalPrice}</span>
                      <span className={`status-badge status-${b.status}`}>{b.status}</span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default HostDashboard;