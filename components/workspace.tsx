"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  ArrowLeft, Bell, Camera, Check, CheckCheck, CircleHelp, FilePlus2,
  ImagePlus, LogOut, MessageCircle, MessageSquare, MoreHorizontal, Paperclip,
  Radio, RefreshCw, Search, Send, Settings, ShieldCheck, Smartphone, Users, X
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Chat = { chat_id: string; title: string | null; unread_count: number; last_message_preview: string | null; last_message_at?: string | null; archived?: boolean; contact_type?: string };
type Message = { provider_message_id: string; chat_id: string; direction: string; message_type: string; text_content: string | null; media_url: string | null; media_mime_type: string | null; status: string | null; provider_timestamp: string | null; sender_name?: string | null };
type Contact = { chat_id: string; display_name: string; phone_number: string; contact_type: string };

type Section = "chats" | "contacts" | "status" | "settings";
const initials = (value: string) => value.replace(/@.*$/, "").trim().split(/[\s+_-]+/).slice(0, 2).map((part) => part[0] ?? "").join("").toUpperCase() || "?";
const timeLabel = (value: string | null) => value ? new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";

export default function Workspace({ email, displayName, role, signOutAction }: { email: string; displayName: string; role: string; signOutAction: () => Promise<void> }) {
  const [section, setSection] = useState<Section>("chats");
  const [chats, setChats] = useState<Chat[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [filter, setFilter] = useState("");
  const [chatFilter, setChatFilter] = useState<"all" | "unread" | "groups">("all");
  const [draft, setDraft] = useState("");
  const [connection, setConnection] = useState("Checking");
  const [busy, setBusy] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [account, setAccount] = useState<Record<string, unknown> | null>(null);
  const [statusCaption, setStatusCaption] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"agent" | "admin">("agent");
  const [inviteBusy, setInviteBusy] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [mobileConversation, setMobileConversation] = useState(false);
  const supabase = useMemo(() => createClient(), []);
  const fileRef = useRef<HTMLInputElement>(null);
  const pictureRef = useRef<HTMLInputElement>(null);
  const statusFileRef = useRef<HTMLInputElement>(null);

  const sync = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/green/chats", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || "Could not synchronize chats.");
      const rows = (result.data ?? []) as Chat[];
      setChats(rows);
      setActive((current) => current ?? rows[0]?.chat_id ?? null);
      const stateResponse = await fetch("/api/green/state", { cache: "no-store" });
      const stateResult = await stateResponse.json();
      setConnection(stateResult.ok ? String(stateResult.data?.stateInstance ?? "Unknown") : "Unavailable");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "WhatsApp connection could not be reached.");
      setConnection("Unavailable");
    } finally {
      setBusy(false);
    }
  }, []);

  const loadMessages = useCallback(async (chatId: string) => {
    try {
      const history = await fetch("/api/green/history", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chatId, count: 100 }) });
      const historyResult = await history.json();
      if (!history.ok || !historyResult.ok) throw new Error(historyResult.error || "Message history could not be synchronized.");
      const response = await fetch("/api/green/messages?chatId=" + encodeURIComponent(chatId), { cache: "no-store" });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || "Messages could not be loaded.");
      setMessages((result.data ?? []) as Message[]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Messages could not be loaded.");
      setMessages([]);
    }
  }, []);

  const loadContacts = useCallback(async () => {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/green/contacts", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || "Contacts could not be synchronized.");
      setContacts((result.data ?? []) as Contact[]);
      setNotice(`Synchronized ${result.count ?? result.data?.length ?? 0} contacts.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Contacts could not be loaded.");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => { void sync(); }, [sync]);
  useEffect(() => { if (active) void loadMessages(active); else setMessages([]); }, [active, loadMessages]);
  useEffect(() => {
    const channel = supabase.channel("frwhatsapp-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, () => { if (active) void loadMessages(active); })
      .on("postgres_changes", { event: "*", schema: "public", table: "chats" }, () => { void sync(); })
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [supabase, active, loadMessages, sync]);

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!active || !draft.trim() || sending) return;
    const message = draft.trim();
    setSending(true);
    setError("");
    const response = await fetch("/api/green/send", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chatId: active, message }) });
    const result = await response.json();
    if (!response.ok || !result.ok) {
      setError(result.error || "Message was not sent.");
      setSending(false);
      return;
    }
    setDraft("");
    if (result.warning) setNotice(result.warning);
    await loadMessages(active);
    setSending(false);
  }

  async function loadAccount() {
    const response = await fetch("/api/green/account", { cache: "no-store" });
    const result = await response.json();
    if (!response.ok || !result.ok) throw new Error(result.error || "WhatsApp account settings are unavailable.");
    setAccount(result.data);
  }

  async function pullNotification() {
    setNotice("Checking the incoming notification queue…");
    try {
      const response = await fetch("/api/green/notifications/pull", { method: "POST" });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || "Notification retrieval failed.");
      setNotice(result.data.received ? "A notification was processed and acknowledged." : "There are no queued notifications.");
      if (active) await loadMessages(active);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Notification retrieval failed.");
    }
  }

  async function uploadFile(file: File) {
    if (!active) return;
    const form = new FormData();
    form.set("chatId", active);
    form.set("file", file);
    const response = await fetch("/api/green/files", { method: "POST", body: form });
    const result = await response.json();
    if (!response.ok || !result.ok) throw new Error(result.error || "Attachment could not be sent.");
    setNotice(result.warning || "Attachment accepted by GREEN-API.");
    await loadMessages(active);
  }

  async function updatePicture(file: File) {
    const form = new FormData();
    form.set("file", file);
    const response = await fetch("/api/green/profile-picture", { method: "POST", body: form });
    const result = await response.json();
    if (!response.ok || !result.ok) throw new Error(result.error || "Profile picture could not be updated.");
    setNotice("WhatsApp profile picture updated.");
    await loadAccount();
  }

  async function publishStatus(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const file = statusFileRef.current?.files?.[0];
    if (!file) throw new Error("Choose an image or MP4 video first.");
    const form = new FormData();
    form.set("file", file);
    form.set("caption", statusCaption);
    form.set("participants", "[]");
    const response = await fetch("/api/green/status", { method: "POST", body: form });
    const result = await response.json();
    if (!response.ok || !result.ok) throw new Error(result.error || "Status could not be published.");
    setNotice("GREEN-API accepted the media status. Confirm publication in the linked WhatsApp account.");
    if (statusFileRef.current) statusFileRef.current.value = "";
    setStatusCaption("");
  }

  async function inviteUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setInviteBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/invite", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: inviteEmail, role: inviteRole }) });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || "Invitation could not be sent.");
      setNotice(`Workspace invitation sent to ${inviteEmail}.`);
      setInviteEmail("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Invitation failed.");
    } finally {
      setInviteBusy(false);
    }
  }

  const selectedChat = chats.find((chat) => chat.chat_id === active);
  const visibleChats = chats.filter((chat) => {
    const matchesSearch = (chat.title ?? chat.chat_id).toLowerCase().includes(filter.toLowerCase()) || chat.chat_id.toLowerCase().includes(filter.toLowerCase());
    const matchesTab = chatFilter === "all" || (chatFilter === "unread" ? chat.unread_count > 0 : chat.contact_type === "group" || chat.chat_id.endsWith("@g.us"));
    return matchesSearch && matchesTab && !chat.archived;
  });
  const unreadTotal = chats.reduce((sum, chat) => sum + (chat.unread_count || 0), 0);

  return (
    <main className={`workspace ${mobileConversation ? "mobile-open" : ""}`}>
      <aside className="rail">
        <span className="brand-mark" role="img" aria-label="FRWhatsApp app icon" />
        <div className="rail-divider" />
        <button className={`rail-button ${section === "chats" ? "current" : ""}`} onClick={() => { setSection("chats"); setMobileConversation(false); }} aria-label="Chats" title="Chats"><MessageSquare /></button>
        <button className={`rail-button ${section === "contacts" ? "current" : ""}`} onClick={() => { setSection("contacts"); setMobileConversation(false); void loadContacts(); }} aria-label="Contacts" title="Contacts"><Users /></button>
        <button className={`rail-button ${section === "status" ? "current" : ""}`} onClick={() => { setSection("status"); setMobileConversation(false); }} aria-label="Status" title="Status"><Radio /></button>
        <div className="rail-spacer" />
        <button className={`rail-button ${section === "settings" ? "current" : ""}`} onClick={() => { setSection("settings"); setMobileConversation(false); void loadAccount().catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Account settings unavailable.")); }} aria-label="Settings" title="Settings"><Settings /></button>
        <form action={signOutAction}><button className="rail-button" aria-label="Sign out" title="Sign out"><LogOut /></button></form>
      </aside>

      {section === "chats" ? (
        <>
          <section className="inbox">
            <header className="inbox-head">
              <div><p className="eyebrow">YOUR WORKSPACE</p><h1>Messages</h1></div>
              <button className="icon-button" onClick={() => void sync()} disabled={busy} aria-label="Refresh conversations"><RefreshCw className={busy ? "spin" : ""} size={17} /></button>
            </header>
            <div className="connection-line"><span className={connection.toLowerCase() === "connected" || connection.toLowerCase() === "authorized" ? "dot live" : "dot"} /> <span>WhatsApp</span><b>{connection}</b></div>
            <label className="search-box"><Search size={17} /><input value={filter} onChange={(event) => setFilter(event.target.value)} placeholder="Search conversations" /></label>
            <div className="filter-row">
              <button className={chatFilter === "all" ? "filter active-filter" : "filter"} onClick={() => setChatFilter("all")}>All <span>{chats.length}</span></button>
              <button className={chatFilter === "unread" ? "filter active-filter" : "filter"} onClick={() => setChatFilter("unread")}>Unread <span>{unreadTotal}</span></button>
              <button className={chatFilter === "groups" ? "filter active-filter" : "filter"} onClick={() => setChatFilter("groups")}>Groups</button>
            </div>
            <div className="conversation-list">
              {busy && chats.length === 0 ? <div className="list-state"><RefreshCw className="spin" /><span>Connecting to WhatsApp…</span></div> : null}
              {!busy && visibleChats.length === 0 ? <div className="list-state"><MessageCircle /><b>{filter || chatFilter !== "all" ? "No matching conversations" : "Your inbox is empty"}</b><span>{filter || chatFilter !== "all" ? "Try another search or filter." : "Conversations from your linked WhatsApp account will appear here."}</span></div> : null}
              {visibleChats.map((chat) => (
                <button key={chat.chat_id} className={`chat-row ${active === chat.chat_id ? "selected" : ""}`} onClick={() => { setActive(chat.chat_id); setMobileConversation(true); setError(""); }}>
                  <span className="avatar">{initials(chat.title || chat.chat_id)}</span>
                  <span className="chat-copy"><span className="chat-title">{chat.title || chat.chat_id}</span><span className="chat-preview">{chat.last_message_preview || "Open conversation"}</span></span>
                  <span className="chat-meta">{chat.last_message_at ? <time className="chat-time">{timeLabel(chat.last_message_at)}</time> : null}{chat.unread_count > 0 ? <span className="unread-count">{chat.unread_count}</span> : null}</span>
                </button>
              ))}
            </div>
            <footer className="profile-footer"><span className="profile-avatar">{initials(displayName || email)}</span><span className="profile-copy"><b>{displayName || email.split("@")[0]}</b><small>{email}</small></span><span className="role-chip">{role === "admin" ? "Admin" : "Agent"}</span></footer>
          </section>

          <section className="conversation">
            {active ? (
              <>
                <header className="conversation-head">
                  <button className="back-button" onClick={() => setMobileConversation(false)} aria-label="Back to conversations"><ArrowLeft /></button>
                  <span className="avatar head-avatar">{initials(selectedChat?.title || active)}</span>
                  <div className="head-person"><b>{selectedChat?.title || active}</b><small>{active}</small></div>
                  <div className="head-actions">
                    <button className="icon-button" title="Retrieve notifications" onClick={() => void pullNotification()}><Bell size={17} /></button>
                    <button className="icon-button" title="Contact details" onClick={() => setShowDetails((value) => !value)}><MoreHorizontal size={19} /></button>
                  </div>
                </header>
                {showDetails ? <div className="details-strip"><div><span>Contact ID</span><b>{active}</b></div><button onClick={() => void loadAccount().then(() => setShowDetails(false)).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Account details unavailable."))}>View linked account</button><button className="icon-button" onClick={() => setShowDetails(false)} aria-label="Close details"><X size={16} /></button></div> : null}
                <div className="message-scroll">
                  <div className="day-divider"><span>Conversation history</span></div>
                  {messages.length === 0 ? <div className="empty-conversation"><span className="empty-icon"><MessageCircle /></span><b>No messages to display</b><p>When this contact sends or receives messages, the conversation history will appear here.</p></div> : messages.map((message) => (
                    <div key={message.provider_message_id} className={`message-line ${message.direction === "outgoing" ? "outgoing" : ""}`}>
                      <div className="message-bubble">
                        {message.text_content ? <p>{message.text_content}</p> : <p className="attachment-label">{message.message_type === "unknown" ? "Unsupported message format" : `[${message.message_type}]`}</p>}
                        {message.media_url && message.media_mime_type?.startsWith("image/") ? <a className="media-preview-link" href={message.media_url} target="_blank" rel="noreferrer"><img className="message-image" src={message.media_url} alt="Image attachment" loading="lazy" /></a> : null}{message.media_url && message.media_mime_type?.startsWith("video/") ? <video className="message-video" src={message.media_url} controls preload="metadata" /> : null}{message.media_url && message.media_mime_type?.startsWith("audio/") ? <audio className="message-audio" src={message.media_url} controls preload="metadata" /> : null}{message.media_url && !message.media_mime_type?.startsWith("image/") && !message.media_mime_type?.startsWith("video/") && !message.media_mime_type?.startsWith("audio/") ? <a className="attachment-link" href={message.media_url} target="_blank" rel="noreferrer" download><FilePlus2 size={15} /> Download attachment</a> : null}
                        <div className="message-meta"><time>{timeLabel(message.provider_timestamp)}</time>{message.direction === "outgoing" ? (message.status === "read" ? <CheckCheck size={13} /> : <Check size={13} />) : null}</div>
                      </div>
                    </div>
                  ))}
                </div>
                <form className="composer" onSubmit={sendMessage}>
                  <button type="button" className="composer-tool" onClick={() => fileRef.current?.click()} aria-label="Attach file"><Paperclip size={19} /></button>
                  <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Write a message…" maxLength={4096} aria-label="Message" />
                  <input ref={fileRef} type="file" hidden onChange={(event) => { const file = event.target.files?.[0]; if (file) void uploadFile(file).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Attachment failed.")); event.currentTarget.value = ""; }} />
                  <button className="send-button" type="submit" disabled={!draft.trim() || sending} aria-label="Send message">{sending ? <RefreshCw className="spin" size={17} /> : <Send size={17} />}</button>
                </form>
                <p className="composer-note">Messages are sent through your linked WhatsApp account.</p>
              </>
            ) : (
              <div className="welcome-state"><span className="welcome-logo" role="img" aria-label="FRWhatsApp app icon" /><p className="eyebrow">FRWHATSAPP WORKSPACE</p><h2>Keep every conversation moving.</h2><p>Choose a conversation to read messages and reply from your connected WhatsApp account.</p><div className="welcome-foot"><ShieldCheck size={15} /> Private workspace · Connected account</div></div>
            )}
          </section>
        </>
      ) : null}

      {section === "contacts" ? (
        <section className="page-panel">
          <header className="page-heading"><div><p className="eyebrow">PEOPLE</p><h1>Contacts</h1><p>People and groups available from your linked WhatsApp account.</p></div><button className="primary-button" onClick={() => void loadContacts()} disabled={busy}><RefreshCw size={16} className={busy ? "spin" : ""} /> Sync contacts</button></header>
          <label className="search-box page-search"><Search size={17} /><input value={filter} onChange={(event) => setFilter(event.target.value)} placeholder="Search contacts" /></label>
          <div className="contact-list">{contacts.filter((contact) => (contact.display_name + contact.phone_number).toLowerCase().includes(filter.toLowerCase())).map((contact) => <button key={contact.chat_id} className="contact-row" onClick={() => { setSection("chats"); setActive(contact.chat_id); setMobileConversation(true); }}><span className="avatar">{initials(contact.display_name)}</span><span className="contact-copy"><b>{contact.display_name || contact.phone_number}</b><small>{contact.phone_number || contact.chat_id}</small></span><MessageCircle size={17} /></button>)}{contacts.length === 0 || !contacts.some((contact) => (contact.display_name + contact.phone_number).toLowerCase().includes(filter.toLowerCase())) ? <div className="panel-empty"><Users /><b>{contacts.length === 0 ? "No contacts synchronized yet" : "No matching contacts"}</b><p>{contacts.length === 0 ? "Sync contacts to load the names and numbers available from your WhatsApp account." : "Try a different name or phone number."}</p><button className="primary-button" onClick={() => void loadContacts()} disabled={busy}>Sync contacts</button></div> : null}</div>
        </section>
      ) : null}

      {section === "status" ? (
        <section className="page-panel">
          <header className="page-heading"><div><p className="eyebrow">WHATSAPP UPDATES</p><h1>Status</h1><p>Publish a photo or short video to your WhatsApp status.</p></div></header>
          <div className="status-layout">
            <div className="settings-card status-card"><div className="card-icon"><Radio /></div><h2>Share an update</h2><p>Choose an image or MP4 video. The current publishing flow shares the update with all contacts.</p><form className="stack-form" onSubmit={(event) => void publishStatus(event).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Status could not be published."))}><label className="upload-zone"><ImagePlus /><b>Select media</b><span>Image or MP4 · Maximum 100 MB</span><input ref={statusFileRef} type="file" accept="image/*,video/mp4" required /></label><label className="field-label">Caption <input value={statusCaption} onChange={(event) => setStatusCaption(event.target.value)} maxLength={1024} placeholder="Add a caption (optional)" /></label><button className="primary-button" type="submit"><Send size={16} /> Publish status</button></form></div>
            <div className="settings-card status-guidance"><h3>Before you publish</h3><ul><li>Use a vertical 9:16 image for the best display.</li><li>Only image files and MP4 video are supported.</li><li>GREEN-API must have media status access enabled for your instance.</li><li>Confirm the update appears in WhatsApp after the API accepts it.</li></ul></div>
          </div>
        </section>
      ) : null}

      {section === "settings" ? (
        <section className="page-panel">
          <header className="page-heading"><div><p className="eyebrow">WORKSPACE CONTROL</p><h1>Settings</h1><p>Manage your connected account and workspace access.</p></div><button className="secondary-button" onClick={() => void loadAccount().catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Account settings unavailable."))}><RefreshCw size={16} /> Refresh</button></header>
          <div className="settings-grid">
            <div className="settings-card"><div className="card-heading"><span className="card-icon"><Smartphone /></span><div><h2>Linked WhatsApp account</h2><p>Connection and device information from GREEN-API.</p></div></div>{account ? <div className="account-data"><div><span>Phone number</span><b>{String(account.phone || "Not available")}</b></div><div><span>Instance state</span><b>{String(account.stateInstance || connection)}</b></div><div><span>History synchronization</span><b>{String(account.historySyncProgress ?? "—")}%</b></div><div><span>Device</span><b>{String(account.deviceId || "Not reported")}</b></div></div> : <div className="inline-empty">Account details have not been loaded.</div>}<button className="secondary-button" onClick={() => void loadAccount().catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Account settings unavailable."))}>Load account details</button><div className="settings-divider" /><button className="secondary-button" onClick={() => pictureRef.current?.click()}><Camera size={16} /> Update WhatsApp profile photo</button><input ref={pictureRef} type="file" accept="image/jpeg" hidden onChange={(event) => { const file = event.target.files?.[0]; if (file) void updatePicture(file).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "Profile photo update failed.")); event.currentTarget.value = ""; }} /></div>
            <div className="settings-card"><div className="card-heading"><span className="card-icon"><ShieldCheck /></span><div><h2>Your workspace profile</h2><p>Signed-in account and access level.</p></div></div><div className="account-data"><div><span>Name</span><b>{displayName || "Not set"}</b></div><div><span>Email</span><b>{email}</b></div><div><span>Role</span><b>{role === "admin" ? "Administrator" : "Agent"}</b></div></div><p className="settings-footnote">Workspace access is invitation-only. Contact an administrator if you need a role change.</p></div>
            {role === "admin" ? <div className="settings-card invite-card"><div className="card-heading"><span className="card-icon"><Users /></span><div><h2>Invite a teammate</h2><p>Send an invitation to an agent or administrator.</p></div></div><form className="stack-form" onSubmit={inviteUser}><label className="field-label">Work email<input type="email" required value={inviteEmail} onChange={(event) => setInviteEmail(event.target.value)} placeholder="name@company.com" /></label><label className="field-label">Workspace role<select value={inviteRole} onChange={(event) => setInviteRole(event.target.value as "agent" | "admin")}><option value="agent">Agent</option><option value="admin">Administrator</option></select></label><button className="primary-button" type="submit" disabled={inviteBusy}>{inviteBusy ? "Sending invitation…" : "Send invitation"} <Send size={15} /></button></form></div> : null}
          </div>
        </section>
      ) : null}

      {notice ? <div className="toast"><Check size={15} />{notice}<button onClick={() => setNotice("")} aria-label="Dismiss notice"><X size={14} /></button></div> : null}
      {error ? <div className="toast error-toast"><CircleHelp size={15} />{error}<button onClick={() => setError("")} aria-label="Dismiss error"><X size={14} /></button></div> : null}
      <style jsx>{`
        .workspace{height:100dvh;min-height:600px;display:flex;overflow:hidden;background:#0c0e10;color:#f2f4f5;font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
        .rail{width:72px;flex:none;background:#090b0d;border-right:1px solid #202428;display:flex;align-items:center;flex-direction:column;padding:18px 0;gap:10px;z-index:3}
        .brand-mark{width:42px;height:42px;border-radius:13px;overflow:hidden;margin-bottom:10px;border:1px solid #292e32}.brand-mark{background:url("/frwhatsapp-icon.png") center/cover no-repeat}.rail-divider{width:28px;height:1px;background:#252a2e;margin:2px 0 8px}
        .rail-button{width:42px;height:42px;border:0;border-radius:12px;background:transparent;color:#8c969d;display:grid;place-items:center;transition:.18s}.rail-button :global(svg){width:19px;height:19px;stroke-width:1.8}.rail-button:hover{background:#1b2024;color:#fff}.rail-button:focus-visible,.icon-button:focus-visible,.filter:focus-visible,.chat-row:focus-visible,.primary-button:focus-visible,.secondary-button:focus-visible,.composer-tool:focus-visible,.send-button:focus-visible{outline:2px solid #e5e9eb;outline-offset:2px}.rail-button.current{background:#20262b;color:#fff;box-shadow:inset 2px 0 #f5f6f7}.rail-spacer{flex:1}
        .inbox{width:360px;flex:none;display:flex;flex-direction:column;background:#101316;border-right:1px solid #252a2e;min-width:0}
        .inbox-head{padding:26px 22px 18px;display:flex;align-items:center;justify-content:space-between}.eyebrow{margin:0 0 7px;color:#778189;font-size:10px;font-weight:750;letter-spacing:.16em}.inbox-head h1,.page-heading h1{font-size:25px;letter-spacing:-.045em;margin:0;font-weight:680}
        .icon-button{width:36px;height:36px;border:1px solid #282e33;background:#171b1f;border-radius:10px;color:#aab3b9;display:grid;place-items:center}.icon-button:hover{background:#252b30;color:white}.icon-button:disabled{opacity:.5}
        .connection-line{margin:0 22px 15px;display:flex;align-items:center;gap:8px;color:#929da4;font-size:11px}.connection-line b{font-weight:550;color:#c3cbd0;margin-left:auto;text-transform:capitalize}.dot{width:7px;height:7px;border-radius:50%;background:#9b7474}.dot.live{background:#e5e9eb;box-shadow:0 0 0 3px #e5e9eb1c}
        .search-box{height:42px;margin:0 16px 14px;padding:0 12px;display:flex;align-items:center;gap:9px;border:1px solid #292f34;background:#191e22;border-radius:10px;color:#78848c}.search-box:focus-within{border-color:#606a71}.search-box input{min-width:0;flex:1;border:0;outline:0;background:transparent;color:#f2f4f5;font-size:12px}.search-box input::placeholder{color:#707b82}.search-box kbd{font-size:9px;color:#778189;border:1px solid #343b40;border-radius:4px;padding:3px 5px}
        .filter-row{display:flex;gap:6px;padding:0 16px 12px;border-bottom:1px solid #252a2e}.filter{border:1px solid transparent;background:transparent;color:#89949b;padding:7px 10px;border-radius:7px;font-size:11px}.filter span{margin-left:5px;color:#66727a}.filter.active-filter{background:#242a2f;border-color:#343b40;color:#f4f5f6}
        .conversation-list{flex:1;overflow:auto;padding:7px 9px}.chat-row{width:100%;display:flex;align-items:center;gap:12px;padding:11px 9px;border:1px solid transparent;border-radius:10px;background:transparent;color:inherit;text-align:left}.chat-row:hover{background:#1a1f23}.chat-row.selected{background:#20262b;border-color:#30373c}.avatar{width:43px;height:43px;flex:none;border-radius:50%;display:grid;place-items:center;background:#30383e;color:#e6eaec;font-size:12px;font-weight:650;letter-spacing:.03em}.chat-copy{min-width:0;flex:1;display:flex;flex-direction:column;gap:5px}.chat-title{font-size:12px;font-weight:620;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.chat-preview{font-size:11px;color:#8b969d;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.chat-meta{align-self:flex-start;display:flex;align-items:flex-end;flex-direction:column;gap:7px;min-width:24px}.chat-time{font-size:9px;color:#77838a;white-space:nowrap}.unread-count{display:grid;place-items:center;min-width:18px;height:18px;padding:0 5px;border-radius:20px;background:#dce2e5;color:#101417;font-size:10px;font-weight:750}
        .profile-footer{min-height:70px;padding:12px 15px;border-top:1px solid #252a2e;display:flex;align-items:center;gap:10px}.profile-avatar{width:34px;height:34px;border-radius:50%;background:#30383e;display:grid;place-items:center;font-size:10px;font-weight:700}.profile-copy{min-width:0;flex:1;display:flex;flex-direction:column;gap:3px}.profile-copy b{font-size:11px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.profile-copy small{font-size:10px;color:#7f8a91;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.role-chip{font-size:9px;color:#aeb7bd;border:1px solid #343b40;border-radius:5px;padding:4px 6px}
        .conversation{min-width:0;flex:1;display:flex;flex-direction:column;position:relative;background:#0c0f11}.conversation-head{height:76px;flex:none;border-bottom:1px solid #252a2e;display:flex;align-items:center;gap:12px;padding:0 28px;background:#111518}.head-avatar{width:39px;height:39px}.head-person{min-width:0;flex:1;display:flex;flex-direction:column;gap:5px}.head-person b{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.head-person small{font-size:10px;color:#849098;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.head-actions{display:flex;gap:7px}.back-button{display:none}
        .message-scroll{flex:1;overflow:auto;padding:28px clamp(18px,6vw,92px);display:flex;flex-direction:column;gap:10px;background-image:radial-gradient(#ffffff09 .7px,transparent .7px);background-size:24px 24px}.day-divider{display:flex;justify-content:center;margin:0 0 15px}.day-divider span{font-size:10px;color:#7f8b92;border:1px solid #252c30;background:#14191c;padding:6px 11px;border-radius:20px}.message-line{display:flex;justify-content:flex-start}.message-line.outgoing{justify-content:flex-end}.message-bubble{max-width:min(70%,560px);min-width:90px;padding:10px 12px 7px;background:#1b2226;border:1px solid #252d32;border-radius:4px 13px 13px 13px;box-shadow:0 3px 12px #0002}.outgoing .message-bubble{background:#202a2b;border-color:#2b3838;border-radius:13px 4px 13px 13px}.message-bubble p{margin:0;font-size:13px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere}.message-bubble .attachment-label{color:#a8b2b8}.message-meta{display:flex;justify-content:flex-end;align-items:center;gap:4px;margin-top:5px;color:#7f8b91;font-size:9px}.attachment-link{display:flex;align-items:center;gap:6px;margin-top:9px;color:#d5dde1;font-size:11px;text-decoration:underline;text-underline-offset:3px}.media-preview-link{display:block;margin-top:8px;max-width:min(100%,360px);overflow:hidden;border-radius:9px}.message-image{display:block;max-width:100%;max-height:360px;object-fit:contain;border-radius:9px}.message-video{display:block;width:min(100%,360px);max-height:360px;margin-top:8px;border-radius:9px;background:#050607}.message-audio{display:block;width:min(100%,300px);margin-top:8px}
        .empty-conversation{margin:auto;max-width:310px;text-align:center;color:#8a969d;display:flex;align-items:center;flex-direction:column;gap:10px}.empty-conversation b{font-size:14px;color:#dfe3e5}.empty-conversation p{font-size:12px;line-height:1.65;margin:0}.empty-icon{width:54px;height:54px;display:grid;place-items:center;border:1px solid #2c3439;border-radius:18px;color:#b9c2c7}.empty-icon :global(svg){width:23px;height:23px}
        .composer{margin:0 28px;padding:9px 10px;display:flex;align-items:center;gap:10px;border:1px solid #30383d;border-radius:12px;background:#171c20}.composer:focus-within{border-color:#59636a}.composer input{min-width:0;flex:1;background:transparent;border:0;outline:0;color:#f2f4f5;font-size:13px}.composer input::placeholder{color:#78848b}.composer-tool{width:34px;height:34px;border:0;background:transparent;color:#929da4;display:grid;place-items:center}.composer-tool:hover{color:#fff}.send-button{width:35px;height:35px;border:0;border-radius:9px;background:#e9edef;color:#111518;display:grid;place-items:center}.send-button:disabled{opacity:.4}.composer-note{text-align:center;color:#606d74;font-size:9px;margin:8px 0 16px}
        .welcome-state{margin:auto;max-width:440px;padding:32px;text-align:center;display:flex;align-items:center;flex-direction:column}.welcome-logo{width:72px;height:72px;border-radius:21px;background:url("/frwhatsapp-icon.png") center/cover no-repeat;margin-bottom:25px;border:1px solid #333a3f}.welcome-state h2{font-size:28px;letter-spacing:-.05em;margin:3px 0 10px}.welcome-state>p:not(.eyebrow){max-width:340px;color:#8c989f;font-size:13px;line-height:1.7;margin:0}.welcome-foot{display:flex;align-items:center;gap:7px;margin-top:27px;color:#87939a;font-size:10px}
        .details-strip{display:flex;align-items:center;gap:18px;padding:12px 24px;border-bottom:1px solid #252a2e;background:#151a1d}.details-strip div{display:flex;flex-direction:column;gap:4px;min-width:0;flex:1}.details-strip span{font-size:9px;color:#79858c}.details-strip b{font-size:11px;overflow-wrap:anywhere}.details-strip>button:not(.icon-button){border:1px solid #353e43;background:#20262a;color:#d9dfe2;border-radius:7px;padding:7px 10px;font-size:10px}
        .page-panel{min-width:0;flex:1;overflow:auto;padding:42px clamp(22px,5vw,72px);background:#0c0f11}.page-heading{display:flex;align-items:center;justify-content:space-between;gap:20px;margin-bottom:28px}.page-heading>div>p:last-child{color:#89959c;font-size:12px;margin:9px 0 0}.primary-button,.secondary-button{min-height:39px;padding:0 13px;border-radius:8px;display:inline-flex;align-items:center;justify-content:center;gap:8px;font-size:11px;font-weight:650}.primary-button{background:#e9edef;color:#111518;border:1px solid #e9edef}.primary-button:hover{background:#fff}.primary-button:disabled{opacity:.55}.secondary-button{background:#191e22;border:1px solid #343c41;color:#dce1e4}.secondary-button:hover{background:#242b30}
        .page-search{max-width:440px;margin:0 0 16px}.contact-list{max-width:850px}.contact-row{width:100%;display:flex;align-items:center;gap:13px;padding:13px 12px;border:0;border-bottom:1px solid #252b2f;background:transparent;color:#e9edef;text-align:left}.contact-row:hover{background:#171c20}.contact-copy{display:flex;flex:1;min-width:0;flex-direction:column;gap:5px}.contact-copy b{font-size:12px}.contact-copy small{font-size:10px;color:#87939a}.contact-row> :global(svg){color:#8d989f}
        .panel-empty{min-height:300px;display:flex;align-items:center;justify-content:center;flex-direction:column;text-align:center;color:#8a969d;gap:10px}.panel-empty>b{color:#e0e5e7;font-size:14px}.panel-empty>p{max-width:330px;font-size:12px;line-height:1.6;margin:0 0 8px}
        .settings-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;max-width:1050px}.settings-card{padding:22px;border:1px solid #2a3035;border-radius:13px;background:#13181b;min-width:0}.card-heading{display:flex;align-items:center;gap:13px;margin-bottom:20px}.card-icon{width:39px;height:39px;border:1px solid #343c41;border-radius:11px;background:#1d2327;color:#d9e0e3;display:grid;place-items:center;flex:none}.card-icon :global(svg){width:18px;height:18px}.card-heading h2,.settings-card h2{font-size:14px;margin:0 0 5px;letter-spacing:-.02em}.card-heading p,.settings-card>p{font-size:11px;color:#87939a;line-height:1.6;margin:0}.account-data{display:grid;gap:0;margin:10px 0 18px}.account-data>div{display:flex;justify-content:space-between;gap:15px;padding:11px 0;border-bottom:1px solid #252b2f}.account-data span{font-size:10px;color:#87939a}.account-data b{font-size:10px;font-weight:550;color:#dce1e4;text-align:right;overflow-wrap:anywhere}.inline-empty{font-size:11px;color:#87939a;padding:15px 0 22px}.settings-divider{height:1px;background:#282f33;margin:17px 0}.settings-footnote{margin:15px 0 0!important}.invite-card{grid-column:1/-1;max-width:510px}.stack-form{display:grid;gap:14px;margin-top:17px}.field-label{display:grid;gap:7px;color:#c8d0d4;font-size:10px;font-weight:600}.field-label input,.field-label select{width:100%;height:40px;padding:0 11px;background:#0d1113;border:1px solid #343c41;border-radius:7px;color:#edf0f1;outline:0;font-size:11px}.field-label input:focus,.field-label select:focus{border-color:#89959c}.status-layout{display:grid;grid-template-columns:minmax(0,480px) minmax(0,360px);gap:16px;align-items:start}.status-card{padding:26px}.status-card>.card-icon{margin-bottom:16px}.status-card>p{max-width:380px}.upload-zone{min-height:145px;border:1px dashed #4a555c;border-radius:10px;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:8px;color:#cbd2d6;background:#101518;cursor:pointer}.upload-zone :global(svg){width:22px;height:22px}.upload-zone b{font-size:11px}.upload-zone span{font-size:9px;color:#849098}.upload-zone input{max-width:220px;color:#aab4ba;font-size:9px}.status-guidance h3{font-size:13px;margin:0 0 15px}.status-guidance ul{padding-left:18px;margin:0;color:#89959c;font-size:11px;line-height:1.9}
        .toast{position:fixed;right:22px;bottom:20px;z-index:10;max-width:min(480px,calc(100vw - 32px));display:flex;align-items:center;gap:9px;padding:12px 14px;border:1px solid #3a444a;border-radius:10px;background:#1b2226;color:#e3e8ea;font-size:11px;box-shadow:0 12px 40px #0008}.toast> :global(svg){flex:none;color:#aebbc1}.toast button{margin-left:5px;border:0;background:transparent;color:#aab4ba;display:grid;place-items:center}.error-toast{border-color:#6b4545}.error-toast> :global(svg){color:#e2a6a6}
        .list-state{min-height:220px;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:10px;text-align:center;color:#849098;font-size:11px;padding:20px}.list-state b{color:#dce1e4;font-size:12px}.list-state span{max-width:220px;line-height:1.6}.list-state :global(svg){width:21px;height:21px}
        .spin{animation:spin 1.1s linear infinite}@keyframes spin{to{transform:rotate(360deg)}}
        @media(max-width:900px){.inbox{width:320px}.page-panel{padding:30px 24px}.settings-grid{grid-template-columns:1fr}.invite-card{grid-column:auto}.status-layout{grid-template-columns:1fr}}
        @media(max-width:650px){.workspace{min-height:100dvh}.rail{width:54px;padding:13px 0}.brand-mark{width:35px;height:35px;border-radius:11px}.rail-button{width:37px;height:37px}.inbox{width:calc(100vw - 54px)}.conversation{display:none}.workspace.mobile-open .inbox{display:none}.workspace.mobile-open .conversation{display:flex}.back-button{width:32px;height:32px;display:grid;place-items:center;border:0;background:transparent;color:#c3cbd0}.back-button :global(svg){width:18px}.conversation-head{height:66px;padding:0 12px;gap:8px}.head-actions{gap:4px}.head-actions .icon-button{width:32px;height:32px}.message-scroll{padding:18px 10px}.message-bubble{max-width:88%}.composer{margin:0 9px;padding:7px}.composer-note{margin-bottom:10px}.page-panel{padding:25px 16px}.page-heading{align-items:flex-start;flex-direction:column}.settings-card{padding:17px}.status-card{padding:18px}.toast{right:10px;bottom:10px}}
      `}</style>
    </main>
  );
}
