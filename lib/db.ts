import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { BD_LOCATIONS, SEED_CATEGORIES, SEED_VEHICLE_TYPES } from "./seed-data";

export const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
const DB_PATH = process.env.DATABASE_PATH || path.join(DATA_DIR, "app.db");

export type Row = Record<string, any>;

const SCHEMA = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;
PRAGMA busy_timeout = 5000;

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','seller','transporter')),
  status TEXT NOT NULL DEFAULT 'pending_verification'
    CHECK (status IN ('pending_verification','under_review','approved','rejected','suspended','deactivated')),
  phone_verified INTEGER NOT NULL DEFAULT 0,
  email_verified INTEGER NOT NULL DEFAULT 0,
  rejection_reason TEXT,
  locale TEXT NOT NULL DEFAULT 'en',
  is_primary_admin INTEGER NOT NULL DEFAULT 0,
  last_login_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_users_role_status ON users(role, status);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  user_agent TEXT,
  ip TEXT
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS otp_codes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  channel TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  purpose TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  display_code TEXT,
  consumed_at TEXT,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS password_resets (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL DEFAULT 0,
  window_start TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS seller_profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  company_name TEXT,
  business_address TEXT NOT NULL,
  division TEXT NOT NULL,
  district TEXT NOT NULL,
  upazila TEXT,
  nid_number TEXT,
  photo_file_id TEXT
);

CREATE TABLE IF NOT EXISTS transporter_profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  company_name TEXT NOT NULL,
  business_description TEXT,
  business_address TEXT NOT NULL,
  division TEXT NOT NULL,
  district TEXT NOT NULL,
  upazila TEXT,
  trade_license_number TEXT,
  nid_number TEXT,
  photo_file_id TEXT,
  approved_at TEXT
);

