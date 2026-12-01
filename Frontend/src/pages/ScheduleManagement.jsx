import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import Modal from '../components/Modal';
import { formatDate, formatDateRange } from '../utils/dates';

const emptySession = {
  expo: '', title: '', description: '', speakerName: '', topic: '',
  hallLocation: '', date: '', startTime: '', endTime: '',
};

const inputClass =
  'w-full rounded-xl border border-[#e6e5e0] bg-[#fafaf8] px-3.5 py-2.5 text-sm text-[#192334] placeholder:text-[#687078] outline-none focus:border-[#192334] focus:bg-white';

const errorMessage = (err, fallback) => err.response?.data?.message || fallback;

// Old sessions use "11:00 AM"; the time input needs "11:00" (24h)
const to24h = (time = '') => {
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec(time.trim());
  if (!match) return '';
  let hours = Number(match[1]);
  const ampm = match[3]?.toUpperCase();
  if (ampm === 'PM' && hours < 12) hours += 12;
  if (ampm === 'AM' && hours === 12) hours = 0;
  return `${String(hours).padStart(2, '0')}:${match[2]}`;
};

const Field = ({ label, children }) => (
  <label className="block space-y-1.5">
    <span className="text-xs font-semibold text-[#192334]">{label}</span>
    {children}
  </label>
);

