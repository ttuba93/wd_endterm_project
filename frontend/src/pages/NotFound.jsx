import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <section className="panel narrow center">
      <h1>This page wandered off</h1>
      <p className="muted">The address does not match anything in Bloom.</p>
      <Link to="/" className="btn">
        Back to start
      </Link>
    </section>
  );
}
