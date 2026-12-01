import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api/axios';
import usePolling from '../hooks/usePolling';
import { useAuth } from '../context/AuthContext';
import Footer from '../components/Footer';
import ScrollReveal from '../components/ScrollReveal';
import BoothFloorPlan from '../components/BoothFloorPlan';
import { formatDate, formatDateRange } from '../utils/dates';

const initialsOf = (name = '') =>
  name.split(' ').filter(Boolean).slice(0, 2).map((word) => word[0].toUpperCase()).join('');

const ExpoDetails = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [expo, setExpo] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [booths, setBooths] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [activeDay, setActiveDay] = useState(null);
  const [isRegistered, setIsRegistered] = useState(false);
  const [registerError, setRegisterError] = useState('');

  const isAttendee = user?.role === 'attendee';

  // Load the expo, its sessions and its booths together.
  // quiet = a background refresh: on error keep what we show.
  const load = useCallback((quiet) =>
    Promise.all([
      api.get(`/expos/${id}`),
      api.get('/sessions', { params: { expoId: id } }),
      api.get(`/booths/expo/${id}`),
    ])
      .then(([expoRes, sessionRes, boothRes]) => {
        setExpo(expoRes.data);
        setSessions(sessionRes.data);
        setBooths(boothRes.data);
        setStatus('ready');
      })
      .catch(() => {
        if (!quiet) setStatus('error');
      }), [id]);

  useEffect(() => {
    load(false);
  }, [load]);

  // Refresh every 15 s (attendee count, booth status, sessions)
  usePolling(() => {
    if (status === 'ready') load(true);
  });

  // Does this attendee already have a pass for this expo?
  useEffect(() => {
    if (!isAttendee) return;
    api.get('/attendee/my-expos')
      .then(({ data }) => setIsRegistered(data.some((item) => item._id === id)))
      .catch(() => {});
  }, [id, isAttendee]);

  const handleRegister = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    setRegisterError('');
    try {
      await api.post(`/attendee/register-expo/${id}`);
      setIsRegistered(true);
    } catch (err) {
      setRegisterError(err.response?.data?.message || 'Could not reserve your pass. Please try again.');
    }
  };

  if (status !== 'ready') {
    return (
      <div className="flex min-h-screen flex-col justify-between bg-[#f7f7f5] pt-24 sm:pt-28">
        <main className="mx-auto w-full max-w-7xl px-4 py-24 text-center sm:px-6 lg:px-8">
          {status === 'loading' ? (
            <p className="text-sm text-[#687078]">Loading expo…</p>
          ) : (
            <>
              <p className="text-lg font-semibold text-[#192334]">Expo not found</p>
              <p className="mt-2 text-sm text-[#687078]">It may have been removed, or the link is wrong.</p>
              <Link to="/expos" className="mt-6 inline-block text-sm font-semibold text-[#5145CD] hover:underline">
                ← Back to all expos
              </Link>
            </>
          )}
        </main>
        <Footer />
      </div>
    );
  }

  // Sessions grouped by date, sorted by date and start time
  const sortedSessions = [...sessions].sort((a, b) =>
    `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`)
  );
  const days = [...new Set(sortedSessions.map((session) => session.date))];
  const currentDay = days.includes(activeDay) ? activeDay : days[0];

  // One card per speaker (first session they host)
  const speakers = [];
  sortedSessions.forEach((session) => {
    if (!speakers.some((s) => s.name === session.speakerName)) {
      speakers.push({ name: session.speakerName, topic: session.topic, title: session.title });
    }
  });

  const boothsLeft = booths.filter((booth) => booth.status === 'available').length;
  const exhibitorBooths = booths.filter((booth) => booth.status === 'booked' && booth.exhibitor);
  const titleWords = expo.title.split(' ');

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#f7f7f5] pt-24 sm:pt-28">
      <main className="mx-auto w-full max-w-7xl px-4 pb-24 sm:px-6 lg:px-8">

        {/* Back Breadcrumb */}
        <div className="mb-6">
          <Link
            to="/expos"
            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#687078] transition hover:text-[#192334]"
          >
            <span aria-hidden="true">←</span> Back to all expos
          </Link>
        </div>

        {/* Editorial Hero Banner */}
        <ScrollReveal y={28} duration={0.75}>
          <section className="relative mb-12 overflow-hidden rounded-[2rem] bg-[#192334] px-6 py-10 text-white sm:px-10 sm:py-14 lg:px-14">
            <div className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full border border-white/10 sm:h-[28rem] sm:w-[28rem]" />
            <div className="pointer-events-none absolute right-12 top-16 h-56 w-56 rounded-full bg-[#d5a35b]/20 blur-3xl" />

            <div className="relative grid gap-10 lg:grid-cols-[1fr_auto] lg:items-end">
              <div className="max-w-2xl">
                <p className="mb-4 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#e2bd82]">
                  <span className="h-px w-8 bg-[#e2bd82]" />
                  {expo.theme} • Official Program
                </p>
                <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
                  {titleWords.slice(0, -1).join(' ')}{' '}
                  <span className="font-serif font-normal italic text-[#e2bd82]">
                    {titleWords.slice(-1)}
                  </span>
                </h1>
                <p className="mt-5 max-w-xl text-sm leading-6 text-slate-300 sm:text-base">
                  {expo.description}
                </p>

                <div className="mt-7 flex flex-wrap gap-3 text-xs text-slate-200">
                  <span className="rounded-full border border-white/15 bg-white/5 px-4 py-2 backdrop-blur-sm">
                    📅 {formatDateRange(expo.startDate, expo.endDate)}
                  </span>
                  <span className="rounded-full border border-white/15 bg-white/5 px-4 py-2 backdrop-blur-sm">
                    📍 {expo.location}
                  </span>
                  <span className="rounded-full border border-[#e2bd82]/40 bg-[#e2bd82]/10 px-4 py-2 text-[#e2bd82]">
                    {boothsLeft} {boothsLeft === 1 ? 'booth' : 'booths'} remaining
                  </span>
                </div>
              </div>

              <div className="flex gap-8 border-t border-white/15 pt-5 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
                <div>
                  <p className="text-3xl font-semibold tracking-tight">
                    {String(expo.attendeeCount || 0).padStart(2, '0')}
                  </p>
                  <p className="mt-1 text-xs uppercase tracking-[0.15em] text-slate-400">Attendees</p>
                </div>
                <div>
                  <p className="text-3xl font-semibold tracking-tight">{String(sessions.length).padStart(2, '0')}</p>
                  <p className="mt-1 text-xs uppercase tracking-[0.15em] text-slate-400">Live Sessions</p>
                </div>
              </div>
            </div>
          </section>
        </ScrollReveal>

        {/* Main Content + Sticky Sidebar */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-3 lg:items-start">

          {/* Left Column (2/3): Speakers + Schedule + Exhibitors */}
          <div className="space-y-14 lg:col-span-2">

            {/* Featured Speakers */}
            {speakers.length > 0 && (
              <section>
                <ScrollReveal y={24}>
                  <div className="mb-6">
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#80643a]">Keynote Voices</p>
                    <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#192334] sm:text-3xl">
                      Featured Speakers
                    </h2>
                  </div>
                </ScrollReveal>

                <ScrollReveal stagger={0.12} y={32} className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                  {speakers.map((speaker) => (
                    <article
                      key={speaker.name}
                      className="group rounded-2xl border border-[#e6e5e0] bg-white p-5 transition duration-200 hover:-translate-y-1 hover:border-[#d2c8b7] hover:shadow-[0_14px_32px_rgba(25,35,52,0.07)]"
                    >
                      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[#f3f0e9] text-sm font-bold text-[#80643a] transition group-hover:bg-[#5145CD] group-hover:text-white">
                        {initialsOf(speaker.name)}
                      </div>
                      <h3 className="text-base font-semibold text-[#192334]">{speaker.name}</h3>
                      <p className="mt-0.5 text-xs text-[#687078]">{speaker.topic}</p>
                      <p className="mt-4 border-t border-[#efefeb] pt-3 text-xs font-medium text-[#475569]">
                        “{speaker.title}”
                      </p>
                    </article>
                  ))}
                </ScrollReveal>
              </section>
            )}

            {/* Session Schedule */}
            <section>
              <ScrollReveal y={24}>
                <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#80643a]">Agenda</p>
                    <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#192334] sm:text-3xl">
                      Event Schedule
                    </h2>
                  </div>

                  {/* Day Tabs */}
                  {days.length > 1 && (
                    <div className="inline-flex flex-wrap rounded-full border border-[#e6e5e0] bg-white p-1">
                      {days.map((day) => (
                        <button
                          key={day}
                          type="button"
                          aria-pressed={currentDay === day}
                          onClick={() => setActiveDay(day)}
                          className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                            currentDay === day
                              ? 'bg-[#5145CD] text-white shadow-sm'
                              : 'text-[#62686e] hover:text-[#192334]'
                          }`}
                        >
                          {formatDate(day)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </ScrollReveal>

              {sortedSessions.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-[#d8d8d1] bg-white px-6 py-10 text-center text-sm text-[#687078]">
                  The schedule for this expo will be posted soon.
                </p>
              ) : (
                <ScrollReveal key={currentDay} stagger={0.1} y={24} className="space-y-4">
                  {sortedSessions.filter((session) => session.date === currentDay).map((session) => (
                    <article
                      key={session._id}
                      className="rounded-2xl border border-[#e6e5e0] bg-white p-5 transition duration-200 hover:border-[#d2c8b7] hover:shadow-[0_10px_28px_rgba(25,35,52,0.06)] sm:p-6"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2.5 text-xs">
                          <span className="font-semibold text-[#5145CD]">
                            {session.startTime}–{session.endTime}
                          </span>
                          <span className="text-[#94a3b8]" aria-hidden="true">•</span>
                          <span className="text-[#687078]">{session.hallLocation}</span>
                          <span className="rounded-full bg-[#f3f0e9] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#80643a]">
                            {session.topic}
                          </span>
                        </div>
                        <h3 className="text-lg font-semibold text-[#192334]">{session.title}</h3>
                        <p className="text-xs text-[#687078]">Hosted by {session.speakerName}</p>
                      </div>
                    </article>
                  ))}
                </ScrollReveal>
              )}
            </section>

            {/* Exhibitors (booked booths) */}
            <section>
              <div className="mb-6">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#80643a]">On the floor</p>
                <h2 className="mt-1 text-2xl font-semibold tracking-tight text-[#192334] sm:text-3xl">Exhibitors</h2>
              </div>
              {exhibitorBooths.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-[#d8d8d1] bg-white px-6 py-10 text-center text-sm text-[#687078]">
                  No exhibitors confirmed yet.
                </p>
              ) : (
                <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {exhibitorBooths.map((booth) => (
                    <li key={booth._id} className="flex items-center justify-between gap-4 rounded-2xl border border-[#e6e5e0] bg-white p-5">
                      <div>
                        <p className="font-semibold text-[#192334]">
                          {booth.exhibitor.companyName || booth.exhibitor.name}
                        </p>
                        <p className="mt-0.5 text-xs text-[#687078]">{booth.exhibitor.companyCategory}</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-[#f3f0e9] px-3 py-1 text-xs font-semibold text-[#80643a]">
                        Booth {booth.boothNumber}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Right Column (1/3): Sticky Pass Summary */}
          <aside className="lg:sticky lg:top-28">
            <ScrollReveal y={30} delay={0.1}>
              <div className="rounded-2xl border border-[#e6e5e0] bg-white p-6 shadow-[0_12px_36px_rgba(25,35,52,0.06)]">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#80643a]">Your Access</p>
                <h3 className="mt-1 text-xl font-semibold text-[#192334]">Attendee Pass</h3>
                <p className="mt-2 text-xs leading-5 text-[#687078]">
                  Includes full hall entry, exhibitor directory access, and all live sessions.
                </p>

                <div className="my-6 space-y-3 border-y border-[#efefeb] py-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#687078]">Pass Type</span>
                    <span className="font-semibold text-[#192334]">Free Visitor</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#687078]">Sessions</span>
                    <span className="font-semibold text-[#5145CD]">{sessions.length}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#687078]">Exhibitors</span>
                    <span className="font-semibold text-[#80643a]">{exhibitorBooths.length}</span>
                  </div>
                </div>

                {(!user || isAttendee) ? (
                  <button
                    type="button"
                    onClick={handleRegister}
                    disabled={isRegistered}
                    className={`w-full rounded-xl px-4 py-3 text-sm font-semibold transition ${
                      isRegistered
                        ? 'bg-[#edf3ed] text-[#42664d]'
                        : 'bg-[#5145CD] text-white shadow-md hover:bg-[#7C3AED]'
                    }`}
                  >
                    {isRegistered ? 'Pass Confirmed ✓' : 'Confirm Free Pass →'}
                  </button>
                ) : (
                  <p className="text-center text-xs text-[#687078]">Passes are for attendee accounts.</p>
                )}
                {registerError && (
                  <p role="alert" className="mt-3 text-xs text-red-800">{registerError}</p>
                )}
                {isRegistered && (
                  <Link to="/attendee" className="mt-3 block text-center text-xs font-semibold text-[#5145CD] hover:underline">
                    View my pass →
                  </Link>
                )}

                <div className="mt-6 rounded-xl bg-[#f7f7f5] p-4">
                  <p className="text-xs font-semibold text-[#192334]">Want to exhibit here?</p>
                  <p className="mt-1 text-xs text-[#687078]">
                    {boothsLeft} {boothsLeft === 1 ? 'booth is' : 'booths are'} still open on the floor plan.
                  </p>
                  <a
                    href="#floor-plan"
                    className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#5145CD] hover:underline"
                  >
                    See the floor plan <span aria-hidden="true">↓</span>
                  </a>
                </div>
              </div>
            </ScrollReveal>
          </aside>

        </div>
      </main>

      {/* Floor plan from this expo's real booths */}
      <BoothFloorPlan booths={booths} hallName={`${expo.title} — ${expo.location}`} />

      <Footer />
    </div>
  );
};

export default ExpoDetails;
