"use client";

import { useState } from "react";
import { useAuth } from "@/lib/AuthProvider";
import { AlertCircle, Check } from "lucide-react";
import { LumenMark } from "./icons";

function GoogleGlyph() {
  return <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.47a5.53 5.53 0 0 1-2.4 3.63v3h3.87c2.27-2.09 3.58-5.17 3.58-8.82Z"/><path fill="#34A853" d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.87-3c-1.08.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.09A12 12 0 0 0 12 24Z"/><path fill="#FBBC05" d="M5.27 14.28A7.2 7.2 0 0 1 4.89 12c0-.79.14-1.56.38-2.28V6.63H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.37l4-3.09Z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.69 1.27 6.63l4 3.09C6.22 6.86 8.87 4.75 12 4.75Z"/></svg>;
}

export default function LoginScreen() {
  const { signInWithGoogle, signInWithMagicLink } = useAuth();
  const [email, setEmail] = useState("");
  const [googleLoading, setGoogleLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGoogle() {
    if (googleLoading) return;
    setError(null); setGoogleLoading(true);
    try { await signInWithGoogle(); }
    catch { setGoogleLoading(false); setError("Google sign-in didn't start. Try again, or use an email link."); }
  }

  async function handleMagicLink(event: React.FormEvent) {
    event.preventDefault();
    if (!email.trim() || sending) return;
    setSending(true); setError(null);
    try { await signInWithMagicLink(email.trim()); setSent(true); }
    catch { setError("That link couldn't be sent. Check the address and try again."); }
    finally { setSending(false); }
  }

  return (
    <main className="login">
      <section className="login-story">
        <span className="brand"><LumenMark /><span className="brand-name">Lumen</span></span>
        <div className="login-thesis">
          <h1>Answers you can <span className="login-mark">check</span>.</h1>
          <p>Lumen reads your PDFs, spreadsheets and links, answers in plain words, and shows the exact passage behind every claim.</p>
        </div>

        <div className="specimen" aria-label="Example: a cited answer and its source">
          <p className="specimen-q">How much did support costs change last year?</p>
          <p className="specimen-a">
            Support costs <span className="specimen-hl">fell 18% to $2.4M</span>, mainly because self-serve help replaced most phone tickets.<span className="cite specimen-cite">1</span>
          </p>
          <div className="specimen-card">
            <span className="evidence-tab">1</span>
            <div>
              <p className="specimen-ref">Operations review.pdf · p. 12</p>
              <p className="specimen-quote">…phone tickets dropped by 61% after the help centre launched, and total support spend <mark>closed the year at $2.4M, down 18%</mark> on the year before…</p>
            </div>
          </div>
        </div>
      </section>

      <section className="login-entry" aria-labelledby="sign-in-title">
        <div className="login-card">
          <h2 id="sign-in-title">Sign in</h2>
          <p className="login-sub">Your library and conversations are private to your account.</p>

          <button className="google-button" onClick={handleGoogle} disabled={googleLoading} aria-busy={googleLoading}>
            <GoogleGlyph />
            <span>{googleLoading ? "Opening Google…" : "Continue with Google"}</span>
          </button>

          <div className="login-divider"><span>or</span></div>

          {sent ? (
            <div className="login-sent" role="status">
              <span className="login-sent-icon"><Check size={14} strokeWidth={2.4} /></span>
              <div>
                <p>Check your inbox. We sent a sign-in link to <strong>{email}</strong>.</p>
                <button className="text-button" onClick={() => { setSent(false); setEmail(""); }}>Use a different address</button>
              </div>
            </div>
          ) : (
            <form className="login-email" onSubmit={handleMagicLink}>
              <label htmlFor="login-email">Email</label>
              <input id="login-email" type="email" required autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} disabled={sending} />
              <button type="submit" className="primary-button" disabled={sending || !email.trim()}>{sending ? "Sending…" : "Email me a sign-in link"}</button>
            </form>
          )}

          {error && <p className="login-error" role="alert"><AlertCircle size={15} />{error}</p>}
        </div>
        <p className="login-foot">Google is used only to confirm who you are.</p>
      </section>
    </main>
  );
}
