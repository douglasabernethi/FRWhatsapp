"use client";

import { useEffect, useState } from "react";
import { MessageCircle, Search, Settings, Send, Smartphone, Wifi, WifiOff } from "lucide-react";

type Connection = { loading: boolean; state: string | null; error: string | null };

export default function Home() {
  const [connection, setConnection] = useState<Connection>({ loading: true, state: null, error: null });
  const [chatId, setChatId] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState("");

  async function refreshState() {
    setConnection({ loading: true, state: null, error: null });
    try {
      const response = await fetch("/api/green/state", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || "Could not read instance state");
      setConnection({ loading: false, state: result.data?.stateInstance ?? "Unknown", error: null });
    } catch (error) {
      setConnection({ loading: false, state: null, error: error instanceof Error ? error.message : "Connection check failed" });
    }
  }

  useEffect(() => { void refreshState(); }, []);

  async function submitMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    setSending(true);
    try {
      const response = await fetch("/api/green/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chatId, message })
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || "Message was not accepted by the provider");
      setNotice(result.data?.idMessage ? `Accepted by provider · ${result.data.idMessage}` : "Accepted by provider");
      setMessage("");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Message could not be sent");
    } finally {
      setSending(false);
    }
  }

  const connected = connection.state === "authorized";

  return (
    <main className="shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark">F</span><span>FRWhatsApp</span></div>
        <div className="search"><Search size={17} /><span>Search conversations</span></div>
        <div className="empty-sidebar"><MessageCircle size={25} /><strong>No conversations loaded</strong><p>Live chats will appear here after synchronization is implemented.</p></div>
        <div className="side-footer"><Settings size={17} /><span>Settings</span></div>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div className="mobile-brand"><span className="brand-mark">F</span> FRWhatsApp</div>
          <div className="connection">
            {connected ? <Wifi size={16} /> : <WifiOff size={16} />}
            <span>{connection.loading ? "Checking connection…" : connection.error ? "Connection unavailable" : connection.state || "Unknown state"}</span>
            <button onClick={() => void refreshState()} disabled={connection.loading}>Refresh</button>
          </div>
        </header>

        <div className="welcome">
          <div className="welcome-icon"><Smartphone size={28} /></div>
          <p className="eyebrow">PRIVATE MESSAGING CLIENT</p>
          <h1>Messaging, without the noise.</h1>
          <p className="subheading">FRWhatsApp connects to the WhatsApp account configured in your GREEN-API instance.</p>
          <div className="status-panel">
            <div><span className="status-label">Instance status</span><strong>{connection.loading ? "Checking…" : connection.state || "Not available"}</strong></div>
            <div className={connected ? "status-dot active" : "status-dot"} />
          </div>
          {connection.error && <p className="error-text">{connection.error}</p>}
          <p className="notice-muted">No sample conversations or fabricated messages are displayed. Chat synchronization and sign-in are not yet implemented.</p>
        </div>

        <form className="composer" onSubmit={submitMessage}>
          <div className="composer-title">Send a test message</div>
          <label htmlFor="chatId">WhatsApp chat ID</label>
          <input id="chatId" value={chatId} onChange={e => setChatId(e.target.value)} placeholder="2348012345678@c.us" required />
          <label htmlFor="message">Message</label>
          <div className="send-row">
            <input id="message" value={message} onChange={e => setMessage(e.target.value)} placeholder="Write a message…" maxLength={4096} required />
            <button type="submit" disabled={sending || !chatId.trim() || !message.trim()} aria-label="Send message"><Send size={17} />{sending ? "Sending" : "Send"}</button>
          </div>
          {notice && <p className="send-notice">{notice}</p>}
        </form>
        <footer>FRWhatsApp · Connected through GREEN-API · Provider capabilities determine availability</footer>
      </section>
      <style jsx>{`
        .shell{min-height:100vh;display:grid;grid-template-columns:290px 1fr;background:#000}
        .sidebar{border-right:1px solid #242424;padding:26px 20px;display:flex;flex-direction:column;min-height:100vh}
        .brand{display:flex;align-items:center;gap:11px;font-weight:700;font-size:18px;letter-spacing:-.4px}
        .brand-mark{width:31px;height:31px;border:1px solid #555;border-radius:10px;display:grid;place-items:center;font-weight:800}
        .search{margin-top:32px;border:1px solid #242424;background:#090909;color:#888;border-radius:9px;padding:12px;display:flex;align-items:center;gap:10px;font-size:13px}
        .empty-sidebar{margin:auto 0;text-align:center;color:#888;padding:25px 10px}
        .empty-sidebar svg{margin:0 auto 14px;color:#aaa}
        .empty-sidebar strong{display:block;color:#ddd;font-size:13px}
        .empty-sidebar p{font-size:12px;line-height:1.6}
        .side-footer{border-top:1px solid #242424;padding-top:18px;display:flex;gap:10px;align-items:center;color:#aaa;font-size:13px}
        .workspace{min-width:0;display:flex;flex-direction:column;min-height:100vh}
        .topbar{height:70px;border-bottom:1px solid #242424;display:flex;align-items:center;justify-content:flex-end;padding:0 34px}
        .connection{display:flex;align-items:center;gap:9px;color:#aaa;font-size:12px}
        .connection button{margin-left:8px;background:#111;border:1px solid #333;color:#ddd;border-radius:7px;padding:7px 11px;font-size:12px}
        .connection button:disabled{opacity:.5}
        .mobile-brand{display:none}
        .welcome{width:min(560px,calc(100% - 40px));margin:70px auto 34px;text-align:center}
        .welcome-icon{width:62px;height:62px;border:1px solid #333;border-radius:18px;display:grid;place-items:center;margin:0 auto 24px;color:#ddd;background:#090909}
        .eyebrow{font-size:10px;letter-spacing:2px;color:#888;font-weight:700}
        h1{font-size:clamp(28px,4vw,42px);letter-spacing:-1.8px;margin:14px 0}
        .subheading{color:#999;font-size:14px;line-height:1.7;max-width:440px;margin:0 auto}
        .status-panel{margin:30px auto 0;padding:15px 17px;border:1px solid #292929;background:#090909;border-radius:11px;display:flex;align-items:center;justify-content:space-between;text-align:left}
        .status-label{display:block;color:#888;font-size:11px;margin-bottom:5px}
        .status-panel strong{font-size:13px;font-weight:600}
        .status-dot{width:8px;height:8px;border-radius:50%;background:#777}
        .status-dot.active{background:#fff}
        .error-text{color:#ccc;font-size:12px;margin-top:12px}
        .notice-muted{color:#777;font-size:11px;line-height:1.6;margin-top:18px}
        .composer{width:min(560px,calc(100% - 40px));margin:0 auto 50px;border:1px solid #292929;background:#080808;border-radius:13px;padding:20px;text-align:left}
        .composer-title{font-size:14px;font-weight:700;margin-bottom:18px}
        label{display:block;color:#999;font-size:11px;margin:14px 0 7px}
        input{width:100%;background:#000;border:1px solid #303030;color:#fff;border-radius:8px;padding:12px;font-size:13px;outline:none}
        input:focus{border-color:#777}
        .send-row{display:flex;gap:9px}
        .send-row button{background:#fff;color:#000;border:0;border-radius:8px;padding:0 15px;display:flex;align-items:center;gap:7px;font-weight:700;font-size:12px}
        .send-row button:disabled{opacity:.4;cursor:not-allowed}
        .send-notice{font-size:12px;color:#bbb;line-height:1.5}
        footer{margin-top:auto;text-align:center;border-top:1px solid #222;padding:18px;color:#666;font-size:10px}
        @media(max-width:760px){.shell{display:block}.sidebar{display:none}.topbar{height:60px;padding:0 17px;justify-content:space-between}.mobile-brand{display:flex;align-items:center;gap:9px;font-size:14px;font-weight:700}.mobile-brand .brand-mark{width:26px;height:26px;border-radius:8px}.connection{font-size:10px;gap:6px}.connection button{padding:6px 8px;margin-left:2px}.welcome{margin-top:54px}.composer{padding:16px}.send-row{align-items:stretch}.send-row button{padding:0 10px}}
      `}</style>
    </main>
  );
}
