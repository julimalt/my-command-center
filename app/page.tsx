"use client";

import { useEffect, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signOut, User } from "firebase/auth";
import { auth, googleProvider } from "@/lib/firebase";

type Slot = "personal" | "work";
type Connection = { connected: boolean; email?: string };
type CalendarEvent = { id: string; summary?: string; start?: { dateTime?: string; date?: string }; end?: { dateTime?: string; date?: string }; htmlLink?: string };

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [connections, setConnections] = useState<Record<Slot, Connection>>({
    personal: { connected: false }, work: { connected: false }
  });
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [message, setMessage] = useState("Sign in to begin setting up your workspace.");
  const [busy, setBusy] = useState(false);

  useEffect(() => onAuthStateChanged(auth, setUser), []);

  async function api(path: string, init: RequestInit = {}) {
    if (!user) throw new Error("Please sign in first.");
    const token = await user.getIdToken();
    const response = await fetch(path, {
      ...init,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(init.headers || {}) }
    });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || "Request failed");
    return body;
  }

  async function connect(slot: Slot) {
    try {
      setBusy(true);
      const token = await user!.getIdToken();
      const response = await fetch(`/api/calendar/connect?slot=${slot}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error("Could not start Google authorization.");
      const { url } = await response.json();
      window.location.href = url;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Connection failed");
      setBusy(false);
    }
  }

  async function loadCalendar() {
    try {
      setBusy(true);
      const result = await api("/api/calendar/events");
      setEvents(result.events || []);
      setMessage("Calendar events refreshed.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not load events");
    } finally { setBusy(false); }
  }

  async function createQuickEvent() {
    const summary = window.prompt("Event title");
    if (!summary) return;
    const start = window.prompt("Start date and time (ISO format, e.g. 2027-01-05T10:00:00-03:00)");
    if (!start) return;
    const end = window.prompt("End date and time (ISO format)");
    if (!end) return;
    const slot = window.prompt("Which calendar? Type personal or work", "personal");
    if (slot !== "personal" && slot !== "work") return;
    try {
      setBusy(true);
      await api("/api/calendar/events", { method: "POST", body: JSON.stringify({ slot, summary, start, end }) });
      await loadCalendar();
      setMessage("Event created in Google Calendar.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not create event");
      setBusy(false);
    }
  }

  useEffect(() => {
    if (!user) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("calendar") === "connected") {
      setMessage(`${params.get("slot") || "Google"} calendar connected.`);
      window.history.replaceState({}, "", "/");
    }
    api("/api/calendar/connections").then((r) => setConnections(r.connections)).catch(() => {});
  }, [user]);

  return <main className="shell">
    <aside className="sidebar">
      <div className="brand"><span>YOUR PERSONAL WORKSPACE</span><h1>My <i>Command</i><br/>Center</h1></div>
      <nav><a className="selected">Overview</a><a>Goals</a><a>Daily tasks</a><a>Finances</a><a>Projects</a><a>Habits</a><a>Weekly review</a></nav>
      <p className="quote">Small steps, lovely things, big plans.</p>
    </aside>
    <section className="content">
      <header className="header"><div><span className="eyebrow">LIFE · BUSINESS · PERSONAL GROWTH</span><h2>Good things are in motion.</h2><p>Your life and business, in one calm place.</p></div><span className="date">{new Intl.DateTimeFormat("en", { weekday:"short", day:"numeric", month:"long" }).format(new Date())}</span></header>
      {!user ? <section className="panel welcome"><h3>Welcome to your new workspace.</h3><p>Sign in with the Google account you want to use as the owner of this dashboard. You will connect your personal and work calendars separately afterwards.</p><button onClick={() => signInWithPopup(auth, googleProvider).catch(e => setMessage(e.message))}>Continue with Google</button></section> :
      <>
        <div className="toolbar"><span className="signed">Signed in as <b>{user.email}</b></span><button className="soft" onClick={() => signOut(auth)}>Sign out</button></div>
        <section className="connect-grid">
          {(["personal","work"] as Slot[]).map(slot => <article className="panel connection" key={slot}>
            <div className="symbol">{slot === "personal" ? "♡" : "✦"}</div><div className="eyebrow">{slot === "personal" ? "PERSONAL GOOGLE" : "WORK GOOGLE"}</div>
            <h3>{slot === "personal" ? "Personal calendar" : "Work calendar"}</h3>
            <p>{connections[slot].connected ? `Connected: ${connections[slot].email || "Google account"}` : "Connect a separate Google account for this calendar."}</p>
            <button onClick={() => connect(slot)} disabled={busy}>{connections[slot].connected ? "Reconnect account" : "Connect Google Calendar"}</button>
          </article>)}
        </section>
        <section className="panel calendar">
          <div className="section-title"><div><span className="eyebrow">YOUR SCHEDULE</span><h3>Unified calendar</h3></div><div className="actions"><button className="soft" onClick={loadCalendar} disabled={busy}>Refresh events</button><button onClick={createQuickEvent} disabled={busy}>+ New event</button></div></div>
          <p className="hint">Events from both connected calendars will appear here. Account labels and calendar colors will remain distinct.</p>
          {events.length ? <div className="event-list">{events.map(e => <div className="event" key={e.id}><b>{e.summary || "(No title)"}</b><span>{e.start?.dateTime ? new Date(e.start.dateTime).toLocaleString() : e.start?.date || "Time not set"}</span>{e.htmlLink && <a href={e.htmlLink} target="_blank" rel="noreferrer">Open in Google Calendar ↗</a>}</div>)}</div> : <div className="empty">Connect your calendars, then refresh to see upcoming events.</div>}
        </section>
      </>}
      <p className="status">{message}</p>
      <footer>Made for your real life — not an imaginary perfectly productive one. ♡</footer>
    </section>
  </main>;
}
