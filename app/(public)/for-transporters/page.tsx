import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, Car, CheckCircle2, Gavel, MapPin, Wallet } from "lucide-react";
import { getLocale } from "@/lib/locale";
import { all } from "@/lib/db";
import { CardPad } from "@/components/ui";
import { money } from "@/lib/format";

export const metadata: Metadata = { title: "For transporters" };

export default async function ForTransportersPage() {
  const locale = await getLocale();
  const bn = locale === "bn";
  let plans: any[] = [];
  try {
    plans = all<any>("SELECT * FROM subscription_plans WHERE active=1 ORDER BY sort_order, price_bdt");
  } catch { /* first boot */ }
  const points = bn
    ? [
        "ফ্রি প্ল্যানে মাসে ৫টি বিড। পেইড প্ল্যানে বেশি বিড।",
        "শুধু আপনার গাড়ির ধরন ও ধারণক্ষমতার অর্ডার দেখুন।",
        "বিড দেওয়ার আগে বিস্তারিত দেখুন, পরে হালনাগাদ বা প্রত্যাহার করুন।",
        "প্রতিযোগীর দাম কখনো দেখা যায় না।",
        "গৃহীত অর্ডারের পিকআপ ও ডেলিভারি প্রমাণ আপলোড করুন।",
        "পেইড মেম্বারশিপ যাচাই বা গাড়ির যোগ্যতা বদলায় না।",
      ]
    : [
        "5 bids per month on the free plan. More bids on paid plans.",
        "See only orders that match your vehicle type and capacity.",
        "Review the details before bidding, then edit or withdraw.",
        "You never see a competitor's price.",
        "Upload pickup and delivery proof for accepted orders.",
        "Paid membership never changes verification or vehicle rules.",
      ];
  return (
    <main className="container-page py-10 sm:py-14">
      <div className="grid gap-10 lg:grid-cols-[1.05fr_.95fr] lg:items-start">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-sky-700">{bn ? "ট্রান্সপোর্টার" : "Transporters"}</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">
            {bn ? "খালি গাড়ি নয়, আয়ের সুযোগ" : "Keep your trucks earning"}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600">
            {bn
              ? "আপনার এলাকার যাচাইকৃত বিক্রেতাদের অর্ডার দেখুন, প্রতিযোগিতামূলক দামে বিড দিন এবং ডেলিভারি সম্পন্ন করুন।"
              : "See verified sellers' orders in your area, bid a competitive price and complete the delivery."}
          </p>
          <ul className="mt-6 space-y-3">
            {points.map((p) => (
              <li key={p} className="flex gap-2.5 text-sm text-slate-700">
                <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-600" /> {p}
              </li>
            ))}
          </ul>
          <div className="mt-7 flex flex-wrap gap-2">
            <Link href="/register/transporter" className="btn-primary">{bn ? "ট্রান্সপোর্টার হিসেবে যোগ দিন" : "Join as a transporter"}</Link>
            <Link href="/pricing" className="btn-outline">{bn ? "প্ল্যান দেখুন" : "See plans"}</Link>
          </div>
        </div>

        <div className="space-y-3">
          <CardPad>
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-emerald-50 text-emerald-700"><BadgeCheck size={20} /></span>
              <div>
                <p className="font-semibold text-navy-900">{bn ? "যাচাই ছাড়া বিড নয়" : "No verification, no bidding"}</p>
                <p className="text-sm text-slate-600">{bn ? "এনআইডি, ট্রেড লাইসেন্স ও গাড়ির কাগজ অ্যাডমিন যাচাই করেন।" : "Admin checks NID, trade licence and vehicle papers."}</p>
              </div>
            </div>
          </CardPad>
          <CardPad>
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-sky-50 text-sky-700"><MapPin size={20} /></span>
              <div>
                <p className="font-semibold text-navy-900">{bn ? "এলাকাভিত্তিক অর্ডার" : "Orders in your area"}</p>
                <p className="text-sm text-slate-600">{bn ? "বিভাগ, জেলা, পণ্য ও তারিখ অনুযায়ী ফিল্টার করুন।" : "Filter by division, district, product and date."}</p>
              </div>
            </div>
          </CardPad>
          <CardPad>
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-amber-50 text-amber-700"><Wallet size={20} /></span>
              <div>
                <p className="font-semibold text-navy-900">{bn ? "সরাসরি ভাড়া" : "Direct freight payment"}</p>
                <p className="text-sm text-slate-600">{bn ? "ডেলিভারির পর সেলার সরাসরি আপনাকে ভাড়া দেন।" : "The seller pays you directly after delivery."}</p>
              </div>
            </div>
          </CardPad>
          <CardPad>
            <p className="text-sm font-semibold text-navy-900">{bn ? "প্ল্যানের দাম" : "Plan prices"}</p>
            <ul className="mt-2 space-y-1.5 text-sm text-slate-600">
              {plans.map((p) => (
                <li key={p.id} className="flex justify-between gap-3">
                  <span>{locale === "bn" ? p.name_bn : p.name_en}</span>
                  <span className="font-semibold text-navy-900">{money(p.price_bdt, locale)}{p.price_bdt > 0 ? <span className="font-normal text-slate-500">/{bn ? "মাস" : "mo"}</span> : null}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500"><Car size={14} /> {bn ? "একাধিক গাড়ি যোগ করা যায়।" : "Add more than one vehicle."}</p>
          </CardPad>
        </div>
      </div>
    </main>
  );
}
