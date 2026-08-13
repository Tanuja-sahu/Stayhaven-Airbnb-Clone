import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <header className="navbar">
      <Link to="/" className="navbar-brand">
        stayhaven
      </Link>

      <nav className="navbar-links">
        <Link to="/">Explore</Link>

        {user?.role === "host" && <Link to="/host">Host Dashboard</Link>}
        {user && <Link to="/my-bookings">My Trips</Link>}

        {!user && (
          <>
            <Link to="/login">Log in</Link>
            <Link to="/register" className="navbar-cta">
              Sign up
            </Link>
          </>
        )}

        {user && (
          <div className="navbar-user">
            <span>{user.name}</span>
            <button onClick={handleLogout} className="btn-link">
              Log out
            </button>
          </div>
        )}
      </nav>
    </header>
  );
}

export default Navbar;
