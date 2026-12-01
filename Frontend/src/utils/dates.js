// Expo and session dates are saved as "YYYY-MM-DD" strings.
// timeZone 'UTC' stops the date from shifting by one day in some time zones.
const fmt = (value, options) =>
  new Date(value).toLocaleDateString('en-US', { timeZone: 'UTC', ...options });

export const formatDate = (value) =>
  value ? fmt(value, { weekday: 'short', month: 'short', day: 'numeric' }) : '';

export const formatDateRange = (start, end) => {
  if (!start) return '';
  const from = fmt(start, { month: 'short', day: 'numeric' });
  if (!end || end === start) return `${from}, ${fmt(start, { year: 'numeric' })}`;
  return `${from} – ${fmt(end, { month: 'short', day: 'numeric', year: 'numeric' })}`;
};

// Today as "YYYY-MM-DD" in local time (to compare with expo dates)
export const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// Session start as a local Date. Times can be "14:00" or "2:00 PM".
export const sessionStart = (date, time = '00:00') => {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec(time.trim());
  if (!date || !match) return null;
  let hours = Number(match[1]) % 24;
  const ampm = match[3]?.toUpperCase();
  if (ampm === 'PM' && hours < 12) hours += 12;
  if (ampm === 'AM' && hours === 12) hours = 0;
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d, hours, Number(match[2]));
};
