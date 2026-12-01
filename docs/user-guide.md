# EventSphere — User Guide

Live site: https://event-sphere-frontend-one.vercel.app

EventSphere has 3 kinds of users:

| Role | Can do |
|---|---|
| **Attendee** | Reserve free expo passes, browse exhibitors, save sessions to a personal schedule, see the floor map, message exhibitors |
| **Exhibitor** | Build a company profile, request booths, manage booth products and staff, message attendees and the admin |
| **Admin** | Create expos, booths and sessions; approve exhibitors and booth requests; read analytics; answer feedback |

Anyone (even without logging in) can browse **Expos**, open an expo to see its floor plan and sessions, and search the **Exhibitors** directory.

---

## Getting started

### Sign up
1. Click **Register** in the top menu.
2. Enter your name, email and a password, and pick **Attendee** or **Exhibitor**.
3. Tick the **Privacy Policy** box (the button stays off until you do).
4. Click register. You go straight to your dashboard.

Admin accounts can't be made by sign-up.

### Log in and log out
- **Login** in the top menu → email + password. You stay logged in for 7 days.
- Use **Sign out** at the bottom of the dashboard sidebar.

### Forgot password
1. On the login page click **Forgot password?**
2. Enter your email. A reset link arrives by email (check spam too).
3. The link works for **30 minutes**. Open it and choose a new password.

---

## Attendee guide

Your sidebar: **Attendee Passes · Attendee Schedule · Floor Map · Messages · Feedback**, plus **Explore** (Browse Expos, Exhibitors).

**Get a pass**
1. Go to **Browse Expos** and open an expo.
2. Click **Confirm Free Pass →**. It changes to **Pass Confirmed ✓**.
3. Your pass (with its pass ID) now shows on **Attendee Passes**.

**Build your schedule**
1. Open **Attendee Schedule**.
2. Bookmark the sessions you want. They move to your own list; sessions in the next 24 hours are shown at the top.
3. Click again to remove a bookmark.

**Floor map** — pick an expo to see every booth and which exhibitor has it.

**Exhibitors** — search by company name or category, then open a profile to see products, documents and booths.

**Messages** — you can message any exhibitor. Replies show up by themselves (the page checks every 15 seconds).

**Feedback** — choose **Suggestion** or **Issue**, pick an expo (or *General* for the whole site), give stars and write a comment. The admin's reply shows under your feedback.

---

## Exhibitor guide

Your sidebar: **Overview · Company & Products · Booth & Floor Map · Messages · Feedback**, plus **Explore**.

**1. Wait for approval**
A new exhibitor account is **Under review**. You can already fill in your profile, but booth booking opens only after the admin approves you. The sidebar badge changes to **Approved exhibitor** by itself.

**2. Company & Products**
- Fill in company name, category, description, phone and website, then click **Save profile**.
- Upload a **logo** (image) and **documents** (image or PDF, max 2 MB each). These save right away.
- Add product names. These save right away too.
- The **Directory card preview** shows how attendees will see you.

**3. Book a booth** (Booth & Floor Map)
1. Choose an expo and look at the floor plan.
2. Under **Request a booth**, pick a free booth and send the request.
3. It shows as **Requested** until the admin approves it. Then it is **Booked** and appears under **My booths**.
4. For a booked booth you can edit the products on show and your staff list.

**Messages** — you can message attendees and the admin, and answer their messages.

**Feedback** — same as for attendees.

---

## Admin guide

Your sidebar: **Overview · Manage Expos · Exhibitor Approvals · Event Schedule · Messages**, plus **Explore**.

**Overview** — numbers for attendees, exhibitors, expos, passes and the average feedback rating; booth status per expo; top sessions and booths. The **Feedback & support** list lets you reply to users.

**Manage Expos**
- Create, edit or delete an expo (title, theme, location, dates, description).
- Deleting an expo also deletes its booths, sessions and feedback.
- Add, edit or delete booths for each expo.

**Exhibitor Approvals**
- New exhibitors show as **Pending**. **Approve** or **Reject** them.
- Answer booth requests (approve or reject).
- You can also give a free booth directly to an approved exhibitor.

**Event Schedule** — add, edit or delete sessions (title, speaker, topic, hall, date, start and end time). Attendees see changes within about 15 seconds.

**Messages** — message any exhibitor.

---

## FAQ

**Do I need an account to look around?**
No. Expos, expo details, floor plans, sessions and the exhibitor directory are public. You need an account to reserve a pass, bookmark sessions, book booths or send messages.

**Can I sign up as an admin?**
No. Admin accounts are made only by the setup script (`npm run seed`).

**I'm an exhibitor and can't request a booth.**
Your account is still **Under review**. Wait for the admin to approve it. You can fill in your company profile while you wait.

**My booth says "Requested". What now?**
The admin has to approve it. When they do, it turns **Booked**.

**I didn't get the reset email.**
Check your spam folder and make sure you typed the email you signed up with. The link expires after 30 minutes; ask for a new one if it ran out.

**"Your account has been suspended by Admin" — what does it mean?**
The admin turned your account off. Contact the organizers through another channel.

**Why can't I message another attendee?**
Messages are for talking with exhibitors. Attendees and admins can message exhibitors; exhibitors can message everyone.

**Do I need to refresh the page to see new data?**
No. Messages, schedules, booths and expo pages update by themselves every 15 seconds (only while the tab is open and visible).

**What files can I upload?**
Images and PDFs, up to 2 MB each.

**Does it work on my phone?**
Yes. The site works on phone, tablet and desktop, in Chrome, Firefox and Edge.

**What do you do with my data?**
See the **Privacy** page (link in the footer).
