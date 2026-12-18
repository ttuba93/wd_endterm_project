export function ErrorNote({ message }) {
  if (!message) return null;
  return (
    <p role="alert" className="note note-error">
      {message}
    </p>
  );
}

export function Loading({ text = "Loading…" }) {
  return (
    <p className="note note-soft" role="status">
      {text}
    </p>
  );
}

export function Empty({ title, children }) {
  return (
    <div className="empty">
      <p className="empty-title">{title}</p>
      {children && <p className="empty-text">{children}</p>}
    </div>
  );
}
