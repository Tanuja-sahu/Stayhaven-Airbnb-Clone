import { Link } from "react-router-dom";

const API_ORIGIN = (process.env.REACT_APP_API_URL || "http://localhost:5000/api").replace("/api", "");

const resolveImageUrl = (img) => (img.startsWith("http") ? img : `${API_ORIGIN}${img}`);

function ListingCard({ listing }) {
  const image = listing.images?.[0] ? resolveImageUrl(listing.images[0]) : null;

  return (
    <Link to={`/listings/${listing._id}`} className="listing-card">
      <div className="listing-card-image">
        {image ? <img src={image} alt={listing.title} /> : <div className="listing-card-placeholder">No photo</div>}
      </div>
      <div className="listing-card-body">
        <div className="listing-card-top">
          <h3>{listing.title}</h3>
          {listing.numReviews > 0 && (
            <span className="listing-card-rating">★ {listing.averageRating.toFixed(1)}</span>
          )}
        </div>
        <p className="listing-card-location">
          {listing.location?.city}, {listing.location?.country}
        </p>
        <p className="listing-card-price">
          <strong>₹{listing.price}</strong> / night
        </p>
      </div>
    </Link>
  );
}

export default ListingCard;