import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BadgeCheck, FileCheck2, Gavel, Package, Star, Truck, Users } from "lucide-react";
import { getLocale } from "@/lib/locale";
import { CardPad } from "@/components/ui";

export const metadata: Metadata = { title: "How it works" };

export default async function HowItWorksPage() {
  const bn = (await getLocale()) === "bn";
  const steps = [
    {
      icon: Users, title: bn ? "অ্যাকাউন্ট খুলুন" : "Create an account",
      body: bn
        ? "সেলার অ্যাকাউন্ট সবসময় ফ্রি। ট্রান্সপোর্টার ফ্রি প্ল্যানে শুরু করতে পারেন, পরে আপগ্রেড করতে পারেন।"
        : "Seller accounts are always free. Transporters start on the free plan and can upgrade later.",
    },
    {
      icon: FileCheck2, title: bn ? "যাচাই করুন" : "Verify your account",
      body: bn
        ? "মোবাইল ও ইমেইল ওটিপি যাচাই করুন। এরপর এনআইডি, ট্রেড লাইসেন্স এবং গাড়ির কাগজ জমা দিন। অ্যাডমিন পর্যালোচনা করে অ্যাকাউন্ট চালু করেন।"
        : "Verify your mobile and email with an OTP. Then submit NID, trade licence and vehicle documents. An admin reviews and activates the account.",
    },
    {
      icon: Package, title: bn ? "অর্ডার পোস্ট করুন" : "Post a transport order",
      body: bn
        ? "পণ্য, ওজন, প্যাকেজিং, পিকআপ ও গন্তব্য, গাড়ির ধরন এবং বিডের শেষ সময় দিন। বাজেট দেওয়া বাধ্যতামূলক নয়।"
        : "Add the product, weight, packaging, pickup and destination, vehicle type and bidding deadline. An expected budget is optional.",
    },
    {
      icon: Gavel, title: bn ? "বিড তুলনা করুন" : "Compare bids",
      body: bn
        ? "যোগ্য ট্রান্সপোর্টাররা গোপন বিড দেন। সেলার দাম, রেটিং, গাড়ি, সময় ও সম্পন্ন অর্ডার দেখে তুলনা করেন।"
        : "Eligible transporters bid privately. The seller compares price, rating, vehicle, delivery time and completed orders.",
    },
    {
      icon: BadgeCheck, title: bn ? "একটি বিড গ্রহণ করুন" : "Accept one bid",
      body: bn
        ? "শুধু একটি বিড গ্রহণ করা যায়। অন্য বিডগুলো স্বয়ংক্রিয়ভাবে বন্ধ হয় এবং সব বিডারকে জানানো হয়।"
        : "Only one bid can be accepted. Other bids close automatically and every bidder is notified.",
    },
    {
      icon: Truck, title: bn ? "পিকআপ ও ডেলিভারি" : "Pickup and delivery",
      body: bn
        ? "ট্রান্সপোর্টার পিকআপ নিশ্চিত করে, পরিবহন শুরু করে, প্রমাণ আপলোড করে এবং ডেলিভারি সম্পন্ন করে।"
        : "The transporter confirms pickup, starts transport, uploads proof and marks delivery.",
    },
    {
      icon: Star, title: bn ? "সেলার নিশ্চিত করে" : "Seller confirms",
      body: bn
        ? "সেলার ডেলিভারি প্রমাণ দেখে নিশ্চিত করেন। তারপরই অর্ডার সম্পন্ন হয় এবং রিভিউ দেওয়া যায়।"
        : "The seller checks the delivery proof and confirms. Only then is the order completed and open for review.",
    },
  ];

  return (
    <main className="container-page py-10 sm:py-14">
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="text-3xl font-bold tracking-tight text-navy-900 sm:text-4xl">
          {bn ? "কীভাবে কাজ করে" : "How the marketplace works"}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600">
          {bn
            ? "অর্ডার পোস্ট করা থেকে ডেলিভারি নিশ্চিত করা পর্যন্ত প্রতিটি ধাপ রেকর্ড থাকে।"
            : "Every step from posting an order to confirming delivery is recorded."}
        </p>
      </div>

      <ol className="mx-auto mt-10 max-w-4xl space-y-4">
        {steps.map((s, i) => (
          <li key={s.title} className="card flex gap-4 p-5">
            <div className="flex flex-col items-center">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-navy-50 text-navy-800"><s.icon size={20} /></span>
              {i < steps.length - 1 ? <span className="mt-1 hidden w-px flex-1 bg-slate-200 sm:block" /> : null}
            </div>
            <div>
              <p className="font-semibold text-navy-900">{s.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">{s.body}</p>
            </div>
          </li>
        ))}
      </ol>

      <CardPad className="mx-auto mt-8 max-w-4xl">
        <p className="font-semibold text-navy-900">{bn ? "গুরুত্বপূর্ণ নিয়ম" : "Important rules"}</p>
        <ul className="mt-2 space-y-1.5 text-sm text-slate-600">
          <li>• {bn ? "সবচেয়ে কম দাম স্বয়ংক্রিয়ভাবে জেতে না। সেলার নিজে বাছেন।" : "The lowest price never wins automatically. The seller decides."}</li>
          <li>• {bn ? "পেইড মেম্বারশিপ যাচাই বা গাড়ির যোগ্যতা বদলায় না।" : "Paid membership never bypasses verification or vehicle eligibility."}</li>
          <li>• {bn ? "প্রতিযোগী ট্রান্সপোর্টাররা একে অপরের দাম দেখতে পায় না।" : "Competing transporters cannot see each other's prices."}</li>
          <li>• {bn ? "ভাড়া সেলার ও ট্রান্সপোর্টারের মধ্যে সরাসরি। প্ল্যাটফর্ম শুধু মেম্বারশিপ ফি নেয়।" : "Freight is paid directly between seller and transporter. The platform only charges membership fees."}</li>
        </ul>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/register/seller" className="btn-primary">{bn ? "সেলার হিসেবে শুরু করুন" : "Start as a seller"} <ArrowRight size={16} /></Link>
          <Link href="/register/transporter" className="btn-outline">{bn ? "ট্রান্সপোর্টার হিসেবে যোগ দিন" : "Join as a transporter"}</Link>
        </div>
      </CardPad>
    </main>
  );
}
