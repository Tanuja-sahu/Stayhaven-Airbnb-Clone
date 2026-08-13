import { useEffect, useState } from "react";
import { getMyBookings, cancelBooking } from "../services/api";
import { Link } from "react-router-dom";

function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await getMyBookings();
      setBookings(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCancel = async (bookingId) => {
    if (!window.confirm("Cancel this booking?")) return;
    await cancelBooking(bookingId);
    load();
  };

  if (loading) return <p className="status-text">Loading...</p>;

  return (
    <div className="page-container">
      <h2>My Trips</h2>
      {bookings.length === 0 && <p className="status-text">No bookings yet.</p>}

      <div className="booking-list">
        {bookings.map((b) => (
          <div key={b._id} className={`booking-row ${b.status === "cancelled" ? "booking-cancelled" : ""}`}>
            <div>
              <Link to={`/listings/${b.listing?._id}`}>
                <strong>{b.listing?.title || "Listing removed"}</strong>
              </Link>
              <p>
                {new Date(b.startDate).toLocaleDateString()} → {new Date(b.endDate).toLocaleDateString()}
              </p>
              <p>
                {b.guests} guest{b.guests > 1 ? "s" : ""} · ₹{b.totalPrice} total · {b.status}
              </p>
            </div>
            {b.status === "confirmed" && (
              <button className="btn-danger" onClick={() => handleCancel(b._id)}>
                Cancel
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default MyBookings;