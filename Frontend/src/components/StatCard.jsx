import React from 'react';

// Stroke icons (24×24) for the badge in the top-right corner
const ICONS = {
  users: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8a4 4 0 0 0 0 8z M23 21v-2a4 4 0 0 0-3-3.9 M16 3.1a4 4 0 0 1 0 7.8',
  building: 'M3 21h18 M5 21V7l7-4 7 4v14 M9 21v-6h6v6',
  calendar: 'M8 2v4 M16 2v4 M3 10h18 M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
  chat: 'M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5z',
  clock: 'M12 22a10 10 0 1 0 0-20a10 10 0 0 0 0 20z M12 6v6l4 2',
  live: 'M22 12h-4l-3 9L9 3l-3 9H2',
  ticket: 'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V7z M13 5v14',
  check: 'M22 11.1V12a10 10 0 1 1-5.9-9.1 M22 4L12 14l-3-3',
  eye: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z M12 15a3 3 0 1 0 0-6a3 3 0 0 0 0 6z',
};

const TONES = {
  indigo: 'bg-indigo-50 text-indigo-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  sky: 'bg-sky-50 text-sky-600',
  amber: 'bg-amber-50 text-amber-600',
};

// White number card: label + icon badge, big number, optional note
const StatCard = ({ label, value, note, icon, tone = 'indigo', star = false }) => (
  <div className="rounded-2xl border border-[#CBD5E1] bg-white p-5 shadow-[0_4px_12px_rgba(15,23,42,0.05)]">
    <div className="flex items-start justify-between gap-3">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#64748B]">{label}</p>
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${TONES[tone]}`} aria-hidden="true">
        <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d={ICONS[icon]} />
        </svg>
      </span>
    </div>
    <p className="mt-1 text-3xl font-semibold tabular-nums text-[#0F172A]">
      {value}
      {star && <span className="ml-1.5 text-[#F59E0B]" aria-label="stars">★</span>}
    </p>
    {note && <p className="mt-1 text-xs text-[#64748B]">{note}</p>}
  </div>
);

export default StatCard;
