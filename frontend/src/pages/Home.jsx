import { useEffect, useState, useCallback } from "react";
import { getListings } from "../services/api";
import ListingCard from "../components/ListingCard";

function Home() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [keyword, setKeyword] = useState("");
  const [city, setCity] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");

  const fetchListings = useCallback(async (params) => {
    setLoading(true);
    try {
      const { data } = await getListings(params);
      setListings(data.listings);
      setTotalPages(data.totalPages);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchListings({ page });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    fetchListings({ keyword, city, minPrice, maxPrice, page: 1 });
  };

  const goToPage = (newPage) => {
    setPage(newPage);
    fetchListings({ keyword, city, minPrice, maxPrice, page: newPage });
  };

  return (
    <div className="home-page">
      <form className="search-bar" onSubmit={handleSearch}>
        <input
          placeholder="Search listings (title, description, city)"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <input placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} />
        <input
          type="number"
          placeholder="Min price"
          value={minPrice}
          onChange={(e) => setMinPrice(e.target.value)}
        />
        <input
          type="number"
          placeholder="Max price"
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
        />
        <button type="submit" className="btn-primary">
          Search
        </button>
      </form>

      {loading ? (
        <p className="status-text">Loading listings...</p>
      ) : listings.length === 0 ? (
        <p className="status-text">No listings match your search.</p>
      ) : (
        <div className="listing-grid">
          {listings.map((listing) => (
            <ListingCard key={listing._id} listing={listing} />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="pagination">
          <button disabled={page <= 1} onClick={() => goToPage(page - 1)}>
            Previous
          </button>
          <span>
            Page {page} of {totalPages}
          </span>
          <button disabled={page >= totalPages} onClick={() => goToPage(page + 1)}>
            Next
          </button>
        </div>
      )}
    </div>
  );
}

export default Home;
