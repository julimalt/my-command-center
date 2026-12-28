"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { onAuthStateChanged, signInWithPopup, signOut, User } from "firebase/auth";
import { auth, googleProvider } from "@/lib/firebase";

type Slot = "personal" | "work";
type Connection = { connected: boolean; email?: string };
type CalendarEvent = { id: string; summary?: string; start?: { dateTime?: string; date?: string }; end?: { dateTime?: string; date?: string }; htmlLink?: string; source?: string };
type Item = { id: string; [key: string]: any };
type Section = "overview" | "inbox" | "workHub" | "projects" | "calendar" | "contentStudio" | "contentCalendar" | "career" | "goals" | "tasks" | "finances" | "habits" | "personal" | "weeklyReviews" | "salesforceVault" | "meetingNotes" | "followUps";
type Field = { name: string; label: string; type?: string; options?: string[]; placeholder?: string; required?: boolean };

const NAV: { id: Section; label: string; group: string }[] = [
  { id: "overview", label: "Today", group: "OVERVIEW" }, { id: "inbox", label: "Inbox", group: "OVERVIEW" },
  { id: "workHub", label: "Work Hub", group: "WORK" }, { id: "projects", label: "Projects", group: "WORK" }, { id: "calendar", label: "Calendar & meetings", group: "WORK" },
  { id: "contentStudio", label: "Content Studio", group: "WORK" }, { id: "contentCalendar", label: "Content calendar", group: "WORK" }, { id: "meetingNotes", label: "Meeting notes", group: "WORK" }, { id: "followUps", label: "Follow-ups", group: "WORK" }, { id: "salesforceVault", label: "Salesforce Vault", group: "WORK" }, { id: "career", label: "Career & growth", group: "WORK" },
  { id: "goals", label: "Goals", group: "PERSONAL" }, { id: "tasks", label: "All tasks", group: "PERSONAL" }, { id: "finances", label: "Finances", group: "PERSONAL" },
  { id: "habits", label: "Habits", group: "PERSONAL" }, { id: "personal", label: "Personal life", group: "PERSONAL" }, { id: "weeklyReviews", label: "Weekly review", group: "PERSONAL" },
];
const CONFIG: Record<Exclude<Section, "overview" | "workHub" | "calendar">, { collection: string; title: string; intro: string; add: string; fields: Field[] }> = {
  inbox: { collection: "inbox", title: "Inbox", intro: "Capture it now. Decide where it belongs later.", add: "Capture an item", fields: [
    { name: "title", label: "What do you want to remember?", placeholder: "A task, idea, request, link…", required: true },
    { name: "kind", label: "Type", options: ["To sort", "Task", "Idea", "Reminder", "Meeting note"] },
    { name: "area", label: "Area", options: ["Work", "Personal", "Arcadia Tech", "Directo", "Paddock Theory", "Career", "Other"] },
    { name: "notes", label: "Details / context", type: "textarea" },
  ] },
  projects: { collection: "projects", title: "Projects", intro: "Your work, ideas and side quests in one place.", add: "Add project", fields: [
    { name: "title", label: "Project name", required: true }, { name: "area", label: "Area", options: ["Career", "Allegro", "Arcadia Tech", "Directo", "Paddock Theory", "Personal", "Learning", "Other"] },
    { name: "scope", label: "Space", options: ["Work", "Personal"] }, { name: "status", label: "Status", options: ["Not started", "In progress", "Waiting", "On hold", "Completed"] },
    { name: "priority", label: "Priority", options: ["Low", "Medium", "High"] }, { name: "dueDate", label: "Target date", type: "date" },
    { name: "progress", label: "Progress (%)", type: "number" }, { name: "nextStep", label: "Next step", type: "textarea" }, { name: "description", label: "Description", type: "textarea" },
  ] },
  contentStudio: { collection: "contentStudio", title: "Content Studio", intro: "Ideas, drafts and publishing plans for your channels.", add: "Add content", fields: [
    { name: "title", label: "Post / content idea", required: true }, { name: "brand", label: "Brand / channel", options: ["Paddock Theory", "Arcadia Tech", "Personal brand", "Other"] },
    { name: "format", label: "Format", options: ["Carousel", "Reel / TikTok", "Static post", "Story", "Article", "Video", "Other"] },
    { name: "status", label: "Status", options: ["Idea", "Draft", "In review", "Approved", "Scheduled", "Published"] },
    { name: "publishDate", label: "Publish date", type: "date" }, { name: "platform", label: "Platform", options: ["Instagram", "TikTok", "LinkedIn", "Multiple", "Other"] },
    { name: "copy", label: "Copy / outline", type: "textarea" }, { name: "hashtags", label: "Hashtags / references" }, { name: "metrics", label: "Results / learnings", type: "textarea" },
  ] },
  salesforceVault: { collection: "salesforceVault", title: "Salesforce Vault", intro: "A searchable home for solutions, snippets and lessons learned.", add: "Save a note", fields: [
    { name: "title", label: "Topic / problem", required: true }, { name: "kind", label: "Type", options: ["Flow", "Formula", "Validation rule", "Apex / LWC", "Integration", "Security / permissions", "Reporting", "Troubleshooting", "Other"] },
    { name: "object", label: "Object / area", placeholder: "e.g. Work Order, Service Appointment" }, { name: "symptom", label: "Problem / context", type: "textarea" },
    { name: "solution", label: "Solution / steps", type: "textarea" }, { name: "snippet", label: "Code / formula / reference", type: "textarea" },
    { name: "tags", label: "Tags", placeholder: "Flow, FSL, Document Builder…" }, { name: "source", label: "Project / org", placeholder: "e.g. Allegro, Arcadia, Directo" },
  ] },
  meetingNotes: { collection: "meetingNotes", title: "Meeting notes", intro: "Decisions and action items, without losing the context.", add: "Add meeting notes", fields: [
    { name: "title", label: "Meeting", required: true }, { name: "date", label: "Date", type: "date" }, { name: "project", label: "Project / area", options: ["Allegro", "Arcadia Tech", "Directo", "Paddock Theory", "Personal", "Other"] },
    { name: "attendees", label: "Attendees" }, { name: "summary", label: "Summary / notes", type: "textarea" }, { name: "decisions", label: "Decisions", type: "textarea" },
    { name: "actions", label: "Action items", type: "textarea" }, { name: "nextMeeting", label: "Next meeting", type: "date" },
  ] },
  followUps: { collection: "followUps", title: "Follow-ups", intro: "People, answers and approvals you don't want to lose track of.", add: "Add follow-up", fields: [
    { name: "title", label: "What needs following up?", required: true }, { name: "person", label: "Person / company" }, { name: "area", label: "Area", options: ["Allegro", "Arcadia Tech", "Directo", "Paddock Theory", "Career", "Personal", "Other"] },
    { name: "sentDate", label: "Last contact", type: "date" }, { name: "followUpDate", label: "Remind me on", type: "date" },
    { name: "status", label: "Status", options: ["Waiting for reply", "Need to contact", "Follow-up sent", "Resolved"] }, { name: "nextStep", label: "Next step", type: "textarea" },
  ] },
  contentCalendar: { collection: "contentStudio", title: "Content calendar", intro: "A publishing view for Paddock Theory, Arcadia Tech and everything you create.", add: "Plan content", fields: [
    { name: "title", label: "Post / content idea", required: true }, { name: "brand", label: "Brand / channel", options: ["Paddock Theory", "Arcadia Tech", "Personal brand", "Other"] },
    { name: "format", label: "Format", options: ["Carousel", "Reel / TikTok", "Static post", "Story", "Article", "Video", "Other"] },
    { name: "status", label: "Status", options: ["Idea", "Draft", "In review", "Approved", "Scheduled", "Published"] },
    { name: "publishDate", label: "Publish date", type: "date" }, { name: "platform", label: "Platform", options: ["Instagram", "TikTok", "LinkedIn", "Multiple", "Other"] },
    { name: "copy", label: "Copy / outline", type: "textarea" }, { name: "hashtags", label: "Hashtags / references" },
  ] },
  career: { collection: "career", title: "Career & growth", intro: "Keep evidence of your progress, not just a list of certificates.", add: "Add achievement or learning", fields: [
    { name: "title", label: "Achievement / skill / certification", required: true }, { name: "kind", label: "Type", options: ["Achievement", "Certification", "Course", "Skill to develop", "Feedback", "Career goal"] },
    { name: "area", label: "Area", options: ["Salesforce", "Business Analysis", "Project Management", "AI", "Marketing", "Leadership", "Other"] },
    { name: "date", label: "Date", type: "date" }, { name: "status", label: "Status", options: ["Planned", "In progress", "Completed"] },
    { name: "impact", label: "Impact / evidence / next step", type: "textarea" },
  ] },
  goals: { collection: "goals", title: "Goals", intro: "Big intentions, broken into achievable steps.", add: "Add goal", fields: [
    { name: "title", label: "Goal", required: true }, { name: "area", label: "Area", options: ["Personal", "Career", "Finance", "Wellbeing", "Learning", "Business"] },
    { name: "period", label: "Period", options: ["2027", "Q1 2027", "Q2 2027", "Q3 2027", "Q4 2027"] }, { name: "dueDate", label: "Target date", type: "date" },
    { name: "progress", label: "Progress (%)", type: "number" }, { name: "notes", label: "Notes", type: "textarea" },
  ] },
  tasks: { collection: "tasks", title: "All tasks", intro: "A little structure, with room for real life.", add: "Add task", fields: [
    { name: "title", label: "Task", required: true }, { name: "date", label: "Due date", type: "date" },
    { name: "priority", label: "Priority", options: ["Low", "Medium", "High"] }, { name: "scope", label: "Space", options: ["Personal", "Work"] },
    { name: "category", label: "Project / category", options: ["Personal", "Allegro", "Arcadia Tech", "Directo", "Paddock Theory", "Career", "Home", "Other"] },
    { name: "status", label: "Status", options: ["To do", "In progress", "Waiting", "Done"] },
    { name: "waitingFor", label: "Waiting for (person / response)", placeholder: "e.g. Approval from…" }, { name: "followUpDate", label: "Follow-up date", type: "date" },
    { name: "notes", label: "Notes", type: "textarea" },
  ] },
  finances: { collection: "finances", title: "Finances", intro: "Track ARS and USD separately. Expected money is not the same as money received.", add: "Add transaction", fields: [
    { name: "description", label: "Description", required: true }, { name: "kind", label: "Type", options: ["Income", "Expense", "Expected income", "Upcoming payment"] },
    { name: "amount", label: "Amount", type: "number" }, { name: "currency", label: "Currency", options: ["ARS", "USD"] },
    { name: "date", label: "Date / due date", type: "date" }, { name: "category", label: "Category", options: ["Salary", "Freelance", "Housing", "Food", "Transport", "Subscriptions", "Savings", "Shopping", "Travel", "Other"] },
    { name: "recurring", label: "Frequency", options: ["One-time", "Monthly", "Quarterly", "Yearly"] }, { name: "notes", label: "Notes", type: "textarea" },
  ] },
  habits: { collection: "habits", title: "Habits", intro: "Small things, repeated gently, add up.", add: "Add habit", fields: [
    { name: "title", label: "Habit", required: true }, { name: "frequency", label: "Frequency", options: ["Daily", "Weekdays", "Weekly", "Custom"] },
    { name: "target", label: "Target", placeholder: "e.g. 20 minutes of reading" }, { name: "category", label: "Category", options: ["Wellbeing", "Learning", "Home", "Career", "Other"] },
    { name: "notes", label: "Notes", type: "textarea" },
  ] },
  personal: { collection: "personal", title: "Personal life", intro: "A little space for the things that make life yours.", add: "Add to my list", fields: [
    { name: "title", label: "Title", required: true }, { name: "kind", label: "List", options: ["Books", "Movies & series", "Wishlist", "Places to visit", "Travel ideas", "Plans", "Important dates", "Shopping", "Other"] },
    { name: "status", label: "Status", options: ["Want to", "Planned", "In progress", "Done"] }, { name: "date", label: "Date", type: "date" },
    { name: "link", label: "Link / reference" }, { name: "notes", label: "Notes", type: "textarea" },
  ] },
  weeklyReviews: { collection: "weeklyReviews", title: "Weekly review", intro: "A gentle reset: celebrate, learn and choose what matters next.", add: "Add weekly review", fields: [
    { name: "weekOf", label: "Week of", type: "date" }, { name: "wins", label: "What went well?", type: "textarea" },
    { name: "unfinished", label: "What is still open / waiting?", type: "textarea" }, { name: "energy", label: "What drained or gave me energy?", type: "textarea" },
    { name: "learned", label: "What did I learn?", type: "textarea" }, { name: "stop", label: "What can I stop doing?", type: "textarea" },
    { name: "nextWeek", label: "Three priorities for next week", type: "textarea" }, { name: "wellbeing", label: "How do I want next week to feel?", type: "textarea" },
  ] },
};

