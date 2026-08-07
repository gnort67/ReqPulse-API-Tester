// ReqPulse — inline line-icon set (no emoji, no external icon fonts)
// Stroke-based, 24x24 viewBox, rounded caps/joins for a consistent minimal look.

const ICON_PATHS = {
  send: '<path d="M4 12L20 4L13 20L11 13L4 12Z" stroke-linejoin="round"/>',
  save: '<path d="M5 4H16L19 7V20H5V4Z" stroke-linejoin="round"/><path d="M8 4V9H15V4" stroke-linejoin="round"/><path d="M8 14H16" />',
  star: '<path d="M12 3L14.6 9L21 9.6L16.2 13.8L17.6 20.2L12 16.9L6.4 20.2L7.8 13.8L3 9.6L9.4 9L12 3Z" stroke-linejoin="round"/>',
  starFilled: '<path d="M12 3L14.6 9L21 9.6L16.2 13.8L17.6 20.2L12 16.9L6.4 20.2L7.8 13.8L3 9.6L9.4 9L12 3Z" fill="currentColor" stroke="none"/>',
  history: '<path d="M3 12A9 9 0 1 0 6.5 5.2" /><path d="M3 5V9H7" /><path d="M12 7V12L16 14.5" />',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 13.5A7.97 7.97 0 0 0 19.5 12A7.97 7.97 0 0 0 19.4 10.5L21.5 8.9L19.5 5.5L17.1 6.4A8 8 0 0 0 15 5.1L14.6 2.5H9.4L9 5.1A8 8 0 0 0 6.9 6.4L4.5 5.5L2.5 8.9L4.6 10.5A7.97 7.97 0 0 0 4.5 12A7.97 7.97 0 0 0 4.6 13.5L2.5 15.1L4.5 18.5L6.9 17.6A8 8 0 0 0 9 18.9L9.4 21.5H14.6L15 18.9A8 8 0 0 0 17.1 17.6L19.5 18.5L21.5 15.1L19.4 13.5Z" stroke-linejoin="round"/>',
  trash: '<path d="M4 7H20" /><path d="M9 7V4H15V7" /><path d="M6 7L7 21H17L18 7" /><path d="M10 11V17" /><path d="M14 11V17" />',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4C3.4 15 3 14.6 3 14V4C3 3.4 3.4 3 4 3H14C14.6 3 15 3.4 15 4V5" />',
  download: '<path d="M12 3V15" /><path d="M7 10L12 15L17 10" /><path d="M4 19H20" />',
  upload: '<path d="M12 15V3" /><path d="M7 8L12 3L17 8" /><path d="M4 19H20" />',
  plus: '<path d="M12 5V19" /><path d="M5 12H19" />',
  x: '<path d="M6 6L18 18" /><path d="M18 6L6 18" />',
  chevronDown: '<path d="M6 9L12 15L18 9" />',
  chevronRight: '<path d="M9 6L15 12L9 18" />',
  checkCircle: '<circle cx="12" cy="12" r="9"/><path d="M8 12L11 15L16 9" />',
  alertCircle: '<circle cx="12" cy="12" r="9"/><path d="M12 8V13" /><circle cx="12" cy="16.2" r="0.6" fill="currentColor" stroke="none"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2V4.5" /><path d="M12 19.5V22" /><path d="M4.9 4.9L6.6 6.6" /><path d="M17.4 17.4L19.1 19.1" /><path d="M2 12H4.5" /><path d="M19.5 12H22" /><path d="M4.9 19.1L6.6 17.4" /><path d="M17.4 6.6L19.1 4.9" />',
  moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4A7 7 0 0 0 20 14.5Z" stroke-linejoin="round"/>',
  auto: '<circle cx="12" cy="12" r="9"/><path d="M12 3V21" /><path d="M12 3A9 9 0 0 1 12 21Z" fill="currentColor" stroke="none"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12H21" /><path d="M12 3C14.5 5.5 15.8 8.6 15.8 12C15.8 15.4 14.5 18.5 12 21C9.5 18.5 8.2 15.4 8.2 12C8.2 8.6 9.5 5.5 12 3Z" />',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11.2 11.8L20 3" /><path d="M16 8L19 11" /><path d="M13 5L16 8" />',
  lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8A4 4 0 0 1 16 8V11" />',
  braces: '<path d="M8 4C6 4 6 6 6 8C6 10 4 10 4 12C4 14 6 14 6 16C6 18 6 20 8 20" /><path d="M16 4C18 4 18 6 18 8C18 10 20 10 20 12C20 14 18 14 18 16C18 18 18 20 16 20" />',
  eye: '<path d="M2 12C2 12 5.5 6 12 6C18.5 6 22 12 22 12C22 12 18.5 18 12 18C5.5 18 2 12 2 12Z" stroke-linejoin="round"/><circle cx="12" cy="12" r="3"/>',
  refresh: '<path d="M3 11A9 9 0 0 1 19.5 6.5L21 8" /><path d="M21 3V8H16" /><path d="M21 13A9 9 0 0 1 4.5 17.5L3 16" /><path d="M3 21V16H8" />',
  database: '<ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5V18.5C4 20.2 7.6 21.5 12 21.5C16.4 21.5 20 20.2 20 18.5V5.5" /><path d="M4 12C4 13.7 7.6 15 12 15C16.4 15 20 13.7 20 12" />',
  pulse: '<path d="M2 12H7L9.5 6L13 18L15 12H22" />',
  code: '<path d="M8 5L21 5" opacity="0"/><path d="M9 4L4 12L9 20" /><path d="M15 4L20 12L15 20" />',
  edit: '<path d="M4 20L4.6 16.4L15.3 5.7C15.9 5.1 16.9 5.1 17.5 5.7L18.3 6.5C18.9 7.1 18.9 8.1 18.3 8.7L7.6 19.4L4 20Z" stroke-linejoin="round"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7V12L15.5 14" />',
  filter: '<path d="M4 5H20L14 12.5V19L10 17V12.5L4 5Z" stroke-linejoin="round"/>',
  inbox: '<path d="M4 12H8.5L10 15H14L15.5 12H20" /><path d="M4 12L6 5H18L20 12V19H4V12Z" stroke-linejoin="round"/>',
  link: '<path d="M9 15L15 9" /><path d="M11 6L12.4 4.6C13.9 3.1 16.3 3.1 17.7 4.6C19.2 6.1 19.2 8.5 17.7 9.9L16.3 11.3" /><path d="M13 18L11.6 19.4C10.1 20.9 7.7 20.9 6.3 19.4C4.8 17.9 4.8 15.5 6.3 14.1L7.7 12.7" />',
  external: '<path d="M10 6H5C3.9 6 3 6.9 3 8V19C3 20.1 3.9 21 5 21H16C17.1 21 18 20.1 18 19V14" /><path d="M14 3H21V10" /><path d="M21 3L11 13" />',
  chevronUp: '<path d="M6 15L12 9L18 15" />',
  check: '<path d="M5 12.5L9.5 17L19 6.5" />'
};

function icon(name, size) {
  size = size || 18;
  const path = ICON_PATHS[name] || "";
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">${path}</svg>`;
}
