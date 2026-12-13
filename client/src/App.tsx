import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { supabase, supabaseConfigured } from "./supabase";
import TrackerApp from "./TrackerApp";

type Profile = {
  id: string;
  email: string;
  full_name: string;
  category: "Arjun" | "Bhim" | "Yud";
  role: "user" | "admin";
  approval_status: "pending" | "approved" | "rejected" | "suspended";
};

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [fullName, setFullName] = useState("");
  const [category, setCategory] = useState<Profile["category"]>("Arjun");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  async function loadProfile(userId: string, userEmail = "") {
    const { data, error: profileError } = await supabase
      .from("profiles")
      .select("id,email,full_name,category,role,approval_status")
      .eq("id", userId)
      .single();
    if (profileError) {
      setError("Your account exists, but its profile could not be loaded. Please check that the Supabase profiles table and signup trigger are installed.");
      setProfile(null);
      return;
    }
    setProfile({ ...data, email: data.email || userEmail } as Profile);
    setError("");
  }

  useEffect(() => {
    if (!supabaseConfigured) {
      setLoading(false);
      return;
    }
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      if (data.session?.user) await loadProfile(data.session.user.id, data.session.user.email || "");
      setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) {
        setProfile(null);
        setLoading(false);
        return;
      }
      // Defer the profile request so it does not run inside the auth callback.
      setLoading(true);
      setTimeout(async () => {
        await loadProfile(nextSession.user.id, nextSession.user.email || "");
        setLoading(false);
      }, 0);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (!supabaseConfigured) {
      setError("Supabase is not configured yet. Add your project URL and publishable key to client/.env.local.");
      return;
    }
    if (mode === "register" && password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }
    if (password.length < 8) {
      setError("Use a password with at least 8 characters.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "register") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: fullName.trim(), category } },
        });
        if (signUpError) throw signUpError;
        if (data.session?.user) {
          await loadProfile(data.session.user.id, data.session.user.email || "");
          setMessage("Registration submitted. Your account is waiting for administrator approval.");
        } else {
          setMessage("Registration received. Check your email to confirm your address. Your account will then wait for administrator approval.");
        }
      } else {
        const { error: loginError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (loginError) throw loginError;
        setMessage("Signed in successfully.");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword() {
    setError("");
    setMessage("");
    if (!supabaseConfigured) {
      setError("Configure Supabase before using password recovery.");
      return;
    }
    if (!email.trim()) {
      setError("Enter your email address first.");
      return;
    }
    setBusy(true);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim());
    setBusy(false);
    if (resetError) setError(resetError.message);
    else setMessage("If an account exists for this email, a password-reset link will be sent.");
  }

  async function signOut() {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setMode("login");
    setMessage("");
  }

  if (loading) return <div className="auth-loading"><div className="auth-spinner" />Preparing your Sādhana space…</div>;
  if (session && profile) {
    if (profile.approval_status !== "approved") {
      const pending = profile.approval_status === "pending";
      return (
        <div className="auth-shell">
          <div className="auth-card status-card">
            <Brand />
            <div className="status-icon">{pending ? "⌛" : "!"}</div>
            <p className="eyebrow">ACCOUNT STATUS</p>
            <h1>{pending ? "Awaiting approval" : profile.approval_status === "rejected" ? "Registration not approved" : "Account suspended"}</h1>
            <p>{pending ? "Your registration has been received. A Sādhana Tracker administrator must approve your account before you can access your records." : "Your account cannot access the tracker at this time. Please contact the administrator."}</p>
            <div className="status-email">{profile.email}</div>
            <button className="auth-submit" onClick={signOut}>Sign out</button>
          </div>
        </div>
      );
    }
    return <TrackerApp profile={profile} onLogout={signOut} />;
  }
  if (session && !profile) {
    return <div className="auth-shell"><div className="auth-card status-card"><Brand/><h1>We couldn't load your profile</h1><p>{error || "Please ensure the Supabase profile table and trigger have been configured."}</p><button className="auth-submit" onClick={signOut}>Sign out</button></div></div>;
  }

  return (
    <div className="auth-shell">
      <div className="auth-layout">
        <aside className="auth-aside">
          <div className="aside-brand"><span className="brand-symbol">ॐ</span><span>SĀDHANA<br/>TRACKER</span></div>
          <div className="aside-copy">
            <span className="eyebrow">A DAILY OFFERING</span>
            <h1>Small steps.<br/><em>Steady devotion.</em></h1>
            <p>Bring intention to each day. Record your practices, reflect on your progress, and keep moving forward.</p>
          </div>
          <div className="aside-verse">“Always think of Me, become My devotee…”<small>— Bhagavad-gītā 18.65</small></div>
          <div className="aside-decoration">हरे कृष्ण</div>
        </aside>
        <main className="auth-main">
          <div className="auth-mobile-brand"><Brand /></div>
          <div className="auth-form-wrap">
            <div className="auth-tabs">
              <button className={mode === "login" ? "selected" : ""} onClick={() => {setMode("login");setError("");setMessage("");}}>Sign in</button>
              <button className={mode === "register" ? "selected" : ""} onClick={() => {setMode("register");setError("");setMessage("");}}>Create account</button>
            </div>
            <p className="eyebrow">{mode === "login" ? "WELCOME BACK" : "BEGIN YOUR JOURNEY"}</p>
            <h2>{mode === "login" ? "Welcome back" : "Create your account"}</h2>
            <p className="form-intro">{mode === "login" ? "Sign in to continue your daily Sādhana." : "Register to start recording your daily practices."}</p>
            <form onSubmit={submit}>
              {mode === "register" && <>
                <label className="auth-label">Full name</label>
                <input className="auth-input" value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Enter your full name" autoComplete="name" required />
                <label className="auth-label">Sādhana category</label>
                <select className="auth-input" value={category} onChange={e=>setCategory(e.target.value as Profile["category"])}>
                  <option value="Arjun">Arjun</option><option value="Bhim">Bhim</option><option value="Yud">Yud</option>
                </select>
              </>}
              <label className="auth-label">Email address</label>
              <input className="auth-input" type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" required />
              <label className="auth-label">Password</label>
              <input className="auth-input" type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={8} required />
              {mode === "register" && <>
                <label className="auth-label">Confirm password</label>
                <input className="auth-input" type="password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="Enter password again" autoComplete="new-password" minLength={8} required />
              </>}
              {mode === "login" && <button type="button" className="forgot-link" onClick={resetPassword} disabled={busy}>Forgot password?</button>}
              {error && <div className="auth-alert error">{error}</div>}
              {message && <div className="auth-alert success">{message}</div>}
              {!supabaseConfigured && <div className="auth-alert info">Preview mode: add Supabase credentials to enable account creation and sign in.</div>}
              <button className="auth-submit" type="submit" disabled={busy}>{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"} <span>→</span></button>
            </form>
            <p className="switch-copy">{mode === "login" ? "New to Sādhana Tracker?" : "Already have an account?"} <button onClick={()=>{setMode(mode === "login" ? "register" : "login");setError("");setMessage("");}}>{mode === "login" ? "Create account" : "Sign in"}</button></p>
            <p className="auth-footnote">Your account is private. New registrations require administrator approval.</p>
          </div>
        </main>
      </div>
    </div>
  );
}

function Brand() {
  return <div className="auth-brand"><span className="brand-symbol">ॐ</span><span><strong>SĀDHANA TRACKER</strong><small>DAILY SPIRITUAL PRACTICE</small></span></div>;
}