const ScheduleManagement = () => {
  const [sessions, setSessions] = useState([]);
  const [expos, setExpos] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [expoFilter, setExpoFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(emptySession);
  const [editingId, setEditingId] = useState(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    Promise.all([api.get('/sessions'), api.get('/expos')])
      .then(([sessionRes, expoRes]) => {
        setSessions(sessionRes.data);
        setExpos([...expoRes.data].sort((a, b) => a.startDate.localeCompare(b.startDate)));
        setStatus('ready');
      })
      .catch(() => setStatus('error'));
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const expoById = (id) => expos.find((x) => x._id === id);
  const formExpo = expoById(form.expo);

  const openCreate = () => {
    const expo = expoFilter !== 'all' ? expoFilter : expos[0]?._id || '';
    setForm({ ...emptySession, expo, date: expoById(expo)?.startDate || '' });
    setEditingId(null);
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (s) => {
    setForm({
      expo: s.expo?._id || s.expo, title: s.title, description: s.description,
      speakerName: s.speakerName, topic: s.topic, hallLocation: s.hallLocation,
      date: s.date, startTime: to24h(s.startTime), endTime: to24h(s.endTime),
    });
    setEditingId(s._id);
    setFormError('');
    setFormOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (Object.keys(emptySession).some((key) => !String(form[key]).trim())) {
      setFormError('Please fill in all fields.');
      return;
    }
    if (form.endTime <= form.startTime) {
      setFormError('End time must be after start time.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      const expo = expoById(form.expo);
      // keep the list in the same shape as GET /sessions (expo populated, bookmarkCount)
      const shape = (data, bookmarkCount) => ({
        ...data, expo: { _id: expo._id, title: expo.title, location: expo.location }, bookmarkCount,
      });
      if (editingId) {
        const { data } = await api.put(`/sessions/${editingId}`, form);
        setSessions((list) => list.map((s) => (s._id === editingId ? shape(data, s.bookmarkCount) : s)));
        showToast('Session updated');
      } else {
        const { data } = await api.post('/sessions', form);
        setSessions((list) => [...list, shape(data, 0)]);
        showToast('Session created');
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(errorMessage(err, 'Could not save the session.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/sessions/${deleteTarget._id}`);
      setSessions((list) => list.filter((s) => s._id !== deleteTarget._id));
      showToast('Session deleted');
    } catch (err) {
      showToast(errorMessage(err, 'Could not delete the session.'));
    } finally {
      setDeleteTarget(null);
    }
  };

  // Filter, then group by date (sorted by date + start time)
  const q = search.trim().toLowerCase();
  const shown = sessions
    .filter((s) => expoFilter === 'all' || s.expo?._id === expoFilter)
    .filter((s) => `${s.title} ${s.speakerName} ${s.topic} ${s.hallLocation}`.toLowerCase().includes(q))
    .sort((a, b) => `${a.date} ${to24h(a.startTime)}`.localeCompare(`${b.date} ${to24h(b.startTime)}`));
  const days = [...new Set(shown.map((s) => s.date))];

  return (
    <div className="space-y-6 pb-12 w-full min-w-0">
      {toast && (
        <div role="status" className="fixed bottom-6 right-6 z-50 rounded-xl border border-[#e2bd82]/30 bg-[#192334] px-5 py-3 text-xs font-semibold text-[#e2bd82] shadow-xl">
          ✓ {toast}
        </div>
      )}

      {/* Header */}
      <div className="rounded-2xl border border-l-4 border-[#C7D2FE] border-l-[#4F46E5] bg-[#EEF2FF] text-[#0F172A] px-6 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="inline-block rounded-full border border-[#B45309]/30 bg-white px-3 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#B45309]">
            Operations
          </span>
          <h1 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight">
            Event <span className="font-serif italic text-[#B45309]">Schedule</span>
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[#475569]">Create, edit and delete the sessions of each expo.</p>
        </div>
        <button type="button" onClick={openCreate} disabled={!expos.length}
          className="shrink-0 rounded-xl bg-[#192334] px-5 py-3 text-sm font-bold text-white shadow-md transition hover:bg-[#2b3d55] disabled:opacity-60">
          + Add Session
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-[#e6e5e0] bg-white p-4 flex flex-col gap-3 sm:flex-row">
        <select value={expoFilter} onChange={(e) => setExpoFilter(e.target.value)} aria-label="Filter by expo"
          className={`${inputClass} sm:max-w-xs`}>
          <option value="all">All expos</option>
          {expos.map((x) => <option key={x._id} value={x._id}>{x.title}</option>)}
        </select>
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by title, speaker, topic or hall..." aria-label="Search sessions" className={inputClass} />
      </div>

      {/* List grouped by day */}
      {status === 'loading' ? (
        <p className="py-14 text-center text-sm text-[#525b65]">Loading sessions…</p>
      ) : status === 'error' ? (
        <p className="py-14 text-center text-sm text-red-800">Could not load sessions. Please refresh the page.</p>
      ) : !expos.length ? (
        <p className="rounded-2xl border border-dashed border-[#c9bea9] bg-white px-6 py-12 text-center text-sm text-[#525b65]">
          Create an expo first (Manage Expos), then add its sessions here.
        </p>
      ) : shown.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#c9bea9] bg-white px-6 py-12 text-center">
          <p className="text-sm text-[#525b65]">{sessions.length ? 'No sessions match your filters.' : 'No sessions yet.'}</p>
          <button type="button" onClick={openCreate} className="mt-4 rounded-xl bg-[#192334] px-4 py-2 text-xs font-semibold text-[#e2bd82]">
            + Add Session
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {days.map((day) => (
            <section key={day} aria-label={formatDate(day)}>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-[0.14em] text-[#7a5f35]">{formatDate(day)}</h2>
              <ul className="space-y-3">
                {shown.filter((s) => s.date === day).map((s) => (
                  <li key={s._id} className="flex flex-col gap-4 rounded-2xl border border-[#e6e5e0] bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-semibold text-[#4338b8]">{s.startTime}–{s.endTime}</span>
                        <span className="text-[#525b65]">{s.hallLocation}</span>
                        <span className="rounded-full bg-[#f3f0e9] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#7a5f35]">{s.topic}</span>
                        <span className="text-[#525b65]">★ {s.bookmarkCount || 0} bookmarked</span>
                      </div>
                      <h3 className="text-base font-semibold text-[#192334]">{s.title}</h3>
                      <p className="text-xs text-[#525b65]">{s.speakerName} · {s.expo?.title}</p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button type="button" onClick={() => openEdit(s)}
                        className="rounded-xl bg-[#192334] px-4 py-2 text-xs font-semibold text-[#e2bd82] hover:bg-[#24324a]">Edit</button>
                      <button type="button" onClick={() => setDeleteTarget(s)}
                        className="rounded-xl border border-red-200 px-4 py-2 text-xs font-semibold text-red-800 hover:bg-red-50">Delete</button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {/* Create / edit form */}
      {formOpen && (
        <Modal title={editingId ? 'Edit session' : 'Add session'} onClose={() => setFormOpen(false)}>
          <form onSubmit={handleSave} className="space-y-4">
            <Field label="Expo *">
              <select className={inputClass} value={form.expo}
                onChange={(e) => setForm({ ...form, expo: e.target.value, date: expoById(e.target.value)?.startDate || '' })}>
                {expos.map((x) => <option key={x._id} value={x._id}>{x.title}</option>)}
              </select>
              {formExpo && <span className="block text-xs text-[#525b65]">Runs {formatDateRange(formExpo.startDate, formExpo.endDate)}</span>}
            </Field>
            <Field label="Title *">
              <input className={inputClass} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </Field>
            <Field label="Description *">
              <textarea rows={2} className={inputClass} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Field>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field label="Speaker *">
                <input className={inputClass} value={form.speakerName} onChange={(e) => setForm({ ...form, speakerName: e.target.value })} />
              </Field>
              <Field label="Topic *">
                <input className={inputClass} value={form.topic} placeholder="AI" onChange={(e) => setForm({ ...form, topic: e.target.value })} />
              </Field>
              <Field label="Hall *">
                <input className={inputClass} value={form.hallLocation} placeholder="Hall A Stage" onChange={(e) => setForm({ ...form, hallLocation: e.target.value })} />
              </Field>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field label="Date *">
                <input type="date" className={inputClass} value={form.date}
                  min={formExpo?.startDate} max={formExpo?.endDate}
                  onChange={(e) => setForm({ ...form, date: e.target.value })} />
              </Field>
              <Field label="Start *">
                <input type="time" className={inputClass} value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
              </Field>
              <Field label="End *">
                <input type="time" className={inputClass} value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
              </Field>
            </div>
            {formError && <p role="alert" className="rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-800">{formError}</p>}
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setFormOpen(false)}
                className="rounded-xl border border-[#e6e5e0] px-4 py-2.5 text-sm font-semibold text-[#192334]">Cancel</button>
              <button type="submit" disabled={saving}
                className="rounded-xl bg-[#192334] px-5 py-2.5 text-sm font-semibold text-[#e2bd82] hover:bg-[#24324a] disabled:opacity-60">
                {saving ? 'Saving…' : editingId ? 'Save changes' : 'Add session'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Delete confirm */}
      {deleteTarget && (
        <Modal title="Delete session?" onClose={() => setDeleteTarget(null)}>
          <p className="text-sm text-[#192334]">
            <strong>{deleteTarget.title}</strong> will be deleted
            {deleteTarget.bookmarkCount > 0 && <> and removed from <strong>{deleteTarget.bookmarkCount} attendee schedule(s)</strong></>}. This cannot be undone.
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" onClick={() => setDeleteTarget(null)}
              className="rounded-xl border border-[#e6e5e0] px-4 py-2.5 text-sm font-semibold text-[#192334]">Keep it</button>
            <button type="button" onClick={handleDelete}
              className="rounded-xl bg-red-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-800">Yes, delete</button>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default ScheduleManagement;
