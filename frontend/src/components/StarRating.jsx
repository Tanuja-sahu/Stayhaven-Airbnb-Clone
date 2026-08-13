function StarRating({ value, onChange, readOnly = false }) {
  const stars = [1, 2, 3, 4, 5];

  return (
    <div className="star-rating">
      {stars.map((star) => (
        <span
          key={star}
          className={`star ${star <= value ? "star-filled" : ""} ${readOnly ? "star-readonly" : ""}`}
          onClick={() => !readOnly && onChange?.(star)}
        >
          ★
        </span>
      ))}
    </div>
  );
}

export default StarRating;
