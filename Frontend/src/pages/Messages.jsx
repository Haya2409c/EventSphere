import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ScrollReveal from '../components/ScrollReveal';
import Modal from '../components/Modal';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const POLL_MS = 15000;
const ROLE_LABEL = { admin: 'Organizer', exhibitor: 'Exhibitor', attendee: 'Attendee' };

// "Acme Ltd" for exhibitors with a company, else the person's name
const titleOf = (u) => u?.companyName || u?.name || 'Unknown user';
const subtitleOf = (u) =>
  u?.companyName ? `${ROLE_LABEL[u.role] || u.role} • ${u.name}` : ROLE_LABEL[u?.role] || u?.role || '';

// Today → "10:42 AM", older → "Nov 28"
const shortTime = (value) => {
  if (!value) return '';
  const d = new Date(value);
  const sameDay = d.toDateString() === new Date().toDateString();
  return sameDay
    ? d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const fullTime = (value) =>
  new Date(value).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

const Avatar = ({ user, size = 'h-9 w-9' }) =>
  user?.logoUrl ? (
    <img src={user.logoUrl} alt="" className={`${size} shrink-0 rounded-xl border border-[#e6e5e0] bg-white object-contain`} />
  ) : (
    <div className={`${size} flex shrink-0 items-center justify-center rounded-xl border border-[#e2bd82]/50 bg-[#f3f0e9] text-xs font-semibold text-[#192334]`}>
      {titleOf(user).slice(0, 2).toUpperCase()}
    </div>
  );

// One shared inbox for all 3 roles (admin, exhibitor, attendee)
const Messages = () => {
  const { user: me } = useAuth();
  const [threads, setThreads] = useState([]);
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [threadsError, setThreadsError] = useState('');
  const [active, setActive] = useState(null); // the other person
  const [messages, setMessages] = useState([]);
  const [loadingChat, setLoadingChat] = useState(false);
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState('');
  const [mobileShowChat, setMobileShowChat] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [contactQuery, setContactQuery] = useState('');
  const [contacts, setContacts] = useState([]);
  const [contactsState, setContactsState] = useState('idle'); // idle | loading | error
  const messagesEndRef = useRef(null);
  const activeIdRef = useRef(null); // to ignore late answers for a chat we already left

  const loadThreads = useCallback(async () => {
    try {
      const { data } = await api.get('/messages/threads');
      setThreads(data);
      setThreadsError('');
    } catch (err) {
      setThreadsError(err.response?.data?.message || 'Could not load your conversations.');
    } finally {
      setLoadingThreads(false);
    }
  }, []);

  const loadChat = useCallback(async (userId, { quiet } = {}) => {
    if (!quiet) setLoadingChat(true);
    try {
      const { data } = await api.get(`/messages/with/${userId}`);
      if (activeIdRef.current !== userId) return;
      setMessages(data.messages);
      setActive(data.user);
      // Opening the chat marked it read on the server
      setThreads((prev) => prev.map((t) => (t.user._id === userId ? { ...t, unread: 0 } : t)));
    } catch {
      // keep what we have; the next poll will try again
    } finally {
      if (!quiet && activeIdRef.current === userId) setLoadingChat(false);
    }
  }, []);

  // First load + polling every 15 s (skipped while the tab is hidden)
  useEffect(() => {
    loadThreads();
    const id = setInterval(() => {
      if (document.hidden) return;
      loadThreads();
      if (activeIdRef.current) loadChat(activeIdRef.current, { quiet: true });
    }, POLL_MS);
    return () => clearInterval(id);
  }, [loadThreads, loadChat]);

  // On desktop, open the newest conversation once the list arrives
  useEffect(() => {
    if (!activeIdRef.current && threads.length > 0 && window.matchMedia('(min-width: 1024px)').matches) {
      openChat(threads[0].user, { mobile: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [threads.length > 0]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ block: 'end' });
  }, [active?._id, messages.length, mobileShowChat]);

  // Contact picker: search on the server, 300 ms after typing stops
  useEffect(() => {
    if (!pickerOpen) return;
    setContactsState('loading');
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get('/messages/contacts', { params: { q: contactQuery.trim() || undefined } });
        setContacts(data);
        setContactsState('idle');
      } catch {
        setContactsState('error');
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [pickerOpen, contactQuery]);

  const openChat = (other, { mobile = true } = {}) => {
    activeIdRef.current = other._id;
    setActive(other);
    setMessages([]);
    setDraft('');
    setSendError('');
    if (mobile) setMobileShowChat(true);
    loadChat(other._id);
  };

  const pickContact = (contact) => {
    setPickerOpen(false);
    setContactQuery('');
    openChat(contact);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !active || sending) return;
    setSending(true);
    setSendError('');
    try {
      const { data } = await api.post('/messages', { to: active._id, text });
      setMessages((prev) => [...prev, data]);
      setDraft('');
      loadThreads();
    } catch (err) {
      setSendError(err.response?.data?.message || 'Could not send the message.');
    } finally {
      setSending(false);
    }
  };

  const normalizedSearch = search.trim().toLowerCase();
  const filteredThreads = useMemo(
    () =>
      threads.filter(
        (t) =>
          !normalizedSearch ||
          titleOf(t.user).toLowerCase().includes(normalizedSearch) ||
          t.user.name.toLowerCase().includes(normalizedSearch)
      ),
    [threads, normalizedSearch]
  );

  const totalUnread = threads.reduce((sum, t) => sum + t.unread, 0);
  const myId = me?._id;
  const pickerHint =
    me?.role === 'exhibitor'
      ? 'You can message organizers, attendees and other exhibitors.'
      : 'You can message exhibitors.';

  return (
    <ScrollReveal y={20} className="w-full min-w-0 space-y-5 pb-6 sm:pb-8">
      {/* Compact Editorial Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-l-4 border-[#C7D2FE] border-l-[#4F46E5] bg-[#EEF2FF] text-[#0F172A] px-5 py-4 sm:px-6">
        <div className="min-w-0">
          <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B45309]">
            Inbox
          </span>
          <h2 className="mt-0.5 text-lg font-semibold sm:text-xl">
            Your <span className="font-serif italic text-[#B45309]">Messages</span>
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex max-w-full items-center rounded-full border border-[#B45309]/30 bg-white px-3 py-1 text-xs font-medium text-[#B45309]">
            {totalUnread > 0 ? `${totalUnread} unread` : 'All caught up'}
          </span>
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="inline-flex h-9 items-center rounded-xl bg-[#192334] px-4 text-xs font-semibold text-white transition hover:bg-[#2b3d55] focus:outline-none focus-visible:ring-[3px] focus-visible:ring-[#4F46E5]/40"
          >
            + New message
          </button>
        </div>
      </div>

      {/* Messaging Shell */}
      <div className="grid h-[72dvh] min-h-[520px] w-full min-w-0 grid-cols-1 overflow-hidden rounded-2xl border border-[#e6e5e0] bg-white shadow-[0_8px_28px_rgba(25,35,52,0.05)] max-lg:max-h-[860px] lg:h-[calc(100dvh-13rem)] lg:max-h-[820px] lg:grid-cols-12">
        {/* Left: Conversation List */}
        <aside
          className={`min-h-0 min-w-0 flex-col border-b border-[#e6e5e0] bg-[#fafaf8] lg:col-span-4 lg:flex lg:border-b-0 lg:border-r ${
            mobileShowChat ? 'hidden' : 'flex'
          }`}
        >
          <div className="relative border-b border-[#e6e5e0] bg-white p-4">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#687078]">
                Conversations
              </span>
              <span className="text-[11px] font-medium text-[#687078]">
                {filteredThreads.length} chat{filteredThreads.length === 1 ? '' : 's'}
              </span>
            </div>
            <label htmlFor="thread-search" className="sr-only">
              Search conversations
            </label>
            <input
              id="thread-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or company..."
              className="w-full rounded-xl border border-[#e6e5e0] bg-[#fafaf8] px-3.5 py-2.5 text-sm text-[#192334] placeholder:text-[#687078] outline-none transition duration-200 focus:border-[#192334] focus:bg-white focus:ring-[3px] focus:ring-[#192334]/10"
            />
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-2 sm:p-2.5">
            {loadingThreads ? (
              <p className="p-6 text-center text-sm text-[#687078]">Loading conversations…</p>
            ) : threadsError && threads.length === 0 ? (
              <p className="p-6 text-center text-sm text-[#9b2c2c]">{threadsError}</p>
            ) : threads.length === 0 ? (
              <div className="flex h-full min-h-[180px] flex-col items-center justify-center gap-3 p-6 text-center">
                <p className="text-sm text-[#525b65]">No conversations yet.</p>
                <button
                  type="button"
                  onClick={() => setPickerOpen(true)}
                  className="rounded-xl border border-[#192334]/20 px-4 py-2 text-xs font-semibold text-[#192334] transition hover:bg-white"
                >
                  Start a conversation
                </button>
              </div>
            ) : filteredThreads.length === 0 ? (
              <div className="flex h-full min-h-[180px] items-center justify-center p-6 text-center">
                <p className="text-sm text-[#687078]">No matching conversations found.</p>
              </div>
            ) : (
              <div className="space-y-1.5">
                {filteredThreads.map((thread) => {
                  const isActive = thread.user._id === active?._id;
                  const mine = String(thread.lastMessage.from) === String(myId);

                  return (
                    <button
                      key={thread.user._id}
                      type="button"
                      onClick={() => openChat(thread.user)}
                      className={`flex w-full min-w-0 items-start justify-between gap-3 rounded-xl p-3.5 text-left transition-all duration-200 focus:outline-none focus-visible:ring-[3px] focus-visible:ring-[#192334]/15 ${
                        isActive
                          ? 'bg-[#192334] text-white shadow-[0_6px_18px_rgba(25,35,52,0.16)] ring-1 ring-[#e2bd82]/30'
                          : 'bg-transparent text-[#192334] hover:bg-white hover:shadow-[0_6px_16px_rgba(25,35,52,0.06)] hover:ring-1 hover:ring-[#e6e5e0]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className={`truncate text-sm font-semibold ${isActive ? 'text-white' : 'text-[#192334]'}`}>
                            {titleOf(thread.user)}
                          </p>
                          <span className={`shrink-0 text-[10px] font-medium ${isActive ? 'text-[#e2bd82]' : 'text-[#687078]'}`}>
                            {shortTime(thread.lastMessage.createdAt)}
                          </span>
                        </div>
                        <p className={`mt-0.5 truncate text-[11px] font-medium ${isActive ? 'text-[#e2bd82]' : 'text-[#7a5f35]'}`}>
                          {subtitleOf(thread.user)}
                        </p>
                        <p className={`mt-1.5 truncate text-xs ${isActive ? 'text-slate-300' : 'text-[#525b65]'}`}>
                          {mine ? 'You: ' : ''}
                          {thread.lastMessage.text}
                        </p>
                      </div>

                      {thread.unread > 0 && (
                        <span
                          className={`mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            isActive ? 'bg-[#e2bd82] text-[#192334]' : 'bg-[#192334] text-[#e2bd82]'
                          }`}
                        >
                          {thread.unread}
                          <span className="sr-only"> unread</span>
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </aside>

        {/* Right: Chat Panel */}
        <section
          className={`min-h-0 min-w-0 flex-col bg-[#f7f7f5]/60 lg:col-span-8 lg:flex ${mobileShowChat ? 'flex' : 'hidden'}`}
          aria-label="Conversation"
        >
          {!active ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center">
              <p className="text-sm font-semibold text-[#192334]">No conversation selected</p>
              <p className="max-w-xs text-sm text-[#525b65]">
                Pick a chat on the left, or press “New message” to start one.
              </p>
            </div>
          ) : (
            <>
              {/* Chat Header */}
              <div className="flex items-center justify-between gap-3 border-b border-[#e6e5e0] bg-white px-4 py-3.5 sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setMobileShowChat(false)}
                    className="shrink-0 rounded-lg border border-[#e6e5e0] bg-[#fafaf8] px-2.5 py-1.5 text-xs font-semibold text-[#192334] transition hover:bg-[#efefeb] focus:outline-none focus-visible:ring-[3px] focus-visible:ring-[#192334]/10 lg:hidden"
                  >
                    ← Back
                  </button>
                  <Avatar user={active} />
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-[#192334]">{titleOf(active)}</h3>
                    <p className="mt-0.5 truncate text-[11px] font-medium text-[#7a5f35]">{subtitleOf(active)}</p>
                  </div>
                </div>
              </div>

              {/* Messages Feed */}
              <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-4 py-4 sm:px-5 sm:py-5" aria-live="polite">
                {loadingChat ? (
                  <p className="text-center text-sm text-[#687078]">Loading messages…</p>
                ) : messages.length === 0 ? (
                  <p className="text-center text-sm text-[#687078]">No messages yet. Say hello 👋</p>
                ) : (
                  <div className="space-y-5">
                    {messages.map((msg) => {
                      const isMe = String(msg.from) === String(myId);
                      return (
                        <div key={msg._id} className={`flex min-w-0 flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                          <div
                            className={`mb-1.5 flex max-w-full flex-wrap items-center gap-x-1.5 gap-y-0.5 px-1 text-[11px] text-[#525b65] ${
                              isMe ? 'justify-end text-right' : ''
                            }`}
                          >
                            <span className="font-semibold text-[#192334]">{isMe ? 'You' : active.name}</span>
                            <span aria-hidden="true">•</span>
                            <span className="text-[#687078]">{fullTime(msg.createdAt)}</span>
                          </div>
                          <div
                            className={`max-w-[90%] rounded-2xl border px-4 py-3 text-sm leading-relaxed break-words shadow-sm sm:max-w-[75%] lg:max-w-md ${
                              isMe
                                ? 'rounded-tr-md border-[#cbd5e1] bg-[#eef1f8] text-[#192334]'
                                : 'rounded-tl-md border-[#e6e5e0] bg-white text-[#192334]'
                            }`}
                          >
                            <p className="whitespace-pre-wrap">{msg.text}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input */}
              <form onSubmit={handleSend} className="space-y-2 border-t border-[#e6e5e0] bg-white p-3.5 sm:p-4">
                {sendError && (
                  <p role="alert" className="text-xs font-medium text-[#9b2c2c]">
                    {sendError}
                  </p>
                )}
                <div className="flex items-end gap-2 sm:gap-2.5">
                  <label htmlFor="message-draft" className="sr-only">
                    Message
                  </label>
                  <input
                    id="message-draft"
                    type="text"
                    maxLength={2000}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={`Message ${titleOf(active)}...`}
                    className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-[#e6e5e0] bg-[#fafaf8] px-4 py-2.5 text-sm text-[#192334] placeholder:text-[#687078] outline-none transition duration-200 focus:border-[#192334] focus:bg-white focus:ring-[3px] focus:ring-[#192334]/10"
                  />
                  <button
                    type="submit"
                    disabled={!draft.trim() || sending}
                    className="inline-flex h-11 shrink-0 items-center justify-center rounded-xl bg-[#192334] px-4 text-xs font-semibold text-[#e2bd82] transition hover:bg-[#24324a] focus:outline-none focus-visible:ring-[3px] focus-visible:ring-[#192334]/25 disabled:cursor-not-allowed disabled:opacity-50 sm:px-5"
                  >
                    {sending ? 'Sending…' : 'Send'}
                  </button>
                </div>
              </form>
            </>
          )}
        </section>
      </div>

      {/* New message: pick a contact */}
      {pickerOpen && (
        <Modal title="New message" onClose={() => setPickerOpen(false)}>
          <p className="mb-3 text-xs text-[#525b65]">{pickerHint}</p>
          <label htmlFor="contact-search" className="sr-only">
            Search people
          </label>
          <input
            id="contact-search"
            type="search"
            autoFocus
            value={contactQuery}
            onChange={(e) => setContactQuery(e.target.value)}
            placeholder="Search by name or company..."
            className="w-full rounded-xl border border-[#e6e5e0] bg-[#fafaf8] px-3.5 py-2.5 text-sm text-[#192334] placeholder:text-[#687078] outline-none focus:border-[#192334] focus:bg-white focus:ring-[3px] focus:ring-[#192334]/10"
          />
          <div className="mt-3 max-h-72 space-y-1 overflow-y-auto">
            {contactsState === 'loading' && contacts.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#687078]">Searching…</p>
            ) : contactsState === 'error' ? (
              <p className="py-6 text-center text-sm text-[#9b2c2c]">Could not load contacts.</p>
            ) : contacts.length === 0 ? (
              <p className="py-6 text-center text-sm text-[#687078]">No one found.</p>
            ) : (
              contacts.map((c) => (
                <button
                  key={c._id}
                  type="button"
                  onClick={() => pickContact(c)}
                  className="flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition hover:bg-[#f3f0e9] focus:outline-none focus-visible:ring-[3px] focus-visible:ring-[#192334]/15"
                >
                  <Avatar user={c} />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-[#192334]">{titleOf(c)}</span>
                    <span className="block truncate text-[11px] text-[#7a5f35]">{subtitleOf(c)}</span>
                  </span>
                </button>
              ))
            )}
          </div>
        </Modal>
      )}
    </ScrollReveal>
  );
};

export default Messages;
