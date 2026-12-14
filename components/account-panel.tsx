"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "../lib/supabase/client";

type Profile = { id: string; display_name: string; total_points: number; wins: number };

export default function AccountPanel() {
  const supabase = getSupabaseBrowserClient();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [leaders, setLeaders] = useState<Profile[]>([]);
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    supabase.auth.getUser().then(({ data }) => { if (alive) setUser(data.user); });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (alive) setUser(session?.user ?? null);
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, [supabase]);

  useEffect(() => {
    if (!supabase || !user) { setProfile(null); return; }
    let alive = true;
    async function load() {
      const [{ data: mine }, { data: top }] = await Promise.all([
        supabase!.from("profiles").select("id,display_name,total_points,wins").eq("id", user!.id).maybeSingle(),
        supabase!.from("profiles").select("id,display_name,total_points,wins").order("total_points", { ascending: false }).limit(10)
      ]);
      if (!alive) return;
      setProfile(mine as Profile | null);
      setLeaders((top ?? []) as Profile[]);
    }
    load();
    return () => { alive = false; };
  }, [supabase, user]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setError(""); setMessage("");
    try {
      if (mode === "signup") {
        if (password.length < 8) throw new Error("رمز عبور باید حداقل ۸ کاراکتر باشد.");
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { display_name: displayName.trim().slice(0, 24) } }
        });
        if (authError) throw authError;
        setMessage(data.session ? "حساب ساخته شد و وارد شدی." : "حساب ساخته شد. ایمیلت را برای تأیید حساب بررسی کن.");
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (authError) throw authError;
        setMessage("با موفقیت وارد شدی.");
      }
      setPassword("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "خطا در ارتباط با سرویس حساب کاربری.");
    } finally { setBusy(false); }
  }

  async function signOut() {
    if (!supabase) return;
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) setError(signOutError.message);
    else { setUser(null); setProfile(null); setMessage("از حساب خارج شدی."); }
  }

  if (!supabase) return <section className="panel accountPanel">
    <div className="panelTitle"><span>👤</span><div><h2>حساب بازیکن</h2><p>ورود با ایمیل و رمز عبور</p></div></div>
    <p className="accountHint">برای فعال‌شدن حساب‌ها، ابتدا پروژه Supabase را بساز و آدرس پروژه و کلید Publishable را در تنظیمات محیطی انتشار سایت قرار بده.</p>
  </section>;

  if (user) return <section className="panel accountPanel">
    <div className="panelTitle"><span>🏆</span><div><h2>حساب بازیکن</h2><p>{user.email}</p></div></div>
    <div className="accountStats">
      <div><strong>{profile?.total_points ?? 0}</strong><small>امتیاز</small></div>
      <div><strong>{profile?.wins ?? 0}</strong><small>برد</small></div>
    </div>
    <button className="accountSecondary" onClick={signOut}>خروج از حساب</button>
    <h3 className="leaderTitle">۱۰ بازیکن برتر</h3>
    {leaders.length ? <ol className="leaderList">{leaders.map((p) => <li key={p.id}><span>{p.display_name}</span><strong>{p.total_points} امتیاز</strong></li>)}</ol> : <p className="accountHint">هنوز بازیکنی در جدول امتیازها ثبت نشده است.</p>}
    {error && <div className="error">{error}</div>}
  </section>;

  return <section className="panel accountPanel">
    <div className="panelTitle"><span>👤</span><div><h2>{mode === "signup" ? "ساخت حساب بازیکن" : "ورود به حساب"}</h2><p>امتیازهایت با حساب تو ذخیره می‌شوند.</p></div></div>
    <div className="authTabs">
      <button type="button" className={mode === "signup" ? "active" : ""} onClick={() => {setMode("signup");setMessage("");setError("");}}>ثبت‌نام</button>
      <button type="button" className={mode === "login" ? "active" : ""} onClick={() => {setMode("login");setMessage("");setError("");}}>ورود</button>
    </div>
    <form className="authForm" onSubmit={submit}>
      {mode === "signup" && <input value={displayName} onChange={e=>setDisplayName(e.target.value)} placeholder="نام نمایشی" maxLength={24} required />}
      <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="ایمیل" autoComplete="email" required />
      <input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="رمز عبور (حداقل ۸ کاراکتر)" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={8} required />
      <button type="submit" disabled={busy}>{busy ? "لطفاً صبر کن…" : mode === "signup" ? "ساخت حساب" : "ورود"}</button>
    </form>
    {message && <div className="accountMessage">{message}</div>}
    {error && <div className="error">{error}</div>}
  </section>;
}
