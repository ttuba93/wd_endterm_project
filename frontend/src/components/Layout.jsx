import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function Layout() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/");
  }

  return (
    <div className="shell">
      <header className="topbar">
        <Link to={user ? "/dashboard" : "/"} className="brand">
          <span aria-hidden="true">🌸</span> Bloom
        </Link>
        <nav aria-label="Main" className="nav">
          {user && <NavLink to="/dashboard">Today</NavLink>}
          {user && <NavLink to="/workouts">Workouts</NavLink>}
          {user && <NavLink to="/meals">Meals</NavLink>}
          {user && <NavLink to="/water">Water</NavLink>}
          {user && <NavLink to="/body">Body</NavLink>}
          <NavLink to="/library">Exercise library</NavLink>
          {user && <NavLink to="/profile">{user.username}</NavLink>}
          {!user && !loading && <NavLink to="/login">Log in</NavLink>}
          {!user && !loading && (
            <Link to="/register" className="btn btn-small">
              Sign up
            </Link>
          )}
          {user && (
            <button type="button" className="btn btn-ghost btn-small" onClick={handleLogout}>
              Log out
            </button>
          )}
        </nav>
      </header>
      <main className="page">
        <Outlet />
      </main>
      <footer className="footer">Bloom is a tracker, not medical advice. Listen to your body.</footer>
    </div>
  );
}
