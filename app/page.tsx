"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signOut, User } from "firebase/auth";
import { auth, googleProvider } from "@/lib/firebase";

type Slot = "personal" | "work";
type Connection = { connected: boolean; email?: string };
type CalendarEvent = { id: string; summary?: string; start?: { dateTime?: string; date?: string }; end?: { dateTime?: string; date?: string }; htmlLink?: string; source?: string };
type Item = { id: string; [key: string]: any };
type Section = "overview" | "goals" | "tasks" | "finances" | "projects" | "habits" | "weeklyReviews";
type Field = { name: string; label: string; type?: string; options?: string[]; placeholder?: string };

const NAV: { id: Section; label: string }[] = [
  { id: "overview", label: "Overview" }, { id: "goals", label: "Goals" }, { id: "tasks", label: "Daily tasks" },
  { id: "finances", label: "Finances" }, { id: "projects", label: "Projects" }, { id: "habits", label: "Habits" }, { id: "weeklyReviews", label: "Weekly review" },
];
const CONFIG: Record<Exclude<Section, "overview">, { title: string; intro: string; add: string; fields: Field[] }> = {
  goals: { title: "Goals", intro: "Big intentions, broken into achievable steps.", add: "Add goal", fields: [
    { name: "title", label: "Goal", placeholder: "e.g. Build a calmer weekly routine" }, { name: "area", label: "Area", options: ["Personal", "Career", "Finance", "Health & wellbeing", "Learning", "Business"] },
    { name: "period", label: "Period", options: ["2027", "Q1 2027", "Q2 2027", "Q3 2027", "Q4 2027"] }, { name: "dueDate", label: "Target date", type: "date" },
    { name: "progress", label: "Progress (%)", type: "number" }, { name: "notes", label: "Notes", type: "textarea" },
  ] },
  tasks: { title: "Daily tasks", intro: "A little structure, with room for real life.", add: "Add task", fields: [
    { name: "title", label: "Task", placeholder: "What needs doing?" }, { name: "date", label: "Date", type: "date" },
    { name: "priority", label: "Priority", options: ["Low", "Medium", "High"] }, { name: "category", label: "Category", options: ["Personal", "Work", "Arcadia Tech", "Directo", "Paddock Theory", "Allegro", "Other"] },
    { name: "status", label: "Status", options: ["To do", "In progress", "Done"] }, { name: "notes", label: "Notes", type: "textarea" },
  ] },
  finances: { title: "Finances", intro: "Keep an eye on income, expenses and the bigger picture.", add: "Add transaction", fields: [
    { name: "description", label: "Description", placeholder: "e.g. Monthly salary" }, { name: "kind", label: "Type", options: ["Income", "Expense"] },
    { name: "amount", label: "Amount", type: "number" }, { name: "currency", label: "Currency", options: ["ARS", "USD"] },
    { name: "date", label: "Date", type: "date" }, { name: "category", label: "Category", options: ["Salary", "Freelance", "Housing", "Food", "Transport", "Subscriptions", "Savings", "Shopping", "Other"] },
    { name: "notes", label: "Notes", type: "textarea" },
  ] },
  projects: { title: "Projects", intro: "Your work, ideas and side quests in one place.", add: "Add project", fields: [
    { name: "title", label: "Project name", placeholder: "e.g. Paddock Theory" }, { name: "area", label: "Area", options: ["Career", "Arcadia Tech", "Directo", "Paddock Theory", "Personal", "Learning", "Other"] },
    { name: "status", label: "Status", options: ["Not started", "In progress", "On hold", "Completed"] }, { name: "priority", label: "Priority", options: ["Low", "Medium", "High"] },
    { name: "dueDate", label: "Target date", type: "date" }, { name: "progress", label: "Progress (%)", type: "number" }, { name: "description", label: "Description / next step", type: "textarea" },
  ] },
  habits: { title: "Habits", intro: "Small things, repeated gently, add up.", add: "Add habit", fields: [
    { name: "title", label: "Habit", placeholder: "e.g. Read for 20 minutes" }, { name: "frequency", label: "Frequency", options: ["Daily", "Weekdays", "Weekly", "Custom"] },
    { name: "target", label: "Target", placeholder: "e.g. 20 minutes, 8 glasses" }, { name: "category", label: "Category", options: ["Wellbeing", "Learning", "Home", "Career", "Other"] },
    { name: "notes", label: "Notes", type: "textarea" },
  ] },
  weeklyReviews: { title: "Weekly review", intro: "Notice what moved forward, what felt heavy and what matters next.", add: "Add weekly review", fields: [
    { name: "weekOf", label: "Week of", type: "date" }, { name: "wins", label: "Wins this week", type: "textarea" },
    { name: "challenges", label: "What was challenging?", type: "textarea" }, { name: "learned", label: "What did I learn?", type: "textarea" },
    { name: "nextWeek", label: "Top priorities for next week", type: "textarea" }, { name: "wellbeing", label: "How did I feel?", type: "textarea" },
  ] },
};

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [section, setSection] = useState<Section>("overview");
  const [connections, setConnections] = useState<Record<Slot, Connection>>({ personal: { connected: false }, work: { connected: false } });
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("Sign in to begin setting up your workspace.");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Item | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});

  useEffect(() => onAuthStateChanged(auth, setUser), []);
  const api = useCallback(async (path: string, init: RequestInit = {}) => {
    if (!user) throw new Error("Please sign in first.");
    const token = await user.getIdToken();
    const response = await fetch(path, { ...init, headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(init.headers || {}) } });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error || "Request failed");
    return body;
  }, [user]);

  const loadItems = useCallback(async (target: Section = section) => {
    if (!user || target === "overview") { setItems([]); return; }
    try { setBusy(true); const result = await api(`/api/data?collection=${target}`); setItems(result.items || []); }
    catch (e) { setMessage(e instanceof Error ? e.message : "Could not load this section."); }
    finally { setBusy(false); }
  }, [api, section, user]);

  useEffect(() => { if (user && section !== "overview") loadItems(section); }, [user, section, loadItems]);
  useEffect(() => {
    if (!user) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("calendar") === "connected") { setMessage(`${params.get("slot") || "Google"} calendar connected.`); window.history.replaceState({}, "", "/"); }
    api("/api/calendar/connections").then((r) => setConnections(r.connections)).catch(() => {});
  }, [user, api]);

  async function connect(slot: Slot) {
    try { setBusy(true); const token = await user!.getIdToken(); const response = await fetch(`/api/calendar/connect?slot=${slot}`, { headers: { Authorization: `Bearer ${token}` } });
      const body = await response.json(); if (!response.ok) throw new Error(body.error || "Could not start Google authorization."); window.location.href = body.url;
    } catch (e) { setMessage(e instanceof Error ? e.message : "Connection failed"); setBusy(false); }
  }
  async function loadCalendar() {
    try { setBusy(true); const result = await api("/api/calendar/events"); setEvents(result.events || []); setMessage("Calendar events refreshed."); }
    catch (e) { setMessage(e instanceof Error ? e.message : "Could not load events"); } finally { setBusy(false); }
  }
  async function createQuickEvent() {
    const summary = window.prompt("Event title"); if (!summary) return;
    const start = window.prompt("Start date and time (ISO format, e.g. 2027-01-05T10:00:00-03:00)"); if (!start) return;
    const end = window.prompt("End date and time (ISO format)"); if (!end) return;
    const slot = window.prompt("Which calendar? Type personal or work", "personal"); if (slot !== "personal" && slot !== "work") return;
    try { setBusy(true); await api("/api/calendar/events", { method: "POST", body: JSON.stringify({ slot, summary, start, end }) }); await loadCalendar(); setMessage("Event created in Google Calendar."); }
    catch (e) { setMessage(e instanceof Error ? e.message : "Could not create event"); setBusy(false); }
  }
  function openNew() { setEditing(null); setForm({}); setShowForm(true); }
  function openEdit(item: Item) { setEditing(item); const values: Record<string, string> = {}; for (const f of CONFIG[section as Exclude<Section, "overview">].fields) values[f.name] = item[f.name] == null ? "" : String(item[f.name]); setForm(values); setShowForm(true); }
  async function saveItem(event: FormEvent) {
    event.preventDefault(); if (section === "overview") return;
    const activeSection = section as Exclude<Section, "overview">;
    const payload: Record<string, unknown> = { ...form };
    for (const field of CONFIG[activeSection].fields) if (field.type === "number") payload[field.name] = form[field.name] === "" ? 0 : Number(form[field.name]);
    try { setBusy(true); await api("/api/data", { method: editing ? "PATCH" : "POST", body: JSON.stringify(editing ? { collection: activeSection, id: editing.id, data: payload } : { collection: activeSection, data: payload }) });
      setShowForm(false); setEditing(null); setMessage("Saved successfully."); await loadItems(activeSection);
    } catch (e) { setMessage(e instanceof Error ? e.message : "Could not save."); } finally { setBusy(false); }
  }
  async function deleteItem(item: Item) {
    if (!window.confirm("Delete this item? This cannot be undone.")) return;
    try { setBusy(true); await api("/api/data", { method: "DELETE", body: JSON.stringify({ collection: section, id: item.id }) }); await loadItems(section); setMessage("Item deleted."); }
    catch (e) { setMessage(e instanceof Error ? e.message : "Could not delete."); } finally { setBusy(false); }
  }
  async function toggleTask(item: Item) {
    const status = item.status === "Done" ? "To do" : "Done";
    try { setBusy(true); await api("/api/data", { method: "PATCH", body: JSON.stringify({ collection: "tasks", id: item.id, data: { status } }) }); await loadItems("tasks"); }
    catch (e) { setMessage(e instanceof Error ? e.message : "Could not update task."); } finally { setBusy(false); }
  }

  const money = useMemo(() => ({ ARS: items.filter(x => x.currency === "ARS"), USD: items.filter(x => x.currency === "USD") }), [items]);
  const totals = useMemo(() => Object.fromEntries((['ARS', 'USD'] as const).map(currency => {
    const rows = money[currency]; const income = rows.filter(x => x.kind === "Income").reduce((n, x) => n + Number(x.amount || 0), 0); const expense = rows.filter(x => x.kind === "Expense").reduce((n, x) => n + Number(x.amount || 0), 0); return [currency, { income, expense, balance: income - expense }];
  })), [money]);

  return <main className="shell">
    <aside className="sidebar"><div className="brand"><span>YOUR PERSONAL WORKSPACE</span><h1>My <i>Command</i><br/>Center</h1></div>
      <nav>{NAV.map(n => <button key={n.id} className={`nav-link ${section === n.id ? "selected" : ""}`} onClick={() => { setSection(n.id); setShowForm(false); }}>{n.label}</button>)}</nav>
      <p className="quote">Small steps, lovely things, big plans.</p>
    </aside>
    <section className="content">
      <header className="header"><div><span className="eyebrow">LIFE · BUSINESS · PERSONAL GROWTH</span><h2>{section === "overview" ? "Good things are in motion." : CONFIG[section].title}</h2><p>{section === "overview" ? "Your life and business, in one calm place." : CONFIG[section].intro}</p></div><span className="date">{new Intl.DateTimeFormat("en", { weekday:"short", day:"numeric", month:"long" }).format(new Date())}</span></header>
      {!user ? <section className="panel welcome"><h3>Welcome to your new workspace.</h3><p>Sign in with the Google account you want to use as the owner of this dashboard. You will connect your personal and work calendars separately afterwards.</p><button onClick={() => signInWithPopup(auth, googleProvider).catch(e => setMessage(e.message))}>Continue with Google</button></section> : <>
        <div className="toolbar"><span className="signed">Signed in as <b>{user.email}</b></span><button className="soft" onClick={() => signOut(auth)}>Sign out</button></div>
        {section === "overview" ? <>
          <section className="connect-grid">{(["personal", "work"] as Slot[]).map(slot => <article className="panel connection" key={slot}><div className="symbol">{slot === "personal" ? "♡" : "✦"}</div><div className="eyebrow">{slot === "personal" ? "PERSONAL GOOGLE" : "WORK GOOGLE"}</div><h3>{slot === "personal" ? "Personal calendar" : "Work calendar"}</h3><p>{connections[slot].connected ? `Connected: ${connections[slot].email || "Google account"}` : "Connect a separate Google account for this calendar."}</p><button onClick={() => connect(slot)} disabled={busy}>{connections[slot].connected ? "Reconnect account" : "Connect Google Calendar"}</button></article>)}</section>
          <section className="panel calendar"><div className="section-title"><div><span className="eyebrow">YOUR SCHEDULE</span><h3>Unified calendar</h3></div><div className="actions"><button className="soft" onClick={loadCalendar} disabled={busy}>Refresh events</button><button onClick={createQuickEvent} disabled={busy}>+ New event</button></div></div><p className="hint">Events from both connected calendars will appear here. Account labels and calendar colors will remain distinct.</p>{events.length ? <div className="event-list">{events.map(e => <div className="event" key={e.id}><b>{e.summary || "(No title)"}</b><span>{e.start?.dateTime ? new Date(e.start.dateTime).toLocaleString() : e.start?.date || "Time not set"}</span>{e.htmlLink && <a href={e.htmlLink} target="_blank" rel="noreferrer">Open in Google Calendar ↗</a>}</div>)}</div> : <div className="empty">Connect your calendars, then refresh to see upcoming events.</div>}</section>
          <section className="overview-grid"><article className="panel"><span className="eyebrow">YOUR FOCUS</span><h3>Goals & projects</h3><p>Keep your bigger plans visible and move them forward one step at a time.</p><button className="soft" onClick={() => setSection("goals")}>Open goals</button></article><article className="panel"><span className="eyebrow">TODAY</span><h3>Daily tasks</h3><p>Make space for the next useful thing, not a perfect day.</p><button className="soft" onClick={() => setSection("tasks")}>Open tasks</button></article></section>
        </> : section === "finances" ? <>
          <div className="finance-grid">{(["ARS", "USD"] as const).map(c => <article className="panel" key={c}><span className="eyebrow">{c} SUMMARY</span><div className="finance-number">{new Intl.NumberFormat("es-AR", { style: "currency", currency: c, maximumFractionDigits: 2 }).format((totals as any)[c].balance)}</div><p className="hint">Income {new Intl.NumberFormat("es-AR", { style: "currency", currency: c }).format((totals as any)[c].income)} · Expenses {new Intl.NumberFormat("es-AR", { style: "currency", currency: c }).format((totals as any)[c].expense)}</p></article>)}</div>
          <div className="section-toolbar"><span className="hint">Transactions are tracked separately by currency; no automatic conversion is applied.</span><button onClick={openNew}>{CONFIG.finances.add}</button></div>
          {showForm && <ItemForm fields={CONFIG.finances.fields} form={form} setForm={setForm} editing={!!editing} onSubmit={saveItem} onCancel={() => setShowForm(false)} busy={busy}/>}
          <ItemList section="finances" items={items} onEdit={openEdit} onDelete={deleteItem}/>
        </> : <>
          <div className="section-toolbar"><span className="hint">{items.length} {items.length === 1 ? "item" : "items"} saved</span><button onClick={openNew}>{CONFIG[section].add}</button></div>
          {showForm && <ItemForm fields={CONFIG[section].fields} form={form} setForm={setForm} editing={!!editing} onSubmit={saveItem} onCancel={() => setShowForm(false)} busy={busy}/>}
          {section === "tasks" && items.length > 0 && <div className="task-filters"><span className="eyebrow">TIP</span> Mark tasks complete with the checkbox. Edit any task to change its date, priority or category.</div>}
          <ItemList section={section} items={items} onEdit={openEdit} onDelete={deleteItem} onToggleTask={toggleTask}/>
        </>}
      </>}
      <p className="status">{busy ? "Working…" : message}</p><footer>Made for your real life — not an imaginary perfectly productive one. ♡</footer>
    </section>
  </main>;
}

