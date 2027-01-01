import type { ChapterItem } from '../types/bookStore';
import {
  BUILT_IN_CH20_KEY,
  BUILT_IN_CH21_KEY,
  BUILT_IN_CH22_KEY,
  BUILT_IN_CH23_KEY,
  BUILT_IN_CH24_KEY,
} from '../utils/readChaptersTracker';

import ch20TypeCImg from '../assets/images/ch20_typec_real_1798835742757.jpg';
import ch20DualCellImg from '../assets/images/ch20_dualcell_bms_1798834961656.jpg';
import ch21GreenLineImg from '../assets/images/ch21_greenline_real_1798835744716.jpg';
import ch21FpcImg from '../assets/images/ch21_fpc_connector_1798834962313.jpg';
import ch22UnderfillImg from '../assets/images/ch22_underfill_real_1798835744290.jpg';
import ch22PopImg from '../assets/images/ch22_pop_real_1798835783877.jpg';
import ch23WirelessImg from '../assets/images/ch23_wireless_real_1798835786188.jpg';
import ch23SubboardImg from '../assets/images/ch23_subboard_flex_1798834978700.jpg';
import ch24WorkbenchImg from '../assets/images/ch24_workbench_real_1798835786253.jpg';
import ch24HandoffImg from '../assets/images/ch24_handoff_desk_1798834980277.jpg';

export interface BonusChapterSection {
  id: string;
  badge: string;
  titleBn: string;
  titleEn: string;
  image?: string;
  imageAlt?: string;
  imageCaption?: string;
  body: string;
  points: string[];
  tip?: string;
  warning?: string;
}

