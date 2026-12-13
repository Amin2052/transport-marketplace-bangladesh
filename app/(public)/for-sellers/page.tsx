import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, ClipboardList, Gavel, PackageSearch, ShieldCheck } from "lucide-react";
import { getLocale } from "@/lib/locale";
import { CardPad } from "@/components/ui";

export const metadata: Metadata = { title: "For product sellers" };

export default async function ForSellersPage() {
  const bn = (await getLocale()) === "bn";
  const points = bn
    ? [
        "অ্যাকাউন্ট ও অর্ডার পোস্ট করা সবসময় ফ্রি।",
        "পণ্যের ছবি, ওজন, প্যাকেজিং ও বিশেষ নির্দেশনা যোগ করুন।",
        "যাচাইকৃত ট্রান্সপোর্টারদের গোপন বিড পান।",
        "দাম, রেটিং, গাড়ির ধারণক্ষমতা ও ডেলিভারি সময় পাশাপাশি দেখুন।",
        "একটি বিড গ্রহণ করলে বাকিগুলো স্বয়ংক্রিয়ভাবে বন্ধ হয়।",
        "পিকআপ ও ডেলিভারি প্রমাণ দেখে নিজে ডেলিভারি নিশ্চিত করুন।",
        "সম্পন্ন অর্ডারের পর ট্রান্সপোর্টারকে রেটিং দিন।",
      ]
    : [
        "Your account and order posting are always free.",
        "Add product photos, weight, packaging and handling notes.",
        "Receive private bids from verified transporters.",
        "Compare price, rating, vehicle capacity and delivery time side by side.",
        "When you accept a bid, the other bids close automatically.",
        "Check pickup and delivery proof, then confirm delivery yourself.",
        "Rate the transporter after a completed order.",
      ];
  const steps = [
    { icon: ClipboardList, t: bn ? "অর্ডার তৈরি" : "Create the order", d: bn ? "পণ্য, রুট, তারিখ ও গাড়ির চাহিদা দিন।" : "Product, route, dates and vehicle needs." },
    { icon: Gavel, t: bn ? "বিড সংগ্রহ" : "Collect bids", d: bn ? "যোগ্য ট্রান্সপোর্টাররা দাম ও সময় জানান।" : "Eligible transporters offer price and time." },
    { icon: PackageSearch, t: bn ? "তুলনা" : "Compare", d: bn ? "প্রোফাইল, গাড়ি, রেটিং ও অভিজ্ঞতা দেখুন।" : "Profile, vehicle, rating and experience." },
    { icon: ShieldCheck, t: bn ? "ডেলিভারি নিশ্চিত" : "Confirm delivery", d: bn ? "প্রমাণ দেখে অর্ডার সম্পন্ন করুন।" : "Review proof and close the order." },
  ];
  return (
    <main className="container-page py-10 sm:py-14">
      <div className="grid gap-10 lg:grid-cols-[1.1fr_.9fr] lg:items-start">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-sky-700">{bn ? "সেলার" : "Sellers"}</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">
            {bn ? "আপনার পণ্য, সঠিক ট্রাক, ন্যায্য দাম" : "Your goods, the right truck, a fair price"}
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600">
            {bn
              ? "ফোনে দাম দরদাম করার বদলে এক জায়গায় অর্ডার দিন। যাচাইকৃত ট্রান্সপোর্টারদের কাছ থেকে বিড নিন এবং নিজের শর্তে বাছাই করুন।"
              : "Instead of calling around for prices, post once. Get bids from verified transporters and choose on your own terms."}
          </p>
          <ul className="mt-6 space-y-3">
            {points.map((p) => (
              <li key={p} className="flex gap-2.5 text-sm text-slate-700">
                <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-600" /> {p}
              </li>
            ))}
          </ul>
          <Link href="/register/seller" className="btn-primary mt-7">
            {bn ? "ফ্রি সেলার অ্যাকাউন্ট খুলুন" : "Create a free seller account"}
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          {steps.map((s) => (
            <CardPad key={s.t} className="flex gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-navy-50 text-navy-800"><s.icon size={20} /></span>
              <div>
                <p className="font-semibold text-navy-900">{s.t}</p>
                <p className="mt-0.5 text-sm text-slate-600">{s.d}</p>
              </div>
            </CardPad>
          ))}
        </div>
      </div>
    </main>
  );
}
