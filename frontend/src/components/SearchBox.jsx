import { useEffect, useRef, useState } from "react";

export default function SearchBox({ value, onChange, placeholder = "Search" }) {
  const [text, setText] = useState(value);
  const first = useRef(true);

  useEffect(() => {
    setText(value);
  }, [value]);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return undefined;
    }
    if (text === value) return undefined;
    const timer = setTimeout(() => onChange(text.trim()), 350);
    return () => clearTimeout(timer);
  }, [text]);

  return (
    <input
      type="search"
      className="input"
      value={text}
      placeholder={placeholder}
      aria-label={placeholder}
      onChange={(event) => setText(event.target.value)}
    />
  );
}
