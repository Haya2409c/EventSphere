import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import StatCard from '../components/StatCard';
import api from '../api/axios';
import usePolling from '../hooks/usePolling';
import { useAuth } from '../context/AuthContext';
import BoothFloorPlan from '../components/BoothFloorPlan';
import { formatDateRange, todayISO } from '../utils/dates';

const inputClass =
  'w-full rounded-xl border border-[#e6e5e0] bg-[#fafaf8] px-3.5 py-2.5 text-sm text-[#192334] placeholder:text-[#687078] outline-none focus:border-[#192334] focus:bg-white';

const errorMessage = (err, fallback) => err.response?.data?.message || fallback;

const statusInfo = {
  pending: { label: 'Waiting for admin approval', style: 'bg-amber-50 text-amber-800 border-amber-200' },
  booked: { label: 'Confirmed', style: 'bg-[#edf3ed] text-[#2f573b] border-[#b7d4bf]' },
};

// Products + staff editor for one booked booth
const BoothDetailsEditor = ({ booth, onSaved }) => {
  const [products, setProducts] = useState(booth.productsShowcase || '');
  const [staff, setStaff] = useState(booth.staff || []);
  const [newStaff, setNewStaff] = useState({ name: '', role: '' });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null); // { ok, text }

  const addStaff = () => {
    if (!newStaff.name.trim()) return;
    setStaff([...staff, { name: newStaff.name.trim(), role: newStaff.role.trim() }]);
    setNewStaff({ name: '', role: '' });
  };

  const save = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const { data } = await api.put(`/booths/${booth._id}/details`, { productsShowcase: products, staff });
      onSaved({ ...data, expo: booth.expo });
      setMessage({ ok: true, text: 'Saved' });
    } catch (err) {
      setMessage({ ok: false, text: errorMessage(err, 'Could not save.') });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-4 space-y-4 border-t border-[#efefeb] pt-4">
      <label className="block space-y-1.5">
        <span className="text-xs font-semibold text-[#192334]">Products on show</span>
        <textarea rows={2} maxLength={500} className={inputClass} value={products}
          placeholder="Solar chargers, smart meters…" onChange={(e) => setProducts(e.target.value)} />
      </label>

      <div>
        <p className="text-xs font-semibold text-[#192334]">Booth staff ({staff.length})</p>
        {staff.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-2">
            {staff.map((p, i) => (
              <li key={`${p.name}-${i}`} className="inline-flex items-center gap-2 rounded-full bg-[#f3f0e9] px-3 py-1 text-xs text-[#192334]">
                {p.name}{p.role && <span className="text-[#525b65]">· {p.role}</span>}
                <button type="button" aria-label={`Remove ${p.name}`} onClick={() => setStaff(staff.filter((_, j) => j !== i))}
                  className="font-bold text-[#7a5f35] hover:text-red-800">×</button>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input className={inputClass} placeholder="Name" value={newStaff.name} aria-label="Staff name"
            onChange={(e) => setNewStaff({ ...newStaff, name: e.target.value })}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addStaff(); } }} />
          <input className={inputClass} placeholder="Role (optional)" value={newStaff.role} aria-label="Staff role"
            onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value })}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addStaff(); } }} />
          <button type="button" onClick={addStaff} disabled={staff.length >= 20}
            className="shrink-0 rounded-xl border border-[#e6e5e0] px-4 py-2.5 text-xs font-semibold text-[#192334] hover:border-[#192334] disabled:opacity-50">
            + Add
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button type="button" onClick={save} disabled={saving}
          className="rounded-xl bg-[#192334] px-5 py-2.5 text-xs font-semibold text-[#e2bd82] hover:bg-[#24324a] disabled:opacity-60">
          {saving ? 'Saving…' : 'Save booth details'}
        </button>
        {message && (
          <span role="status" className={`text-xs font-semibold ${message.ok ? 'text-[#2f573b]' : 'text-red-800'}`}>
            {message.ok ? '✓ ' : ''}{message.text}
          </span>
        )}
      </div>
    </div>
  );
};

