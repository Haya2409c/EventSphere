import React, { useEffect, useRef, useState } from 'react';
import api from '../api/axios';
import BoothFloorPlan from '../components/BoothFloorPlan';
import { formatDateRange, todayISO } from '../utils/dates';

// Real booths of one expo. (The old 3D hall in components/ExpoHall3DCanvas.jsx
// used made-up stalls, so it is not shown here until it reads real booths.)
const AttendeeFloorMap = () => {
  const [expos, setExpos] = useState([]);
  const [expoId, setExpoId] = useState('');
  const [booths, setBooths] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const viewed = useRef(new Set()); // count each booth once per visit

  // Expos, soonest first; start with the first one that hasn't ended
  useEffect(() => {
    api.get('/expos')
      .then(({ data }) => {
        const sorted = [...data].sort((a, b) => a.startDate.localeCompare(b.startDate));
        const today = todayISO();
        const current = sorted.find((e) => (e.endDate || e.startDate) >= today) || sorted[0];
        setExpos(sorted);
        setExpoId(current?._id || '');
        if (!current) setStatus('ready');
      })
      .catch(() => setStatus('error'));
  }, []);

  // Booths of the chosen expo
  useEffect(() => {
    if (!expoId) return;
    api.get(`/booths/expo/${expoId}`)
      .then(({ data }) => {
        setBooths(data);
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
  }, [expoId]);

  // +1 view the first time a booth is opened on this visit
  const handleSelectBooth = (booth) => {
    if (viewed.current.has(booth._id)) return;
    viewed.current.add(booth._id);
    api.post(`/booths/${booth._id}/view`).catch(() => {});
  };

  const expo = expos.find((e) => e._id === expoId);

  return (
    <div className="space-y-6 pb-12 w-full min-w-0">
      <div className="rounded-2xl border border-l-4 border-[#C7D2FE] border-l-[#4F46E5] bg-[#EEF2FF] text-[#0F172A] px-6 py-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="inline-block rounded-full border border-[#B45309]/30 bg-white px-3 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#B45309]">
            Floor Map
          </span>
          <h1 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight">
            Expo Hall &amp; <span className="font-serif italic text-[#B45309]">Booths</span>
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#475569]">
            Pick an expo, then click a booth to see who is exhibiting there and what they show.
          </p>
        </div>

        {expos.length > 0 && (
          <label className="flex flex-col gap-1 text-xs text-[#475569]">
            Expo
            <select
              value={expoId}
              onChange={(e) => setExpoId(e.target.value)}
              className="rounded-xl border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F172A] outline-none focus:border-[#4F46E5]"
            >
              {expos.map((e) => (
                <option key={e._id} value={e._id}>{e.title}</option>
              ))}
            </select>
          </label>
        )}
      </div>

      {status === 'loading' ? (
        <p className="py-14 text-center text-sm text-[#525b65]">Loading floor map…</p>
      ) : status === 'error' ? (
        <p className="py-14 text-center text-sm text-red-800">Could not load the floor map. Please refresh the page.</p>
      ) : !expo ? (
        <p className="py-14 text-center text-sm text-[#525b65]">No expos on the calendar yet.</p>
      ) : (
        <div className="rounded-2xl border border-[#e6e5e0] bg-white">
          <p className="px-6 pt-5 text-xs text-[#525b65]">
            📅 {formatDateRange(expo.startDate, expo.endDate)} · 📍 {expo.location}
          </p>
          {/* key: reset the selected booth when the expo changes */}
          <BoothFloorPlan
            key={expoId}
            booths={booths}
            hallName={`${expo.title} — ${expo.location}`}
            onSelect={handleSelectBooth}
          />
        </div>
      )}
    </div>
  );
};

export default AttendeeFloorMap;
