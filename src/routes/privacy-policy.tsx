import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, MapPin, Moon, Phone } from "lucide-react";
import { useSettings } from "@/hooks/use-school";
import { Button } from "@/components/ui/button";
import { bn } from "@/lib/madrasa";

const title = "প্রাইভেসি পলিসি | সাটুরিয়া মডেল মাদ্রাসা";
const description = "সাটুরিয়া মডেল মাদ্রাসার তথ্য সংগ্রহ, ব্যবহার, গোপনীয়তা ও যোগাযোগ সম্পর্কে বাংলা ও ইংরেজি নীতি।";

export const Route = createFileRoute("/privacy-policy")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PrivacyPolicy,
});

const sections = [
  {
    title: "তথ্য সংগ্রহ", englishTitle: "Information We Collect",
    bn: "মাদ্রাসা পরিচালনার জন্য আমরা ছাত্রের নাম, দাখেলা নম্বর, পিতার নাম, অভিভাবকের মোবাইল নম্বর, বিভাগ ও জামাত, আবাসিক ধরন, হাজিরার রেকর্ড, হিফজ ও শিক্ষাগত অগ্রগতি, পরীক্ষার ফলাফল এবং বেতন ও অনুদানের লেনদেনের তথ্য সংগ্রহ করি। স্টাফ ব্যবস্থাপনার জন্য উস্তাদ ও কর্মীদের যোগাযোগ, হাজিরা, বেতন ও পেমেন্ট অ্যাকাউন্টের তথ্য রাখা হয়। স্টাফ অ্যাকাউন্টের জন্য ইমেইল ও লগইনের তথ্য ব্যবহার করা হয়।",
    en: "For madrasa management, we collect student names, admission numbers, fathers’ names, guardian phone numbers, department and class details, residential type, attendance, Hifz and academic progress, exam results, and fee and donation transaction records. Staff management also includes teacher and staff contact details, attendance, salaries and payment account details. Staff accounts use email addresses and sign-in information.",
  },
  {
    title: "তথ্যের ব্যবহার", englishTitle: "How We Use Information",
    bn: "মাদ্রাসার রেকর্ড কেবল শিক্ষাগত অগ্রগতি পর্যবেক্ষণ, হাজিরা ও ফলাফল সংরক্ষণ, অভিভাবকের সঙ্গে যোগাযোগ এবং অভ্যন্তরীণ হিসাব ও স্টাফ ব্যবস্থাপনায় ব্যবহার করা হয়। বকেয়া বেতনের রিমাইন্ডার পাঠাতে দায়িত্বপ্রাপ্ত স্টাফ WhatsApp বা ডিভাইসের SMS অ্যাপ খুলতে পারেন; প্রয়োজনে অভিভাবককে কল করতে পারেন।",
    en: "Madrasa records are used only for academic tracking, attendance and results, guardian communication, internal accounting and staff administration. Authorized staff can open WhatsApp or the device’s SMS app to send fee reminders, or call guardians when needed.",
  },
  {
    title: "তথ্যের নিরাপত্তা ও গোপনীয়তা", englishTitle: "Data Security & Privacy",
    bn: "মাদ্রাসার তথ্য Lovable Cloud-এ সংরক্ষিত হয়। স্টাফের রেকর্ড দেখতে বা পরিবর্তন করতে লগইন প্রয়োজন; অভিভাবক পোর্টাল সঠিক মোবাইল নম্বর ও দাখেলা নম্বর মিলিয়ে সংশ্লিষ্ট সন্তানের তথ্য দেখায়। মাদ্রাসা ছাত্র, অভিভাবক বা স্টাফের তথ্য বিক্রি করে না এবং তৃতীয় পক্ষের বিজ্ঞাপনদাতাদের সঙ্গে শেয়ার করে না। কোনো অনলাইন ব্যবস্থায় সম্পূর্ণ নিরাপত্তার নিশ্চয়তা দেওয়া যায় না।",
    en: "Madrasa information is stored in Lovable Cloud. Staff records require sign-in to view or change; the guardian portal matches the registered phone number and admission number to show the corresponding child’s information. The madrasa never sells student, guardian or staff data or shares it with third-party advertisers. No online system can guarantee absolute security.",
  },
  {
    title: "সেবা প্রদানকারী ও যোগাযোগ মাধ্যম", englishTitle: "Service Providers & Communication",
    bn: "Lovable Cloud হোস্টিং, ক্লাউডে তথ্য সংরক্ষণ ও স্টাফ লগইনের সেবা দেয় এবং সেই কাজের জন্য প্রয়োজনীয় তথ্য প্রক্রিয়াকরণ করে। স্টাফ WhatsApp-এ রিমাইন্ডার পাঠালে নম্বর ও বার্তার তথ্য WhatsApp (Meta)-এর মাধ্যমে যায়; SMS পাঠালে ডিভাইসের SMS সেবা ও মোবাইল অপারেটর তা প্রক্রিয়াকরণ করে। বার্তায় ছাত্রের নাম, দাখেলা নম্বর, বকেয়া মাস ও টাকার পরিমাণ থাকতে পারে। Google Fonts থেকে বাংলা ফন্ট লোড হয়; এ সময় ব্রাউজার Google-কে একটি নেটওয়ার্ক অনুরোধ পাঠায়, যাতে IP ঠিকানা ও ব্রাউজারের তথ্য থাকতে পারে। এসব সেবার নিজস্ব গোপনীয়তা নীতি প্রযোজ্য।",
    en: "Lovable Cloud provides hosting, cloud data storage and staff sign-in, processing the information needed for those services. When staff send a WhatsApp reminder, the phone number and message are processed through WhatsApp (Meta); SMS messages are processed by the device’s SMS service and mobile carrier. Reminders may include the student’s name, admission number, fee month and amount due. Bengali fonts load from Google Fonts, which receives a network request that may include the IP address and browser information. These providers’ own privacy policies apply.",
  },
  {
    title: "ভিজিটর পরিসংখ্যান", englishTitle: "Visitor Analytics",
    bn: "আমাদের সাইটের Lovable অ্যানালিটিক্স কোনো কুকি ব্যবহার করে না, আপনার ডিভাইসে কিছু সংরক্ষণ করে না, IP ঠিকানা রেখে দেয় না এবং দর্শকের পরিচয় শনাক্ত করে না। এটি দেখা পৃষ্ঠা, দর্শক কোথা থেকে এসেছেন, দেশ, ব্রাউজার, অপারেটিং সিস্টেম ও ডিভাইসের ধরন, কতক্ষণ থাকেন, পৃষ্ঠা লোডের গতি, ত্রুটি এবং বোতাম ও লিংকে ক্লিকের তথ্য গণনা করে। আপনার ব্রাউজার Global Privacy Control সংকেত না পাঠালে প্রত্যেক দর্শকের ক্লিক ও অন্যান্য কার্যকলাপ রেকর্ড করা হয়; এই সংকেত পাঠালে তা রেকর্ড করা হয় না। আমরা প্রত্যেক দর্শকের মৌলিক পরিসংখ্যান গণনা করি: দেখা পৃষ্ঠা, পৃষ্ঠায় কাটানো সময়, পৃষ্ঠার গতি ও ত্রুটি। এতে কুকি ব্যবহার হয় না এবং আপনাকে শনাক্ত করা হয় না। বিস্তারিত তথ্য ৯০ দিন এবং দৈনিক সারসংক্ষেপ এক বছর রাখা হয়। Lovable আমাদের জন্য এই তথ্য সংগ্রহ করে।",
    en: "Lovable’s analytics on our site uses no cookies, stores nothing on your device, does not keep IP addresses and does not identify visitors. It records pages visited, where visitors came from, country, browser, operating system and device type, time on page, page-load speed, errors, and clicks on buttons and links. We record clicks and other actions for every visitor, unless your browser sends a Global Privacy Control signal. We count basic visit statistics for every visitor: pages visited, time on page, page speed and errors. This uses no cookies and does not identify you. Detailed data is kept for 90 days and daily summaries for a year. Lovable collects this data for us.",
  },
  {
    title: "কুকি ও ডিভাইসে সংরক্ষিত তথ্য", englishTitle: "Cookies & Device Storage",
    bn: "আমাদের হোস্টিং সেবা প্রদানকারী একটি অত্যাবশ্যক কুকি সেট করে। এটি নিশ্চিত করে যে আপনার লোড করা প্রতিটি পৃষ্ঠা সাইটের একই সংস্করণ থেকে আসে। এতে আপনার সম্পর্কে কোনো তথ্য থাকে না এবং ৭ দিনের মধ্যে মেয়াদ শেষ হয়। স্টাফ লগইন সচল রাখতে ব্রাউজারে সেশনের তথ্য সংরক্ষিত হয়। অভিভাবক পোর্টাল চলতি ট্যাবের sessionStorage-এ মোবাইল নম্বর ও দাখেলা নম্বর রাখে; লগআউট করলে বা ট্যাব বন্ধ করলে তা মুছে যায়। স্টাফের সাইডবারের খোলা বা বন্ধ থাকার পছন্দ একটি কুকিতে ৭ দিন রাখা হয়।",
    en: "Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days. Staff sign-in session information is stored in the browser to keep staff signed in. The guardian portal stores the phone number and admission number in the current tab’s sessionStorage; logout or closing the tab clears it. A cookie remembers the staff sidebar’s open or closed preference for 7 days.",
  },
] as const;

