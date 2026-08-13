import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { createListing, updateListing, getListingById } from "../../services/api";

const emptyForm = {
  title: "",
  description: "",
  price: "",
  city: "",
  country: "",
  maxGuests: 1,
  amenities: "",
};

function ListingForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState(emptyForm);
  const [images, setImages] = useState([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(isEdit);

  useEffect(() => {
    if (!isEdit) return;
    getListingById(id).then(({ data }) => {
      setForm({
        title: data.title,
        description: data.description,
        price: data.price,
        city: data.location.city,
        country: data.location.country,
        maxGuests: data.maxGuests,
        amenities: (data.amenities || []).join(", "),
      });
      setLoading(false);
    });
  }, [id, isEdit]);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);

    const fd = new FormData();
    Object.entries(form).forEach(([key, value]) => fd.append(key, value));
    images.forEach((img) => fd.append("images", img));

    try {
      if (isEdit) {
        await updateListing(id, fd);
      } else {
        await createListing(fd);
      }
      navigate("/host");
    } catch (err) {
      setError(err.response?.data?.message || "Could not save listing");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="status-text">Loading...</p>;

  return (
    <div className="page-container">
      <h2>{isEdit ? "Edit Listing" : "New Listing"}</h2>
      <form className="listing-form" onSubmit={handleSubmit}>
        {error && <p className="form-error">{error}</p>}

        <label>
          Title
          <input name="title" value={form.title} onChange={handleChange} required />
        </label>

        <label>
          Description
          <textarea name="description" value={form.description} onChange={handleChange} required />
        </label>

        <div className="form-row">
          <label>
           Price per night (₹)
            <input type="number" name="price" min="1" value={form.price} onChange={handleChange} required />
          </label>
          <label>
            Max guests
            <input type="number" name="maxGuests" min="1" value={form.maxGuests} onChange={handleChange} />
          </label>
        </div>

        <div className="form-row">
          <label>
            City
            <input name="city" value={form.city} onChange={handleChange} required />
          </label>
          <label>
            Country
            <input name="country" value={form.country} onChange={handleChange} required />
          </label>
        </div>

        <label>
          Amenities (comma-separated)
          <input
            name="amenities"
            placeholder="WiFi, Kitchen, Parking"
            value={form.amenities}
            onChange={handleChange}
          />
        </label>

        <label>
          {isEdit ? "Add more photos" : "Photos"}
          <input
            type="file"
            accept="image/png, image/jpeg, image/webp"
            multiple
            onChange={(e) => setImages(Array.from(e.target.files))}
          />
        </label>

        <button type="submit" className="btn-primary" disabled={saving}>
          {saving ? "Saving..." : isEdit ? "Save Changes" : "Create Listing"}
        </button>
      </form>
    </div>
  );
}

export default ListingForm;
