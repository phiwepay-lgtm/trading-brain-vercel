"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabase } from "../lib/supabase";

export default function AccountPage() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [code, setCode] = useState("");
  const [signup, setSignup] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const configured = !!getSupabase();
  useEffect(() => {
    const db = getSupabase();
    if (!db) {
      setLoading(false);
      return;
    }
    const {
      data: { subscription },
    } = db.auth.onAuthStateChange((_, session) => {
      setUser(session?.user || null);
      setLoading(false);
    });
    return () => subscription.unsubscribe();
  }, []);
  async function send() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await getSupabase()!.auth.signInWithOtp({
        email: email.trim(),
        options: { shouldCreateUser: signup },
      });
      if (result.error) throw result.error;
      setSentTo(email.trim());
      setCode("");
      setMessage(
        "If this address is eligible, a sign-in code will arrive by email. Enter it below.",
      );
    } catch {
      setError(
        "Could not request a code. Check your address, account mode, and email settings, then retry later.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function verify() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await getSupabase()!.auth.verifyOtp({
        email: sentTo,
        token: code.trim(),
        type: "email",
      });
      if (result.error) throw result.error;
      setCode("");
      setSentTo("");
      setMessage("Signed in. Your private library is ready to load.");
    } catch {
      setError(
        "The code is invalid or expired. Try again or request a fresh code.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="workspace account-shell">
      <main className="account-panel">
        <Link href="/" className="account-back">
          ← Back to Trading Brain
        </Link>
        <div className="eyeline">YOUR PRIVATE WORKSPACE</div>
        <h1>Your edge. Everywhere.</h1>
        <p>
          Sign in to save indicators and favorites in your own cloud library.
        </p>
        {!configured ? (
          <section className="setup-warning">
            <h2>Cloud setup pending</h2>
            <p>
              The Supabase integration is built, but this deployment has no
              project configuration yet. The local library still works. An
              administrator must apply the database migration and configure the
              two public environment variables described in the deployment
              guide.
            </p>
            <Link href="/">Continue with the browser library →</Link>
          </section>
        ) : loading ? (
          <p role="status">Checking your session…</p>
        ) : user ? (
          <section className="account-details">
            <h2>Signed in</h2>
            <p>{user.email}</p>
            <p>
              Uploads are private to this account. Browser-only uploads are not
              sent automatically; use “Import browser library” on the home page
              to copy them into your account.
            </p>
            <Link className="add-button" href="/">
              Open my library →
            </Link>
            <button
              className="account-secondary"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setError("");
                const result = await getSupabase()!.auth.signOut({
                  scope: "local",
                });
                if (result.error) setError("Sign-out failed. Please retry.");
                else {
                  setUser(null);
                  setMessage("Signed out on this device.");
                }
                setBusy(false);
              }}
            >
              Sign out on this device
            </button>
          </section>
        ) : (
          <>
            <div className="account-tabs">
              <button
                className={!signup ? "selected" : ""}
                disabled={busy}
                onClick={() => {
                  setSignup(false);
                  setSentTo("");
                }}
              >
                Sign in
              </button>
              <button
                className={signup ? "selected" : ""}
                disabled={busy}
                onClick={() => {
                  setSignup(true);
                  setSentTo("");
                }}
              >
                Create account
              </button>
            </div>
            <form
              className="account-form"
              onSubmit={(e) => {
                e.preventDefault();
                void send();
              }}
            >
              <label>
                Email address
                <input
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  disabled={busy}
                />
              </label>
              <button className="add-button" disabled={busy} type="submit">
                {busy
                  ? "Please wait…"
                  : sentTo
                    ? "Resend sign-in code"
                    : signup
                      ? "Create account & send code"
                      : "Send sign-in code"}
              </button>
            </form>
            {sentTo && (
              <form
                className="account-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  void verify();
                }}
              >
                <label>
                  Code sent to {sentTo}
                  <input
                    autoComplete="one-time-code"
                    inputMode="numeric"
                    pattern="[0-9]{6,10}"
                    minLength={6}
                    maxLength={10}
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    disabled={busy}
                  />
                </label>
                <button className="add-button" disabled={busy} type="submit">
                  Verify & sign in
                </button>
              </form>
            )}
            <p className="account-footnote">
              Your email code is private. Never share it here. Cloud access
              requires a configured Supabase email OTP template.
            </p>
          </>
        )}
        {message && (
          <p className="account-message" role="status">
            {message}
          </p>
        )}
        {error && (
          <p className="account-error" role="alert">
            {error}
          </p>
        )}
        <div className="account-security">
          Private storage · Account-isolated data · No Oracle or home PC
          required
        </div>
      </main>
    </div>
  );
}