const BoothManagement = () => {
  const { user } = useAuth();
  const [myBooths, setMyBooths] = useState([]);
  const [expos, setExpos] = useState([]);
  const [expoId, setExpoId] = useState('');
  const [booths, setBooths] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [note, setNote] = useState('');
  const [requesting, setRequesting] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const expoIdRef = useRef(''); // shown expo, read by the polling callback

  // My booths + expos that haven't ended yet
  useEffect(() => {
    Promise.all([api.get('/booths/mine'), api.get('/expos')])
      .then(([mine, expoRes]) => {
        const today = todayISO();
        const open = expoRes.data
          .filter((x) => (x.endDate || x.startDate) >= today)
          .sort((a, b) => a.startDate.localeCompare(b.startDate));
        setMyBooths(mine.data);
        setExpos(open);
        setExpoId(open[0]?._id || '');
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
  }, []);

  // Booths of the chosen expo
  useEffect(() => {
    expoIdRef.current = expoId;
    if (!expoId) return;
    api.get(`/booths/expo/${expoId}`)
      .then(({ data }) => setBooths(data))
      .catch(() => setError('Could not load the floor plan.'));
  }, [expoId]);

  // Every 15 s: refresh my booth statuses + the floor plan (errors ignored, next tick tries again).
  // Skipped while a request is being sent.
  usePolling(() => {
    if (status !== 'ready' || requesting) return;
    api.get('/booths/mine').then(({ data }) => setMyBooths(data)).catch(() => {});
    if (expoId) {
      const shown = expoId;
      api.get(`/booths/expo/${shown}`)
        .then(({ data }) => {
          if (expoIdRef.current === shown) setBooths(data); // user may have switched expo meanwhile
        })
        .catch(() => {});
    }
  });

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const handleRequest = async (booth) => {
    setRequesting(true);
    setError('');
    try {
      const { data } = await api.put(`/booths/${booth._id}/request`, { productsShowcase: note });
      const expo = expos.find((x) => x._id === expoId);
      setBooths((list) => list.map((b) => (b._id === booth._id ? { ...b, status: 'pending' } : b)));
      setMyBooths((list) => [...list, { ...data.booth, expo }]);
      setNote('');
      showToast(`Booth ${booth.boothNumber} requested — waiting for admin approval`);
    } catch (err) {
      setError(errorMessage(err, 'Could not request this booth.'));
    } finally {
      setRequesting(false);
    }
  };

  const updateMyBooth = (updated) =>
    setMyBooths((list) => list.map((b) => (b._id === updated._id ? updated : b)));

  const expo = expos.find((x) => x._id === expoId);
  const bookedCount = myBooths.filter((b) => b.status === 'booked').length;
  const pendingCount = myBooths.filter((b) => b.status === 'pending').length;
  const totalViews = myBooths.reduce((sum, b) => sum + (b.views || 0), 0);

  const stats = [
    { label: 'Confirmed booths', value: bookedCount, icon: 'check', tone: 'emerald' },
    { label: 'Waiting for approval', value: pendingCount, icon: 'clock', tone: 'amber' },
    { label: 'Booth views', value: totalViews, icon: 'eye', tone: 'sky' },
  ];

  // Button under the selected booth on the floor plan
  const renderAction = (booth) => {
    if (booth.status === 'available' && !user?.isApproved) {
      return (
        <div className="space-y-2">
          <button type="button" disabled aria-describedby="locked-help" title="Booth booking unlocks after an admin approves your account"
            className="w-full cursor-not-allowed rounded-lg bg-[#E2E8F0] py-3 font-semibold text-[#475569]">
            🔒 Unlocks after approval
          </button>
          <p id="locked-help" className="text-xs text-[#525b65]">
            An admin needs to approve your account first. You can complete your <Link to="/exhibitor/profile" className="font-semibold text-[#4338b8] underline">company profile</Link> meanwhile.
          </p>
        </div>
      );
    }
    if (booth.status !== 'available') {
      return (
        <button type="button" disabled className="w-full cursor-not-allowed rounded-lg bg-[#E2E8F0] py-3 font-semibold text-[#64748B]">
          {booth.status === 'pending' ? 'Already requested' : 'Not available'}
        </button>
      );
    }
    return (
      <div className="space-y-3">
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-[#192334]">What will you show? (optional)</span>
          <textarea rows={2} maxLength={500} className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
        <button type="button" onClick={() => handleRequest(booth)} disabled={requesting}
          className="w-full rounded-lg bg-[#5145CD] py-3 font-semibold text-white shadow-md transition hover:bg-[#4338b8] disabled:opacity-60">
          {requesting ? 'Sending…' : `Request Booth ${booth.boothNumber}`}
        </button>
        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-800">{error}</p>}
      </div>
    );
  };

  return (
    <div className="space-y-6 pb-12 sm:space-y-8">
      {toast && (
        <div role="status" className="fixed bottom-6 right-6 z-50 rounded-xl border border-white/10 bg-[#192334] px-5 py-3 text-xs font-semibold text-[#e2bd82] shadow-xl">
          ✓ {toast}
        </div>
      )}

      {/* Header */}
      <section className="rounded-2xl border border-l-4 border-[#C7D2FE] border-l-[#4F46E5] bg-[#EEF2FF] text-[#0F172A] px-5 py-5 sm:px-6 sm:py-6">
        <span className="inline-flex rounded-full border border-[#B45309]/30 bg-white px-3 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#B45309]">
          Booth Operations
        </span>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
          Floor Map &amp; <span className="font-serif italic font-normal text-[#B45309]">Booth Space</span>
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm leading-6 text-[#475569]">
          See your booths, add your products and staff, and request a free booth on an expo floor plan.
        </p>
      </section>

      {status === 'loading' ? (
        <p className="py-14 text-center text-sm text-[#525b65]">Loading your booths…</p>
      ) : status === 'error' ? (
        <p className="py-14 text-center text-sm text-red-800">Could not load your booths. Please refresh the page.</p>
      ) : (
        <>
          {/* Summary */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {stats.map((s) => <StatCard key={s.label} {...s} />)}
          </div>

          {/* My booths */}
          <section aria-labelledby="my-booths">
            <h2 id="my-booths" className="mb-3 text-lg font-semibold text-[#192334]">My booths</h2>
            {myBooths.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[#c9bea9] bg-white px-6 py-10 text-center text-sm text-[#525b65]">
                You don’t have a booth yet. Pick a free one on the floor plan below.
              </p>
            ) : (
              <ul className="space-y-4">
                {myBooths.map((b) => (
                  <li key={b._id} className="rounded-2xl border border-[#e6e5e0] bg-white p-5">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-[#7a5f35]">{b.expo?.title}</p>
                        <h3 className="mt-0.5 text-lg font-semibold text-[#192334]">
                          Booth {b.boothNumber} <span className="text-sm font-normal text-[#525b65]">· {b.floorSection} · {b.size}</span>
                        </h3>
                        {b.expo && <p className="text-xs text-[#525b65]">📅 {formatDateRange(b.expo.startDate, b.expo.endDate)} · 📍 {b.expo.location}</p>}
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="text-xs text-[#525b65]">👁 {b.views || 0} views</span>
                        <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusInfo[b.status]?.style}`}>
                          {statusInfo[b.status]?.label || b.status}
                        </span>
                      </div>
                    </div>
                    {b.status === 'booked' ? (
                      <BoothDetailsEditor booth={b} onSaved={updateMyBooth} />
                    ) : (
                      b.productsShowcase && <p className="mt-3 text-xs text-[#525b65]">Your note: {b.productsShowcase}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Request a booth */}
          <section aria-labelledby="request-booth" className="rounded-2xl border border-[#e6e5e0] bg-white">
            <div className="flex flex-col gap-3 px-6 pt-6 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h2 id="request-booth" className="text-lg font-semibold text-[#192334]">Request a booth</h2>
                {expo && <p className="text-xs text-[#525b65]">📅 {formatDateRange(expo.startDate, expo.endDate)} · 📍 {expo.location}</p>}
              </div>
              {expos.length > 0 && (
                <label className="flex flex-col gap-1 text-xs text-[#525b65]">
                  Expo
                  <select value={expoId} onChange={(e) => setExpoId(e.target.value)} className={`${inputClass} sm:w-72`}>
                    {expos.map((x) => <option key={x._id} value={x._id}>{x.title}</option>)}
                  </select>
                </label>
              )}
            </div>
            {expos.length === 0 ? (
              <p className="px-6 py-10 text-center text-sm text-[#525b65]">No upcoming expos to book right now.</p>
            ) : (
              <BoothFloorPlan key={expoId} booths={booths} hallName={`${expo?.title} — ${expo?.location}`} renderAction={renderAction} />
            )}
          </section>
        </>
      )}
    </div>
  );
};

export default BoothManagement;