CREATE TABLE IF NOT EXISTS files (
  id TEXT PRIMARY KEY,
  owner_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  original_name TEXT NOT NULL,
  mime TEXT NOT NULL,
  size INTEGER NOT NULL,
  storage_path TEXT NOT NULL,
  visibility TEXT NOT NULL DEFAULT 'private' CHECK (visibility IN ('private','marketplace')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS verification_documents (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  file_id TEXT NOT NULL REFERENCES files(id),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  review_note TEXT,
  reviewed_by TEXT REFERENCES users(id),
  reviewed_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_docs_owner ON verification_documents(owner_id);

CREATE TABLE IF NOT EXISTS product_categories (
  id TEXT PRIMARY KEY,
  name_en TEXT NOT NULL,
  name_bn TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS vehicle_types (
  id TEXT PRIMARY KEY,
  name_en TEXT NOT NULL,
  name_bn TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS locations (
  id TEXT PRIMARY KEY,
  division TEXT NOT NULL,
  division_bn TEXT NOT NULL,
  district TEXT NOT NULL,
  district_bn TEXT NOT NULL,
  upazila TEXT,
  upazila_bn TEXT,
  active INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS idx_locations_district ON locations(division, district);

CREATE TABLE IF NOT EXISTS vehicles (
  id TEXT PRIMARY KEY,
  transporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  vehicle_type_id TEXT NOT NULL REFERENCES vehicle_types(id),
  registration_number TEXT NOT NULL UNIQUE,
  capacity_tons REAL NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  covered INTEGER NOT NULL DEFAULT 0,
  refrigerated INTEGER NOT NULL DEFAULT 0,
  availability TEXT NOT NULL DEFAULT 'available' CHECK (availability IN ('available','busy','inactive')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  review_note TEXT,
  registration_doc_id TEXT REFERENCES files(id),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_vehicles_owner ON vehicles(transporter_id);

CREATE TABLE IF NOT EXISTS vehicle_images (
  id TEXT PRIMARY KEY,
  vehicle_id TEXT NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  file_id TEXT NOT NULL REFERENCES files(id)
);

CREATE TABLE IF NOT EXISTS transport_orders (
  id TEXT PRIMARY KEY,
  order_number TEXT NOT NULL UNIQUE,
  seller_id TEXT NOT NULL REFERENCES users(id),
  product_name TEXT NOT NULL,
  category_id TEXT REFERENCES product_categories(id),
  product_description TEXT,
  weight REAL NOT NULL,
  weight_unit TEXT NOT NULL CHECK (weight_unit IN ('kg','ton')),
  product_condition TEXT NOT NULL CHECK (product_condition IN ('dry','wet')),
  packaging_type TEXT NOT NULL,
  package_count INTEGER NOT NULL DEFAULT 1,
  special_handling TEXT,
  pickup_division TEXT NOT NULL,
  pickup_district TEXT NOT NULL,
  pickup_upazila TEXT,
  pickup_area TEXT,
  pickup_address TEXT NOT NULL,
  pickup_contact_name TEXT NOT NULL,
  pickup_contact_phone TEXT NOT NULL,
  pickup_date TEXT NOT NULL,
  pickup_time TEXT,
  destination_division TEXT NOT NULL,
  destination_district TEXT NOT NULL,
  destination_upazila TEXT,
  destination_area TEXT,
  destination_address TEXT NOT NULL,
  receiver_name TEXT NOT NULL,
  receiver_phone TEXT NOT NULL,
  delivery_deadline TEXT,
  vehicle_type_id TEXT REFERENCES vehicle_types(id),
  min_capacity_tons REAL NOT NULL DEFAULT 0,
  vehicles_required INTEGER NOT NULL DEFAULT 1,
  covered_required INTEGER NOT NULL DEFAULT 0,
  refrigerated_required INTEGER NOT NULL DEFAULT 0,
  other_requirements TEXT,
  bidding_mode TEXT NOT NULL DEFAULT 'open' CHECK (bidding_mode IN ('open')),
  expected_budget REAL,
  bidding_deadline TEXT NOT NULL,
  expiry_date TEXT,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft','open_for_bidding','bidding_closed','assigned','pickup_scheduled',
      'picked_up','in_transit','delivered','completed','cancelled','expired','disputed','failed_delivery')),
  cancel_reason TEXT,
  published_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_orders_seller ON transport_orders(seller_id, status);
CREATE INDEX IF NOT EXISTS idx_orders_status ON transport_orders(status, bidding_deadline);
CREATE INDEX IF NOT EXISTS idx_orders_route ON transport_orders(pickup_district, destination_district);

CREATE TABLE IF NOT EXISTS order_images (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES transport_orders(id) ON DELETE CASCADE,
  file_id TEXT NOT NULL REFERENCES files(id)
);

CREATE TABLE IF NOT EXISTS bids (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES transport_orders(id) ON DELETE CASCADE,
  transporter_id TEXT NOT NULL REFERENCES users(id),
  vehicle_id TEXT NOT NULL REFERENCES vehicles(id),
  offered_price REAL NOT NULL CHECK (offered_price > 0),
  eta_hours INTEGER NOT NULL,
  additional_message TEXT,
  valid_until TEXT,
  revision INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active','withdrawn','expired','accepted','not_selected','rejected')),
  submitted_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_one_active_bid ON bids(order_id, transporter_id) WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_bids_order ON bids(order_id);
CREATE INDEX IF NOT EXISTS idx_bids_transporter ON bids(transporter_id, status, submitted_at);

CREATE TABLE IF NOT EXISTS bid_history (
  id TEXT PRIMARY KEY,
  bid_id TEXT NOT NULL REFERENCES bids(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  old_price REAL,
  new_price REAL,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS order_assignments (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL UNIQUE REFERENCES transport_orders(id),
  bid_id TEXT NOT NULL UNIQUE REFERENCES bids(id),
  transporter_id TEXT NOT NULL REFERENCES users(id),
  vehicle_id TEXT NOT NULL REFERENCES vehicles(id),
  agreed_price REAL NOT NULL,
  assigned_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS order_status_history (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES transport_orders(id) ON DELETE CASCADE,
  from_status TEXT,
  to_status TEXT NOT NULL,
  actor_id TEXT,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_history_order ON order_status_history(order_id, created_at);

CREATE TABLE IF NOT EXISTS proofs (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES transport_orders(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('pickup','delivery')),
  file_id TEXT REFERENCES files(id),
  receiver_name TEXT,
  receiver_phone TEXT,
  delivered_at TEXT,
  note TEXT,
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS subscription_plans (
  id TEXT PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_bn TEXT NOT NULL,
  price_bdt REAL NOT NULL DEFAULT 0,
  duration_days INTEGER NOT NULL DEFAULT 30,
  bid_limit INTEGER,
  yearly_price_bdt REAL,
  features_en TEXT,
  features_bn TEXT,
  featured_profile INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id TEXT PRIMARY KEY,
  transporter_id TEXT NOT NULL REFERENCES users(id),
  plan_id TEXT NOT NULL REFERENCES subscription_plans(id),
  start_date TEXT NOT NULL,
  expiry_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','expired','cancelled')),
  transaction_id TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_subs_transporter ON subscriptions(transporter_id, status);
CREATE UNIQUE INDEX IF NOT EXISTS uq_active_sub ON subscriptions(transporter_id) WHERE status = 'active';

CREATE TABLE IF NOT EXISTS subscription_transactions (
  id TEXT PRIMARY KEY,
  txn_ref TEXT NOT NULL UNIQUE,
  transporter_id TEXT NOT NULL REFERENCES users(id),
  plan_id TEXT NOT NULL REFERENCES subscription_plans(id),
  billing_cycle TEXT NOT NULL DEFAULT 'monthly',
  amount REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'BDT',
  gateway TEXT NOT NULL DEFAULT 'sandbox',
  gateway_ref TEXT,
  signature TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','success','failed')),
  failure_reason TEXT,
  paid_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_gateway_ref ON subscription_transactions(gateway, gateway_ref);
CREATE INDEX IF NOT EXISTS idx_txn_transporter ON subscription_transactions(transporter_id, created_at);

CREATE TABLE IF NOT EXISTS invoices (
  id TEXT PRIMARY KEY,
  invoice_number TEXT NOT NULL UNIQUE,
  transaction_id TEXT NOT NULL UNIQUE REFERENCES subscription_transactions(id),
  transporter_id TEXT NOT NULL,
  amount REAL NOT NULL,
  currency TEXT NOT NULL DEFAULT 'BDT',
  issued_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL UNIQUE REFERENCES transport_orders(id),
  seller_id TEXT NOT NULL REFERENCES users(id),
  transporter_id TEXT NOT NULL REFERENCES users(id),
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT,
  status TEXT NOT NULL DEFAULT 'visible' CHECK (status IN ('visible','hidden')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_reviews_transporter ON reviews(transporter_id, status);

CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES transport_orders(id) ON DELETE CASCADE,
  seller_id TEXT NOT NULL REFERENCES users(id),
  transporter_id TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (order_id, transporter_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id TEXT NOT NULL REFERENCES users(id),
  body TEXT,
  file_id TEXT REFERENCES files(id),
  read_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_messages_conv ON messages(conversation_id, created_at);

CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  title_en TEXT NOT NULL,
  title_bn TEXT NOT NULL,
  link TEXT,
  read_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_notif_user ON notifications(user_id, read_at);

CREATE TABLE IF NOT EXISTS disputes (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES transport_orders(id),
  raised_by TEXT NOT NULL REFERENCES users(id),
  reason TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','under_review','resolved','rejected')),
  decision TEXT,
  resolved_by TEXT REFERENCES users(id),
  resolved_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS dispute_evidence (
  id TEXT PRIMARY KEY,
  dispute_id TEXT NOT NULL REFERENCES disputes(id) ON DELETE CASCADE,
  file_id TEXT NOT NULL REFERENCES files(id),
  added_by TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS admin_activity_logs (
  id TEXT PRIMARY KEY,
  admin_id TEXT NOT NULL REFERENCES users(id),
  action TEXT NOT NULL,
  target_type TEXT,
  target_id TEXT,
  reason TEXT,
  meta TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_logs_admin ON admin_activity_logs(created_at);

CREATE TABLE IF NOT EXISTS system_settings (
  key TEXT PRIMARY KEY,
  value TEXT
);

CREATE TABLE IF NOT EXISTS counters (
  name TEXT PRIMARY KEY,
  value INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS content_pages (
  slug TEXT PRIMARY KEY,
  title_en TEXT NOT NULL,
  title_bn TEXT NOT NULL,
  body_en TEXT NOT NULL,
  body_bn TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS faqs (
  id TEXT PRIMARY KEY,
  question_en TEXT NOT NULL,
  question_bn TEXT NOT NULL,
  answer_en TEXT NOT NULL,
  answer_bn TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1
);
`;

declare global {
  // eslint-disable-next-line no-var
  var __tmbd_db: DatabaseSync | undefined;
}

function seed(db: DatabaseSync) {
  const id = () => crypto.randomUUID();
  const now = new Date().toISOString();
  const has = (sql: string, ...p: any[]) => !!db.prepare(sql).get(...p);

  if (!has("SELECT 1 FROM product_categories LIMIT 1")) {
    const st = db.prepare("INSERT INTO product_categories (id,name_en,name_bn,sort_order) VALUES (?,?,?,?)");
    SEED_CATEGORIES.forEach((c, i) => st.run(id(), c.en, c.bn, i));
  }
  if (!has("SELECT 1 FROM vehicle_types LIMIT 1")) {
    const st = db.prepare("INSERT INTO vehicle_types (id,name_en,name_bn,sort_order) VALUES (?,?,?,?)");
    SEED_VEHICLE_TYPES.forEach((c, i) => st.run(id(), c.en, c.bn, i));
  }
  if (!has("SELECT 1 FROM locations LIMIT 1")) {
    const st = db.prepare(
      "INSERT INTO locations (id,division,division_bn,district,district_bn) VALUES (?,?,?,?,?)",
    );
    for (const div of BD_LOCATIONS)
      for (const d of div.districts) st.run(id(), div.division, div.divisionBn, d.en, d.bn);
  }
  if (!has("SELECT 1 FROM subscription_plans LIMIT 1")) {
    const st = db.prepare(`INSERT INTO subscription_plans
      (id,code,name_en,name_bn,price_bdt,duration_days,bid_limit,features_en,features_bn,featured_profile,sort_order)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`);
    st.run(id(), "free", "Free", "ফ্রি", 0, 30, 5,
      "Eligible order access\n5 bids per month\nBasic dashboard\nStandard notifications",
      "যোগ্য অর্ডার দেখা\nমাসে ৫টি বিড\nসাধারণ ড্যাশবোর্ড\nস্ট্যান্ডার্ড নোটিফিকেশন", 0, 0);
    st.run(id(), "standard", "Standard", "স্ট্যান্ডার্ড", 499, 30, 50,
      "50 bids per month\nAdvanced filters\nPriority notifications\nOrder analytics",
      "মাসে ৫০টি বিড\nউন্নত ফিল্টার\nঅগ্রাধিকার নোটিফিকেশন\nঅর্ডার অ্যানালিটিক্স", 0, 1);
    st.run(id(), "premium", "Premium", "প্রিমিয়াম", 999, 30, null,
      "Unlimited bids (fair use)\nAdvanced analytics\nFeatured profile\nPriority support",
      "আনলিমিটেড বিড (ফেয়ার ইউজ)\nউন্নত অ্যানালিটিক্স\nফিচার্ড প্রোফাইল\nঅগ্রাধিকার সাপোর্ট", 1, 2);
  }
  const settings: Record<string, string> = {
    site_name_en: "Transport Marketplace Bangladesh",
    site_name_bn: "ট্রান্সপোর্ট মার্কেটপ্লেস বাংলাদেশ",
    contact_phone: "+8801700000000",
    contact_email: "support@tmbd.example",
    contact_address_en: "Level 4, 12 Karwan Bazar, Dhaka 1215, Bangladesh",
    contact_address_bn: "লেভেল ৪, ১২ কারওয়ান বাজার, ঢাকা ১২১৫, বাংলাদেশ",
    facebook_url: "https://facebook.com/",
    linkedin_url: "https://linkedin.com/",
    maintenance_mode: "0",
    auto_complete_days: "0",
    withdrawn_bids_count: "1",
    kyc_required_seller: "1",
    kyc_required_transporter: "1",
    min_bid_price: "100",
    support_hours: "Sat–Thu, 9:00–18:00",
    reward_note: "",
  };
  const ss = db.prepare("INSERT OR IGNORE INTO system_settings (key,value) VALUES (?,?)");
  for (const [k, v] of Object.entries(settings)) ss.run(k, v);

  if (!has("SELECT 1 FROM faqs LIMIT 1")) {
    const st = db.prepare(
      "INSERT INTO faqs (id,question_en,question_bn,answer_en,answer_bn,sort_order) VALUES (?,?,?,?,?,?)",
    );
    const rows: [string, string, string, string][] = [
      ["Is a seller account free?", "সেলার অ্যাকাউন্ট কি ফ্রি?",
        "Yes. Seller accounts are always free on Transport Marketplace Bangladesh.",
        "হ্যাঁ। ট্রান্সপোর্ট মার্কেটপ্লেস বাংলাদেশে সেলার অ্যাকাউন্ট সবসময় ফ্রি।"],
      ["How do I know a transporter is verified?", "ট্রান্সপোর্টার যাচাই হয়েছে কীভাবে বুঝব?",
        "Only accounts approved by our admin team can bid. Their NID, trade licence and vehicle documents are checked before approval.",
        "শুধু আমাদের অ্যাডমিন টিমের অনুমোদিত অ্যাকাউন্ট বিড করতে পারে। অনুমোদনের আগে এনআইডি, ট্রেড লাইসেন্স ও গাড়ির কাগজ যাচাই করা হয়।"],
      ["Who pays the freight charge?", "ভাড়া কে পরিশোধ করে?",
        "The seller pays the transporter directly after delivery. The platform only collects transporter membership fees.",
        "ডেলিভারির পর সেলার সরাসরি ট্রান্সপোর্টারকে ভাড়া দেন। প্ল্যাটফর্ম শুধু ট্রান্সপোর্টার মেম্বারশিপ ফি নেয়।"],
      ["Can the lowest bid win automatically?", "সবচেয়ে কম বিড কি স্বয়ংক্রিয়ভাবে জিতে যায়?",
        "No. The seller compares price, rating, vehicle and delivery time, then selects one bid.",
        "না। সেলার দাম, রেটিং, গাড়ি ও ডেলিভারি সময় দেখে একটি বিড বেছে নেন।"],
      ["What happens if a transporter is not selected?", "ট্রান্সপোর্টার নির্বাচিত না হলে কী হয়?",
        "Their bid is marked as not selected and they are notified. They can bid on other orders.",
        "তাদের বিড 'নির্বাচিত হয়নি' হিসেবে চিহ্নিত হয় এবং জানানো হয়। তাঁরা অন্য অর্ডারে বিড করতে পারেন।"],
    ];
    rows.forEach((r, i) => st.run(id(), r[0], r[1], r[2], r[3], i));
  }

  if (!has("SELECT 1 FROM content_pages LIMIT 1")) {
    const st = db.prepare(
      "INSERT INTO content_pages (slug,title_en,title_bn,body_en,body_bn) VALUES (?,?,?,?,?)",
    );
    st.run("about",
      "About us",
      "আমাদের সম্পর্কে",
      "Transport Marketplace Bangladesh connects product sellers with verified transporters. We review every account before it can trade, keep bids private between competitors, and give both sides one clear record of every order, delivery and payment.",
      "ট্রান্সপোর্ট মার্কেটপ্লেস বাংলাদেশ পণ্য বিক্রেতাদের যাচাইকৃত ট্রান্সপোর্টারের সাথে যুক্ত করে। আমরা প্রতিটি অ্যাকাউন্ট যাচাই করি, প্রতিযোগীদের কাছ থেকে বিড গোপন রাখি এবং প্রতিটি অর্ডার, ডেলিভারি ও পেমেন্টের স্পষ্ট রেকর্ড রাখি।");
    st.run("privacy-policy",
      "Privacy policy",
      "গোপনীয়তা নীতি",
      "We collect only the information needed to verify accounts and run transport orders: name, mobile number, email, business details, NID details, vehicle details and delivery records. NID and trade licence documents are stored in private storage and are visible only to authorised reviewers. We never sell personal data. You can request correction or deletion of your data, subject to legal retention duties.",
      "আমরা শুধু অ্যাকাউন্ট যাচাই ও পরিবহন অর্ডার পরিচালনার জন্য প্রয়োজনীয় তথ্য সংগ্রহ করি: নাম, মোবাইল নম্বর, ইমেইল, ব্যবসার তথ্য, এনআইডি তথ্য, গাড়ির তথ্য ও ডেলিভারি রেকর্ড। এনআইডি ও ট্রেড লাইসেন্সের কাগজপত্র ব্যক্তিগত স্টোরেজে রাখা হয় এবং শুধু অনুমোদিত পর্যালোচক দেখতে পারেন। আমরা ব্যক্তিগত তথ্য বিক্রি করি না।");
    st.run("terms",
      "Terms and conditions",
      "শর্তাবলী",
      "By using this platform you agree to give true information, to keep your login secure and to follow the bidding rules. Bids are binding for the stated validity period. A seller may accept only one bid per order. Freight is paid directly between seller and transporter. Accounts that break these rules can be suspended.",
      "এই প্ল্যাটফর্ম ব্যবহার করে আপনি সত্য তথ্য দেওয়া, লগইন নিরাপদ রাখা এবং বিডের নিয়ম মানতে সম্মত হচ্ছেন। নির্ধারিত সময়ের জন্য বিড বাধ্যতামূলক। সেলার প্রতি অর্ডারে শুধু একটি বিড গ্রহণ করতে পারেন। ভাড়া সেলার ও ট্রান্সপোর্টারের মধ্যে সরাসরি পরিশোধ হয়। নিয়ম ভাঙলে অ্যাকাউন্ট স্থগিত হতে পারে।");
  }

  // Primary admin account (seed only, password can be changed from Settings)
  if (!has("SELECT 1 FROM users WHERE role = 'admin' LIMIT 1")) {
    const email = process.env.ADMIN_EMAIL || "admin@tmbd.local";
    const password = process.env.ADMIN_PASSWORD || "Admin@12345";
    db.prepare(
      `INSERT INTO users (id,email,phone,password_hash,role,status,phone_verified,email_verified,is_primary_admin,created_at)
       VALUES (?,?,?,?, 'admin','approved',1,1,1,?)`,
    ).run(id(), email, process.env.ADMIN_PHONE || "+8801700000000",
      bcrypt.hashSync(password, 10), now);
  }
}

export function getDb(): DatabaseSync {
  if (!globalThis.__tmbd_db) {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    const db = new DatabaseSync(DB_PATH);
    db.exec(SCHEMA);
    seed(db);
    globalThis.__tmbd_db = db;
  }
  return globalThis.__tmbd_db;
}

let inTransaction = false;
export function tx<T>(fn: (db: DatabaseSync) => T): T {
  const db = getDb();
  if (inTransaction) return fn(db);
  db.exec("BEGIN IMMEDIATE");
  inTransaction = true;
  try {
    const out = fn(db);
    db.exec("COMMIT");
    return out;
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  } finally {
    inTransaction = false;
  }
}

/** node:sqlite rows have a null prototype; copy them so they can cross the server/client boundary. */
function plain<T>(row: any): T {
  return row ? ({ ...row } as T) : (row as T);
}

export const all = <T = Row>(sql: string, ...p: any[]): T[] =>
  (getDb().prepare(sql).all(...p) as any[]).map((r) => plain<T>(r));
export const get = <T = Row>(sql: string, ...p: any[]): T | undefined =>
  plain<T | undefined>(getDb().prepare(sql).get(...p));
export const run = (sql: string, ...p: any[]) => getDb().prepare(sql).run(...p);

export function newId(): string {
  return crypto.randomUUID();
}

export function nextSequence(name: string): number {
  return tx((db) => {
    db.prepare("INSERT OR IGNORE INTO counters (name,value) VALUES (?,0)").run(name);
    db.prepare("UPDATE counters SET value = value + 1 WHERE name = ?").run(name);
    return (db.prepare("SELECT value FROM counters WHERE name = ?").get(name) as { value: number }).value;
  });
}

export function getSetting(key: string, fallback = ""): string {
  const r = get<{ value: string }>("SELECT value FROM system_settings WHERE key = ?", key);
  return r?.value ?? fallback;
}

export function setSetting(key: string, value: string) {
  run("INSERT INTO system_settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", key, value);
}

export function addLog(adminId: string, action: string, targetType: string | null, targetId: string | null, reason: string | null, meta?: unknown) {
  run(
    "INSERT INTO admin_activity_logs (id,admin_id,action,target_type,target_id,reason,meta) VALUES (?,?,?,?,?,?,?)",
    newId(), adminId, action, targetType, targetId, reason, meta ? JSON.stringify(meta) : null,
  );
}
