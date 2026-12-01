import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { formatDate, sessionStart } from '../utils/dates';
import usePolling from '../hooks/usePolling';

const DAY_MS = 24 * 60 * 60 * 1000;

// One session row, used in all 3 lists
const SessionRow = ({ session, isBookmarked, busy, onToggle, highlight }) => (
  <li
    className={`flex flex-col gap-4 rounded-2xl border bg-white p-5 sm:flex-row sm:items-center sm:justify-between ${
      highlight ? 'border-[#e2bd82]' : 'border-[#e6e5e0]'
    }`}
  >
    <div className="min-w-0 space-y-1">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="font-semibold text-[#5145CD]">
          {formatDate(session.date)} · {session.startTime}–{session.endTime}
        </span>
        <span className="text-[#525b65]">{session.hallLocation}</span>
        <span className="rounded-full bg-[#f3f0e9] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#7a5f35]">
          {session.topic}
        </span>
      </div>
      <h3 className="text-base font-semibold text-[#192334]">{session.title}</h3>
      <p className="text-xs text-[#525b65]">
        {session.speakerName}
        {session.expo?.title && <> · {session.expo.title}</>}
      </p>
    </div>
    <button
      type="button"
      onClick={() => onToggle(session)}
      disabled={busy}
      aria-pressed={isBookmarked}
      className={`shrink-0 rounded-xl px-4 py-2.5 text-xs font-semibold transition disabled:opacity-60 ${
        isBookmarked
          ? 'border border-[#dfd5c3] bg-[#f3f0e9] text-[#7a5f35] hover:bg-[#ebe4d6]'
          : 'bg-[#192334] text-white hover:bg-[#2b3d55]'
      }`}
    >
      {isBookmarked ? '★ Bookmarked · Remove' : '☆ Bookmark'}
    </button>
  </li>
);

const AttendeeSchedule = () => {
  const [sessions, setSessions] = useState([]);
  const [bookmarkedIds, setBookmarkedIds] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [expoFilter, setExpoFilter] = useState('all');
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [now, setNow] = useState(() => Date.now());

  // quiet = a background refresh: on error keep the old lists
  const load = (quiet) =>
    Promise.all([api.get('/sessions'), api.get('/attendee/my-schedule')])
      .then(([all, mine]) => {
        setSessions(all.data);
        setBookmarkedIds(mine.data.mySessions.map((s) => s._id));
        setNow(Date.now());
        setStatus('ready');
      })
      .catch(() => {
        if (!quiet) setStatus('error');
      });

  useEffect(() => {
    load(false);
  }, []);

  // Refresh every 15 s (new sessions, time changes, "starting in 24h" list).
  // Skip while a bookmark click is in flight so it can't be overwritten.
  usePolling(() => {
    if (!busyId) load(true);
  });

  const toggleBookmark = async (session) => {
    const isBookmarked = bookmarkedIds.includes(session._id);
    setBusyId(session._id);
    setError('');
    try {
      if (isBookmarked) {
        await api.delete(`/attendee/bookmark-session/${session._id}`);
        setBookmarkedIds((ids) => ids.filter((id) => id !== session._id));
      } else {
        await api.post(`/attendee/bookmark-session/${session._id}`);
        setBookmarkedIds((ids) => [...ids, session._id]);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update your schedule. Please try again.');
    } finally {
      setBusyId(null);
    }
  };

  // Add the start time to every session, sort soonest first
  const timed = sessions
    .map((s) => ({ ...s, start: sessionStart(s.date, s.startTime)?.getTime() ?? 0 }))
    .sort((a, b) => a.start - b.start);

  const upcoming = timed.filter((s) => s.start >= now);
  const mine = timed.filter((s) => bookmarkedIds.includes(s._id));
  const startingSoon = mine.filter((s) => s.start >= now && s.start - now <= DAY_MS);

  const expoOptions = [...new Map(upcoming.filter((s) => s.expo).map((s) => [s.expo._id, s.expo.title]))];
  const browseList = upcoming.filter((s) => expoFilter === 'all' || s.expo?._id === expoFilter);

  const rowProps = (session) => ({
    session,
    isBookmarked: bookmarkedIds.includes(session._id),
    busy: busyId === session._id,
    onToggle: toggleBookmark,
  });

  return (
    <div className="space-y-6 pb-12">
      <section className="rounded-2xl border border-l-4 border-[#C7D2FE] border-l-[#4F46E5] bg-[#EEF2FF] text-[#0F172A] px-6 py-6 sm:px-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B45309]">My Visit</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
          Attendee <span className="font-serif italic text-[#B45309]">Schedule</span>
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#475569]">
          Bookmark the sessions you want to see. They show up in your schedule, with a reminder for anything in the next 24 hours.
        </p>
      </section>

      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}

      {status === 'loading' ? (
        <p className="py-14 text-center text-sm text-[#525b65]">Loading sessions…</p>
      ) : status === 'error' ? (
        <p className="py-14 text-center text-sm text-red-800">Could not load sessions. Please refresh the page.</p>
      ) : (
        <>
          {/* Reminder: starting in the next 24 hours */}
          <section aria-labelledby="soon-heading" className="rounded-2xl border border-[#e2bd82]/70 bg-[#fbf8f1] p-5 sm:p-6">
            <h2 id="soon-heading" className="text-sm font-semibold uppercase tracking-[0.14em] text-[#7a5f35]">
              ⏰ Starting in the next 24 hours
            </h2>
            {startingSoon.length === 0 ? (
              <p className="mt-2 text-sm text-[#525b65]">Nothing from your schedule starts in the next 24 hours.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {startingSoon.map((s) => <SessionRow key={s._id} {...rowProps(s)} highlight />)}
              </ul>
            )}
          </section>

          {/* My bookmarked sessions */}
          <section aria-labelledby="mine-heading">
            <h2 id="mine-heading" className="mb-3 text-lg font-semibold text-[#192334]">
              My schedule <span className="text-sm font-normal text-[#525b65]">({mine.length})</span>
            </h2>
            {mine.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[#c9bea9] bg-white px-5 py-8 text-center text-sm text-[#525b65]">
                No bookmarked sessions yet. Pick some from the list below.
              </p>
            ) : (
              <ul className="space-y-3">
                {mine.map((s) => <SessionRow key={s._id} {...rowProps(s)} />)}
              </ul>
            )}
          </section>

          {/* Browse all upcoming sessions */}
          <section aria-labelledby="browse-heading">
            <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 id="browse-heading" className="text-lg font-semibold text-[#192334]">Browse upcoming sessions</h2>
              <label className="flex items-center gap-2 text-xs text-[#525b65]">
                Expo
                <select
                  value={expoFilter}
                  onChange={(e) => setExpoFilter(e.target.value)}
                  className="rounded-xl border border-[#e6e5e0] bg-white px-3 py-2 text-sm text-[#192334] outline-none focus:border-[#192334]"
                >
                  <option value="all">All expos</option>
                  {expoOptions.map(([id, title]) => <option key={id} value={id}>{title}</option>)}
                </select>
              </label>
            </div>
            {browseList.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[#c9bea9] bg-white px-5 py-8 text-center text-sm text-[#525b65]">
                No upcoming sessions. <Link to="/expos" className="font-semibold text-[#5145CD] hover:underline">Browse expos</Link>
              </p>
            ) : (
              <ul className="space-y-3">
                {browseList.map((s) => <SessionRow key={s._id} {...rowProps(s)} />)}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default AttendeeSchedule;
