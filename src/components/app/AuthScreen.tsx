import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MADRASA_NAME } from "@/lib/madrasa";
import { Moon } from "lucide-react";
import { GuardianLogin, GuardianPortal, loadGuardian, type GuardianCreds } from "./GuardianPortal";

export function AuthScreen() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [who, setWho] = useState<"staff" | "guardian">("staff");
  const [guardian, setGuardian] = useState<GuardianCreds | null>(() => loadGuardian());

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) toast.error("লগইন ব্যর্থ: ইমেইল বা পাসওয়ার্ড ভুল");
    } else {
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: { emailRedirectTo: window.location.origin },
      });
      if (error) toast.error("নিবন্ধন ব্যর্থ: " + error.message);
      else toast.success("নিশ্চিতকরণের জন্য আপনার ইমেইল চেক করুন");
    }
    setBusy(false);
  }

  if (guardian) return <GuardianPortal creds={guardian} onLogout={() => setGuardian(null)} />;

  return (
    <div className="islamic-pattern flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm rounded-2xl border bg-card p-8 shadow-elegant">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <Moon className="h-7 w-7" />
          </div>
          <h1 className="text-xl font-bold text-foreground">{MADRASA_NAME}</h1>
          <p className="text-sm text-muted-foreground">ব্যবস্থাপনা সিস্টেম</p>
        </div>
        <div className="mb-5 grid grid-cols-2 gap-1 rounded-lg border bg-muted p-1" role="tablist">
          {([["staff", "অ্যাডমিন / উস্তাদ লগইন"], ["guardian", "অভিভাবক লগইন"]] as const).map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={who === k} onClick={() => setWho(k)}
              className={"rounded-md px-2 py-2 text-xs font-medium sm:text-sm " + (who === k ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground")}>{l}</button>
          ))}
        </div>
        {who === "guardian" ? <GuardianLogin onLogin={setGuardian} /> : <>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">ইমেইল</Label>
            <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">পাসওয়ার্ড</Label>
            <Input id="password" type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <Button type="submit" className="w-full" disabled={busy} aria-busy={busy}>
            {busy ? "অপেক্ষা করুন…" : mode === "in" ? "লগইন করুন" : "অ্যাকাউন্ট খুলুন"}
          </Button>
        </form>
        <button
          type="button"
          className="mt-4 w-full text-center text-sm text-primary hover:underline"
          onClick={() => setMode(mode === "in" ? "up" : "in")}
        >
          {mode === "in" ? "নতুন অ্যাকাউন্ট খুলুন" : "আগে থেকেই অ্যাকাউন্ট আছে? লগইন করুন"}
        </button>
        </>}
        <div className="mt-6 border-t pt-4 text-center">
          <Link to="/privacy-policy" className="text-sm text-muted-foreground underline-offset-4 hover:text-primary hover:underline">
            প্রাইভেসি পলিসি (Privacy Policy)
          </Link>
        </div>
      </div>
    </div>
  );
}
