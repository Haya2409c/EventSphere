import React from 'react';

// Centered dialog box used by the admin pages
const Modal = ({ title, onClose, children, wide }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#192334]/60 p-4 overflow-y-auto" onClick={onClose}>
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => e.stopPropagation()}
      className={`my-auto w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} rounded-2xl border border-[#e6e5e0] bg-white shadow-2xl overflow-hidden`}
    >
      <div className="flex items-center justify-between gap-3 bg-[#192334] px-6 py-4 text-white">
        <h2 className="text-base font-semibold">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold hover:bg-white/20">
          ✕
        </button>
      </div>
      <div className="p-6">{children}</div>
    </div>
  </div>
);

export default Modal;