const today = () => new Date().toISOString().slice(0, 10);
const formatDate = (value?: string) => value ? new Date(`${value.slice(0,10)}T12:00:00`).toLocaleDateString("es-AR", { day:"numeric", month:"short" }) : "No date";

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [section, setSection] = useState<Section>("overview");
  const [scope, setScope] = useState<"All" | "Work" | "Personal">("All");
  const [connections, setConnections] = useState<Record<Slot, Connection>>({ personal: { connected: false }, work: { connected: false } });
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [allData, setAllData] = useState<Record<string, Item[]>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("Sign in to begin setting up your workspace.");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Item | null>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [vaultSearch, setVaultSearch] = useState("");
  const [globalSearch, setGlobalSearch] = useState("");
  const [showArchived, setShowArchived] = useState(false);

  useEffect(() => onAuthStateChanged(auth, setUser), []);
  const api = useCallback(async (path: string, init: RequestInit = {}) => {
    if (!user) throw new Error("Please sign in first.");
    const token = await user.getIdToken();
    const response = await fetch(path, { ...init, headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...(init.headers || {}) } });
    const body = await response.json(); if (!response.ok) throw new Error(body.error || "Request failed"); return body;
  }, [user]);

  const loadCollection = useCallback(async (collection: string) => {
    const result = await api(`/api/data?collection=${encodeURIComponent(collection)}`); return (result.items || []) as Item[];
  }, [api]);
  const refreshAll = useCallback(async () => {
    if (!user) return;
    try { setBusy(true); const names = ["inbox", "goals", "tasks", "projects", "habits", "finances", "weeklyReviews", "contentStudio", "career", "personal", "salesforceVault", "meetingNotes", "followUps"];
      const values = await Promise.all(names.map(async name => [name, await loadCollection(name)] as const)); setAllData(Object.fromEntries(values));
      if (section !== "overview" && section !== "workHub" && section !== "calendar") { const cfg = CONFIG[section]; setItems(Object.fromEntries(values)[cfg.collection] || []); }
    } catch (e) { setMessage(e instanceof Error ? e.message : "Could not refresh workspace."); } finally { setBusy(false); }
  }, [user, loadCollection, section]);
  useEffect(() => { if (user) refreshAll(); }, [user]);
  useEffect(() => { if (user) { api("/api/calendar/connections").then((r) => setConnections(r.connections)).catch(() => {}); const params = new URLSearchParams(window.location.search); if (params.get("calendar") === "connected") { setMessage(`${params.get("slot") || "Google"} calendar connected.`); window.history.replaceState({}, "", "/"); } } }, [user, api]);
  useEffect(() => { if (user && section !== "overview" && section !== "workHub" && section !== "calendar") { const collection = CONFIG[section].collection; loadCollection(collection).then(setItems).catch(e => setMessage(e.message)); } }, [section, user, loadCollection]);

  async function connect(slot: Slot) { try { setBusy(true); const token = await user!.getIdToken(); const response = await fetch(`/api/calendar/connect?slot=${slot}`, { headers: { Authorization: `Bearer ${token}` } }); const body = await response.json(); if (!response.ok) throw new Error(body.error || "Could not start Google authorization."); window.location.href = body.url; } catch (e) { setMessage(e instanceof Error ? e.message : "Connection failed"); setBusy(false); } }
  async function loadCalendar() { try { setBusy(true); const result = await api("/api/calendar/events"); setEvents(result.events || []); setMessage("Calendar events refreshed."); } catch (e) { setMessage(e instanceof Error ? e.message : "Could not load events"); } finally { setBusy(false); } }
  async function createQuickEvent() { const summary = window.prompt("Event title"); if (!summary) return; const start = window.prompt("Start date and time (ISO format, e.g. 2027-01-05T10:00:00-03:00)"); if (!start) return; const end = window.prompt("End date and time (ISO format)"); if (!end) return; const slot = window.prompt("Which calendar? Type personal or work", "personal"); if (slot !== "personal" && slot !== "work") return; try { setBusy(true); await api("/api/calendar/events", { method: "POST", body: JSON.stringify({ slot, summary, start, end }) }); await loadCalendar(); } catch (e) { setMessage(e instanceof Error ? e.message : "Could not create event"); setBusy(false); } }

  const activeConfig = section !== "overview" && section !== "workHub" && section !== "calendar" ? CONFIG[section] : null;
  function openNew() { setEditing(null); setForm({ date: today(), weekOf: today(), scope: section === "personal" ? "Personal" : "Work" }); setShowForm(true); }
  function openEdit(item: Item) { setEditing(item); const values: Record<string,string> = {}; activeConfig?.fields.forEach(f => values[f.name] = item[f.name] == null ? "" : String(item[f.name])); setForm(values); setShowForm(true); }
  async function saveItem(event: FormEvent) { event.preventDefault(); if (!activeConfig) return; const payload: Record<string,unknown> = { ...form }; activeConfig.fields.filter(f => f.type === "number").forEach(f => payload[f.name] = form[f.name] === "" ? 0 : Number(form[f.name]));
    try { setBusy(true); await api("/api/data", { method: editing ? "PATCH" : "POST", body: JSON.stringify(editing ? { collection: activeConfig.collection, id: editing.id, data: payload } : { collection: activeConfig.collection, data: payload }) }); setShowForm(false); setEditing(null); setMessage("Saved successfully."); const refreshed = await loadCollection(activeConfig.collection); setItems(refreshed); setAllData(prev => ({ ...prev, [activeConfig.collection]: refreshed })); } catch (e) { setMessage(e instanceof Error ? e.message : "Could not save."); } finally { setBusy(false); }
  }
  async function deleteItem(item: Item) { if (!activeConfig || !window.confirm("Delete this item? This cannot be undone.")) return; try { setBusy(true); await api("/api/data", { method: "DELETE", body: JSON.stringify({ collection: activeConfig.collection, id: item.id }) }); const refreshed = await loadCollection(activeConfig.collection); setItems(refreshed); setAllData(prev => ({ ...prev, [activeConfig.collection]: refreshed })); } catch (e) { setMessage(e instanceof Error ? e.message : "Could not delete item."); } finally { setBusy(false); } }
  async function archiveItem(item: Item) {
    if (!activeConfig) return;
    const archived = !item.archived;
    try { setBusy(true); await api("/api/data", { method: "PATCH", body: JSON.stringify({ collection: activeConfig.collection, id: item.id, data: { archived, archivedAt: archived ? new Date().toISOString() : null } }) }); const refreshed = await loadCollection(activeConfig.collection); setItems(refreshed); setAllData(prev => ({ ...prev, [activeConfig.collection]: refreshed })); setMessage(archived ? "Moved to archive." : "Restored from archive."); } catch (e) { setMessage(e instanceof Error ? e.message : "Could not archive item."); } finally { setBusy(false); }
  }
  function exportCsv() {
    const rows = sectionItems; if (!rows.length) { setMessage("There are no records to export in this view."); return; }
    const columns = Array.from(new Set(rows.flatMap(row => Object.keys(row).filter(key => key !== "id" && key !== "archivedAt"))));
    const cell = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const csv = [columns.map(cell).join(","), ...rows.map(row => columns.map(key => cell(row[key])).join(","))].join("\r\n");
    const blob = new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = `juli-hq-${section}-${today()}.csv`; a.click(); URL.revokeObjectURL(url); setMessage("CSV downloaded.");
  }
  function exportBackup() {
    const payload = { app: "JULI HQ", exportedAt: new Date().toISOString(), user: user?.email, data: Object.fromEntries(Object.entries(allData).map(([key, rows]) => [key, rows])) };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = `juli-hq-backup-${today()}.json`; a.click(); URL.revokeObjectURL(url); setMessage("Backup downloaded.");
  }
  async function toggleTask(item: Item) { try { await api("/api/data", { method:"PATCH", body:JSON.stringify({ collection:"tasks", id:item.id, data:{ status:item.status === "Done" ? "To do" : "Done" } }) }); const refreshed = await loadCollection("tasks"); setAllData(p => ({...p,tasks:refreshed})); if (section === "tasks") setItems(refreshed); } catch(e) { setMessage(e instanceof Error ? e.message : "Could not update task."); } }
  async function processInbox(item: Item) { const target = window.prompt("Move this item to: task, project, content, or career", "task"); const map: Record<string,string> = { task:"tasks", project:"projects", content:"contentStudio", career:"career" }; const collection = map[(target || "").toLowerCase()]; if (!collection) return; const payload = collection === "tasks" ? { title:item.title, notes:item.notes, category:item.area, status:"To do", scope:item.area === "Personal" ? "Personal" : "Work" } : collection === "projects" ? { title:item.title, description:item.notes, area:item.area, status:"Not started" } : collection === "contentStudio" ? { title:item.title, copy:item.notes, brand:item.area, status:"Idea" } : { title:item.title, impact:item.notes, kind:"Achievement", status:"Planned" };
    try { await api("/api/data", { method:"POST", body:JSON.stringify({collection,data:payload}) }); await api("/api/data", { method:"DELETE", body:JSON.stringify({collection:"inbox",id:item.id}) }); const [inbox,tasks,projects,contentStudio,career] = await Promise.all(["inbox","tasks","projects","contentStudio","career"].map(loadCollection)); setAllData(p=>({...p,inbox,tasks,projects,contentStudio,career})); setMessage("Inbox item moved successfully."); } catch(e) { setMessage(e instanceof Error ? e.message : "Could not process inbox item."); }
  }

  const tasks = (allData.tasks || []).filter(t => !t.archived); const projects = (allData.projects || []).filter(p => !p.archived); const todayTasks = tasks.filter(t => t.date === today() && t.status !== "Done");
  const openTasks = tasks.filter(t => t.status !== "Done"); const waiting = tasks.filter(t => t.status === "Waiting" || t.waitingFor); const taskFollowUps = tasks.filter(t => t.followUpDate && t.followUpDate <= today() && t.status !== "Done"); const followUpRecords = (allData.followUps || []).filter(f => !f.archived); const followUps = [...taskFollowUps, ...followUpRecords.filter(f => f.status !== "Resolved" && f.followUpDate && f.followUpDate <= today())];
  const visibleTasks = openTasks.filter(t => scope === "All" || t.scope === scope || (!t.scope && (scope === "Work" ? t.category !== "Personal" : t.category === "Personal")));
  const filteredProjects = projects.filter(p => scope === "All" || p.scope === scope || (!p.scope && (scope === "Work" ? p.area !== "Personal" : p.area === "Personal")));
  const finance = (allData.finances || []).filter(f => !f.archived); const sums = (currency: string) => { const rows = finance.filter(x => x.currency === currency && ["Income","Expense"].includes(x.kind)); const income = rows.filter(x=>x.kind === "Income").reduce((n,x)=>n+Number(x.amount||0),0); const expenses = rows.filter(x=>x.kind === "Expense").reduce((n,x)=>n+Number(x.amount||0),0); const expected = finance.filter(x=>x.currency===currency && ["Expected income","Upcoming payment"].includes(x.kind)).reduce((n,x)=>n+Number(x.amount||0),0); return {income,expenses,balance:income-expenses,expected}; };
  const arsSummary = sums("ARS"); const usdSummary = sums("USD");
  type SearchResult = Item & { _collection: string; title?: string; description?: string; kind?: string; status?: string };
  const searchable: SearchResult[] = Object.entries(allData).flatMap(([collection, rows]): SearchResult[] =>
    rows.filter((row: Item) => !row.archived).map((row: Item): SearchResult => ({ ...row, _collection: collection }))
  );
  const searchResults: SearchResult[] = globalSearch.trim()
    ? searchable.filter((row: SearchResult) => Object.entries(row)
        .filter(([key]) => !key.startsWith("_"))
        .map(([, value]) => typeof value === "string" || typeof value === "number" ? String(value) : "")
        .join(" ").toLowerCase().includes(globalSearch.toLowerCase())).slice(0, 12)
    : [];
  const sectionItems = items.filter(item => showArchived ? !!item.archived : !item.archived);
  const title = section === "overview" ? "A little space for big things." : section === "workHub" ? "Work Hub" : section === "calendar" ? "Calendar & meetings" : activeConfig?.title || "JULI HQ";
  const intro = section === "overview" ? "Your life and work, in one calm place." : section === "workHub" ? "Projects, next actions and the things you're waiting on." : section === "calendar" ? "Your personal and work schedules, side by side." : activeConfig?.intro || "";

  return <main className="app-shell">
    <aside className="sidebar"><div className="brand"><div className="brand-mark" aria-label="JULI HQ astral compass logo"><img src="/juli-hq-logo.png" alt="JULI HQ logo: circular astral compass with three stars" /></div><span>YOUR PERSONAL HEADQUARTERS</span><h1>JULI <i>HQ</i></h1><small>2027 · LIFE / WORK / YOU</small></div>
      { ["OVERVIEW","WORK","PERSONAL"].map(group => <div className="nav-group" key={group}><div className="nav-heading">{group}</div><nav>{NAV.filter(n=>n.group===group).map(n=><button key={n.id} className={`nav-link ${section===n.id?"selected":""}`} onClick={()=>{setSection(n.id);setShowForm(false);setShowArchived(false);}}>{n.label}</button>)}</nav></div> )}
      <p className="quote">Small steps, lovely things, big plans. ♡</p>
    </aside>
    <section className="main-content">
      <header className="page-header"><div><span className="eyebrow">LIFE · BUSINESS · PERSONAL GROWTH</span><h2>{title}</h2><p>{intro}</p></div><div className="header-right"><span className="date-pill">{new Intl.DateTimeFormat("es-AR",{weekday:"long",day:"numeric",month:"long"}).format(new Date())}</span>{user && <span className="user-pill">{user.email}</span>}</div></header>
      {!user ? <section className="panel welcome"><span className="eyebrow">WELCOME HOME</span><h3>Your life and business, in one calm place.</h3><p>Sign in with the Google account you use as the owner of this private workspace. Your calendar connections stay separate.</p><button onClick={()=>signInWithPopup(auth,googleProvider).catch(e=>setMessage(e.message))}>Continue with Google</button></section> : <>
        <div className="topbar"><span className="signed">Signed in as <b>{user.email}</b></span><div className="top-actions"><button className="button-light" onClick={exportBackup}>↓ Backup</button><button className="button-light" onClick={refreshAll} disabled={busy}>↻ Refresh</button><button className="button-light" onClick={()=>signOut(auth)}>Sign out</button></div></div>
        <div className="global-search-wrap"><input className="global-search" value={globalSearch} onChange={e=>setGlobalSearch(e.target.value)} placeholder="Search everything: tasks, meetings, Salesforce notes, ideas…" aria-label="Search all workspace data"/>{globalSearch.trim() && <div className="global-search-results">{searchResults.length ? searchResults.map(result=><button key={`${result._collection}-${result.id}`} onClick={()=>{setSection((result._collection === "contentStudio" ? "contentStudio" : result._collection) as Section);setGlobalSearch("");setShowArchived(false);}}><b>{result.title || result.description || "Untitled"}</b><span>{result._collection.replace(/([A-Z])/g," $1")} · {result.kind || result.status || "Saved item"}</span></button>) : <p>No matches found.</p>}</div>}</div>
        {section === "overview" && <>
          <section className="hero panel"><div><span className="eyebrow">A LITTLE SPACE FOR BIG THINGS</span><h3>Good things are in motion.</h3><p>One place to see what needs attention — and what can wait.</p></div><button onClick={()=>setSection("inbox")}>＋ Quick capture</button></section>
          <div className="scope-switch">{(["All","Work","Personal"] as const).map(s=><button key={s} className={scope===s?"active":""} onClick={()=>setScope(s)}>{s}</button>)}</div>
          <section className="metric-grid"><Metric label="Today's priorities" value={todayTasks.length} note="Tasks due today"/><Metric label="Open tasks" value={visibleTasks.length} note="Still in motion"/><Metric label="Waiting / follow-up" value={waiting.length+followUps.length} note="People or answers to chase"/><Metric label="Active projects" value={filteredProjects.filter(p=>p.status!=="Completed").length} note="Things you're building"/></section>
          <div className="dashboard-grid"><section className="panel"><div className="section-heading"><div><span className="eyebrow">TODAY</span><h3>Three priorities make a good day.</h3></div><button className="button-light" onClick={()=>setSection("tasks")}>All tasks ↗</button></div>{todayTasks.slice(0,5).map(t=><TaskRow key={t.id} item={t} onToggle={toggleTask}/>)}{!todayTasks.length&&<Empty text="No tasks due today. Leave a little breathing room."/>}</section>
            <section className="panel"><div className="section-heading"><div><span className="eyebrow">DON'T LET THESE SLIP</span><h3>Follow-ups</h3></div><button className="button-light" onClick={()=>setSection("workHub")}>Work Hub ↗</button></div>{followUps.slice(0,4).map(t=><div className="mini-row" key={t.id}><b>{t.title}</b><span>Follow up · {formatDate(t.followUpDate)}</span></div>)}{!followUps.length&&<Empty text="No follow-ups due. Lovely."/>}</section>
            <section className="panel"><div className="section-heading"><div><span className="eyebrow">YOUR WEEK</span><h3>Projects in motion</h3></div><button className="button-light" onClick={()=>setSection("projects")}>All projects ↗</button></div>{filteredProjects.filter(p=>p.status!=="Completed").slice(0,4).map(p=><div className="project-line" key={p.id}><div><b>{p.title}</b><span>{p.area||p.scope||"Project"} · {p.status||"In progress"}</span></div><div className="progress"><span style={{width:`${Math.max(0,Math.min(100,Number(p.progress||0)))}%`}}/></div></div>)}{!filteredProjects.length&&<Empty text="Your next project can start here."/>}</section>
            <section className="panel"><div className="section-heading"><div><span className="eyebrow">QUICK LINKS</span><h3>Jump back in</h3></div></div><div className="quick-grid">{([["Inbox","inbox"],["Content Studio","contentStudio"],["Finances","finances"],["Career & growth","career"]] as [string,Section][]).map(([label,id])=><button key={id} className="quick-link" onClick={()=>setSection(id)}>{label}<span>↗</span></button>)}</div></section></div>
          <section className="panel calendar-preview"><div className="section-heading"><div><span className="eyebrow">YOUR SCHEDULE</span><h3>Personal & work calendars</h3></div><button onClick={()=>setSection("calendar")} className="button-light">Open calendar ↗</button></div><p className="muted">Keep your two Google calendars connected without mixing their accounts.</p><div className="calendar-status"><span>♡ Personal: {connections.personal.connected?`Connected${connections.personal.email?` · ${connections.personal.email}`:""}`:"Not connected"}</span><span>✦ Work: {connections.work.connected?`Connected${connections.work.email?` · ${connections.work.email}`:""}`:"Not connected"}</span></div></section>
        </>}
        {section === "workHub" && <><div className="scope-switch">{(["All","Work","Personal"] as const).map(s=><button key={s} className={scope===s?"active":""} onClick={()=>setScope(s)}>{s}</button>)}</div><div className="metric-grid"><Metric label="Open tasks" value={visibleTasks.length} note="Across your workstreams"/><Metric label="Waiting for" value={waiting.length} note="Blocked by a response"/><Metric label="Follow-ups due" value={followUps.length} note="Time to nudge"/><Metric label="Projects" value={filteredProjects.length} note="Current workstreams"/></div><div className="dashboard-grid"><section className="panel"><div className="section-heading"><h3>Next actions</h3><button onClick={()=>setSection("tasks")} className="button-light">Manage tasks</button></div>{visibleTasks.slice(0,12).map(t=><TaskRow key={t.id} item={t} onToggle={toggleTask}/>)}</section><section className="panel"><div className="section-heading"><h3>Waiting for</h3><button onClick={()=>setSection("tasks")} className="button-light">Manage</button></div>{waiting.map(t=><div className="mini-row" key={t.id}><b>{t.title}</b><span>{t.waitingFor||"Waiting for update"} {t.followUpDate?`· Follow up ${formatDate(t.followUpDate)}`:""}</span></div>)}{!waiting.length&&<Empty text="Nothing blocked right now."/>}</section></div><section className="panel"><div className="section-heading"><h3>Project workstreams</h3><button onClick={()=>setSection("projects")}>＋ Add project</button></div>{filteredProjects.map(p=><div className="project-line" key={p.id}><div><b>{p.title}</b><span>{p.area} · {p.status} {p.dueDate?`· Due ${formatDate(p.dueDate)}`:""}</span></div><div className="progress"><span style={{width:`${Math.max(0,Math.min(100,Number(p.progress||0)))}%`}}/></div></div>)}</section></>}
        {section === "calendar" && <><section className="connect-grid">{(["personal","work"] as Slot[]).map(slot=><article className="panel connection" key={slot}><span className="eyebrow">{slot==="personal"?"PERSONAL GOOGLE":"WORK GOOGLE"}</span><h3>{slot==="personal"?"Personal calendar":"Work calendar"}</h3><p>{connections[slot].connected?`Connected: ${connections[slot].email||"Google account"}`:"Connect a separate Google account for this calendar."}</p><button onClick={()=>connect(slot)} disabled={busy}>{connections[slot].connected?"Reconnect account":"Connect Google Calendar"}</button></article>)}</section><section className="panel"><div className="section-heading"><div><span className="eyebrow">YOUR SCHEDULE</span><h3>Unified calendar</h3></div><div className="button-row"><button className="button-light" onClick={loadCalendar} disabled={busy}>Refresh events</button><button onClick={createQuickEvent} disabled={busy}>＋ New event</button></div></div><p className="muted">Events from connected calendars will appear here. Personal and work accounts remain separate.</p>{events.length?events.map(e=><div className="mini-row" key={e.id}><b>{e.summary||"(No title)"}</b><span>{e.start?.dateTime?new Date(e.start.dateTime).toLocaleString("es-AR"):e.start?.date||"Time not set"} {e.source?`· ${e.source}`:""}</span>{e.htmlLink&&<a href={e.htmlLink} target="_blank" rel="noreferrer">Open in Google Calendar ↗</a>}</div>):<Empty text="Connect your calendars, then refresh to see upcoming events."/>}</section></>}
        {activeConfig && <>{section === "finances" && <div className="metric-grid finance-metrics">{([["ARS",arsSummary],["USD",usdSummary]] as const).map(([currency,summary])=><article className="panel metric" key={currency}><span className="eyebrow">{currency} · BALANCE</span><strong>{new Intl.NumberFormat("es-AR",{style:"currency",currency,maximumFractionDigits:2}).format(summary.balance)}</strong><small>Income {new Intl.NumberFormat("es-AR",{style:"currency",currency,maximumFractionDigits:0}).format(summary.income)} · Expenses {new Intl.NumberFormat("es-AR",{style:"currency",currency,maximumFractionDigits:0}).format(summary.expenses)}</small><small>Expected / upcoming: {new Intl.NumberFormat("es-AR",{style:"currency",currency,maximumFractionDigits:0}).format(summary.expected)}</small></article>)}</div>}<div className="section-toolbar"><div><span className="muted">{sectionItems.length} {showArchived?"archived":"active"} {sectionItems.length===1?"item":"items"}</span>{section==="inbox"&&<p className="muted">Capture first. Sort when you have a moment.</p>}</div><div className="top-actions"><button className="button-light" onClick={exportCsv}>↓ CSV</button><button className="button-light" onClick={()=>setShowArchived(v=>!v)}>{showArchived?"← Active items":"View archive"}</button><button onClick={openNew}>＋ {activeConfig.add}</button></div></div>{section === "salesforceVault" && <input className="vault-search" value={vaultSearch} onChange={e=>setVaultSearch(e.target.value)} placeholder="Search solutions, objects, tags or snippets…" aria-label="Search Salesforce Vault"/>}{showForm&&<ItemForm fields={activeConfig.fields} form={form} setForm={setForm} editing={!!editing} onSubmit={saveItem} onCancel={()=>setShowForm(false)} busy={busy}/>}{section === "contentCalendar" ? <ContentSchedule items={sectionItems} onEdit={openEdit} onDelete={deleteItem} onArchive={archiveItem}/> : <ItemList section={section} items={section === "salesforceVault" && vaultSearch.trim() ? sectionItems.filter(i=>[i.title,i.kind,i.object,i.symptom,i.solution,i.snippet,i.tags,i.source].join(" ").toLowerCase().includes(vaultSearch.toLowerCase())) : sectionItems} onEdit={openEdit} onDelete={deleteItem} onArchive={archiveItem} onToggleTask={toggleTask} onProcessInbox={processInbox}/>}</>}
      </>}
      <p className="status-line">{busy?"Working…":message}</p><footer>JULI HQ · YOUR SPACE. YOUR ORBIT. ♡</footer>
    </section>
  </main>;
}

