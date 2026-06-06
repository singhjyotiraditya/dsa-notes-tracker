import React from "react";

const ICONS = {
  search: (
    <>
      <circle cx="7.5" cy="7.5" r="5" />
      <path d="M11.5 11.5L15 15" />
    </>
  ),
  plus: (
    <>
      <path d="M8 3v10M3 8h10" />
    </>
  ),
  today: (
    <>
      <rect x="2.5" y="3.5" width="11" height="10" rx="1.5" />
      <path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" />
    </>
  ),
  grid: (
    <>
      <rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1" />
      <rect x="9" y="2.5" width="4.5" height="4.5" rx="1" />
      <rect x="2.5" y="9" width="4.5" height="4.5" rx="1" />
      <rect x="9" y="9" width="4.5" height="4.5" rx="1" />
    </>
  ),
  doc: (
    <>
      <path d="M4 2.5h5l3 3V13.5H4z" />
      <path d="M9 2.5V5.5h3" />
    </>
  ),
  target: (
    <>
      <circle cx="8" cy="8" r="5.5" />
      <circle cx="8" cy="8" r="2.2" />
    </>
  ),
  chevron: (
    <>
      <path d="M6 4l4 4-4 4" />
    </>
  ),
  chevronD: (
    <>
      <path d="M4 6l4 4 4-4" />
    </>
  ),
  flame: (
    <>
      <path d="M8 1.5c2 2.5 0 3.5 1.5 5 .8-.5 1-1.5 1-1.5 1 1.3 1.5 2.5 1.5 4a4 4 0 11-8 0c0-2.5 2-4 2.5-6 .3 1 .8 1.5 1.5 2 .3-1.8-1.5-2.5 0-3.5z" />
    </>
  ),
  sparkles: (
    <>
      <path d="M8 2l1.2 3.3L12.5 6.5 9.2 7.7 8 11 6.8 7.7 3.5 6.5l3.3-1.2z" />
      <path d="M12.5 11l.5 1.4 1.4.6-1.4.5-.5 1.4-.5-1.4-1.4-.5 1.4-.6z" />
    </>
  ),
  link: (
    <>
      <path d="M6.5 9.5l3-3M6 5L7.5 3.5a2.5 2.5 0 013.5 3.5L9.5 8.5M10 11L8.5 12.5a2.5 2.5 0 01-3.5-3.5L6.5 7.5" />
    </>
  ),
  video: (
    <>
      <rect x="2" y="3.5" width="12" height="9" rx="1.5" />
      <path d="M6.5 6.2v3.6l3-1.8z" fill="currentColor" stroke="none" />
    </>
  ),
  image: (
    <>
      <rect x="2.5" y="3" width="11" height="10" rx="1.5" />
      <circle cx="6" cy="6.5" r="1.2" />
      <path d="M3 11l3-2.5 3 2 2-1.5 2.5 2" />
    </>
  ),
  bold: (
    <>
      <path d="M5 3h3.5a2.2 2.2 0 010 4.5H5zM5 7.5h4a2.2 2.2 0 010 4.5H5z" />
    </>
  ),
  italic: (
    <>
      <path d="M7 3h4M5 13h4M9.5 3L7 13" />
    </>
  ),
  h1: (
    <>
      <path d="M4 3v10M10 3v10M4 8h6" />
    </>
  ),
  list: (
    <>
      <path d="M6 4.5h7M6 8h7M6 11.5h7M3 4.5h.01M3 8h.01M3 11.5h.01" />
    </>
  ),
  code: (
    <>
      <path d="M5.5 5L3 8l2.5 3M10.5 5L13 8l-2.5 3" />
    </>
  ),
  quote: (
    <>
      <path d="M4 5.5h3v3a2 2 0 01-2 2M9 5.5h3v3a2 2 0 01-2 2" />
    </>
  ),
  check: (
    <>
      <path d="M3 8.5l3 3 7-7" />
    </>
  ),
  trash: (
    <>
      <path d="M3.5 4.5h9M6 4.5V3h4v1.5M5 4.5l.5 9h5l.5-9" />
    </>
  ),
  edit: (
    <>
      <path d="M11 2.5l2.5 2.5M3 13l.7-2.8L10.5 3.4l2 2L5.8 12.3z" />
    </>
  ),
  x: (
    <>
      <path d="M4 4l8 8M12 4l-8 8" />
    </>
  ),
  back: (
    <>
      <path d="M9.5 3.5L5 8l4.5 4.5" />
    </>
  ),
  ext: (
    <>
      <path d="M6 3.5H4a1.5 1.5 0 00-1.5 1.5v7A1.5 1.5 0 004 13.5h7a1.5 1.5 0 001.5-1.5V10M9 2.5h4v4M13 2.5L7 8.5" />
    </>
  ),
  clock: (
    <>
      <circle cx="8" cy="8" r="5.5" />
      <path d="M8 5v3l2 1.5" />
    </>
  ),
  refresh: (
    <>
      <path d="M13 7a5 5 0 10-.5 4M13 4v3h-3" />
    </>
  ),
  dots: (
    <>
      <circle cx="4" cy="8" r="1" fill="currentColor" stroke="none" />
      <circle cx="8" cy="8" r="1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="8" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  arrowR: (
    <>
      <path d="M3 8h10M9 4l4 4-4 4" />
    </>
  ),
  book: (
    <>
      <path d="M3 3.5h4.5a1.5 1.5 0 011.5 1.5v8a1.2 1.2 0 00-1.2-1.2H3zM13 3.5H8.5A1.5 1.5 0 007 5v8a1.2 1.2 0 011.2-1.2H13z" />
    </>
  ),
  calendar: (
    <>
      <rect x="2.5" y="3.5" width="11" height="10" rx="1.5" />
      <path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" />
    </>
  ),
  settings: (
    <>
      <circle cx="8" cy="8" r="2" />
      <path d="M8 1.5v1.5M8 13v1.5M14.5 8H13M3 8H1.5M12.6 3.4l-1 1M4.4 11.6l-1 1M12.6 12.6l-1-1M4.4 4.4l-1-1" />
    </>
  ),
};

export default function Icon({ name, size = 16, sw = 1.5, style, className }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={sw}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={style}
      className={className}
    >
      {ICONS[name] || null}
    </svg>
  );
}
