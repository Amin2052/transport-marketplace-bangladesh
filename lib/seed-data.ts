// Bangladesh location reference (divisions + districts).
export type SeedLocation = { division: string; divisionBn: string; districts: { en: string; bn: string }[] };

export const BD_LOCATIONS: SeedLocation[] = [
  {
    division: "Dhaka",
    divisionBn: "ঢাকা",
    districts: [
      { en: "Dhaka", bn: "ঢাকা" }, { en: "Gazipur", bn: "গাজীপুর" }, { en: "Narayanganj", bn: "নারায়ণগঞ্জ" },
      { en: "Manikganj", bn: "মানিকগঞ্জ" }, { en: "Munshiganj", bn: "মুন্সিগঞ্জ" }, { en: "Narsingdi", bn: "নরসিংদী" },
      { en: "Tangail", bn: "টাঙ্গাইল" }, { en: "Kishoreganj", bn: "কিশোরগঞ্জ" }, { en: "Faridpur", bn: "ফরিদপুর" },
      { en: "Gopalganj", bn: "গোপালগঞ্জ" }, { en: "Madaripur", bn: "মাদারীপুর" }, { en: "Rajbari", bn: "রাজবাড়ী" },
      { en: "Shariatpur", bn: "শরীয়তপুর" },
    ],
  },
  {
    division: "Chattogram",
    divisionBn: "চট্টগ্রাম",
    districts: [
      { en: "Chattogram", bn: "চট্টগ্রাম" }, { en: "Cox's Bazar", bn: "কক্সবাজার" }, { en: "Cumilla", bn: "কুমিল্লা" },
      { en: "Brahmanbaria", bn: "ব্রাহ্মণবাড়িয়া" }, { en: "Chandpur", bn: "চাঁদপুর" }, { en: "Feni", bn: "ফেনী" },
      { en: "Noakhali", bn: "নোয়াখালী" }, { en: "Lakshmipur", bn: "লক্ষ্মীপুর" }, { en: "Khagrachhari", bn: "খাগড়াছড়ি" },
      { en: "Rangamati", bn: "রাঙ্গামাটি" }, { en: "Bandarban", bn: "বান্দরবান" },
    ],
  },
  {
    division: "Rajshahi",
    divisionBn: "রাজশাহী",
    districts: [
      { en: "Rajshahi", bn: "রাজশাহী" }, { en: "Bogura", bn: "বগুড়া" }, { en: "Joypurhat", bn: "জয়পুরহাট" },
      { en: "Naogaon", bn: "নওগাঁ" }, { en: "Natore", bn: "নাটোর" }, { en: "Chapainawabganj", bn: "চাঁপাইনবাবগঞ্জ" },
      { en: "Pabna", bn: "পাবনা" }, { en: "Sirajganj", bn: "সিরাজগঞ্জ" },
    ],
  },
  {
    division: "Khulna",
    divisionBn: "খুলনা",
    districts: [
      { en: "Khulna", bn: "খুলনা" }, { en: "Bagerhat", bn: "বাগেরহাট" }, { en: "Chuadanga", bn: "চুয়াডাঙ্গা" },
      { en: "Jashore", bn: "যশোর" }, { en: "Jhenaidah", bn: "ঝিনাইদহ" }, { en: "Kushtia", bn: "কুষ্টিয়া" },
      { en: "Magura", bn: "মাগুরা" }, { en: "Meherpur", bn: "মেহেরপুর" }, { en: "Narail", bn: "নড়াইল" },
      { en: "Satkhira", bn: "সাতক্ষীরা" },
    ],
  },
  {
    division: "Barishal",
    divisionBn: "বরিশাল",
    districts: [
      { en: "Barishal", bn: "বরিশাল" }, { en: "Barguna", bn: "বরগুনা" }, { en: "Bhola", bn: "ভোলা" },
      { en: "Jhalokati", bn: "ঝালকাঠি" }, { en: "Patuakhali", bn: "পটুয়াখালী" }, { en: "Pirojpur", bn: "পিরোজপুর" },
    ],
  },
  {
    division: "Sylhet",
    divisionBn: "সিলেট",
    districts: [
      { en: "Sylhet", bn: "সিলেট" }, { en: "Habiganj", bn: "হবিগঞ্জ" },
      { en: "Moulvibazar", bn: "মৌলভীবাজার" }, { en: "Sunamganj", bn: "সুনামগঞ্জ" },
    ],
  },
  {
    division: "Rangpur",
    divisionBn: "রংপুর",
    districts: [
      { en: "Rangpur", bn: "রংপুর" }, { en: "Dinajpur", bn: "দিনাজপুর" }, { en: "Gaibandha", bn: "গাইবান্ধা" },
      { en: "Kurigram", bn: "কুড়িগ্রাম" }, { en: "Lalmonirhat", bn: "লালমনিরহাট" }, { en: "Nilphamari", bn: "নীলফামারী" },
      { en: "Panchagarh", bn: "পঞ্চগড়" }, { en: "Thakurgaon", bn: "ঠাকুরগাঁও" },
    ],
  },
  {
    division: "Mymensingh",
    divisionBn: "ময়মনসিংহ",
    districts: [
      { en: "Mymensingh", bn: "ময়মনসিংহ" }, { en: "Jamalpur", bn: "জামালপুর" },
      { en: "Netrokona", bn: "নেত্রকোণা" }, { en: "Sherpur", bn: "শেরপুর" },
    ],
  },
];

export const SEED_CATEGORIES: { en: string; bn: string }[] = [
  { en: "Agricultural Products", bn: "কৃষিপণ্য" },
  { en: "Rice and Grains", bn: "চাল ও দানা" },
  { en: "Fruits and Vegetables", bn: "ফল ও সবজি" },
  { en: "Fish and Seafood", bn: "মাছ ও সামুদ্রিক খাদ্য" },
  { en: "Meat and Poultry", bn: "মাংস ও হাঁস-মুরগি" },
  { en: "Construction Materials", bn: "নির্মাণসামগ্রী" },
  { en: "Industrial Products", bn: "শিল্পপণ্য" },
  { en: "Chemicals", bn: "রাসায়নিক" },
  { en: "Consumer Goods", bn: "ভোগ্যপণ্য" },
  { en: "Electronics", bn: "ইলেকট্রনিকস" },
  { en: "Furniture", bn: "আসবাবপত্র" },
  { en: "Garments and Textiles", bn: "গার্মেন্টস ও বস্ত্র" },
  { en: "Other", bn: "অন্যান্য" },
];

export const SEED_VEHICLE_TYPES: { en: string; bn: string }[] = [
  { en: "Pickup Van", bn: "পিকআপ ভ্যান" },
  { en: "Truck (1 Ton)", bn: "ট্রাক (১ টন)" },
  { en: "Truck (3 Ton)", bn: "ট্রাক (৩ টন)" },
  { en: "Truck (5 Ton)", bn: "ট্রাক (৫ টন)" },
  { en: "Covered Van", bn: "কভারড ভ্যান" },
  { en: "Refrigerated Truck", bn: "রেফ্রিজারেটেড ট্রাক" },
  { en: "Trailer", bn: "ট্রেইলার" },
  { en: "Cargo Bike", bn: "কার্গো বাইক" },
];
