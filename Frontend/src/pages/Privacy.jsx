import React from 'react';
import { Link } from 'react-router-dom';
import Footer from '../components/Footer';

// Plain content: each section = heading + list of points
const sections = [
  {
    title: 'What we collect',
    points: [
      'Account: your name, email, password (stored only as a secure hash, never as plain text) and your role.',
      'Attendees: the expos you register for, your digital pass ID, sessions you bookmark and your interests.',
      'Exhibitors: company name, category, description, phone, website, logo, documents, products, booth staff names and booth requests.',
      'Messages you send and feedback you give, including the admin’s replies.',
      'Booth views: we count how many times a booth is opened. We do not store who opened it.',
    ],
  },
  {
    title: 'Why we use it',
    points: [
      'To run your account: log in, reset your password and show the right dashboard.',
      'To run the expo: passes, schedules, booth booking and approvals.',
      'To show organizers simple counts (registrations, popular sessions, booth views) so they can plan better events.',
      'We do not sell your data and we do not use it for advertising.',
    ],
  },
  {
    title: 'Who can see it',
    points: [
      'Public exhibitor directory: an approved exhibitor’s name, email, company details, phone, website, logo, documents, products and booth location are visible to everyone.',
      'Attendee details are never public. Expo and session pages only show a total count, not who registered.',
      'Messages are seen only by the sender and the receiver.',
      'The organizer (admin) can see accounts, booth requests and feedback to manage the event.',
    ],
  },
  {
    title: 'Where it is stored',
    points: [
      'Data is stored in a MongoDB Atlas database. Uploaded logos and documents are stored on Cloudinary.',
      'Password reset emails are sent through Gmail.',
      'Your browser keeps your login token in local storage so you stay signed in. We do not use tracking or advertising cookies.',
    ],
  },
  {
    title: 'Your choices and rights',
    points: [
      'You can see and edit your profile at any time from your dashboard.',
      'You can ask us for a copy of your data, to correct it, or to delete your account. Send the request through the Feedback page (choose “Issue”) or message the organizer.',
      'We save the date you accepted this policy when you created your account.',
    ],
  },
];

const Privacy = () => (
  <div className="flex min-h-screen flex-col justify-between bg-[#f7f7f5] pt-24 sm:pt-28">
    <main className="mx-auto w-full max-w-3xl px-4 pb-20 sm:px-6 lg:px-8">
      <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.22em] text-[#7a5f35]">
        <span className="h-px w-8 bg-[#7a5f35]" />
        Your data
      </p>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[#192334] sm:text-4xl">Privacy Policy</h1>
      <p className="mt-3 text-sm leading-6 text-[#525b65]">
        Last updated: 1 December 2026. This page explains, in simple words, what EventSphere saves about you and why.
      </p>

      <div className="mt-8 space-y-5">
        {sections.map((section) => (
          <section
            key={section.title}
            className="rounded-2xl border border-[#e6e5e0] bg-white p-5 shadow-[0_8px_30px_rgba(25,35,52,0.04)] sm:p-6"
          >
            <h2 className="text-lg font-semibold text-[#192334]">{section.title}</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-[#525b65]">
              {section.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <p className="mt-8 text-sm text-[#525b65]">
        Questions?{' '}
        <Link to="/login" className="font-semibold text-[#5145CD] hover:underline">Sign in</Link>{' '}
        and send them through the Feedback page.
      </p>
    </main>
    <Footer />
  </div>
);

export default Privacy;
