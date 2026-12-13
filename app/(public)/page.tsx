import Link from "next/link";
import {
  BadgeCheck, CheckCircle2, FileCheck2, Gavel, MapPin, Package, ShieldCheck, Truck, Users,
} from "lucide-react";
import { getLocale } from "@/lib/locale";
import { t } from "@/lib/i18n";
import { all, get } from "@/lib/db";
import { Badge, Card, CardPad } from "@/components/ui";
import { money } from "@/lib/format";

export default async function HomePage() {
  const locale = await getLocale();
  const bn = locale === "bn";

  let stats = { transporters: 0, completed: 0, districts: 0, sellers: 0 };
  let plans: any[] = [];
  try {
    stats = {
      transporters: get<{ c: number }>("SELECT COUNT(*) c FROM users WHERE role='transporter' AND status='approved'")?.c ?? 0,
      completed: get<{ c: number }>("SELECT COUNT(*) c FROM transport_orders WHERE status='completed'")?.c ?? 0,
      districts: get<{ c: number }>("SELECT COUNT(DISTINCT district) c FROM locations WHERE district IS NOT NULL")?.c ?? 0,
      sellers: get<{ c: number }>("SELECT COUNT(*) c FROM users WHERE role='seller' AND status='approved'")?.c ?? 0,
    };
    plans = all<any>("SELECT * FROM subscription_plans WHERE active=1 ORDER BY sort_order, price_bdt");
  } catch { /* first boot */ }

  const steps = [
    {
      icon: Users,
      title: bn ? "১. রেজিস্টার করুন" : "1. Register",
      body: bn ? "সেলার ফ্রি। ট্রান্সপোর্টার ফ্রি বা পেইড প্ল্যান বেছে নেন।" : "Sellers register free. Transporters pick a free or paid plan.",
    },
    {
      icon: FileCheck2,
      title: bn ? "২. অ্যাডমিন যাচাই" : "2. Get verified",
      body: bn ? "এনআইডি, ট্রেড লাইসেন্স ও গাড়ির কাগজ যাচাই করে অ্যাডমিন অ্যাকাউন্ট চালু করেন।" : "Admin checks NID, trade licence and vehicle papers, then activates the account.",
    },
    {
      icon: Package,
      title: bn ? "৩. অর্ডার পোস্ট করুন" : "3. Post an order",
      body: bn ? "পণ্য, ওজন, পিকআপ, গন্তব্য ও গাড়ির চাহিদা দিন।" : "Add the product, weight, pickup, destination and vehicle needs.",
    },
    {
      icon: Gavel,
      title: bn ? "৪. বিড তুলনা করুন" : "4. Compare bids",
      body: bn ? "দাম, রেটিং, গাড়ি ও সময় দেখে এক ট্রান্সপোর্টার বাছুন।" : "Compare price, rating, vehicle and delivery time. You choose the winner.",
    },
    {
      icon: Truck,
      title: bn ? "৫. ডেলিভারি" : "5. Deliver",
      body: bn ? "পিকআপ ও ডেলিভারির প্রমাণ সংরক্ষিত থাকে। সেলার নিশ্চিত করলে অর্ডার শেষ হয়।" : "Pickup and delivery proof are recorded. The order closes when the seller confirms.",
    },
  ];

  return (
    <main>
      <section className="border-b border-slate-200 bg-navy-900 text-white">
        <div className="container-page grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[1.15fr_.85fr] lg:py-20">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-sky-200 ring-1 ring-white/15">
              <ShieldCheck size={14} /> {bn ? "প্রতিটি অ্যাকাউন্ট যাচাই করা" : "Every account verified before bidding"}
            </span>
            <h1 className="mt-4 text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
              {bn ? "পণ্য পাঠানোর জন্য সঠিক ট্রান্সপোর্টার খুঁজুন" : "Find the right transporter for every shipment"}
            </h1>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-navy-100 sm:text-lg">
              {bn
                ? "বাংলাদেশের বিক্রেতারা পরিবহন অর্ডার পোস্ট করুন। যাচাইকৃত ট্রান্সপোর্টাররা গোপন বিড দিন। আপনি তুলনা করে নিজের পছন্দে ট্রান্সপোর্টার বাছুন।"
                : "Sellers post transport orders. Verified transporters bid privately. You compare offers and choose the transporter yourself."}
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Link href="/register/seller" className="btn bg-white text-navy-900 hover:bg-sky-50">
                <Package size={17} /> {t(locale, "registerSeller")}
              </Link>
              <Link href="/register/transporter" className="btn border border-white/25 text-white hover:bg-white/10">
                <Truck size={17} /> {t(locale, "registerTransporter")}
              </Link>
            </div>
            <dl className="mt-9 grid grid-cols-3 gap-4 border-t border-white/15 pt-6 text-sm">
              <div>
                <dt className="text-navy-200">{bn ? "অনুমোদিত ট্রান্সপোর্টার" : "Verified transporters"}</dt>
                <dd className="mt-1 text-2xl font-bold">{stats.transporters}</dd>
              </div>
              <div>
                <dt className="text-navy-200">{bn ? "সম্পন্ন ডেলিভারি" : "Deliveries completed"}</dt>
                <dd className="mt-1 text-2xl font-bold">{stats.completed}</dd>
              </div>
              <div>
                <dt className="text-navy-200">{bn ? "জেলা" : "Districts"}</dt>
                <dd className="mt-1 text-2xl font-bold">{stats.districts}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-2xl bg-white p-1.5 shadow-xl">
            <div className="rounded-xl bg-slate-50 p-4 sm:p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {bn ? "অর্ডার কার্ডের নমুনা" : "Example order card"}
                </p>
                <Badge tone="green">{bn ? "বিড চলছে" : "Bidding open"}</Badge>
              </div>
              <p className="mt-3 text-lg font-bold text-navy-900">Potato — 12 Ton</p>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1"><MapPin size={14} /> Bogura</span>
                <span aria-hidden>→</span>
                <span className="inline-flex items-center gap-1"><MapPin size={14} /> Chattogram</span>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-200 pt-4 text-sm">
                <div>
                  <p className="text-xs text-slate-500">{bn ? "পণ্য" : "Product"}</p>
                  <p className="font-semibold text-navy-900">{bn ? "কৃষিপণ্য" : "Agricultural"}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">{bn ? "গাড়ি" : "Vehicle"}</p>
                  <p className="font-semibold text-navy-900">{bn ? "কভারড ভ্যান" : "Covered van"}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">{bn ? "পিকআপ" : "Pickup"}</p>
                  <p className="font-semibold text-navy-900">18 Dec</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">{bn ? "বিড শেষ" : "Bid ends"}</p>
                  <p className="font-semibold text-navy-900">16 Dec</p>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-4">
                <p className="text-xs text-slate-500">{bn ? "কম বিড স্বয়ংক্রিয়ভাবে জেতে না" : "Lowest bid does not auto-win"}</p>
                <span className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700">
                  <BadgeCheck size={15} /> {bn ? "যাচাইকৃত" : "Verified"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page py-12 sm:py-16">
        <h2 className="text-2xl font-bold text-navy-900">{bn ? "কীভাবে কাজ করে" : "How it works"}</h2>
        <p className="mt-2 text-slate-600">
          {bn ? "পাঁচ ধাপে অর্ডার থেকে ডেলিভারি।" : "Five steps from order to delivery."}
        </p>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {steps.map((s) => (
            <li key={s.title} className="card-pad">
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-sky-50 text-sky-700"><s.icon size={20} /></span>
              <p className="mt-3 font-semibold text-navy-900">{s.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-y border-slate-200 bg-white py-12 sm:py-16">
        <div className="container-page grid gap-5 lg:grid-cols-2">
          <CardPad>
            <Badge tone="navy">{bn ? "সেলারদের জন্য" : "For sellers"}</Badge>
            <h2 className="mt-3 text-xl font-bold text-navy-900">{bn ? "ব্যবসার জন্য পরিবহন সহজ করুন" : "Move goods without phone calls"}</h2>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
              {(bn
                ? ["অ্যাকাউন্ট সবসময় ফ্রি", "বিড দেখা যায়, কিন্তু প্রতিযোগী কেউ দাম দেখে না", "নিজের পছন্দে ট্রান্সপোর্টার বাছুন", "পিকআপ ও ডেলিভারির প্রমাণ সংরক্ষিত"]
                : ["Accounts are always free", "You see every bid; competitors never see each other's price", "You choose the transporter, not the algorithm", "Pickup and delivery proof stay on record"]
              ).map((x) => (
                <li key={x} className="flex gap-2"><CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald-600" /> {x}</li>
              ))}
            </ul>
            <Link href="/for-sellers" className="mt-5 inline-block text-sm font-semibold text-sky-700 hover:underline">
              {bn ? "সেলারদের জন্য বিস্তারিত →" : "More for sellers →"}
            </Link>
          </CardPad>
          <CardPad>
            <Badge tone="sky">{bn ? "ট্রান্সপোর্টারদের জন্য" : "For transporters"}</Badge>
            <h2 className="mt-3 text-xl font-bold text-navy-900">{bn ? "নিজের এলাকার অর্ডার পান" : "Find loads in your area"}</h2>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-700">
              {(bn
                ? ["ফ্রি প্ল্যানে মাসে ৫টি বিড", "গাড়ির ধরন ও ধারণক্ষমতা অনুযায়ী অর্ডার", "বিড প্রত্যাহার বা হালনাগাদ করা যায়", "মাসিক ও বাৎসরিক প্ল্যান"]
                : ["5 bids per month on the free plan", "Orders that match your vehicle type and capacity", "Edit or withdraw a bid before acceptance", "Monthly and yearly plans"]
              ).map((x) => (
                <li key={x} className="flex gap-2"><CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald-600" /> {x}</li>
              ))}
            </ul>
            <Link href="/for-transporters" className="mt-5 inline-block text-sm font-semibold text-sky-700 hover:underline">
              {bn ? "ট্রান্সপোর্টারদের জন্য বিস্তারিত →" : "More for transporters →"}
            </Link>
          </CardPad>
        </div>
      </section>

      <section className="container-page py-12 sm:py-16">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-navy-900">{bn ? "মেম্বারশিপ প্ল্যান" : "Membership plans"}</h2>
            <p className="mt-2 text-slate-600">{bn ? "সেলারদের জন্য সবসময় ফ্রি।" : "Always free for sellers."}</p>
          </div>
          <Link href="/pricing" className="text-sm font-semibold text-sky-700 hover:underline">
            {bn ? "সব প্ল্যান দেখুন →" : "See all plans →"}
          </Link>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {plans.map((p) => (
            <Card key={p.id} className="p-5">
              <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">{bn ? p.name_bn : p.name_en}</p>
              <p className="mt-2 text-2xl font-bold text-navy-900">
                {money(p.price_bdt, locale)}
                <span className="text-sm font-normal text-slate-500">/{bn ? "মাস" : "month"}</span>
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {p.bid_limit === null ? (bn ? "আনলিমিটেড বিড*" : "Unlimited bids*") : `${p.bid_limit} ${bn ? "বিড/মাস" : "bids/month"}`}
              </p>
            </Card>
          ))}
        </div>
      </section>

      <section className="container-page pb-16">
        <div className="rounded-2xl bg-sky-600 px-6 py-10 text-white sm:px-10">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-2xl font-bold">{bn ? "আজই শুরু করুন" : "Start today"}</h2>
              <p className="mt-1 text-sky-50">
                {bn ? "সেলার হিসেবে ফ্রি রেজিস্টার করুন, অথবা ট্রান্সপোর্টার হিসেবে যোগ দিন।" : "Register free as a seller, or join as a transporter."}
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Link href="/register/seller" className="btn bg-white text-sky-800 hover:bg-sky-50">{t(locale, "registerSeller")}</Link>
              <Link href="/register/transporter" className="btn border border-white/40 text-white hover:bg-white/10">{t(locale, "registerTransporter")}</Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