function PrivacyPolicy() {
  const settings = useSettings();
  const name = settings.data?.madrasa_name || "সাটুরিয়া মডেল মাদ্রাসা";
  const address = settings.data?.address || "চর সাটুরিয়া, সাটুরিয়া, মানিকগঞ্জ";
  const phone = settings.data?.phone;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-primary/20 bg-accent/40">
        <div className="mx-auto max-w-4xl px-5 py-6 sm:px-8">
          <Button asChild variant="ghost" size="sm" className="mb-6 -ml-3">
            <Link to="/"><ArrowLeft className="h-4 w-4" />লগইন / Login</Link>
          </Button>
          <div className="flex items-center gap-4">
            {settings.data?.logo_url ? (
              <img src={settings.data.logo_url} alt={`${name} — লোগো`} className="h-20 w-20 shrink-0 object-contain" />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground"><Moon className="h-8 w-8" /></div>
            )}
            <div className="min-w-0">
              <p className="text-xl font-bold sm:text-2xl">{name}</p>
              <p className="mt-1 text-sm text-muted-foreground">{address}</p>
            </div>
          </div>
          <h1 className="mt-8 text-2xl font-bold sm:text-3xl">প্রাইভেসি পলিসি <span lang="en" className="mt-1 block text-lg font-medium text-primary">Privacy Policy</span></h1>
          <p className="mt-3 text-sm text-muted-foreground">কার্যকর তারিখ: ৫ ডিসেম্বর ২০২৬ <span lang="en">/ Effective date: <time dateTime="2026-12-05">5 December 2026</time></span></p>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-5 py-8 sm:px-8">
        <p className="text-base leading-7">এই নীতি {name} কর্তৃক পরিচালিত ব্যবস্থাপনা সিস্টেম ও অভিভাবক পোর্টালে প্রযোজ্য।</p>
        <p lang="en" className="mt-2 text-sm leading-7 text-muted-foreground">This policy is issued by {name} and applies to its management system and guardian portal.</p>
        <div className="mt-6 divide-y">
          {sections.map((section, index) => (
            <section key={section.englishTitle} aria-labelledby={`policy-${index}`} className="py-7">
              <h2 id={`policy-${index}`} className="text-xl font-semibold">{section.title}<span lang="en" className="mt-1 block text-sm font-medium text-primary">{section.englishTitle}</span></h2>
              <p className="mt-4 text-base leading-8">{section.bn}</p>
              <p lang="en" className="mt-3 text-sm leading-7 text-muted-foreground">{section.en}</p>
              {section.englishTitle === "Visitor Analytics" && (
                <p className="mt-3 text-sm leading-7"><a href="https://lovable.dev/privacy" target="_blank" rel="noopener noreferrer" className="text-primary underline underline-offset-4">Lovable-এর গোপনীয়তা নীতি / Lovable’s privacy policy</a><span lang="en"> explains how it handles this data.</span> <span>সেখানে এই তথ্য কীভাবে ব্যবস্থাপনা করা হয় তা ব্যাখ্যা করা আছে।</span></p>
              )}
            </section>
          ))}
          <section aria-labelledby="privacy-contact" className="py-7">
            <h2 id="privacy-contact" className="text-xl font-semibold">যোগাযোগ<span lang="en" className="mt-1 block text-sm font-medium text-primary">Contact Us</span></h2>
            <p className="mt-4 leading-8">তথ্য সংশোধন, তথ্য অপসারণের অনুরোধ বা গোপনীয়তা সংক্রান্ত প্রশ্নের জন্য মাদ্রাসায় যোগাযোগ করুন।</p>
            <p lang="en" className="mt-3 text-sm leading-7 text-muted-foreground">For data corrections, removal requests or privacy queries, contact the madrasa using the details below.</p>
            <address className="mt-5 space-y-3 not-italic">
              <p className="font-semibold">{name}</p>
              <p className="flex items-start gap-2"><MapPin className="mt-1 h-4 w-4 shrink-0 text-primary" /><span>{address}</span></p>
              {phone ? (
                <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-2 text-primary underline-offset-4 hover:underline"><Phone className="h-4 w-4" /><span>{bn(phone)} <span lang="en">({phone})</span></span></a>
              ) : (
                <p className="text-sm text-muted-foreground">{settings.isLoading ? "যোগাযোগের তথ্য লোড হচ্ছে…" : "মোবাইল নম্বর পাওয়া যায়নি; অনুগ্রহ করে মাদ্রাসার ঠিকানায় যোগাযোগ করুন।"}<span lang="en" className="block">{settings.isLoading ? "Loading contact details…" : "Phone unavailable; please contact the madrasa at the address above."}</span></p>
              )}
              {settings.isError && <p role="status" className="text-sm text-destructive">বর্তমান যোগাযোগের তথ্য লোড হয়নি। / Current contact details could not be loaded.</p>}
            </address>
          </section>
        </div>
      </main>
      <footer className="border-t px-5 py-6 text-center text-sm text-muted-foreground">{name} · প্রাইভেসি পলিসি <span lang="en">/ Privacy Policy</span></footer>
    </div>
  );
}