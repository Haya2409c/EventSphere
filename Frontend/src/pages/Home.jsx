import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import Hero3D from '../components/Hero3D';
import BoothFloorPlan from '../components/BoothFloorPlan';
import Footer from '../components/Footer';
import { formatDateRange } from '../utils/dates';

// Card photo matches the expo theme (Unsplash photos); unknown themes get a general one
const themeImage = (theme = '') => {
  const t = theme.toLowerCase();
  if (/tech|\bai\b|software/.test(t)) return '/assets/events/technology.jpg';
  if (/food|beverage/.test(t)) return '/assets/events/food.jpg';
  if (/educat|career|school/.test(t)) return '/assets/events/education.jpg';
  return '/assets/events/general.jpg';
};

const Home = () => {
  const [expos, setExpos] = useState([]);
  const [booths, setBooths] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get('/expos');
        const soonest = [...data].sort((a, b) => a.startDate.localeCompare(b.startDate)).slice(0, 3);
        setExpos(soonest);
        // Floor plan shows the booths of the soonest expo
        if (soonest[0]) {
          const res = await api.get(`/booths/expo/${soonest[0]._id}`);
          setBooths(res.data);
        }
        setStatus('ready');
      } catch {
        setStatus('error');
      }
    };
    load();
  }, []);

  return (

  <div className="w-full bg-white">
    <Hero3D />

    <section id="upcoming" className="scroll-mt-24 bg-[#f7f8fb] py-24 sm:py-28">
      <div className="mx-auto max-w-7xl px-6 sm:px-10 lg:px-16">
        <div className="mb-12 flex flex-col gap-6 sm:mb-14 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-violet-700">
              Find your next experience
            </p>
            <h2 className="text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
              Make room for what&apos;s next.
            </h2>
            <p className="mt-4 text-base leading-7 text-slate-600">
              Explore gatherings built for sharing ideas, discovering new work,
              and meeting the right people.
            </p>
          </div>
          <Link
            to="/expos"
            className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-slate-900 transition hover:text-violet-700"
          >
            View all expos <span aria-hidden="true">→</span>
          </Link>
        </div>

        {status === 'loading' && <p className="text-sm text-slate-600">Loading expos…</p>}
        {status === 'error' && <p className="text-sm text-red-700">Could not load expos. Please try again later.</p>}
        {status === 'ready' && expos.length === 0 && (
          <p className="text-sm text-slate-600">No expos on the calendar yet.</p>
        )}

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {expos.map((expo) => (
            <article
              key={expo._id}
              className="group overflow-hidden rounded-2xl border border-slate-200/80 bg-white transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/5"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-slate-100">
                <img
                  src={themeImage(expo.theme)}
                  alt=""
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/35 to-transparent" />
                <span className="absolute bottom-4 left-4 rounded-full border border-white/30 bg-white/90 px-3 py-1.5 text-xs font-medium text-slate-800 backdrop-blur">
                  {expo.theme}
                </span>
              </div>
              <div className="p-6">
                <h3 className="text-lg font-semibold tracking-tight text-slate-950">
                  {expo.title}
                </h3>
                <p className="mt-1 text-xs font-medium text-slate-500">
                  {formatDateRange(expo.startDate, expo.endDate)} · {expo.location}
                </p>
                <p className="mt-2 min-h-12 text-sm leading-6 text-slate-600">
                  {expo.description}
                </p>
                <Link
                  to={`/expos/${expo._id}`}
                  className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-violet-700 transition group-hover:gap-3"
                >
                  Explore event <span aria-hidden="true">→</span>
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
    {/* 3. Interactive Booth Floor Plan (soonest expo) */}
      {expos[0] && <BoothFloorPlan booths={booths} hallName={`${expos[0].title} — ${expos[0].location}`} />}

      {/* 4. Footer */}
      <Footer />
  </div>
  );
};

export default Home;
