import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AppShell, Panel } from "@/components/app/AppShell";
import { Field } from "@/components/app/Field";
import { Logo } from "@/components/app/Logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { useSettings } from "@/hooks/use-school";

export const Route = createFileRoute("/settings")({
  head: () => ({ meta: [{ title: "মাদ্রাসা সেটিংস | সাটুরিয়া মডেল মাদ্রাসা" }, { name: "description", content: "মাদ্রাসার নাম, ঠিকানা ও লোগো" }, { property: "og:title", content: "মাদ্রাসা সেটিংস | সাটুরিয়া মডেল মাদ্রাসা" }, { property: "og:description", content: "মাদ্রাসার নাম, ঠিকানা ও লোগো" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => (
    <AppShell title="মাদ্রাসা সেটিংস">
      <SettingsPage />
    </AppShell>
  ),
});

/** Shrinks the picked image to max 300px and returns a PNG data URL (stored directly in the settings row). */
function toDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(1, 300 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL("image/png"));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}

const blank = { madrasa_name: "", address: "", phone: "", established_year: "", logo_url: "" };

function SettingsPage() {
  const qc = useQueryClient();
  const settings = useSettings();
  const [form, setForm] = useState(blank);
  useEffect(() => {
    const d = settings.data;
    if (d) setForm({ madrasa_name: d.madrasa_name, address: d.address ?? "", phone: d.phone ?? "", established_year: d.established_year ?? "", logo_url: d.logo_url ?? "" });
  }, [settings.data]);
  const set = (k: keyof typeof blank) => (e: { target: { value: string } }) => setForm({ ...form, [k]: e.target.value });

  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("madrasa_settings").upsert({
        id: 1, madrasa_name: form.madrasa_name.trim(), address: form.address || null, phone: form.phone || null,
        established_year: form.established_year || null, logo_url: form.logo_url || null, updated_at: new Date().toISOString(),
      });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("সেটিংস সফলভাবে সংরক্ষিত হয়েছে"); qc.invalidateQueries({ queryKey: ["madrasa_settings"] }); },
    onError: () => toast.error("সংরক্ষণ ব্যর্থ হয়েছে"),
  });

  return (
    <Panel title="মাদ্রাসার তথ্য" className="max-w-2xl">
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
        <Field label="মাদ্রাসার নাম *" htmlFor="mn"><Input id="mn" required value={form.madrasa_name} onChange={set("madrasa_name")} /></Field>
        <Field label="ঠিকানা" htmlFor="ad"><Input id="ad" value={form.address} onChange={set("address")} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="মোবাইল নম্বর" htmlFor="ph"><Input id="ph" type="tel" value={form.phone} onChange={set("phone")} /></Field>
          <Field label="স্থাপিত সন" htmlFor="ey"><Input id="ey" value={form.established_year} onChange={set("established_year")} /></Field>
        </div>
        <Field label="লোগো আপলোড" htmlFor="lg">
          <div className="flex items-center gap-4">
            <Logo src={form.logo_url} className="h-20 w-20 border" iconClass="h-8 w-8" />
            <div className="min-w-0 flex-1 space-y-2">
              <Input id="lg" type="file" accept="image/*" onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try { setForm({ ...form, logo_url: await toDataUrl(f) }); } catch { toast.error("ছবিটি পড়া যায়নি"); }
              }} />
              {form.logo_url && <Button type="button" variant="outline" size="sm" onClick={() => setForm({ ...form, logo_url: "" })}>লোগো সরান</Button>}
            </div>
          </div>
        </Field>
        <Button type="submit" disabled={save.isPending || settings.isLoading} aria-busy={save.isPending}>
          {save.isPending ? "সেটিংস সংরক্ষণ হচ্ছে…" : settings.isLoading ? "সেটিংস লোড হচ্ছে…" : "সেটিংস সংরক্ষণ করুন"}
        </Button>
      </form>
    </Panel>
  );
}