function ItemForm({ fields, form, setForm, editing, onSubmit, onCancel, busy }: { fields: Field[]; form: Record<string, string>; setForm: (v: Record<string, string>) => void; editing: boolean; onSubmit: (e: FormEvent) => void; onCancel: () => void; busy: boolean }) {
  return <form className="panel item-form" onSubmit={onSubmit}><div className="section-title"><h3>{editing ? "Edit item" : "New item"}</h3><button type="button" className="soft" onClick={onCancel}>Cancel</button></div>
    <div className="form-grid">{fields.map(field => <label key={field.name} className={field.type === "textarea" ? "wide" : ""}>{field.label}
      {field.options ? <select value={form[field.name] || field.options[0]} onChange={e => setForm({ ...form, [field.name]: e.target.value })}>{field.options.map(option => <option key={option}>{option}</option>)}</select> : field.type === "textarea" ? <textarea rows={3} value={form[field.name] || ""} onChange={e => setForm({ ...form, [field.name]: e.target.value })}/> : <input type={field.type || "text"} placeholder={field.placeholder || ""} min={field.type === "number" ? 0 : undefined} max={field.name === "progress" ? 100 : undefined} value={form[field.name] || ""} onChange={e => setForm({ ...form, [field.name]: e.target.value })} required={field.name === "title" || field.name === "description"}/>}</label>)}</div>
    <div className="actions"><button disabled={busy} type="submit">{busy ? "Saving…" : "Save"}</button><button type="button" className="soft" onClick={onCancel}>Cancel</button></div>
  </form>;
}

