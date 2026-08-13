import { Link } from "react-router-dom";

function NotFound() {
  return (
    <div className="status-text" style={{ textAlign: "center", padding: "60px 0" }}>
      <h2>404</h2>
      <p>Page not found.</p>
      <Link to="/">Go back home</Link>
    </div>
  );
}

export default NotFound;