export interface BonusChapterTable {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface BonusChapterQuiz {
  question: string;
  answer: string;
}

export interface HardwareBonusChapter {
  id: string;
  number: string;
  trackerKey: string;
  category: ChapterItem['category'];
  titleBn: string;
  titleEn: string;
  shortTitleBn: string;
  subtitleBn: string;
  topicsSummary: string;
  equivalentPages: string;
  imageCount: number;
  intro: string;
  objectives: string[];
  sections: BonusChapterSection[];
  tables: BonusChapterTable[];
  qcChecklist?: string[];
  vivaQuestions: BonusChapterQuiz[];
  searchKeywords: string;
}

export const HARDWARE_BONUS_CHAPTERS: HardwareBonusChapter[] = [
  /* =========================================================
   * CHAPTER 20: TYPE-C PD/PPS/VOOC & DUAL-CELL BATTERY BMS
   * ========================================================= */
  {
    id: 'ch20',
    number: '20',
    trackerKey: BUILT_IN_CH20_KEY,
    category: 'Power & Diagnostics',
    titleBn: 'অধ্যায় ২০: Type-C (CC1/CC2/SBU), ফাস্ট চার্জিং (PD/PPS/VOOC) ও ডুয়াল-সেল ব্যাটারি BMS',
    titleEn: 'USB Type-C CC/SBU Negotiation, Fast Charge Protocols & Dual-Cell Battery BMS',
    shortTitleBn: 'অধ্যায় ২০: Type-C PD ও ব্যাটারি BMS',
    subtitleBn: '33W–120W ফাস্ট চার্জিং ডায়াগনসিস, CC1/CC2 পিনআউট, OVP, চার্জ পাম্প ও Fuel Gauge IC রিপেয়ার',
    topicsSummary:
      'Type-C 24-pin CC1/CC2/SBU, PD/PPS/QC/VOOC/SuperVOOC, চার্জ পাম্প আইসি, ডুয়াল-সেল ব্যাটারি BMS ও Fuel Gauge (-1% / Temp Error)।',
    equivalentPages: 'প্রায় ১৪ পৃষ্ঠা সমমান',
    imageCount: 2,
    intro:
      'আজকের প্রায় সব আধুনিক Android স্মার্টফোন 33W, 67W, 80W থেকে 120W পর্যন্ত ফাস্ট চার্জিং ও ডুয়াল-সেল ব্যাটারি ব্যবহার করে। সাধারণ 5V চার্জিং জানা থাকলেও CC1/CC2 নেগোসিয়েশন, PPS/VOOC হ্যান্ডশেক, চার্জ পাম্প (Charge Pump) ও ব্যাটারি BMS/Fuel Gauge না বুঝলে Slow Charge, Fake Charge, Moisture Error, Battery 0%/-1% বা Temperature Error-এর আসল কারণ ধরা যায় না। এই অধ্যায়ে প্রতিটি লাইন, মান ও বাস্তব সমাধান ধাপে ধাপে সাজানো হলো।',
    objectives: [
      'Type-C 24-পিন পোর্টের VBUS, GND, D+/D−, CC1/CC2 ও SBU পিনের সঠিক কাজ ও GR ভ্যালু যাচাই।',
      'USB-PD, PPS, QC 3.0 এবং VOOC/SuperVOOC/HyperCharge ফাস্ট চার্জিংয়ের পার্থক্য ও ফল্ট ধরা।',
      'ডুয়াল-সেল ব্যাটারি (2S Series), BMS প্রোটেকশন বোর্ড, ID/THERM ও Fuel Gauge IC পরীক্ষা করা।',
      'OVP (Over-Voltage Protection) এবং Charge Pump IC (যেমন SC8551/LN8000/CP) ডায়াগনোসিস।',
    ],
    sections: [
      {
        id: 'ch20-typec-architecture',
        badge: 'SECTION 20.1',
        titleBn: 'USB Type-C পোর্টের ২৪-পিন গঠন ও CC1 / CC2 / SBU লাইন বিশ্লেষণ',
        titleEn: '24-Pin Type-C Architecture: CC1, CC2 & SBU Lines',
        image: ch20TypeCImg,
        imageAlt: 'Macro photo of smartphone USB Type-C charging sub-board showing CC1, CC2, SBU and OVP IC',
        imageCaption: 'চিত্র ২০.১: আধুনিক Type-C সাব-বোর্ডে CC1/CC2/SBU পিন, TVS ডায়োড ও OVP আইসি।',
        body:
          'পুরোনো Micro-USB পোর্টে মাত্র ৫টি পিন ছিল, কিন্তু Type-C পোর্টে উল্টো-সোজা উভয় দিক থেকে কাজ করার জন্য ২৪টি পিন থাকে। এর মধ্যে চার্জিং ও ফাস্ট-চার্জ না হলে সবচেয়ে বেশি ফল্ট ঘটে CC1/CC2 এবং SBU লাইনে। এই লাইনগুলো পোর্ট থেকেই সাব-বোর্ড ফ্লেক্স হয়ে সরাসরি Charging IC বা Type-C Controller (PD IC)-এ যায়।',
        points: [
          'VBUS (A4/B4/A9/B9): মূল চার্জিং ইনপুট পাওয়ার (সাধারণত 5V; PD/QC/PPS সক্রিয় হলে 9V, 11V, 15V বা 20V)।',
          'CC1 (A5) ও CC2 (B5): Configuration Channel — ক্যাবল কোন দিকে লাগানো হয়েছে তা চেনে, চার্জারের ক্ষমতা (5V/3A নাকি 9V/3A/100W) যাচাই করে এবং OTG ও Audio Adapter শনাক্ত করে।',
          'D+ / D− (A6/A7/B6/B7): USB 2.0 ডেটা ট্রান্সফার এবং QC 2.0/3.0 ও Samsung AFC ফাস্ট চার্জ হ্যান্ডশেকের জন্য ব্যবহৃত।',
          'SBU1 (A8) ও SBU2 (B8): Sideband Use — ময়েশ্চার ডিটেকশন, DisplayPort Alt-Mode ও ডিজিটাল হেডসেট সিগন্যালের জন্য।',
          'পানির সামান্য ক্ষয় (Corrosion) CC1 বা SBU লাইনে লিকেজ তৈরি করলে চার্জিং ছাড়াই ফোনে "Moisture Detected" বা "Liquid in USB Port" এরর দেখায়।',
        ],
        tip: 'কেবল একদিকে ঢোকালে চার্জ হয় কিন্তু উল্টে দিলে হয় না—এটি সরাসরি CC1 অথবা CC2 লাইনের একটি পিন ড্রাই-সোল্ডার বা ওপেন থাকার নিশ্চিত লক্ষণ।',
      },
      {
        id: 'ch20-protocols',
        badge: 'SECTION 20.2',
        titleBn: 'PD, PPS, QC ও VOOC/SuperVOOC ফাস্ট চার্জিং কীভাবে কাজ করে',
        titleEn: 'Fast Charging Protocol Handshake Diagnostics',
        body:
          'ফাস্ট চার্জিং কখনোই শুধু বড় অ্যাডাপ্টার লাগালে চালু হয় না—ফোন ও চার্জারের মধ্যে একটি ডিজিটাল "হ্যান্ডশেক" হতে হয়। হ্যান্ডশেক ব্যর্থ হলে ফোন নিরাপদে 5V / 1.0A–1.5A সাধারণ স্লো চার্জিংয়ে নেমে যায়।',
        points: [
          'USB-PD ও PPS (Programmable Power Supply): CC1/CC2 পিনে BMC সিগন্যালের মাধ্যমে Samsung/Pixel/Nothing ফোনে 25W–45W ভোল্টেজ ধাপে ধাপে (20mV স্টেপ) পরিবর্তন করে।',
          'QC 2.0/3.0 ও AFC: D+/D− লাইনে 0.6V/3.3V সিগন্যাল পাঠিয়ে 5V থেকে 9V/12V চার্জিং চালু করে।',
          'VOOC / Warp / SuperVOOC / Dart (Oppo, Realme, OnePlus): কম ভোল্টেজ বা ডুয়াল-সেল ভোল্টেজে (5V/10V) অনেক বেশি কারেন্ট (4A–12A) পাঠায়—এখানে চার্জারের আসল ক্যাবল ও ব্যাটারির অতিরিক্ত পিন অপরিহার্য।',
          'Xiaomi 67W / 120W HyperCharge: D+/D− ও CC1/CC2-এর পাশাপাশি বিশেষ চার্জার-চিপ হ্যান্ডশেক এবং ২:১ বা ৪:১ চার্জ পাম্প ব্যবহার করে।',
        ],
        warning:
          'ডায়াগনসিসের সময় অবশ্যই মূল/পরীক্ষিত 6-Port বা USB-C PD মিটার দিয়ে VBUS ভোল্টেজ দেখুন: যদি 5.0V থেকে 9V/11V-এ না ওঠে, তবে আগে ক্যাবল ও সাব-বোর্ড বদলে টেস্ট করুন—তারপর মাদারবোর্ডের CC/D+/D− লাইন মাপুন।',
      },
      {
        id: 'ch20-ovp-charge-pump',
        badge: 'SECTION 20.3',
        titleBn: 'OVP প্রোটেকশন ও Charge Pump (2:1 / 4:1) হাই-ওয়াট আইসি',
        titleEn: 'OVP Protection & Charge Pump Switching ICs',
        body:
          '67W–120W ফোনে মূল Charging IC একা এত বেশি কারেন্ট নিতে পারে না—তাতে বোর্ড অতিরিক্ত গরম হবে। তাই মূল PMIC/Charger IC-এর পাশে আলাদা "Charge Pump" IC থাকে, যা চার্জার থেকে আসা 10V/20V-কে অর্ধেক ভোল্টেজে রূপান্তর করে দ্বিগুণ কারেন্টে ব্যাটারিতে পাঠায়।',
        points: [
          'OVP (Over-Voltage Protection) IC: চার্জারের ভোল্টেজ হঠাৎ বাড়লে (যেমন নকল চার্জার থেকে 12V–18V ঢুকলে) নিজে কেটে গিয়ে মূল চার্জিং আইসিকে বাঁচায়।',
          'সাধারণ Charge Pump আইসি কোড: SC8551, SC8541, LN8000, LN8282, BQ25970, MAX77932।',
          'Charge Pump শর্ট হলে ফোন ফাস্ট চার্জ চালু হতেই রিস্টার্ট করে অথবা 5V-এ ঠিক থাকে কিন্তু 9V/10V-এ উঠলেই চার্জিং বন্ধ হয়ে যায়।',
          'OVP বাইপাস পরীক্ষা: শুধু টেস্টিংয়ের সময় ও সঠিক সুরক্ষাসহ চেক করুন—কাস্টমারকে দীর্ঘমেয়াদে OVP জাম্পার করে ফোন ফেরত দেওয়া নিরাপদ নয়।',
        ],
      },
      {
        id: 'ch20-dualcell-bms',
        badge: 'SECTION 20.4',
        titleBn: 'ডুয়াল-সেল (2S) ব্যাটারি ও BMS প্রোটেকশন বোর্ড বিশ্লেষণ',
        titleEn: 'Dual-Cell Battery Packs & BMS Protection Architecture',
        image: ch20DualCellImg,
        imageAlt: 'Modern smartphone dual-cell lithium polymer battery with BMS protection PCB exposed',
        imageCaption: 'চিত্র ২০.২: ডুয়াল-সেল ব্যাটারির BMS প্রোটেকশন বোর্ড, নিকেল ট্যাব ও ব্যাটারি FPC কানেক্টর।',
        body:
          '65W–120W ফোনে সাধারণ একটি 3.85V সেলের বদলে সিরিজে যুক্ত দুটি সেল (2S — মোট ভোল্টেজ ~7.7V থেকে 8.9V ফুল চার্জে) ব্যবহার করা হয়। এতে সমান ওয়াটে কারেন্ট অর্ধেক থাকে ও তাপ কম হয়।',
        points: [
          'সাধারণ সিঙ্গেল-সেল ব্যাটারি: ফুল চার্জ 4.35V–4.45V, ডিসচার্জ 3.2V–3.4V।',
          'ডুয়াল-সেল ব্যাটারি: ফুল চার্জ ~8.7V–8.9V (প্রতিটি সেল ~4.4V)। ডিসি সাপ্লাই দিয়ে সরাসরি বুট করার আগে অবশ্যই দেখে নিন ব্যাটারিটি সিঙ্গেল নাকি ডুয়াল-সেল!',
          'BMS (Battery Management System) বোর্ডে প্রোটেকশন MOSFET ও কারেন্ট-ফিউজ থাকে; ফোন পানিতে পড়লে বা ওভার-কারেন্টে BMS "লক" হয়ে ব্যাটারি 0.0V দেখাতে পারে।',
          'ব্যাটারি ID (BAT_ID) ও NTC থার্মিস্টর (BAT_THERM) লাইন ওপেন হলে ফোনে "Battery Temperature Too Low/High", "Unable to Charge" বা ব্যাটারি পার্সেন্টেজ আটকে (-1% / 0% / 50%) যায়।',
        ],
        warning:
          'লিথিয়াম পলিমার ব্যাটারিতে ধারালো স্টিল টুইজার বা অতিরিক্ত তাপ দেবেন না। ডুয়াল-সেল ব্যাটারিতে ভুল করে 4.2V-এর বদলে সাধারণ চার্জার ক্লিপ লাগানোর আগে সেলের ভোল্টেজ নিশ্চিত করুন।',
      },
      {
        id: 'ch20-fuel-gauge',
        badge: 'SECTION 20.5',
        titleBn: 'Fuel Gauge IC (I2C) ও "ভুল পার্সেন্টেজ / অটো অফ" সমাধান',
        titleEn: 'Fuel Gauge IC & Battery Percentage Faults',
        body:
          'Fuel Gauge IC (যেমন CW2015, MAX17055, BQ27426, FG) ব্যাটারিতে ঢোকা-বেরোনো কারেন্ট গুনে CPU-কে জানায় চার্জ কত শতাংশ আছে। এটি I2C (SDA/SCL) লাইনে CPU বা PMIC-এর সাথে যুক্ত থাকে।',
        points: [
          'ব্যাটারি ১০০% দেখায় কিন্তু চার্জার খুললেই ফোন বন্ধ—অথবা হঠাৎ ৬০% থেকে ১০%-এ নেমে যায়: প্রথমে ভালো ব্যাটারি বদলে টেস্ট করুন, তারপর ব্যাটারি কানেক্টরের BAT_ID / SENSE / I2C লাইন মাপুন।',
          'কারেন্ট সেন্স রেজিস্টর (R010 / R005 শান্ট রেজিস্টর) ক্র্যাক বা ওপেন হলে Fuel Gauge সঠিক চার্জ মাপতে পারে না।',
          'নতুন BMS/সেল পরিবর্তনের পর অনেক সময় চার্জ পুরো ০% → ১০০% এক সাইকেল পূর্ণ করলে সঠিক ক্যালিব্রেশন ফিরে আসে।',
        ],
      },
    ],
    tables: [
      {
        title: 'Type-C ও ব্যাটারি লাইনের স্বাভাবিক ডায়োড মোড (GR) রেফারেন্স টেবিল',
        headers: ['লাইন / পিন', 'স্বাভাবিক GR মান', 'সমস্যা / শর্ট লক্ষণ', 'মূল ফলাফল'],
        rows: [
          ['VBUS (A4/B4/A9/B9)', '0.450V – 0.650V', '< 0.100V / 0.000V', 'নো চার্জ, চার্জার ট্রিপ'],
          ['CC1 (A5) / CC2 (B5)', '0.500V – 0.720V (দুটি সমান)', 'পার্থক্য > 0.120V বা OL', 'ফাস্ট চার্জ বন্ধ / একদিকে চার্জ'],
          ['D+ / D− (Data Pair)', '0.450V – 0.700V (সমান)', 'OL বা অসমান মান', 'PC ডেটা নেই, QC বন্ধ'],
          ['SBU1 / SBU2', '0.550V – 0.780V', 'কম মান / লিকেজ', 'Moisture Detected / OTG এরর'],
          ['BAT_ID / BAT_THERM', '0.400V – 0.680V', 'OL বা 0.000V', 'Temp Too Low/High, চার্জ বন্ধ'],
          ['VBAT (Single Cell)', '0.280V – 0.450V', '0.000V – 0.020V', 'ফোন ডেড / ফুল শর্ট'],
        ],
      },
      {
        title: 'ফাস্ট চার্জিং দ্রুত শনাক্তকরণ টেবিল (USB-C মিটার রিডিং)',
        headers: ['মিটার রিডিং (V / A)', 'সম্ভাব্য অবস্থা', 'পরবর্তী পরীক্ষা'],
        rows: [
          ['5.0V / 0.00A', 'ইনপুট ওপেন / পোর্ট / ফ্লেক্স কাটা', 'পোর্ট, সাব-বোর্ড ও OVP ইনপুট ভোল্টেজ মাপুন'],
          ['5.0V / 0.45A (স্থির)', 'ফেক চার্জ / ডেটা বা CC লাইন ফল্ট', 'CC1/CC2, D+/D− এবং BAT_ID GR যাচাই করুন'],
          ['5.0V / 1.8A (সর্বোচ্চ)', 'সাধারণ চার্জ চলছে, ফাস্ট চার্জ বন্ধ', 'ক্যাবল/অ্যাডাপ্টার ও Charge Pump EN লাইন দেখুন'],
          ['9.0V–11.0V / 2.5A–5.0A', 'ফাস্ট চার্জিং / PD / PPS স্বাভাবিক', 'তাপমাত্রা ও চার্জ শতাংশ বৃদ্ধি নিশ্চিত করুন'],
        ],
      },
    ],
    vivaQuestions: [
      {
        question: 'Type-C ক্যাবল সোজা লাগালে চার্জ হয়, কিন্তু উল্টে লাগালে হয় না—কেন?',
        answer:
          'CC1 অথবা CC2 লাইনের একটি পিন ড্রাই-সোল্ডার, কার্বন জমা বা ট্র্যাক কাটা থাকায় এক পাশের নেগোসিয়েশন কাজ করে না।',
      },
      {
        question: 'Moisture Detected এরর পোর্ট শুকনো থাকলেও যাচ্ছে না—কোথায় চেক করবেন?',
        answer:
          'Type-C পোর্টের ভেতরের কার্বন, CC1/CC2 ও SBU1/SBU2 লাইনের TVS ডায়োডের লিকেজ এবং সাব-বোর্ড কানেক্টরের করোশন পরীক্ষা করুন।',
      },
      {
        question: 'ডুয়াল-সেল (2S) ব্যাটারিতে সাধারণ 4.2V ব্যাটারির সাথে মূল পার্থক্য কী?',
        answer:
          'ডুয়াল-সেল ব্যাটারিতে দুটি সেল সিরিজে যুক্ত থাকে, তাই ভোল্টেজ ~7.7V থেকে ফুল চার্জে ~8.7V–8.9V হয়।',
      },
    ],
    searchKeywords:
      'type-c usb-c cc1 cc2 sbu pd pps qc vooc supervooc fast charging ফাস্ট চার্জিং ডুয়াল সেল dual cell bms fuel gauge ovp charge pump moisture error temp error',
  },

  /* =========================================================
   * CHAPTER 21: AMOLED/OLED, GREEN LINE & FPC CONNECTORS
   * ========================================================= */
  {
    id: 'ch21',
    number: '21',
    trackerKey: BUILT_IN_CH21_KEY,
    category: 'Subsystems',
    titleBn: 'অধ্যায় ২১: AMOLED / OLED ডিসপ্লে (ELVDD/ELVSS), গ্রিন লাইন ও FPC কানেক্টর রিপেয়ার',
    titleEn: 'AMOLED/OLED Power Rails, Green/Pink Line Defects & FPC Connector Repair',
    shortTitleBn: 'অধ্যায় ২১: AMOLED, গ্রিন লাইন ও FPC',
    subtitleBn: 'LCD বনাম AMOLED, ELVDD/ELVSS/AVDD ভোল্টেজ, COF ফ্লেক্স, গ্রিন লাইন ও বোর্ড-টু-বোর্ড FPC রিপেয়ার',
    topicsSummary:
      'AMOLED/OLED পাওয়ার (ELVDD, ELVSS, AVDD), গ্রিন/পিঙ্ক লাইন সমস্যা, ব্ল্যাক স্ক্রিন, COF ফ্লেক্স ও FPC কানেক্টর সোল্ডারিং।',
    equivalentPages: 'প্রায় ১৩ পৃষ্ঠা সমমান',
    imageCount: 2,
    intro:
      'বইয়ের অধ্যায় ০৭-এ ক্লাসিক LCD ডিসপ্লে ও ব্যাকলাইট (VSP/VSN ও 20V+ Boost) সুন্দরভাবে কভার করা আছে। কিন্তু আজকের বেশিরভাগ মিড-রেঞ্জ ও ফ্ল্যাগশিপ ফোনে AMOLED বা OLED ডিসপ্লে ব্যবহৃত হয়—যেখানে আলাদা কোনো ব্যাকলাইট LED বা 20V বুস্ট থাকে না! বরং ELVDD, ELVSS, AVDD ও COF ফ্লেক্স থাকে, আর সবচেয়ে বেশি আসা সমস্যা হলো গ্রিন/পিঙ্ক লাইন, হঠাৎ ব্ল্যাক স্ক্রিন, টাচ-ফ্রিজ বা FPC কানেক্টর ড্যামেজ।',
    objectives: [
      'LCD ও AMOLED/OLED ডিসপ্লের সার্কিটগত মূল পার্থক্য পরিষ্কারভাবে বোঝা।',
      'ELVDD (+4.6V), ELVSS (−1.4V ~ −5.4V), AVDD (+7.0V ~ +7.6V) ও VCI (3.0V) রেল শনাক্ত ও পরিমাপ।',
      'গ্রিন/পিঙ্ক লাইন, ফ্লিকারিং ও অলওয়েজ-অন ডিসপ্লে সমস্যায় আসল কারণ (প্যানেল, COF না বোর্ড) নির্ণয়।',
      'বোর্ড-টু-বোর্ড FPC কানেক্টরের পিন মেরামত, নিরাপদ পরিবর্তন ও MIPI EMI ফিল্টার যাচাই।',
    ],
    sections: [
      {
        id: 'ch21-lcd-vs-amoled',
        badge: 'SECTION 21.1',
        titleBn: 'LCD বনাম AMOLED/OLED পাওয়ার সার্কিটের মূল পার্থক্য',
        titleEn: 'LCD Backlight vs AMOLED Self-Emissive Power Rails',
        body:
          'LCD-তে পুরো স্ক্রিন আলোকিত করার জন্য আলাদা ব্যাকলাইট IC ও বুস্ট কয়েল দিয়ে 18V–28V তৈরি করা হয়। কিন্তু AMOLED/OLED ডিসপ্লের প্রতিটি পিক্সেল নিজেই আলো তৈরি করে—তাই এতে হাই-ভোল্টেজ ব্যাকলাইট নেই; বরং একটি বিশেষ AMOLED Power IC (Octa/Display PMIC) দিয়ে পজিটিভ ও নেগেটিভ ভোল্টেজ তৈরি হয়।',
        points: [
          'ELVDD (+4.6V): পিক্সেলের পজিটিভ পাওয়ার সাপ্লাই। এটি না থাকলে পুরো ডিসপ্লে কালো থাকে (কিন্তু ভাইব্রেশন ও কল বাজে)।',
          'ELVSS (−1.4V থেকে −5.4V): পিক্সেলের নেগেটিভ পাওয়ার সাপ্লাই—উজ্জ্বলতা (Brightness) অনুযায়ী এই নেগেটিভ ভোল্টেজ পরিবর্তিত হয়।',
          'AVDD (+6.5V থেকে +7.6V): AMOLED ড্রাইভার আইসির অ্যানালগ পাওয়ার লাইন।',
          'VCI / VDDIO (1.8V ও 3.0V): ডিসপ্লে লজিক ও RESET/TE (Tearing Effect) সিগন্যাল সাপ্লাই।',
          'মনে রাখবেন: AMOLED ডিসপ্লেতে কখনোই 20V ব্যাকলাইট লাইন খুঁজবেন না এবং ভুল করে হাই-ভোল্টেজ ইনজেক্ট করবেন না।',
        ],
      },
      {
        id: 'ch21-green-line',
        badge: 'SECTION 21.2',
        titleBn: 'গ্রিন / পিঙ্ক লাইন (Green Line), ফ্লিকারিং ও COF ফ্লেক্স বিশ্লেষণ',
        titleEn: 'Vertical Green/Pink Lines, Flickering & COF Ribbon Diagnostics',
        image: ch21GreenLineImg,
        imageAlt: 'Powered-on assembled Android smartphone displaying vertical green and pink line defects on AMOLED lock screen',
        imageCaption: 'চিত্র ২১.১: চালু অবস্থায় থাকা Android স্মার্টফোনের AMOLED স্ক্রিনে খাড়া গ্রিন ও পিঙ্ক লাইন সমস্যা।',
        body:
          'সফটওয়্যার আপডেট, অতিরিক্ত গরম বা সামান্য পড়ে যাওয়ার পর AMOLED স্ক্রিনে খাড়া সবুজ, গোলাপি বা সাদা দাগ (Green/Pink Line) পড়া এখন খুবই পরিচিত সমস্যা। বাস্তবতা হলো ৯৫% ক্ষেত্রে এটি মাদারবোর্ডের সমস্যা নয়—ডিসপ্লের নিচের COF (Chip-on-Flex) বন্ডিং বা মাইক্রো-ট্র্যাক ক্ষয়ের ফল।',
        points: [
          'প্রাথমিক নিশ্চিতকরণ: ফোন রিস্টার্ট করুন এবং নিরাপদ থাকলে টেস্ট ডিসপ্লে লাগিয়ে দেখুন। টেস্ট ডিসপ্লেতে দাগ না থাকলে মাদারবোর্ড সম্পূর্ণ ভালো।',
          'কখন লেজার/COF বন্ডিংয়ে কাজ হয়: কাঁচ বা OLED লেয়ার অক্ষত থেকে শুধু COF গেট লাইনে ক্ষুদ্র ডিসকানেকশন থাকলে বিশেষ লেজার বা ACF বন্ডিং মেশিনে মেরামত সম্ভব।',
          'কখন ডিসপ্লে পরিবর্তনই একমাত্র সমাধান: স্ক্রিনের কোণে কালো দাগ (Ink Bleed), চাপে ফাটা OLED সেল বা অসংখ্য লাইন ছড়িয়ে পড়লে প্যানেল বদলাতে হবে।',
          'সবুজ ছায়া / ফ্লিকারিং (Green Tint / Low Brightness Flicker): অনেক সময় ELVSS লাইনের ক্যাপাসিটর লিকেজ বা কম DC-Dimming ভোল্টেজের কারণে হয়।',
        ],
        tip: 'ডিসপ্লে খোলার পর বা নতুন ডিসপ্লে লাগানোর আগে কাস্টমারের কাছে আগে থেকেই থাকা ছোট দাগ বা ফাটা থাকলে ভিডিও/ছবি করে নোট করে রাখুন।',
      },
      {
        id: 'ch21-fpc-repair',
        badge: 'SECTION 21.3',
        titleBn: 'বোর্ড-টু-বোর্ড FPC কানেক্টর ডায়াগনসিস ও নিরাপদ পরিবর্তন',
        titleEn: 'FPC Display Connector Inspection, Cleaning & Replacement',
        image: ch21FpcImg,
        imageAlt: 'Extreme macro microscope photo of gold-plated smartphone motherboard FPC display connector pins',
        imageCaption: 'চিত্র ২১.২: মাইক্রোস্কোপে পরিষ্কার সোনালি FPC ডিসপ্লে কানেক্টর পিন ও MIPI ট্র্যাক।',
        body:
          'মাদারবোর্ডের FPC (Flexible Printed Circuit) কানেক্টরের পিনগুলো চুলের চেয়েও সরু। ব্যাটারি খোলা ছাড়াই ডিসপ্লে লাগালে স্পার্ক হয়ে পিন পুড়ে যেতে পারে, অথবা জোরে চাপ দিলে প্লাস্টিক লক ভেঙে ডিসপ্লে/টাচ কাজ করা বন্ধ করে দেয়।',
        points: [
          'সবসময় সবার আগে ব্যাটারি ডিসকানেক্ট করুন—সবশেষে ব্যাটারি কানেক্ট করুন।',
          'FPC-র পাশে থাকা কমন মোড ফিল্টার / EMI কয়েলগুলো (4-পিন বা 2-পিন কালো ব্লক) MIPI ডেটা লাইন বহন করে; একটি ওপেন হলে স্ক্রিন সাদা/কালো বা লাইন দেখা যায়।',
          'নতুন FPC বসানোর কৌশল: পুরোনো কানেক্টর হট এয়ারের বদলে নিচ থেকে লো-মেল্ট সোল্ডার (138°C) মিশিয়ে অথবা বটম-হিট দিয়ে তুলুন যাতে আশেপাশের প্লাস্টিক গলে না যায়।',
          'প্রতিটি জোড়া MIPI ডেটা পিনে (CLK±, D0±, D1±, D2±, D3±) ডায়োড মোডে (GR) প্রায় সমান রিডিং (0.350V–0.550V) থাকা উচিত।',
        ],
        warning:
          'FPC কানেক্টর লাগানোর সময় কখনোই মেটাল টুইজার দিয়ে জোর করে চাপ দেবেন না—প্লাস্টিকের স্পাডজার বা আঙুলের হালকা চাপে ক্লিক শব্দ হওয়া পর্যন্ত বসান।',
      },
      {
        id: 'ch21-touch-and-te',
        badge: 'SECTION 21.4',
        titleBn: 'AMOLED-এ টাচ, RESET ও ইন-ডিসপ্লে ফিঙ্গারপ্রিন্ট কমন সমস্যা',
        titleEn: 'Touch I2C/SPI, TE/RESET & Under-Display Sensor Checks',
        body:
          'নতুন ডিসপ্লে লাগানোর পর অনেক সময় ছবি আসে কিন্তু টাচ কাজ করে না অথবা ডিসপ্লে হঠাৎ ফ্রিজ হয়ে যায়।',
        points: [
          'টাচ সাপ্লাই: সাধারণত 1.8V (VIO) ও 3.0V/3.3V (TP_AVDD)। দুটি ভোল্টেজ FPC পিনে পৌঁছাচ্ছে কি না মাপুন।',
          'TP_INT, TP_RST ও I2C/SPI লাইন: কোনো একটিতে OL দেখালে পাশের রেজিস্টর বা কানেক্টর পিন পরীক্ষা করুন।',
          'কপি (TFT/In-Cell) AMOLED ডিসপ্লে লাগালে ইন-ডিসপ্লে ফিঙ্গারপ্রিন্ট অনেক সময় কাজ করে না—এটি হার্ডওয়্যার বোর্ডের দোষ নয়, ডিসপ্লে কোয়ালিটির সীমাবদ্ধতা।',
          'অনেক Samsung/OnePlus/Xiaomi ফোনে ডিসপ্লে পরিবর্তনের পর হালকা ক্যালিব্রেশন বা রি-বুট প্রয়োজন হয়।',
        ],
      },
    ],
    tables: [
      {
        title: 'AMOLED / OLED ডিসপ্লে পাওয়ার রেল রেফারেন্স টেবিল',
        headers: ['লাইন নাম', 'স্বাভাবিক ভোল্টেজ', 'GR রিডিং', 'মিসিং হলে লক্ষণ'],
        rows: [
          ['ELVDD', '+4.5V থেকে +4.6V', '0.320V – 0.500V', 'ডিসপ্লে সম্পূর্ণ কালো (No Light/Image)'],
          ['ELVSS', '−1.4V থেকে −5.4V', '0.350V – 0.650V', 'কালো স্ক্রিন বা ব্রাইটনেস কন্ট্রোল নষ্ট'],
          ['AVDD', '+6.5V থেকে +7.6V', '0.300V – 0.480V', 'ফ্লিকারিং, ভুল রঙ বা ব্ল্যাঙ্ক ডিসপ্লে'],
          ['VDDIO / VIO', '+1.8V', '0.280V – 0.520V', 'ডিসপ্লে ইনিসিয়েলাইজ হয় না'],
          ['TP_AVDD', '+2.8V – +3.3V', '0.350V – 0.600V', 'ছবি আসে কিন্তু টাচ কাজ করে না'],
          ['MIPI Lanes (±)', 'High-Speed Differential', 'সমান মান (0.35–0.55V)', 'লাইন, ঝাপসা বা গ্লিচ গ্রাফিক্স'],
        ],
      },
    ],
    vivaQuestions: [
      {
        question: 'AMOLED ডিসপ্লেতে 20V ব্যাকলাইট ভোল্টেজ না থাকলেও আলো জ্বলে কীভাবে?',
        answer:
          'AMOLED সেলফ-এমিসিভ প্রযুক্তি—প্রতিটি পিক্সেল নিজেই আলো দেয়। তাই আলাদা ব্যাকলাইটের বদলে ELVDD (+4.6V) ও ELVSS (নেগেটিভ ভোল্টেজ) ব্যবহৃত হয়।',
      },
      {
        question: 'ব্যাটারি লাগানো অবস্থায় ডিসপ্লে FPC লাগালে সবচেয়ে বড় ঝুঁকি কী?',
        answer:
          'পিন স্পার্ক করে ELVDD/AVDD লাইন শর্ট হতে পারে, FPC পিন পুড়ে যেতে পারে বা সরাসরি Display PMIC / CPU MIPI লাইন নষ্ট হতে পারে।',
      },
    ],
    searchKeywords:
      'amoled oled elvdd elvss avdd green line pink line গ্রিন লাইন ডিসপ্লে display cof flex fpc connector এফপিসি mipi emi touch টাচ ব্ল্যাক স্ক্রিন',
  },

  /* =========================================================
   * CHAPTER 22: BLACK GLUE UNDERFILL, PoP CPU+RAM & BOARD SWAP
   * ========================================================= */
  {
    id: 'ch22',
    number: '22',
    trackerKey: BUILT_IN_CH22_KEY,
    category: 'Advanced IC',
    titleBn: 'অধ্যায় ২২: ব্ল্যাক গ্লু (Underfill), ডাবল-লেয়ার CPU+RAM (PoP) ও বোর্ড সোয়াপ',
    titleEn: 'Black Epoxy Underfill Cleaning, Double-Decker PoP CPU+RAM & Paired Board Swap',
    shortTitleBn: 'অধ্যায় ২২: Underfill, PoP ও বোর্ড সোয়াপ',
    subtitleBn: 'আন্ডারফিল সেফ রিমুভাল, CPU+RAM ডাবল-ডেকার রিবলিং ও Android Paired CPU+UFS ট্রান্সফার প্রসেস',
    topicsSummary:
      'ব্ল্যাক গ্লু/আন্ডারফিল ক্লিনিং, ডাবল-লেয়ার CPU+RAM (PoP), Qualcomm 9008 / MTK Dead Boot ও Paired CPU+UFS বোর্ড সোয়াপ।',
    equivalentPages: 'প্রায় ১৫ পৃষ্ঠা সমমান',
    imageCount: 2,
    intro:
      'আধুনিক Redmi, Poco, Realme, Samsung ও OnePlus ফোনের সবচেয়ে কঠিন অথচ সবচেয়ে বেশি আয়ের কাজ হলো CPU, RAM ও UFS আইসি রিপেয়ার। কিন্তু এসব চিপের চারপাশে ও নিচে শক্ত কালো এপক্সি আন্ডারফিল গ্লু (Black Glue) থাকে, আর বেশিরভাগ ফোনে CPU-এর ঠিক ওপরেই RAM (ডাবল-লেয়ার PoP) বসানো থাকে। সঠিক তাপমাত্রা ও ব্লেড অ্যাঙ্গেল না জানলে একটা সামান্য ভুল টানেই ১০–২০টি প্যাড উঠে যেতে পারে বা CPU ফুলে যেতে পারে।',
    objectives: [
      'কোনো SMD পার্টস বা প্যাড না তুলে ব্ল্যাক গ্লু (Underfill) পরিষ্কার করার নিখুঁত কৌশল শেখা।',
      'ডাবল-লেয়ার PoP CPU ও RAM নিরাপদে আলাদা করা, ক্লিন করা ও স্টেনসিলে রিবল করা।',
      'তাপমাত্রা প্রোফাইল (Pre-heat, Lift, Clean, Re-install) ও পাশের আইসি সুরক্ষা।',
      'Android ফোনে পেয়ার্ড IC (CPU + UFS/eMMC) বোর্ড সোয়াপের সম্পূর্ণ নিয়ম ও পোস্ট-সোয়াপ চেক।',
    ],
    sections: [
      {
        id: 'ch22-underfill-basics',
        badge: 'SECTION 22.1',
        titleBn: 'ব্ল্যাক গ্লু (Underfill) কী ও নিরাপদে কাটার গোল্ডেন রুলস',
        titleEn: 'Safe Black Epoxy Underfill Removal Without Ripping Pads',
        image: ch22UnderfillImg,
        imageAlt: 'Extreme stereo-microscope photo of ultra-dense smartphone SoC BGA pad grid with curved blade peeling black epoxy underfill',
        imageCaption: 'চিত্র ২২.১: মাইক্রো-পিচ BGA CPU প্যাড গ্রিড থেকে বক্র ব্লেড দিয়ে ব্ল্যাক আন্ডারফিল পরিষ্কারের বাস্তব দৃশ্য।',
        body:
          'ব্ল্যাক আন্ডারফিল গ্লু ফোন হাত থেকে পড়ে গেলে BGA বল যেন ফেটে না যায় তার জন্য ফ্যাক্টরি থেকে দেওয়া হয়। কিন্তু রিপেয়ারের সময় এই গ্লু তাপ পেলে শক্ত রাবারের মতো টান দেয়—তাই গ্লু না কেটে কখনোই চিপে চাপ দেবেন না।',
        points: [
          'পাশের ছোট ক্যাপাসিটর ও রেজিস্টরগুলো সবসময় Kapton Tape বা কপার শিল্ড দিয়ে ঢেকে রাখুন।',
          'প্রথমে সাইড-গ্লু কাটার (Edge Cutting): 200°C–220°C তাপে (কম এয়ার ফ্লো) নরম করে বাঁকা #11/#007 ব্লেডটি প্রায় সমতল (১৫°–২০° অ্যাঙ্গেল) রেখে গ্লু সরান।',
          'চিপ তোলার সময়: বোর্ডের তাপে কখনোই জোর করে টেনে তুলবেন না—ব্লেড ঢুকে যখন নিজে থেকেই স্মুথভাবে আলাদা হবে ঠিক তখনই তুলুন।',
          'বোর্ডের প্যাড ক্লিনিং: সোল্ডার উইক (Solder Wick) ও আয়রন দিয়ে অতিরিক্ত সীসা নেওয়ার আগে 183°C বা 138°C পেস্ট মিশিয়ে বলগুলো নরম করে নিন, এতে প্যাড ছোলা পড়ে না।',
          'বোর্ডের নিচে বাকি থাকা গ্লু পাতলাভাবে পরিষ্কার করুন—জোর ঘষে সবুজ UV মাস্ক তুলবেন না; যেখানে সামান্য তামা বের হয়ে যাবে সেখানে UV Solder Mask লাগিয়ে কিউর করুন।',
        ],
        warning:
          'অতিরিক্ত তাপে (৩৮০°C+ সরাসরি এক জায়গায় স্থির রেখে) CPU-তে তাপ দিলে নিচে বাতাস জমে চিপ "ফুলে (Popcorn)" চিরতরে নষ্ট হয়ে যেতে পারে। সবসময় বৃত্তাকারে হট-এয়ার ঘোরান।',
      },
      {
        id: 'ch22-pop-ram',
        badge: 'SECTION 22.2',
        titleBn: 'ডাবল-লেয়ার PoP (CPU + RAM) আলাদা করা ও রি-বলিং প্রসেস',
        titleEn: 'Double-Decker PoP (Package-on-Package) Reballing Workflow',
        image: ch22PopImg,
        imageAlt: 'Macro repair-bench photo of ultra-dense PoP CPU and LPDDR RAM solder ball grids beside a blank fine-pitch stainless-steel BGA stencil',
        imageCaption: 'চিত্র ২২.২: বাস্তব মাইক্রো-পিচ PoP CPU ও RAM চিপ এবং ফাইন-পিচ স্টিল BGA রিবলিং স্টেনসিল।',
        body:
          'Qualcomm Snapdragon, MediaTek Dimensity ও Exynos-এর আধুনিক চিপে RAM আলাদা থাকে না—CPU-এর ঠিক পিঠের ওপরই RAM বসানো থাকে। অটো-রিস্টার্ট, ডেড বুট (Qualcomm 9008 / MTK 0.08A) বা ক্যামেরা-অডিও ফ্রিজের মূল কারণ প্রায়ই এই দুই স্তরের মাঝের কোল্ড-জয়েন্ট (Dry Joint)।',
        points: [
          'ধাপ ১ (RAM লিফট): ~270°C–290°C তাপে পাতলা প্রাই ব্লেড দিয়ে উপরের RAM আগে আলাদা করুন (যদি সম্ভব হয় সরাসরি বোর্ড থেকে RAM খুলে CPU আলাদা করা যায়, অথবা একসাথে তুলে ফিক্সচারে আলাদা করুন)।',
          'ধাপ ২ (CPU লিফট): RAM উঠে গেলে নিচের CPU প্রায় ~310°C–330°C তাপে নিরাপদে তোলা যায়।',
          'ধাপ ৩ (সঠিক স্টেনসিল ও পেস্ট): 183°C ভালো মানের লিডেড পেস্ট ব্যবহার করে CPU ও RAM উভয় চিপ স্টেনসিলে বসিয়ে সমান আকারের বল তৈরি করুন।',
          'ধাপ ৪ (প্যাড অ্যালাইনমেন্ট): প্রথমে নিচের CPU বোর্ডের মার্কারের সাথে মিলিয়ে বসান ও হালকা "ট্যাপ" (Nudge Test) করে ফিরিয়ে আসা নিশ্চিত করুন। তারপর ওপরে RAM বসিয়ে হট এয়ারে রিসোল্ডার করুন।',
        ],
        tip: 'CPU ও RAM বসানোর পর প্রতিটি প্রধান বাক লাইনের (APC, MODEM, LPDDR) GR মান আগে মেপে নিশ্চিত হোন—তারপরই DC সাপ্লাই বা ব্যাটারি লাগান!',
      },
      {
        id: 'ch22-paired-swap',
        badge: 'SECTION 22.3',
        titleBn: 'Android Paired Board Swap (CPU + UFS/eMMC ট্রান্সফার) A2Z',
        titleEn: 'Complete Paired CPU + Storage Board Swap Rules',
        body:
          'ফোনের মাদারবোর্ড বাঁকা, পানিতে ভয়াবহভাবে পচে যাওয়া বা ইন্টারনাল লেয়ার শর্ট হলে ডেটা বাঁচাতে বা ফোন চালু করতে "Board Swap" করতে হয়। আধুনিক Android-এ CPU এবং স্টোরেজ (UFS/eMMC) একে অপরের সাথে এনক্রিপশন-কি দিয়ে বাঁধা থাকে।',
        points: [
          'কোন দুটি চিপ একসাথে নিতেই হবে: CPU + UFS/eMMC (একই মডেলের সম্পূর্ণ ভালো ডোনার বোর্ডে)। আলাদা শুধু UFS বসালে ফোন বুট হবে না বা ডেটা এনক্রিপ্টেড থাকবে।',
          'সতর্কতা: অনেক ব্র্যান্ডে Baseband/IMEI ও RF ক্যালিব্রেশন স্টোরেজের ভেতরই সুরক্ষিত থাকে, তাই সঠিক ডোনার মডেল (একই PCB রিভিশন ও রিজিয়ন) নেওয়া জরুরি।',
          'কাজের ক্রম: (১) ডোনার বোর্ড আগে চালু আছে কি না ও IMEI/Wi-Fi ঠিক আছে কি না নিশ্চিত করুন → (২) ডোনারের CPU+UFS তুলে পরিষ্কার করুন → (৩) কাস্টমারের CPU ও UFS রিবল করে বসান → (৪) ডিসপ্লে ও চার্জ লাগিয়ে ডেটা/সিগন্যাল যাচাই করুন।',
        ],
      },
    ],
    tables: [
      {
        title: 'সাধারণ Micro-Soldering ও Underfill তাপমাত্রা প্রোফাইল (Quick 861DW / সমমানের রেফারেন্স)',
        headers: ['কাজের ধাপ', 'তাপমাত্রা (°C)', 'এয়ার ফ্লো', 'গুরুত্বপূর্ণ সতর্কতা'],
        rows: [
          ['সাইড ব্ল্যাক গ্লু কাটিং', '200°C – 220°C', '25 – 35%', 'ব্লেড সমতল রাখুন, ক্যাপাসিটর বাঁচান'],
          ['RAM / PoP টপ চিপ তোলা', '275°C – 295°C', '40 – 50%', 'চাপ দেবেন না, নরম হলেই তুলুন'],
          ['CPU / UFS মেইন চিপ তোলা', '315°C – 340°C', '45 – 60%', 'বৃত্তাকারে ঘোরান, প্রি-হিট জরুরি'],
          ['গ্লু ক্লিনিং (বোর্ড সারফেস)', '180°C – 200°C', '20 – 30%', 'সবুজ মাস্ক তুলবেন না'],
          ['BGA স্টেনসিল রিবলিং (183°C পেস্ট)', '290°C – 310°C', '20 – 30%', 'পেস্ট আগে টিস্যু দিয়ে শুকনো করুন'],
          ['রিবল করা CPU রি-ইনস্টল', '315°C – 335°C', '40 – 50%', 'হালকা ফ্লাক্স + নাজ টেস্ট করুন'],
        ],
      },
    ],
    vivaQuestions: [
      {
        question: 'ব্ল্যাক আন্ডারফিল থাকা CPU তোলার সময় পাশের ক্যাপাসিটর না হারানোর উপায় কী?',
        answer:
          'কাজ শুরুর আগেই Kapton টেপ বা ধাতব শিল্ড দিয়ে পাশের ছোট পার্টস ঢেকে দিন এবং আগে সাইড-গ্লু কেটে তারপর চিপ তুলুন।',
      },
      {
        question: 'কাস্টমারের ডেটা বাঁচিয়ে Android বোর্ড সোয়াপ করতে কোন দুটি আইসি ডোনার বোর্ডে নিতে হবে?',
        answer:
          'কাস্টমারের আসল CPU (অথবা PoP CPU+RAM) এবং তার সাথে পেয়ার্ড UFS/eMMC স্টোরেজ চিপ দুটি একই সাথে ট্রান্সফার করতে হবে।',
      },
    ],
    searchKeywords:
      'underfill black glue ব্ল্যাক গ্লু আন্ডারফিল pop double decker ডাবল লেয়ার cpu ram reball স্টেনসিল board swap বোর্ড সোয়াপ paired ufs emmc dead cpu poco redmi 9008',
  },

  /* =========================================================
   * CHAPTER 23: WIRELESS CHARGING, NFC & SUB-BOARD COMM
   * ========================================================= */
  {
    id: 'ch23',
    number: '23',
    trackerKey: BUILT_IN_CH23_KEY,
    category: 'Subsystems',
    titleBn: 'অধ্যায় ২৩: ওয়্যারলেস চার্জিং, NFC কয়েল ও সাব-বোর্ড কমিউনিকেশন',
    titleEn: 'Qi Wireless Charging, NFC Antenna Coils & Sub-Board Interconnect Diagnostics',
    shortTitleBn: 'অধ্যায় ২৩: ওয়্যারলেস, NFC ও সাব-বোর্ড',
    subtitleBn: 'Qi কয়েল, রিভার্স চার্জ, NFC স্প্রিং কন্টাক্ট, মেইন ফ্লেক্স ও সাব-বোর্ড সিগন্যাল ট্রাবলশুটিং',
    topicsSummary:
      'Qi ওয়্যারলেস চার্জিং কয়েল ও RX IC, NFC অ্যান্টেনা, মেইন-টু-সাব ফ্লেক্স (Charging/Mic/Ringer/RF) ও অ্যান্টেনা কো-অ্যাক্সিয়াল কেবল।',
    equivalentPages: 'প্রায় ১১ পৃষ্ঠা সমমান',
    imageCount: 2,
    intro:
      'Samsung Galaxy S/Ultra, Pixel, OnePlus ও Xiaomi ফ্ল্যাগশিপ ফোনগুলোতে ওয়্যারলেস চার্জিং ও NFC কয়েল পেছনের গ্লাসের ভেতরেই বসানো থাকে। আবার প্রতিটি Android ফোনেই ওপরের মাদারবোর্ডের সাথে নিচের সাব-বোর্ড যুক্ত থাকে একটি মেইন ফ্লেক্স ও সরু কো-অ্যাক্সিয়াল অ্যান্টেনা কেবলের মাধ্যমে। এই সংযোগগুলোর সামান্য ত্রুটিতে চার্জিং, নেটওয়ার্ক, মাইক, স্পিকার ও NFC—একসাথে অনেক ফাংশন বন্ধ হয়ে যায়।',
    objectives: [
      'Qi ওয়্যারলেস চার্জিং কয়েল ও Wireless RX (Receiver) আইসির কার্যপ্রণালি ও টেস্টিং শেখা।',
      'NFC কাজ না করা বা রিভার্স ওয়্যারলেস শেয়ারিং ফেল হওয়ার কারণ নির্ণয়।',
      'মেইন-টু-সাব বোর্ড FPC ফ্লেক্সের কোন লাইন কোন কাজ করে তা চেনা।',
      'কপি সাব-বোর্ড ব্যবহারের ফলে নেটওয়ার্ক ড্রপ, স্লো চার্জ ও মাইক ইকো হওয়ার বাস্তব কারণ বোঝা।',
    ],
    sections: [
      {
        id: 'ch23-wireless-nfc',
        badge: 'SECTION 23.1',
        titleBn: 'Qi ওয়্যারলেস চার্জিং ও NFC কয়েল গঠন ও পরীক্ষা পদ্ধতি',
        titleEn: 'Qi Wireless Charging Coil & NFC Pad Testing',
        image: ch23WirelessImg,
        imageAlt: 'Overhead teardown photo of a single opened flagship smartphone showing copper Qi wireless charging coil and black graphite NFC sheet',
        imageCaption: 'চিত্র ২৩.১: খোলা ফ্ল্যাগশিপ ফোনের ভেতরে কপার Qi ওয়্যারলেস চার্জিং কয়েল, গ্রাফাইট NFC শিট ও স্প্রিং কন্টাক্ট।',
        body:
          'ওয়্যারলেস চার্জিং ইলেকট্রোম্যাগনেটিক ইনডাকশনের মাধ্যমে কাজ করে—প্যাড থেকে AC সিগন্যাল কয়েলে আসে এবং ভেতরের Wireless Receiver (RX) IC সেটি 5V/9V/15V DC-তে রূপান্তর করে ব্যাটারি চার্জ করে। একই রিবনে সাধারণত NFC কয়েল ও অনেক মডেলে তাপমাত্রা সেন্সরও (Thermistor) যুক্ত থাকে।',
        points: [
          'কয়েল কন্টিনিউইটি টেস্ট: মাল্টিমিটারের ওহম/বিপ মোডে কয়েলের দুটি মূল স্প্রিং পয়েন্টে মাপলে খুব কম রেজিস্ট্যান্স (প্রায় 0.5Ω–3Ω) ও বিপ দেখাবে; OL হলে কয়েল কেটে গেছে।',
          'NFC ও গ্রাফাইট শিট: NFC ও ওয়্যারলেস কয়েলের ওপরের কালো ফেরাইট/গ্রাফাইট শিট ছিঁড়ে গেলে বা হারিয়ে গেলে চার্জ হবে না এবং ফোন প্রচণ্ড গরম হবে।',
          'অনেক Samsung ফোনে ওয়্যারলেস কয়েল ফ্লেক্সটি খুলে রাখলে বা সংযোগ না পেলে "Charging Paused — Temperature Too Low" এরর দেখায় (কারণ থার্মিস্টরটি ওই কয়েল ফ্লেক্সেই থাকে!)।',
          'ব্ল্যাক গ্লাস বা মেটালিক স্টিকার লাগানো থাকলে ওয়্যারলেস চার্জিং বাধাগ্রস্ত হয়।',
        ],
        tip: 'ব্যাক-গ্লাস পরিবর্তনের পর অবশ্যই NFC, Qi ওয়্যারলেস চার্জিং এবং টেম্পারেচার সেন্সর সবকটি পরীক্ষা করে ফোন ডেলিভারি দিন।',
      },
      {
        id: 'ch23-subboard-flex',
        badge: 'SECTION 23.2',
        titleBn: 'সাব-বোর্ড, মেইন ফ্লেক্স ও কো-অ্যাক্সিয়াল RF কেবল ট্রাবলশুটিং',
        titleEn: 'Sub-Board, Main Interconnect Flex & Coaxial Antenna Faults',
        image: ch23SubboardImg,
        imageAlt: 'Macro photo of Android bottom charging sub-board PCB with main interconnect FPC flex and white RF coax cable',
        imageCaption: 'চিত্র ২৩.২: নিচের চার্জিং সাব-বোর্ড, মেইন ইন্টারকানেক্ট ফ্লেক্স, স্প্রিং কন্টাক্ট ও RF কো-অ্যাক্সিয়াল কেবল।',
        body:
          'সাব-বোর্ডে শুধু Type-C পোর্ট নয়—প্রাইমারি মাইক্রোফোন, রিঙ্গার স্পিকার পিন, ভাইব্রেটর, সিম ট্রে (কিছু মডেলে) ও মূল 4G/5G লো-ব্যান্ড অ্যান্টেনাও থাকে। তাই মাদারবোর্ডে হাত দেওয়ার আগে সাব-বোর্ড ও ফ্লেক্স সঠিকভাবে টেস্ট করা সময় ও ঝুঁকি দুটিই বাঁচায়।',
        points: [
          'মাইক, রিঙ্গার ও চার্জিং একসাথে বন্ধ হলে ৯০% ক্ষেত্রে দোষ নিচের সাব-বোর্ডের নয়—মাঝের মেইন ফ্লেক্স অথবা মাদারবোর্ডের ফ্লেক্স কানেক্টর লুজ/ড্যামেজ।',
          'কো-অ্যাক্সিয়াল RF কেবল (সাদা বা কালো সরু তার): পিন খোলার সময় টেনে তুলবেন না—U.FL কানেক্টরের নিচে হালকা চাপ দিয়ে তুলুন। ভেতরের তার কাটা থাকলে সিগন্যাল মাত্র ১–২ বার দেখাবে বা ইনডোরে "No Service" হবে।',
          'বাজারের সস্তা কপি সাব-বোর্ডে অনেক সময় EMI ফিল্টার, অ্যান্টেনা ম্যাচিং ক্যাপাসিটর ও ফাস্ট চার্জিং CC প্রোটেকশন বাদ দেওয়া থাকে—ফলে সিগন্যাল দুর্বল ও চার্জ স্লো হয়।',
          'স্প্রিং কন্টাক্ট পিন (Pogo/Gold Springs): ধুলো বা কার্বন জমলে আলতো করে পরিষ্কার করে রাবার/IPA দিয়ে ঘষে নিন, অতিরিক্ত বাঁকাবেন না।',
        ],
      },
    ],
    tables: [
      {
        title: 'সাব-বোর্ড ও ওয়্যারলেস ফল্ট দ্রুত সমাধান টেবিল',
        headers: ['সমস্যা / লক্ষণ', 'সম্ভাব্য মূল কারণ', 'দ্রুত পরীক্ষার ধাপ'],
        rows: [
          ['Charging Paused / Temp Too Low', 'ওয়্যারলেস কয়েল ফ্লেক্সের থার্মিস্টর ওপেন', 'কয়েল ফ্লেক্স সংযোগ ও NTC মান চেক করুন'],
          ['ওয়্যারলেস চার্জ হয় না, তার দিয়ে হয়', 'Qi কয়েল কাটা, গ্রাফাইট শিট নেই বা RX IC', 'কয়েলে ওহম মাপুন, তারপর Wireless RX IC'],
          ['NFC ট্যাপ কাজ করে না', 'NFC কন্টাক্ট স্প্রিং বা ব্যাক-ফ্লেক্স আলাদা', 'দুটি NFC প্যাডে বিপ/কন্টিনিউইটি মাপুন'],
          ['চার্জ ঠিক আছে, কিন্তু নেটওয়ার্ক দুর্বল', 'কো-অ্যাক্সিয়াল কেবল বা কপি সাব-বোর্ড', 'RF কেবল লক ও আসল সাব-বোর্ড দিয়ে টেস্ট করুন'],
          ['মাইক ও রিঙ্গার দুটোই হঠাৎ বন্ধ', 'মেইন-টু-সাব FPC ফ্লেক্স লুজ বা ক্র্যাক', 'ফ্লেক্স রিসিট করুন, কানেক্টরের GR মাপুন'],
        ],
      },
    ],
    vivaQuestions: [
      {
        question: 'অনেক Samsung ফোনে ব্যাক-কয়েল ফ্লেক্স খুলে রাখলে "Temperature Too Low" এরর আসে কেন?',
        answer:
          'কারণ ব্যাটারির তাপমাত্রা মাপার থার্মিস্টর (NTC) ওই ওয়্যারলেস/NFC কয়েল ফ্লেক্সের সাথেই যুক্ত থাকে।',
      },
      {
        question: 'কপি সাব-বোর্ড লাগালে অনেক সময় ফাস্ট চার্জিং বা নেটওয়ার্ক কমে যায় কেন?',
        answer:
          'সস্তা কপি বোর্ডে অ্যান্টেনা ম্যাচিং নেটওয়ার্ক, EMI ফিল্টার ও আসল Type-C CC প্রোটেকশন বাদ দেওয়া থাকে।',
      },
    ],
    searchKeywords:
      'wireless charging ওয়্যারলেস চার্জিং qi coil nfc এনএফসি sub-board সাব বোর্ড main flex মেইন ফ্লেক্স coaxial rf antenna কো-অ্যাক্সিয়াল thermistor charging paused',
  },

  /* =========================================================
   * CHAPTER 24: WORKSHOP SOP, 20-POINT QC & SERVICE PRICING
   * ========================================================= */
  {
    id: 'ch24',
    number: '24',
    trackerKey: BUILT_IN_CH24_KEY,
    category: 'Motherboard & Recovery',
    titleBn: 'অধ্যায় ২৪: ওয়ার্কশপ SOP, ২০-পয়েন্ট ফাইনাল QC চেকলিস্ট ও সার্ভিস প্রাইসিং',
    titleEn: 'Professional Shop SOP, 20-Point Final QC Checklist, Dead-Risk Policy & Pricing',
    shortTitleBn: 'অধ্যায় ২৪: SOP, ২০-পয়েন্ট QC ও প্রাইসিং',
    subtitleBn: 'কাস্টমার ইনটেক নিয়ম, ডেড-রিস্ক সম্মতি, ২০-পয়েন্ট ডেলিভারি চেকলিস্ট ও বাংলাদেশের বাস্তব সার্ভিস প্রাইসিং',
    topicsSummary:
      'কাস্টমার রিসিভিং SOP, ডেড-রিস্ক পলিসি, ইন্টারঅ্যাক্টিভ ২০-পয়েন্ট ফাইনাল QC চেকলিস্ট ও বাংলাদেশি সার্ভিস প্রাইসিং গাইড।',
    equivalentPages: 'প্রায় ১২ পৃষ্ঠা সমমান',
    imageCount: 2,
    intro:
      'শুধু কাজ ভালো জানলেই একটি সার্ভিস সেন্টার বড় ও বিশ্বস্ত হয় না—সঠিক কাজের নিয়ম (SOP), ডেড-রিস্ক বিষয়ে স্বচ্ছতা, ডেলিভারির আগে ২০-পয়েন্ট QC চেকলিস্ট এবং ন্যায্য প্রাইসিং একজন সাধারণ মেকানিককে একজন প্রফেশনাল টেকনিশিয়ান ও উদ্যোক্তায় পরিণত করে। নিচে একটি বাস্তব ইন্টারঅ্যাক্টিভ ২০-পয়েন্ট চেকলিস্টসহ সম্পূর্ণ ওয়ার্কশপ গাইড দেওয়া হলো।',
    objectives: [
      'ফোন রিসিভ করার সময় (Intake) কীভাবে দাগ, ডেটা ও ডেড-রিস্ক পরিষ্কারভাবে লিখিত নেওয়া উচিত।',
      'কাজ শেষে ডেলিভারির আগে ২০টি পয়েন্ট পরীক্ষা করে রিটার্ন/ক্লেইম শূন্যে নামানো।',
      'সার্ভিস চার্জ নির্ধারণের সঠিক ফর্মুলা (পার্টস + ঝুঁকি + দক্ষতা + ওয়ারেন্টি)।',
      'সততা ও ব্যবসায়িক নৈতিকতার মাধ্যমে দীর্ঘমেয়াদি কাস্টমার বিশ্বাস গড়ে তোলা।',
    ],
    sections: [
      {
        id: 'ch24-intake-sop',
        badge: 'SOP 24.1',
        titleBn: 'কাস্টমার ইনটেক ও ডেড-রিস্ক পলিসি (কাজ শুরুর আগেই নিরাপত্তা)',
        titleEn: 'Device Intake Documentation & Dead-Risk Consent',
        image: ch24HandoffImg,
        imageAlt: 'Tidy modern smartphone repair intake desk with phone in anti-static tray and inspection checklist pad',
        imageCaption: 'চিত্র ২৪.১: ফোন রিসিভ করার সময় ট্রে, স্ক্রু বক্স ও লিখিত ইনস্পেকশন ফর্ম।',
        body:
          'বেশিরভাগ অপ্রয়োজনীয় ঝামেলা হয় কাজ শেষে—যখন কাস্টমার বলেন "আগে তো আমার ক্যামেরা ভালো ছিল" বা "ডেড ফোন ছিল না, আপনি নষ্ট করেছেন"। কাজ শুরুর আগে মাত্র ২ মিনিটের ইনটেক SOP আপনাকে এসব ঝুঁকি থেকে সম্পূর্ণ সুরক্ষিত রাখবে।',
        points: [
          'সিম ট্রে, মেমোরি কার্ড, ব্যাক-কভার ও টেম্পার্ড গ্লাস আলাদা করে কাস্টমারকে ফেরত দিন বা রশিদে লিখে রাখুন।',
          'চেক করা সম্ভব হলে আগেই পাওয়ার, স্ক্রিন, টাচ, ক্যামেরা, কল ও চার্জ যাচাই করে নিন।',
          'পানিতে পড়া, বাঁকা বোর্ড, CPU/eMMC/UFS/রিবলিং বা আগে অন্য দোকানে কাজ করা ফোনের ক্ষেত্রে আগেই পরিষ্কারভাবে "Dead Risk / Data Loss Risk" জানিয়ে লিখিত সম্মতি নিন।',
          'ফোনের পাসকোড শুধু জরুরি ফাংশন টেস্টের জন্য নিন—কাজ শেষে কাস্টমারের সামনে ব্যক্তিগত ফোল্ডার বা গ্যালারি কখনোই খুলবেন না।',
        ],
      },
      {
        id: 'ch24-workbench-discipline',
        badge: 'SOP 24.2',
        titleBn: 'পরিচ্ছন্ন ওয়ার্কবেঞ্চ, ESD গ্রাউন্ডিং ও স্ক্রু অর্গানাইজিং নিয়ম',
        titleEn: 'ESD Discipline, Screw Mapping & Clean Reassembly',
        image: ch24WorkbenchImg,
        imageAlt: 'Spotless mobile hardware repair workbench with matte black stereo microscope, DC power supply, hot air station, aligned tools and phone displaying white backlight test screen',
        imageCaption: 'চিত্র ২৪.২: গুছানো প্রফেশনাল ওয়ার্কবেঞ্চ — ESD কর্ড, মাইক্রোস্কোপ, DC সাপ্লাই ও স্ক্রিন ব্যাকলাইট টেস্টে থাকা ফোন।',
        body:
          'একটি ভুল সাইজের লম্বা স্ক্রু ছোট গর্তে লাগালেই মাদারবোর্ডের ভেতরের ট্র্যাক কেটে ফোন ডেড হতে পারে! তাই ডিসঅ্যাসেম্বলির সময় থেকেই শৃঙ্খলা বজায় রাখা জরুরি।',
        points: [
          'স্ক্রু ম্যাটে বা আলাদা বক্সে একই অবস্থান অনুযায়ী প্রতিটি স্ক্রু ও মেটাল শিল্ড সাজিয়ে রাখুন।',
          'কাজ শেষে কখনোই ক্যাপটন টেপ, শিল্ড, অ্যান্টেনা কেবল বা ব্যাটারি অ্যাডহেসিভ বাদ দিয়ে তাড়াহুড়োয় ফোন বন্ধ করবেন না।',
          'সবশেষে ধুলো/ফিঙ্গারপ্রিন্ট পরিষ্কার করে স্ক্রিন ও ফ্রেম সুন্দরভাবে ফিট করুন—গ্রাহকের কাছে আপনার কাজের প্রথম ছাপ এই ফিনিশিং থেকেই তৈরি হয়।',
        ],
      },
    ],
    qcChecklist: [
      '০১. পাওয়ার বাটন ও ভলিউম বাটন ক্লিক রেসপন্স ঠিক আছে',
      '০২. ফাস্ট চার্জিং / PD / সাধারণ চার্জিং ভোল্টেজ ও অ্যাম্পিয়ার স্বাভাবিক',
      '০৩. চার্জ শতাংশ (Battery %) স্বাভাবিকভাবে বাড়ছে ও দ্রুত নামছে না',
      '০৪. ডিসপ্লে উজ্জ্বলতা (Brightness), কালার ও কোনো দাগ/ফ্লিকার নেই',
      '০৫. পুরো স্ক্রিনের চার কোণে টাচ (Drag Icon Test) নিখুঁত',
      '০৬. প্রক্সিমিটি সেন্সর (কলে স্ক্রিন বন্ধ ও অন) কাজ করছে',
      '০৭. অটো-রোটেট ও জাইরোস্কোপ সেন্সর স্বাভাবিক',
      '০৮. সিম কার্ড শনাক্ত, IMEI/Baseband ঠিক ও কল ড্রপ হচ্ছে না',
      '০৯. 4G/5G/VoLTE নেটওয়ার্ক সিগন্যাল ও মোবাইল ডেটা স্বাভাবিক',
      '১০. Wi-Fi, Bluetooth ও Hotspot কানেকশন ও রেঞ্জ ঠিক আছে',
      '১১. GPS / লোকেশন সঠিকভাবে অবস্থান ধরছে',
      '১২. ইয়ারপিস স্পিকার, রিঙ্গার/লাউডস্পিকার ও সাউন্ড ক্লিয়ারিটি',
      '১৩. প্রাইমারি ও নয়েজ-ক্যান্সেলিং মাইক্রোফোন (কল ও ভয়েস রেকর্ডে)',
      '১৪. ফ্রন্ট ও সব রিয়ার ক্যামেরা, ফোকাস ও ফ্ল্যাশ লাইট',
      '১৫. ফিঙ্গারপ্রিন্ট (বা ফেস আনলক) রেজিস্ট্রেশন ও স্পিড',
      '১৬. ভাইব্রেটর মোটর সঠিকভাবে কাজ করছে',
      '১৭. ওয়্যারলেস চার্জিং ও NFC (সাপোর্টেড মডেলের ক্ষেত্রে)',
      '১৮. ইউএসবি ডেটা ট্রান্সফার / PC কানেকশন (D+/D− লাইন)',
      '১৯. ফোন স্বাভাবিক ব্যবহারে অতিরিক্ত গরম হচ্ছে না',
      '২০. সব স্ক্রু, শিল্ড, সিম ট্রে ও ব্যাক-গ্লাস ফিনিশিং নিখুঁত',
    ],
    tables: [
      {
        title: 'বাংলাদেশি সার্ভিস সেন্টারের আনুমানিক সার্ভিস প্রাইসিং গাইড (BDT রেফারেন্স)',
        headers: ['কাজের ধরন', 'আনুমানিক চার্জ (৳)', 'ওয়ারেন্টি টিপস', 'ঝুঁকির মাত্রা'],
        rows: [
          ['Type-C পোর্ট / সাব-বোর্ড পরিবর্তন', '৳৪০০ – ৳১,২০০', '৭–৩০ দিন (পানি/ভাঙা বাদে)', 'কম'],
          ['OVP / Charging IC / Charge Pump রিপেয়ার', '৳১,২০০ – ৳২,৮০০', '১৫–৩০ দিন', 'মাঝারি'],
          ['FPC কানেক্টর পরিবর্তন / ট্র্যাক জাম্পার', '৳১,০০০ – ৳২,৫০০', '১৫–৩০ দিন', 'মাঝারি'],
          ['শর্ট-সার্কিট / PMIC রিপ্লেসমেন্ট', '৳১,৫০০ – ৳৩,৫০০', '৩০ দিন', 'মাঝারি–উচ্চ'],
          ['CPU + RAM (PoP) রিবলিং / ডেড বুট', '৳২,৫০০ – ৳৫,৫০০', 'চেকিং / ১৫–৩০ দিন', 'উচ্চ (ডেড-রিস্ক)'],
          ['Paired CPU + UFS বোর্ড সোয়াপ', '৳৪,৫০০ – ৳৯,০০০+', 'শর্তসাপেক্ষ (ডেটা রিকভারি)', 'সর্বোচ্চ'],
          ['পানিতে পড়া বোর্ড ক্লিনিং + রিকভারি', '৳১,২০০ – ৳৪,০০০', 'ফলাফল অনুযায়ী নির্ধারিত', 'উচ্চ'],
        ],
      },
    ],
    vivaQuestions: [
      {
        question: 'পানিতে পড়া বা ডেড CPU ফোনে কাজ শুরুর আগে কাস্টমারকে কী জানানো বাধ্যতামূলক?',
        answer:
          'কাজের সম্ভাব্য Dead Risk, Data Loss Risk, আনুমানিক খরচ ও চেকিং চার্জ—সবকিছু আগেই পরিষ্কারভাবে জানিয়ে লিখিত সম্মতি নেওয়া।',
      },
      {
        question: 'রিপেয়ার শেষে ২০-পয়েন্ট ফাইনাল QC করার সবচেয়ে বড় ব্যবসায়িক সুবিধা কী?',
        answer:
          'কাস্টমার ফিরে আসার (Return Claim) সম্ভাবনা প্রায় শূন্যে নেমে আসে এবং দোকানের পেশাদার সুনাম ও রেফারেল বাড়ে।',
      },
    ],
    searchKeywords:
      'sop checklist ২০ পয়েন্ট qc চেকলিস্ট final qc pricing প্রাইসিং সার্ভিস চার্জ dead risk ডেড রিস্ক ethics সততা intake ফর্ম কাস্টমার warranty ওয়ারেন্টি workbench',
  },
];