function ItemList({ section, items, onEdit, onDelete, onToggleTask }: { section: Section; items: Item[]; onEdit: (item: Item) => void; onDelete: (item: Item) => void; onToggleTask?: (item: Item) => void }) {
  if (!items.length) return <div className="panel empty-state"><h3>Nothing here yet.</h3><p>Add your first item and it will be saved to your private workspace.</p></div>;
  return <div className="item-list">{items.map(item => <article className="panel item-card" key={item.id}>
    <div className="item-main">{section === "tasks" && <input aria-label="Mark task complete" type="checkbox" checked={item.status === "Done"} onChange={() => onToggleTask?.(item)}/>}<div className="item-copy"><h3 className={section === "tasks" && item.status === "Done" ? "completed" : ""}>{item.title || item.description || item.wins || "Untitled"}</h3>
      <div className="item-meta">{[item.area, item.category, item.period, item.date, item.dueDate, item.weekOf, item.priority, item.status, item.frequency, item.target].filter(Boolean).join(" · ")}</div>
      {item.notes && <p>{item.notes}</p>}{item.description && section !== "projects" && <p>{item.description}</p>}{item.nextWeek && <p><b>Next week:</b> {item.nextWeek}</p>}{item.wins && <p><b>Wins:</b> {item.wins}</p>}{item.challenges && <p><b>Challenges:</b> {item.challenges}</p>}
      {typeof item.progress === "number" && <div className="progress"><span style={{ width: `${Math.max(0, Math.min(100, item.progress))}%` }}/></div>}
      {section === "finances" && <strong className={item.kind === "Expense" ? "expense" : "income"}>{item.kind === "Expense" ? "−" : "+"} {new Intl.NumberFormat("es-AR", { style: "currency", currency: item.currency || "ARS" }).format(Number(item.amount || 0))}</strong>}
    </div></div><div className="item-actions"><button className="soft" onClick={() => onEdit(item)}>Edit</button><button className="danger" onClick={() => onDelete(item)}>Delete</button></div>
  </article>)}</div>;
}