function ContentSchedule({items,onEdit,onDelete,onArchive}:{items:Item[];onEdit:(item:Item)=>void;onDelete:(item:Item)=>void;onArchive:(item:Item)=>void}){const planned=[...items].sort((a,b)=>String(a.publishDate||"9999").localeCompare(String(b.publishDate||"9999")));if(!planned.length)return <section className="panel empty-state"><h3>Your editorial calendar is clear.</h3><p>Add an idea and give it a publishing date to start planning.</p></section>;const groups=planned.reduce<Record<string,Item[]>>((acc,item)=>{const key=item.publishDate?new Date(`${item.publishDate}T12:00:00`).toLocaleDateString("es-AR",{month:"long",year:"numeric"}):"No date yet";(acc[key] ||= []).push(item);return acc;},{});return <div className="content-schedule">{Object.entries(groups).map(([month,rows])=><section className="panel" key={month}><div className="section-heading"><h3>{month}</h3><span className="eyebrow">{rows.length} {rows.length===1?"POST":"POSTS"}</span></div>{rows.map(item=><div className="content-date-row" key={item.id}><div className="content-date"><b>{item.publishDate?new Date(`${item.publishDate}T12:00:00`).getDate():"—"}</b><span>{item.publishDate?new Date(`${item.publishDate}T12:00:00`).toLocaleDateString("es-AR",{weekday:"short"}):"Draft"}</span></div><div className="content-date-copy"><b>{item.title}</b><span>{[item.brand,item.platform,item.format,item.status].filter(Boolean).join(" · ")}</span></div><div className="item-actions"><button className="button-light" onClick={()=>onEdit(item)}>Edit</button><button className="button-light" onClick={()=>onArchive(item)}>{item.archived?"Restore":"Archive"}</button><button className="button-danger" onClick={()=>onDelete(item)}>Delete</button></div></div>)}</section>)}</div>}
function Metric({label,value,note}:{label:string;value:number;note:string}){return <article className="panel metric"><span className="eyebrow">{label}</span><strong>{value}</strong><small>{note}</small></article>}
function Empty({text}:{text:string}){return <div className="empty-state">{text}</div>}
function TaskRow({item,onToggle}:{item:Item;onToggle:(item:Item)=>void}){return <div className="task-row"><input aria-label="Mark task complete" type="checkbox" checked={item.status==="Done"} onChange={()=>onToggle(item)}/><div><b className={item.status==="Done"?"completed":""}>{item.title}</b><span>{[item.category,item.priority,item.date?`Due ${formatDate(item.date)}`:""].filter(Boolean).join(" · ")}</span></div><em className={`priority ${String(item.priority||"medium").toLowerCase()}`}>{item.status||"To do"}</em></div>}
function ItemForm({fields,form,setForm,editing,onSubmit,onCancel,busy}:{fields:Field[];form:Record<string,string>;setForm:(v:Record<string,string>)=>void;editing:boolean;onSubmit:(e:FormEvent)=>void;onCancel:()=>void;busy:boolean}){return <form className="panel item-form" onSubmit={onSubmit}><div className="section-heading"><h3>{editing?"Edit item":"New item"}</h3><button type="button" className="button-light" onClick={onCancel}>Cancel</button></div><div className="form-grid">{fields.map(f=><label key={f.name} className={f.type==="textarea"?"wide":""}>{f.label}{f.options?<select value={form[f.name]||f.options[0]} onChange={e=>setForm({...form,[f.name]:e.target.value})}>{f.options.map(o=><option key={o}>{o}</option>)}</select>:f.type==="textarea"?<textarea rows={3} value={form[f.name]||""} onChange={e=>setForm({...form,[f.name]:e.target.value})}/>:<input type={f.type||"text"} placeholder={f.placeholder||""} min={f.type==="number"?0:undefined} max={f.name==="progress"?100:undefined} value={form[f.name]||""} onChange={e=>setForm({...form,[f.name]:e.target.value})} required={!!f.required}/>}</label>)}</div><div className="button-row"><button type="submit" disabled={busy}>{busy?"Saving…":"Save"}</button><button type="button" className="button-light" onClick={onCancel}>Cancel</button></div></form>}
function ItemList({section,items,onEdit,onDelete,onArchive,onToggleTask,onProcessInbox}:{section:Section;items:Item[];onEdit:(item:Item)=>void;onDelete:(item:Item)=>void;onArchive:(item:Item)=>void;onToggleTask:(item:Item)=>void;onProcessInbox:(item:Item)=>void}){if(!items.length)return <section className="panel empty-state"><h3>Nothing here yet.</h3><p>Add your first item and it will be saved to your private workspace.</p></section>;return <div className="item-list">{items.map(item=><article className="panel item-card" key={item.id}><div className="item-copy">{section==="tasks"&&<input type="checkbox" checked={item.status==="Done"} onChange={()=>onToggleTask(item)}/>}<h3 className={section==="tasks"&&item.status==="Done"?"completed":""}>{item.title||item.description||item.wins||"Untitled"}</h3><div className="item-meta">{[item.area,item.brand,item.kind,item.category,item.period,item.date?formatDate(item.date):"",item.dueDate?`Due ${formatDate(item.dueDate)}`:"",item.publishDate?`Publish ${formatDate(item.publishDate)}`:"",item.priority,item.status,item.format,item.platform,item.scope].filter(Boolean).join(" · ")}</div>{item.notes&&<p>{item.notes}</p>}{item.summary&&<p>{item.summary}</p>}{item.decisions&&<p><b>Decisions:</b> {item.decisions}</p>}{item.actions&&<p><b>Action items:</b> {item.actions}</p>}{item.solution&&<p><b>Solution:</b> {item.solution}</p>}{item.snippet&&<p><b>Snippet / reference:</b> {item.snippet}</p>}{item.symptom&&<p><b>Context:</b> {item.symptom}</p>}{item.person&&<p><b>Person:</b> {item.person}</p>}{item.attendees&&<p><b>Attendees:</b> {item.attendees}</p>}{item.object&&<p><b>Object / area:</b> {item.object}</p>}{item.source&&<p><b>Project / org:</b> {item.source}</p>}{item.tags&&<p><b>Tags:</b> {item.tags}</p>}{item.nextStep&&<p><b>Next step:</b> {item.nextStep}</p>}{item.nextMeeting&&<p><b>Next meeting:</b> {formatDate(item.nextMeeting)}</p>}{item.description&&<p>{item.description}</p>}{item.copy&&<p>{item.copy}</p>}{item.impact&&<p>{item.impact}</p>}{item.nextStep&&<p><b>Next step:</b> {item.nextStep}</p>}{item.nextMeeting&&<p><b>Next meeting:</b> {formatDate(item.nextMeeting)}</p>}{item.waitingFor&&<p><b>Waiting for:</b> {item.waitingFor}</p>}{item.followUpDate&&<p><b>Follow-up:</b> {formatDate(item.followUpDate)}</p>}{item.wins&&<p><b>Wins:</b> {item.wins}</p>}{item.challenges&&<p><b>Challenges:</b> {item.challenges}</p>}{typeof item.progress==="number"&&<div className="progress"><span style={{width:`${Math.max(0,Math.min(100,item.progress))}%`}}/></div>}{section==="finances"&&<strong className={item.kind?.includes("Expense")||item.kind==="Upcoming payment"?"expense":"income"}>{item.kind} · {new Intl.NumberFormat("es-AR",{style:"currency",currency:item.currency||"ARS"}).format(Number(item.amount||0))}</strong>}{item.link&&<a href={item.link} target="_blank" rel="noreferrer">Open reference ↗</a>}</div><div className="item-actions">{section==="inbox"&&<button className="button-light" onClick={()=>onProcessInbox(item)}>Sort / move</button>}<button className="button-light" onClick={()=>onEdit(item)}>Edit</button><button className="button-light" onClick={()=>onArchive(item)}>{item.archived?"Restore":"Archive"}</button><button className="button-danger" onClick={()=>onDelete(item)}>Delete</button></div></article>)}</div>}
