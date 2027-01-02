import {
  BUILT_IN_SW_CH13_KEY,
  BUILT_IN_SW_CH14_KEY,
  BUILT_IN_SW_CH15_KEY,
  BUILT_IN_SW_CH16_KEY,
  BUILT_IN_SW_CH17_KEY,
  BUILT_IN_SW_CH18_KEY,
  BUILT_IN_SW_CH19_KEY,
  BUILT_IN_SW_CH20_KEY,
} from '../utils/readChaptersTracker';

import sw13DriverImg from '../assets/images/sw13_driver_bench_1798877142992.jpg';
import sw15IspImg from '../assets/images/sw15_isp_pinout_real_1798878234756.jpg';
import sw15EmmcImg from '../assets/images/sw15_bga_socket_real_1798878236504.jpg';
import sw16IphoneDfuImg from '../assets/images/sw16_iphone_dfu_1798877143555.jpg';
import sw17RemoteDeskImg from '../assets/images/sw17_remote_desk_1798877144593.jpg';
import sw19SopDeskImg from '../assets/images/sw19_software_sop_1798877144811.jpg';

export interface SoftwareCommandSnippet {
  label: string;
  command: string;
  note: string;
}

export interface SoftwareBonusSection {
  id: string;
  badge: string;
  titleBn: string;
  titleEn: string;
  image?: string;
  imageAlt?: string;
  imageCaption?: string;
  body: string;
  points: string[];
  commands?: SoftwareCommandSnippet[];
  tip?: string;
  warning?: string;
}

export interface SoftwareBonusTable {
  title: string;
  headers: string[];
  rows: string[][];
}

export interface SoftwareBonusQuiz {
  question: string;
  answer: string;
}

export interface SoftwareBonusChapter {
  id: string;
  number: string;
  trackerKey: string;
  category: 'Basic' | 'Intermediate' | 'Advanced' | 'Professional' | 'Master CPU & Locks';
  titleBn: string;
  titleEn: string;
  shortTitleBn: string;
  subtitleBn: string;
  topicsSummary: string;
  equivalentPages: number;
  equivalentPagesLabel: string;
  imageCount: number;
  intro: string;
  objectives: string[];
  sections: SoftwareBonusSection[];
  tables: SoftwareBonusTable[];
  qcChecklist?: string[];
  vivaQuestions: SoftwareBonusQuiz[];
  searchKeywords: string;
}

export const SOFTWARE_BONUS_CHAPTERS: SoftwareBonusChapter[] = [
  /* =========================================================
   * CHAPTER 13: WINDOWS DRIVER MASTERY, USBDK, LIBUSB & PORTS
   * ========================================================= */
  {
    id: 'sw13',
    number: '13',
    trackerKey: BUILT_IN_SW_CH13_KEY,
    category: 'Intermediate',
    titleBn: 'অধ্যায় ১৩: Windows Driver Mastery, UsbDk, LibUSB ও Port Conflict ফিক্স',
    titleEn: 'Windows Driver Enforcement, UsbDk, LibUSB Filter, Zadig & COM Port Diagnostics',
    shortTitleBn: 'অধ্যায় ১৩: Driver, UsbDk ও Port ফিক্স',
    subtitleBn: 'MTK BROM ২-সেকেন্ড ক্যাচ, Qualcomm 9008 vs 901D কনফ্লিক্ট ও Driver Signature সমাধান',
    topicsSummary:
      'Driver Signature Enforcement, UsbDk vs LibUSB Filter, Zadig, MTK Preloader/BROM ২-সেকেন্ড ড্রপ, Qualcomm 9008/901D, SPD U2S ও Samsung USB ড্রাইভার।',
    equivalentPages: 8,
    equivalentPagesLabel: 'প্রায় ৮ পৃষ্ঠা সমমান',
    imageCount: 1,
    intro:
      'বাস্তব সার্ভিস সেন্টারে নতুন টেকনিশিয়ানদের ৭০% ফ্ল্যাশিং ও আনলক কাজ ফোনের দোষে নয়—Windows ড্রাইভার, ভুল USB ফিল্টার বা পোর্ট কনফ্লিক্টের কারণে আটকে থাকে। একই পিসিতে MediaTek, Qualcomm, Unisoc/SPD, Samsung ও iPhone-এর ড্রাইভার শান্তিপূর্ণভাবে একসাথে চালানোর প্রফেশনাল নিয়ম না জানলে প্রতিটি কাজেই "Waiting for Device", "Error Code 10" বা "BROM Disconnect" দেখা যায়। এই অধ্যায়ে একদম বেসিক থেকে প্রো লেভেল পর্যন্ত পোর্ট-ড্রাইভার মাস্টারি সাজানো হলো।',
    objectives: [
      'Windows 10/11-এ নিরাপদে Driver Signature Enforcement বন্ধ ও টেস্ট সাইনিং ব্যবস্থাপনা শেখা।',
      'কখন UsbDk ব্যবহার করবেন আর কখন LibUSB-Win32 Filter (বা Zadig) ব্যবহার করবেন তার পরিষ্কার পার্থক্য জানা।',
      'MediaTek Preloader পোর্ট ২ সেকেন্ড পরেই ডিসকানেক্ট হওয়ার আসল কারণ ও স্থায়ী সমাধান শেখা।',
      'Qualcomm QDLoader 9008 (EDL) বনাম Diag 901D এবং হলুদ ত্রিভুজ (Yellow Exclamation) এরর ফিক্স করা।',
    ],
    sections: [
      {
        id: 'sw13-driver-signature',
        badge: 'SECTION 13.1',
        titleBn: 'Windows Driver Signature ও Test Signing — কেন ড্রাইভার ইনস্টল হয়েও কাজ করে না',
        titleEn: 'Driver Signature Enforcement & Unsigned USB Driver Setup',
        image: sw13DriverImg,
        imageAlt: 'Android smartphone connected via USB-C cable to technician laptop beside blue ESD repair mat',
        imageCaption: 'চিত্র ১৩.১: স্থির ও সরাসরি মাদারবোর্ড USB পোর্ট দিয়ে সফটওয়্যার সার্ভিসিং সেটআপ (ফ্রন্ট হাব এড়িয়ে চলুন)।',
        body:
          'Windows 10 ও 11 নিরাপত্তার জন্য ডিজিটাল সিগনেচারবিহীন (Unsigned) পুরোনো MTK VCOM, SPD/Unisoc ও কিছু Diag ড্রাইভার ব্লক করে দেয়। তখন Device Manager-এ ড্রাইভারের পাশে হলুদ চিহ্ন দেখা যায় অথবা টুল পোর্টটি পড়তেই পারে না।',
        points: [
          'অস্থায়ী সমাধান: Settings → Recovery → Advanced Startup → Restart Now → Troubleshoot → Advanced Options → Startup Settings → Restart → কিবোর্ডে 7 বা F7 (Disable driver signature enforcement) চাপুন।',
          'স্থায়ী সমাধান (ওয়ার্কশপ পিসি): Administrator হিসেবে Command Prompt খুলে bcdedit কমান্ড দিয়ে Test Mode চালু করে সব ড্রাইভার একবারে ইনস্টল করুন (সার্ভিস শেষে চাইলে বন্ধ করে নিতে পারেন)।',
          'Antivirus / Windows Defender Exclusions: UnlockTool, Pandora, UMT ও MTK Auth ফোল্ডারগুলো Defender-এ Exclude করুন—নয়তো ফাইল কেটে দিয়ে ড্রাইভার বা এক্সপ্লয়েট চালু হবে না।',
          'সবসময় ডেস্কটপের পেছনের (Rear Motherboard USB 2.0) পোর্ট এবং ভালো মানের শর্ট ডেটা ক্যাবল ব্যবহার করুন। সস্তা লম্বা চার্জিং ক্যাবল বা USB 3.0 ফ্রন্ট পোর্টে EDL/BROM ড্রপ হয়।',
        ],
        commands: [
          {
            label: 'Test Signing চালু (Admin CMD)',
            command: 'bcdedit /set testsigning on',
            note: 'এরপর পিসি রিস্টার্ট দিন যাতে Unsigned ড্রাইভার ইনস্টল হয়।',
          },
          {
            label: 'Test Signing বন্ধ (কাজ শেষে)',
            command: 'bcdedit /set testsigning off',
            note: 'সিস্টেম আবার স্বাভাবিক সিগনেচার মোডে ফিরে যাবে।',
          },
          {
            label: 'Device Manager দ্রুত খুলুন',
            command: 'devmgmt.msc',
            note: 'Ports (COM & LPT) এবং libusb-win32 / UsbDk আলাদা করে চেক করুন।',
          },
        ],
      },
      {
        id: 'sw13-usbdk-vs-libusb',
        badge: 'SECTION 13.2',
        titleBn: 'UsbDk বনাম LibUSB-Win32 Filter বনাম Zadig — আসল সিক্রেট পার্থক্য',
        titleEn: 'Choosing Between UsbDk, LibUSB-Win32 Filter & Zadig',
        body:
          'একই সাথে ভুলভাবে LibUSB ও UsbDk দুটিই একটা ডিভাইসের ওপর চাপিয়ে দিলে "Device Busy", "LIBUSB_ERROR_ACCESS" বা পোর্ট একদম অদৃশ্য হয়ে যাওয়ার মতো সমস্যা তৈরি হয়।',
        points: [
          'UsbDk (USB Development Kit): আধুনিক UnlockTool, Pandora ও নতুন MTK/SPD/Qualcomm এক্সপ্লয়েট টুলের প্রথম পছন্দ। এটি মূল Windows ড্রাইভার নষ্ট না করেই সাময়িকভাবে ডিভাইসকে টুলের সাথে যুক্ত করে।',
          'LibUSB-Win32 Filter (Filter Wizard): পুরোনো MTK Bypass Tool ও Python mtkclient-এ "Install a device filter" হিসেবে MediaTek USB Port (VID_0E8D&PID_0003)-এর ওপর একবার বসাতে হয়। মনে রাখবেন: এটি VCOM/Preloader-এর ওপর ভুল করে বসালে SP Flash Tool আর কাজ করবে না!',
          'Zadig (WinUSB): মূলত Linux-ভিত্তিক বা ওপেন-সোর্স Python/Fastboot/Checkm8 টুলের জন্য WinUSB ড্রাইভার বসাতে ব্যবহৃত হয়।',
          'সমস্যা হলে (Reset নিয়ম): LibUSB Filter থেকে "Remove a device filter" দিন অথবা Device Manager → ডিভাইস রাইট-ক্লিক → Uninstall device ("Attempt to remove the driver" টিকসহ) → পিসি রিস্টার্ট করুন।',
        ],
        tip: 'MTK BROM (PID_0003) ও Preloader (PID_2000) আলাদা! Preloader পোর্ট ২ সেকেন্ড পরেই হারিয়ে যায়—তাই আগে টুলে Start চেপে তারপর Volume Up + Down ধরে বন্ধ ফোনে ক্যাবল ঢোকাতে হয়।',
      },
      {
        id: 'sw13-com-conflicts',
        badge: 'SECTION 13.3',
        titleBn: 'Qualcomm 9008 vs 901D, MTK 2-Second Drop ও Hidden Ghost Port ক্লিনিং',
        titleEn: 'Resolving COM Port Conflicts & Dead USB Detection',
        body:
          'মাসের পর মাস শত শত ফোন লাগালে Windows Device Manager-এ শত শত অদৃশ্য (Ghost) COM Port জমে যায়। এতে নতুন ফোন লাগালে COM45–COM120 চলে আসে এবং অনেক পুরোনো টুল (QPST/WriteIMEI) COM1–COM20 ছাড়া পড়তে পারে না।',
        points: [
          'Qualcomm EDL (QDLoader 9008): ফ্ল্যাশিং ও ডেড বুটের জন্য — PID_9008। অনেক সময় Windows আপডেট এটিকে ভুল করে "QHSUSB_BULK" দেখায়; তখন অফিসিয়াল Qualcomm HS-USB QDLoader 9008 ড্রাইভার ম্যানুয়ালি Update Driver → Have Disk দিয়ে বসাতে হয়।',
          'Qualcomm Diag (901D / 9091): IMEI ও QCN ব্যাকআপের জন্য — *#801# / ADB diag চালু করলে Diag 901D হিসেবে আসে। এটি না এলে QPST Configuration-এ পোর্ট দেখাবে না।',
          'Ghost Port পরিষ্কার: Device Manager → View → Show hidden devices চালু করে পুরোনো ঝাপসা হয়ে থাকা Android/MTK/COM পোর্টগুলো ডিলিট করুন।',
          'USB Cable নাকি Charging Sub-board? চার্জ হয় কিন্তু পিসিতে কোনো শব্দই করে না—তাহলে ৯০% ক্ষেত্রে কেবল ডেটা লাইন (D+/D−) খারাপ, চার্জিং পোর্টের মাঝের পিন লুজ বা সাব-বোর্ড ফ্লেক্স কাটা।',
        ],
      },
    ],
    tables: [
      {
        title: 'সকল প্রধান চিপসেটের সঠিক USB Mode, VID/PID ও ড্রাইভার চেক চার্ট',
        headers: ['চিপসেট / মোড', 'Device Manager-এ সঠিক নাম', 'সাধারণ VID / PID', 'সঠিক ড্রাইভার'],
        rows: [
          ['MTK BROM (সুরক্ষিত বুট)', 'MediaTek USB Port', 'VID_0E8D & PID_0003', 'MTK VCOM + UsbDk / LibUSB'],
          ['MTK Preloader (২ সেকেন্ড)', 'MediaTek PreLoader USB VCOM', 'VID_0E8D & PID_2000', 'MTK Preloader VCOM'],
          ['MTK META (IMEI মোড)', 'MediaTek DA USB VCOM / CDC', 'PID_2006 / PID_200E', 'MTK CDC Serial Driver'],
          ['Qualcomm EDL (Emergency)', 'Qualcomm HS-USB QDLoader 9008', 'VID_05C6 & PID_9008', 'QDLoader 9008 (Signed)'],
          ['Qualcomm Diag (QCN/IMEI)', 'Qualcomm HS-USB Diagnostics 901D', 'VID_05C6 & PID_901D', 'Qualcomm Diag Driver'],
          ['Unisoc / SPD Diag ও FDL', 'SPRD U2S Diag / SCI USB2Serial', 'VID_1782 & PID_4D00', 'SPD / Unisoc Driver'],
          ['Samsung Download Mode', 'SAMSUNG Mobile USB Modem', 'VID_04E8 & PID_685D', 'Samsung USB Driver'],
          ['Android Fastboot / Bootloader', 'Android Bootloader Interface', 'VID_18D1 / Brand VID', 'Google USB Driver'],
        ],
      },
    ],
    vivaQuestions: [
      {
        question: 'MediaTek ফোন অফ করে লাগালে Preloader পোর্ট ২ সেকেন্ড এসে আবার চলে যায় কেন?',
        answer:
          'এটি স্বাভাবিক আচরণ—ফোন প্রথমে Preloader হ্যান্ডশেকের জন্য ২ সেকেন্ড অপেক্ষা করে, কোনো ফ্ল্যাশ টুল সাড়া না দিলে চার্জিং মোডে চলে যায়। তাই আগে টুলে Start দিয়ে তারপর ক্যাবল লাগাতে হয়।',
      },
      {
        question: 'QFIL/UnlockTool-এ "QHSUSB_BULK" লেখা আসলে কী করবেন?',
        answer:
          'এর মানে ফোন ঠিকই Qualcomm EDL 9008 মোডে আছে, শুধু Windows-এ সঠিক ড্রাইভার নেই। অফিসিয়াল Qualcomm HS-USB QDLoader 9008 ড্রাইভার ম্যানুয়ালি সিলেক্ট করলেই পোর্ট ঠিক হয়ে যাবে।',
      },
      {
        question: 'LibUSB Filter ভুল করে Preloader পোর্টে বসিয়ে দিলে কী হয়?',
        answer:
          'SP Flash Tool বা অফিসিয়াল টুল আর পোর্টটি ধরতে পারে না। LibUSB Filter Wizard খুলে "Remove a device filter" দিয়ে সেটি সরিয়ে নিতে হয়।',
      },
    ],
    searchKeywords:
      'driver ড্রাইভার usbdk libusb zadig driver signature testsigning bcdedit com port conflict qdloader 9008 901d qhsusb_bulk brom preloader sprd u2s',
  },

  /* =========================================================
   * CHAPTER 14: A/B SLOT, ROOT, CUSTOM RECOVERY & PLAY INTEGRITY
   * ========================================================= */
  {
    id: 'sw14',
    number: '14',
    trackerKey: BUILT_IN_SW_CH14_KEY,
    category: 'Advanced',
    titleBn: 'অধ্যায় ১৪: A/B Slot, Bootloader, Custom Recovery, Root (Magisk/KernelSU) ও Play Integrity',
    titleEn: 'A/B Seamless Partitions, init_boot.img, TWRP/OrangeFox, Magisk/KernelSU & Banking Apps',
    shortTitleBn: 'অধ্যায় ১৪: A/B Slot, Root ও Play Integrity',
    subtitleBn: 'Android 13–15 init_boot প্যাচ, ARB ডাউনগ্রেড সতর্কতা, KernelSU বনাম Magisk ও ব্যাংকিং অ্যাপ ফিক্স',
    topicsSummary:
      'A/B Seamless Updates (slot_a/slot_b), Android 13–15 init_boot.img, vbmeta, Anti-Rollback (ARB), TWRP/OrangeFox, Magisk vs KernelSU, LSPosed ও Play Integrity।',
    equivalentPages: 9,
    equivalentPagesLabel: 'প্রায় ৯ পৃষ্ঠা সমমান',
    imageCount: 0,
    intro:
      'পুরোনো Android-এ শুধু boot.img ফ্ল্যাশ করলেই রুট বা রিকভারি হয়ে যেত। কিন্তু আধুনিক Android 12–16 ফোনে Dynamic Super, A/B Seamless Slot (_a এবং _b), আলাদা vendor_boot / init_boot.img এবং কঠোর Play Integrity সিকিউরিটি চালু হয়েছে। না জেনে ভুল স্লটে ফ্ল্যাশ করলে বা ভুল ROM ডাউনগ্রেড করলে (Anti-Rollback) ফোন মুহূর্তেই স্থায়ী ডেড ব্রিক হয়ে যায়।',
    objectives: [
      'A/B Seamless Partition (boot_a / boot_b) ও সক্রিয় স্লট চেনার নিয়ম শেখা।',
      'Android 13–15 ফোনে boot.img-এর বদলে init_boot.img দিয়ে নিরাপদে রুট করা।',
      'Anti-Rollback (ARB) ও vbmeta ফ্ল্যাগ (--disable-verity --disable-verification) বোঝা।',
      'Magisk বনাম KernelSU পার্থক্য এবং রুট করার পর ব্যাংকিং/ফিন্যান্স অ্যাপ (Play Integrity) চালানোর নিয়ম।',
    ],
    sections: [
      {
        id: 'sw14-ab-slot-arb',
        badge: 'SECTION 14.1',
        titleBn: 'A/B Seamless Slot (_a / _b) ও Anti-Rollback (ARB) মৃত্যুফাঁদ',
        titleEn: 'Seamless A/B Partitions & Anti-Rollback Brick Protection',
        body:
          'নতুন Android ফোনগুলোতে সিস্টেম আপডেটের সময় ফোন বন্ধ না রেখে ব্যাকগ্রাউন্ডে আপডেট করার জন্য দুটি সমান্তরাল স্লট থাকে—Slot A এবং Slot B। কোন স্লটটি চালু আছে তা না দেখে ফ্ল্যাশ করলে রিকভারি বা প্যাচ কাজ করে না অথবা ফোন বুটলুপে পড়ে।',
        points: [
          'A-Only বনাম A/B (Virtual A/B): fastboot কমান্ডে "current-slot" দেখে নিন। কখনোই শুধু একটি স্লটে ভুল Android ভার্সনের boot ফ্ল্যাশ করবেন না।',
          'Anti-Rollback (ARB): Xiaomi ও Samsung (Binary U1/U2/U3/U4)-এ একবার উঁচু সিকিউরিটি/বাইনারি ভার্সনে আপডেট হলে নিচের ভার্সনে ফ্ল্যাশ করা যায় না—জোর করে নামাতে গেলে হার্ড-ব্রিক (EDL/BROM Dead) হয়ে যায়!',
          'Custom Recovery (TWRP / OrangeFox): নতুন ফোনে আলাদা recovery পার্টিশন থাকে না—রিকভারি থাকে vendor_boot বা boot-এর ভেতর। প্রথমে সবসময় "fastboot boot recovery.img" দিয়ে টেস্ট করে নিন।',
        ],
        commands: [
          {
            label: 'বর্তমান Active Slot চেক করুন',
            command: 'fastboot getvar current-slot',
            note: 'উত্তর "a" অথবা "b" আসবে—প্যাচ ফাইল সেই স্লটেই যাবে।',
          },
          {
            label: 'Anti-Rollback (ARB) ভার্সন চেক (Xiaomi)',
            command: 'fastboot getvar anti',
            note: 'উত্তর 4 হলে তার চেয়ে কম ARB-এর ROM ফ্ল্যাশ করলে ফোন ডেড হবে!',
          },
          {
            label: 'Slot পরিবর্তন করুন (বুটলুপ ফিক্সে কাজে লাগে)',
            command: 'fastboot --set-active=a',
            note: 'প্রয়োজন অনুযায়ী "a" বা "b" দিয়ে অন্য স্লট থেকে বুট টেস্ট করা যায়।',
          },
          {
            label: 'নিরাপদ vbmeta ফ্ল্যাশ (DM-Verity ফিক্স)',
            command: 'fastboot --disable-verity --disable-verification flash vbmeta vbmeta.img',
            note: 'কাস্টম রিকভারি বা GSI ফ্ল্যাশের সময় Bootloop ঠেকাতে ব্যবহৃত হয়।',
          },
        ],
        warning:
          'Samsung ফোনে Download Mode-এর "RP SWREV: B4" মানে Binary 4 — এখানে B3 বা B2 ফ্ল্যাশ করতে গেলে "SW REV CHECK FAIL" আসবেই। সবসময় সমান বা বেশি Binary ফ্ল্যাশ করুন।',
      },
      {
        id: 'sw14-root-magisk-kernelsu',
        badge: 'SECTION 14.2',
        titleBn: 'আধুনিক Root: Android 13–15 init_boot.img, Magisk ও KernelSU',
        titleEn: 'Modern Rooting Workflow: Magisk vs KernelSU & Safe Unroot',
        body:
          'Android 13 থেকে Google Generic Kernel Image (GKI) চালু করেছে—ফলে ramdisk এখন boot.img থেকে সরে গিয়ে আলাদা init_boot.img-এ চলে গেছে। তাই আজকের ফোনে boot.img প্যাচ করে রুট করতে গেলে কাজ করে না বা ফোন ক্র্যাশ করে!',
        points: [
          'সঠিক ফাইল বের করুন: একই বিল্ড নাম্বারের (Exact Build Match!) Stock ROM থেকে init_boot.img (না থাকলে boot.img) বের করে নিন।',
          'Magisk (Zygisk + DenyList): সবচেয়ে জনপ্রিয় ও সহজ—সব মডেলে কাজ করে। তবে অনেক ব্যাংকিং অ্যাপ ও গেম Magisk ফোল্ডার বা Zygisk শনাক্ত করে।',
          'KernelSU / APatch: সরাসরি Kernel লেভেলে কাজ করে বলে ব্যাংকিং ও হাই-সিকিউরিটি অ্যাপের কাছে অনেক বেশি লুকানো (Stealth) থাকে। (তবে শুধু সমর্থিত GKI Kernel-এ কাজ করে)।',
          'বুটলুপ হলে বাঁচার উপায়: একই Stock ROM-এর অরিজিনাল init_boot.img / boot.img ফ্ল্যাশ করলেই কোনো ডেটা না হারিয়ে ফোন স্বাভাবিক হয়ে যাবে!',
        ],
        commands: [
          {
            label: 'Android 13–15 প্যাচড init_boot ফ্ল্যাশ',
            command: 'fastboot flash init_boot magisk_patched.img',
            note: 'ফ্ল্যাশের আগে ফোনটির Exact Build ভার্সন মিলিয়ে নেওয়া বাধ্যতামূলক।',
          },
          {
            label: 'পুরোনো Android 10–12 প্যাচড boot ফ্ল্যাশ',
            command: 'fastboot flash boot magisk_patched.img',
            note: 'যদি ফোনে init_boot.img না থাকে তবে boot.img ব্যবহার করুন।',
          },
        ],
      },
      {
        id: 'sw14-play-integrity',
        badge: 'SECTION 14.3',
        titleBn: 'Play Integrity, Banking App ও LSPosed — রুট/আনলক পরের সিক্রেট সমাধান',
        titleEn: 'Passing Play Integrity & Handling Banking App Security',
        body:
          'Bootloader Unlock বা Root করলেই Google Pay, bKash, Nagad, ব্যাংকিং অ্যাপ এবং কিছু গেম "This device is rooted" বা "Security Risk" দেখিয়ে বন্ধ হয়ে যায়। কারণ Google পুরোনো SafetyNet বাদ দিয়ে কঠোর Play Integrity API চালু করেছে।',
        points: [
          'তিনটি স্তর: MEETS_BASIC_INTEGRITY (বেসিক), MEETS_DEVICE_INTEGRITY (বেশিরভাগ ব্যাংকিং অ্যাপের জন্য প্রয়োজন) ও MEETS_STRONG_INTEGRITY (হার্ডওয়্যার লকড বুটলোডার)।',
          'কেন Bootloader Unlock-এ Strong Integrity ফেল করে: কারণ আনলকড অবস্থায় TEE (Trusted Execution Environment) নিজেই Google-কে জানিয়ে দেয় যে বুটলোডার খোলা।',
          'বাস্তব সমাধান: কাস্টমার যদি নিয়মিত ব্যাংকিং অ্যাপ ব্যবহার করেন, তবে তাঁকে আগে থেকেই সতর্ক করুন—সবচেয়ে নিরাপদ পথ হলো কাজ শেষে Stock Firmware ফ্ল্যাশ করে Bootloader আবার লক করা (শুধুমাত্র ১০০% Stock ROM অবস্থায়!)।',
          'LSPosed ও রুট মডিউল: কেবলমাত্র বৈধ ডেভেলপমেন্ট ও টেস্টিং কাজে ব্যবহার করুন; অজানা সোর্সের মডিউল ইনস্টল করলে ডেটা চুরি বা বুটলুপ হতে পারে।',
        ],
        tip: 'কাস্টম ROM বা রুট করা অবস্থায় কখনোই "fastboot oem lock" দেবেন না—এতে ফোন সাথে সাথে Red State হার্ড-ব্রিক হয়ে যাবে!',
      },
    ],
    tables: [
      {
        title: 'Magisk বনাম KernelSU বনাম APatch তুলনা চার্ট',
        headers: ['বৈশিষ্ট্য', 'Magisk', 'KernelSU', 'APatch'],
        rows: [
          ['কাজের স্তর', 'Userspace / Ramdisk', 'Linux Kernel Level', 'Kernel Patch'],
          ['কোন ফোনে চলে', 'প্রায় সব Android', 'GKI (Android 12+ Kernel 5.10+)', 'ARM64 Android Kernel'],
          ['ব্যাংকিং অ্যাপ হাইড', 'মাঝারি (মডিউল লাগে)', 'খুব ভালো (Stealth)', 'খুব ভালো'],
          ['ইনস্টল সহজতা', 'খুব সহজ', 'মাঝারি (সঠিক Kernel লাগে)', 'মাঝারি'],
          ['নতুনদের জন্য সেরা?', 'হ্যাঁ (সবচেয়ে নিরাপদ)', 'অ্যাডভান্সড ইউজারের জন্য', 'অ্যাডভান্সড'],
        ],
      },
    ],
    vivaQuestions: [
      {
        question: 'Android 14 ফোনে boot.img প্যাচ করে ফ্ল্যাশ করলেও রুট হয় না কেন?',
        answer:
          'Android 13 থেকে GKI আর্কিটেকচারের কারণে ramdisk boot.img-এর বদলে init_boot.img-এ থাকে। তাই init_boot.img প্যাচ করে ফ্ল্যাশ করতে হয়।',
      },
      {
        question: 'রুট বা কাস্টম রিকভারি থাকা অবস্থায় Bootloader রি-লক করলে কী হবে?',
        answer:
          'Verified Boot (AVB) ফেল করে ফোন সাথে সাথে Red State / Hard Brick হয়ে যাবে। আগে ১০০% অরিজিনাল Stock ROM ফ্ল্যাশ করে তারপরই লক করতে হবে।',
      },
    ],
    searchKeywords:
      'a/b slot slot_a slot_b init_boot magisk kernelsu apatch root রুট play integrity safetynet lsposed twrp orangefox custom recovery vbmeta anti rollback arb downgrade',
  },

  /* =========================================================
   * CHAPTER 15: ISP PINOUT, EASYJTAG/UFI/MEDUSA & eMMC/UFS
   * ========================================================= */
  {
    id: 'sw15',
    number: '15',
    trackerKey: BUILT_IN_SW_CH15_KEY,
    category: 'Master CPU & Locks',
    titleBn: 'অধ্যায় ১৫: ISP Pinout, EasyJTAG / UFI / Medusa ও eMMC/UFS প্রোগ্রামিং',
    titleEn: 'ISP Pinout Micro-Soldering, Dump Read/Write, RPMB Clean, UFS LUN0–LUN5 & IC Health',
    shortTitleBn: 'অধ্যায় ১৫: ISP, EasyJTAG ও eMMC/UFS',
    subtitleBn: 'যখন USB পোর্ট ধরে না — ISP ও BGA সকেট দিয়ে Dump, RPMB, FFU ও ডেড বুট রিকভারি',
    topicsSummary:
      'ISP Pinout (CLK/CMD/DAT0/VCC/VCCQ/GND), EasyJTAG Plus / UFI / Medusa Pro II, Full Dump Read/Write, RPMB Clean, UFS LUN0–LUN5, CID ও eMMC 90% Health Read-Only।',
    equivalentPages: 11,
    equivalentPagesLabel: 'প্রায় ১১ পৃষ্ঠা সমমান',
    imageCount: 2,
    intro:
      'অনেক সময় ফোন একেবারেই USB পোর্টে ডিটেক্ট করে না, অথবা Dead Boot রিপেয়ার করতে গিয়ে দেখা যায় eMMC/UFS আইসি নিজেই Read-Only / 90% Urgent হয়ে গেছে। এমন অবস্থায় সাধারণ USB টুল অচল—এখানেই দরকার হয় ISP Pinout অথবা চিপ তুলে সরাসরি EasyJTAG Plus, UFI Box বা Medusa Pro II দিয়ে প্রোগ্রামিং করার দক্ষতা।',
    objectives: [
      'ISP Pinout (CLK, CMD, DAT0, VCC, VCCQ, GND) সঠিকভাবে খুঁজে বের করে নিরাপদে জাম্পার করা।',
      'eMMC বনাম UFS আর্কিটেকচার (LUN0–LUN5) এবং Full Dump ব্যাকআপ নেওয়ার সঠিক সাইজ জানা।',
      'RPMB Counter কী, কেন শুধু RPMB Clean করলেই নতুন/ব্যবহৃত eMMC অনেক ফোনে কাজ করে।',
      'eMMC/UFS 90% Health / Urgent / Read-Only রিপোর্ট পড়ে সফটওয়্যার নাকি হার্ডওয়্যার পরিবর্তন দরকার তা চূড়ান্তভাবে বোঝা।',
    ],
    sections: [
      {
        id: 'sw15-isp-pinout',
        badge: 'SECTION 15.1',
        titleBn: 'ISP Pinout জাম্পারিং — ৬টি মূল লাইন ও ডেড-রিস্ক এড়ানোর কৌশল',
        titleEn: 'In-System Programming (ISP) 6-Line Architecture & Safe Soldering',
        image: sw15IspImg,
        imageAlt: 'Top-down microscope photo of eMMC storage IC ISP pinout with labeled jumper wires: VCC (red), VCCQ (orange), CLK (yellow), CMD (blue), DAT0 (green), and GND (black)',
        imageCaption: 'চিত্র ১৫.১: আসল ISP পিনআউট জাম্পার ডায়াগ্রাম — VCC (লাল, 2.8–3.3V), VCCQ (কমলা, 1.8V), CLK (হলুদ), CMD (নীল), DAT0 (সবুজ) ও GND (কালো, গ্রাউন্ড শিল্ড)।',
        body:
          'ISP (In-System Programming)-এর মাধ্যমে মাদারবোর্ড থেকে eMMC/UFS আইসি না খুলেই সরাসরি বোর্ডে বসা অবস্থায় রিড-রাইট করা যায়। এতে CPU/RAM-এ অপ্রয়োজনীয় হিট দিতে হয় না এবং ডেটা বা পার্টিশন নিরাপদে ব্যাকআপ নেওয়া যায়।',
        points: [
          '৪টি বাধ্যতামূলক সিগন্যাল লাইন: CLK (Clock), CMD (Command), DAT0 (Data 0) ও GND (Ground)।',
          'পাওয়ার লাইন (VCC 2.8V–3.3V ও VCCQ 1.8V): সবসময় বক্সের VCC/VCCQ দেওয়ার বদলে ফোনের নিজের USB কেবল দিয়ে পাওয়ার (External Power) দিলে বোর্ডে শর্ট বা পোর্ট বার্ন হওয়ার ঝুঁকি কমে।',
          'তারের দৈর্ঘ্য সিক্রেট: CLK/CMD/DAT0 তার যত ছোট ও সমান (সর্বোচ্চ ৫–৭ সেমি) হবে সিগন্যাল এরর তত কম হবে। তার লম্বা হলে CRC Error বা Connect Fail আসে।',
          'ব্যাটারি সবসময় ডিসকানেক্ট রাখুন এবং কাজ শেষে জাম্পার তুলে প্রতিটি পয়েন্ট IPA দিয়ে পরিষ্কার করে হালকা UV Mask (যেখানে তামা বের হয়েছে) লাগিয়ে দিন।',
        ],
        warning:
          'সতর্কতা: CLK লাইনের পাশের ছোট রেজিস্টর (সাধারণত 0Ω–22Ω) উড়ে গেলে ফোন আর বুট হবে না! খুব হালকা তাপ (300°C আয়রন টিপ) ও পর্যাপ্ত ফ্লাক্স ব্যবহার করুন।',
      },
      {
        id: 'sw15-emmc-ufs-socket',
        badge: 'SECTION 15.2',
        titleBn: 'BGA সকেট প্রোগ্রামিং, Dump Read/Write, RPMB Clean ও UFS LUN0–LUN5',
        titleEn: 'Chip-Off BGA Adapter, Full Dump, RPMB Counter & UFS LUN Map',
        image: sw15EmmcImg,
        imageAlt: 'Authentic green PCB eMMC/UFS BGA clamshell programming socket adapter with gold spring pogo-pin grid beside inverted BGA storage IC on blue ESD mat',
        imageCaption: 'চিত্র ১৫.২: অরিজিনাল eMMC/UFS BGA প্রোগ্রামিং সকেট অ্যাডাপ্টার (গোল্ড পোগো-পিন গ্রিডযুক্ত ক্ল্যামশেল ও PCB বেস) এবং পাশে রিবল/রিড করার BGA মেমোরি চিপ।',
        body:
          'ISP-তে UFS অনেক বেশি জটিল (RX/TX ডিফারেনশিয়াল লাইন লাগে)—তাই UFS বা ডেড eMMC বদলানোর সময় চিপ তুলে BGA153 / BGA221 / BGA254 সকেট অ্যাডাপ্টারে বসানো সবচেয়ে নির্ভরযোগ্য।',
        points: [
          'আগেই ব্যাকআপ (অপরিহার্য): eMMC হলে — ExtCSD, Boot1 (4MB), Boot2 (4MB), UserArea Dump (প্রথম 512MB–1GB), এবং আলাদাভাবে Security/IMEI পার্টিশন (nvram/nvdata/efs/modemst1/2/persist/proinfo)।',
          'UFS LUN আর্কিটেকচার: eMMC-তে যেমন Boot1/Boot2/UserArea থাকে, UFS-এ তেমন থাকে LUN0 (User Data/System), LUN1 ও LUN2 (Boot A/B - XBL/Bootloader), LUN3 (OTP/Config), LUN4/LUN5 (Modem/Persist/Security)।',
          'RPMB (Replay Protected Memory Block): এটি একটি সুরক্ষিত কাউন্টার ব্লক। অন্য ফোন থেকে খোলা ব্যবহৃত eMMC লাগালে পুরোনো RPMB-এর কারণে ফোন বুট হয় না বা সিকিউরিটি এরর দেয়—তাই EasyJTAG/UFI-তে Clean/Reset RPMB করে নিতে হয়।',
          'CID ও FFU (Field Firmware Update): শুধুমাত্র একই CID সাপোর্ট করা বা সামঞ্জস্যপূর্ণ eMMC বদলাতে হয়। স্বাস্থ্য 90% Urgent হলে কখনোই ডেটা ফেলে না দিয়ে আগে কাস্টমারের ছবি/কনট্যাক্ট উদ্ধার করার চেষ্টা করুন।',
        ],
      },
      {
        id: 'sw15-health-diagnostics',
        badge: 'SECTION 15.3',
        titleBn: 'EasyJTAG Plus vs UFI Box vs Medusa Pro II — কোন রিপোর্ট কী বলে',
        titleEn: 'Interpreting eMMC/UFS Health Reports (0–10% vs 90% Read-Only)',
        body:
          'ফোন বারবার হ্যাং, ফ্ল্যাশ করলে ১ মিনিটেই আবার পুরোনো অ্যাপ ফিরে আসা, বা "Reset failed" হওয়ার আসল কারণ প্রায়ই স্টোরেজ চিপের আয়ু ফুরিয়ে যাওয়া (End of Life)।',
        points: [
          'Health 0% – 10% (Normal): চিপ সম্পূর্ণ ভালো আছে—সফটওয়্যার সমস্যার সমাধান ফ্ল্যাশিং বা Dump-এ হবে।',
          'Health 40% – 70% (Warning): চিপ দুর্বল হতে শুরু করেছে; কাস্টমারকে জানিয়ে কাজ করুন এবং গুরুত্বপূর্ণ ডেটা ব্যাকআপ রাখতে বলুন।',
          'Health 90% / Urgent / EOL (End of Life): চিপ Read-Only মোডে চলে গেছে—কোনো ফ্ল্যাশ, ফরম্যাট বা সফটওয়্যারে স্থায়ী সমাধান হবে না! একমাত্র সমাধান eMMC/UFS IC পরিবর্তন করা।',
          'Box নির্বাচন: পুরোনো eMMC ও সহজ রিপেয়ারে UFI দারুণ; আধুনিক UFS 2.1/2.2/3.1/4.0 ও দ্রুত প্রোগ্রামিংয়ের জন্য EasyJTAG Plus এবং Medusa Pro II শক্তিশালী।',
        ],
      },
    ],
    tables: [
      {
        title: 'eMMC ও UFS প্রধান ISP পিন ও প্রোগ্রামিং রেফারেন্স',
        headers: ['পিন / অংশ', 'ভোল্টেজ / ধরন', 'কাজ', 'মিসিং হলে সমস্যা'],
        rows: [
          ['CLK', 'Clock Signal (Low-V)', 'ডেটা আদান-প্রদানের গতি/ছন্দ', 'Box Connect Fail / Timeout'],
          ['CMD', 'Command Line', 'কমান্ড ও রেসপন্স পাঠানো', 'No eMMC Found'],
          ['DAT0', 'Data Line 0', 'মূল ডেটা ট্রান্সফার পথ', 'Read/Write CRC Error'],
          ['VCC', '2.8V – 3.3V', 'NAND ফ্ল্যাশ মেমোরি পাওয়ার', 'IC Detect হয় না'],
          ['VCCQ', '1.8V', 'কন্ট্রোলার I/O পাওয়ার', 'Init Failed / Error'],
          ['GND', '0V (Ground)', 'রেফারেন্স গ্রাউন্ড', 'Noise / Unstable Connect'],
          ['UFS LUN1 / LUN2', 'Boot Partition A/B', 'XBL / Bootloader লোডিং', 'সরাসরি Qualcomm 9008 Dead'],
        ],
      },
    ],
    vivaQuestions: [
      {
        question: 'ফ্ল্যাশ করার পর "Success" দেখালেও রিস্টার্ট দিলে পুরোনো ডেটা বা লক আগের মতো ফিরে আসে কেন?',
        answer:
          'eMMC/UFS চিপটি 90% Urgent / End-of-Life Read-Only মোডে চলে গেছে—এটি শুধু পড়তে পারে, নতুন ডেটা সংরক্ষণ করতে পারে না। আইসি পরিবর্তনই একমাত্র সমাধান।',
      },
      {
        question: 'RPMB Clean করার আসল প্রয়োজন কখন হয়?',
        answer:
          'একটি ব্যবহৃত eMMC অন্য ফোনে (বিশেষ করে আধুনিক Qualcomm/MTK সিকিউর বুট মডেলে) লাগানোর সময় পুরোনো RPMB কাউন্টার না মিললে ফোন বুট হয় না—তাই RPMB Clean করতে হয়।',
      },
    ],
    searchKeywords:
      'isp pinout clk cmd dat0 vcc vccq easyjtag ufi medusa pro emmc ufs dump rpmb clean ffu cid lun0 lun1 lun2 90% read only health end of life',
  },

  /* =========================================================
   * CHAPTER 16: CARRIER/COUNTRY LOCK & iOS RAMDISK/CHECKM8
   * ========================================================= */
  {
    id: 'sw16',
    number: '16',
    trackerKey: BUILT_IN_SW_CH16_KEY,
    category: 'Master CPU & Locks',
    titleBn: 'অধ্যায় ১৬: Network/SIM/Country Lock ও iOS Ramdisk/Checkm8 ডিপ গাইড',
    titleEn: 'Foreign Carrier/SIM Unlock, R-SIM/eSIM, iPhone Hello Screen vs Passcode vs Open Menu',
    shortTitleBn: 'অধ্যায় ১৬: Carrier Lock ও iOS Ramdisk',
    subtitleBn: 'বিদেশি ফোন আনলক (US/Japan/Korea), R-SIM ধারণা ও iPhone Checkm8/Ramdisk সম্পূর্ণ বিশ্লেষণ',
    topicsSummary:
      'Carrier/Country/SIM Network Unlock (T-Mobile, AT&T, Sprint, Verizon, Docomo/AU, Korean), R-SIM/eSIM, iPhone Hello Screen vs Passcode vs Open Menu, Checkm8 ও Ramdisk।',
    equivalentPages: 9,
    equivalentPagesLabel: 'প্রায় ৯ পৃষ্ঠা সমমান',
    imageCount: 1,
    intro:
      'বাংলাদেশে প্রচুর প্রবাসী ও রিফার্বিশড ফোন আসে (USA, UK, Japan, Korea, Middle East থেকে)—যেগুলো দেখতে ভালো হলেও দেশীয় সিম লাগালে "SIM Not Supported", "Invalid SIM" বা "Network Locked" দেখায়। আবার iPhone-এ বাইপাসের আগে Hello Screen, Passcode, Open Menu ও Ramdisk-এর পার্থক্য না বুঝলে কাস্টমারকে ভুল প্রতিশ্রুতি দিয়ে আর্থিক ক্ষতির মুখে পড়তে হয়।',
    objectives: [
      'বিদেশি Android ও iPhone-এর Carrier/Country লক স্ট্যাটাস ও GSX/IMEI চেক বোঝা।',
      'Clean vs Financed/Blacklisted ফোনের পার্থক্য ও আনলক সফলতার বাস্তব সম্ভাবনা জানা।',
      'iPhone-এ Checkm8 (iPhone 6s–X) সীমাবদ্ধতা এবং Passcode Backup বনাম Hello Screen পার্থক্য।',
      'R-SIM / ICCID / eSIM কনসেপ্ট ও কোন ক্ষেত্রে সিগন্যাল কাজ করে আর কোন ক্ষেত্রে শুধু Wi-Fi চলে।',
    ],
    sections: [
      {
        id: 'sw16-carrier-unlock',
        badge: 'SECTION 16.1',
        titleBn: 'দেশি-বিদেশি Network / SIM / Country Lock আনলক (Android ও iPhone)',
        titleEn: 'Carrier Lock Diagnostics: US, Japan & Korean Models',
        body:
          'কাস্টমারের বিদেশি ফোনে "Network Locked" লেখা দেখেই কাজ নেবেন না—প্রথমে ফোনের মূল ক্যারিয়ার (Carrier) এবং স্ট্যাটাস (Clean / Unpaid Balance / Lost / Blacklisted) যাচাই করুন।',
        points: [
          'US ক্যারিয়ার (AT&T, T-Mobile, Sprint, Verizon): চুক্তির মেয়াদ শেষ ও বিল পরিশোধিত (Clean Paid-Off) হলে অফিসিয়াল IMEI/App আনলক সম্ভব। Unpaid/Financed হলে সার্ভার খরচ অনেক বেশি বা ফেরতযোগ্য নয়।',
          'Japan (Docomo, AU KDDI, SoftBank) ও Korea (SKT, KT, LGU+): অনেক জাপানি ফোনে সরকারি নিয়মে নির্দিষ্ট সময় পর ফ্রি অফিসিয়াল আনলক পাওয়া যায়; তবে কিছু মডেলে ব্যান্ড/VoLTE সীমাবদ্ধতা থাকতে পারে।',
          'Android Region / Country Lock (OPPO, Realme, OnePlus, Vivo, Samsung): ভারত বা অন্য দেশের নতুন সেট বাংলাদেশে এনে কিছুদিন চালালে "Region Locked" দেখায়—সাপোর্টেড অথোরাইজড আনলক কোড বা অফিশিয়াল সাপোর্ট দিয়ে খোলা যায়।',
          'R-SIM (iPhone): ক্যারিয়ার লকড iPhone-এ ফিজিক্যাল সিমের সাথে পাতলা চিপ লাগিয়ে সাময়িকভাবে নেটওয়ার্ক চালানো যায়; তবে iOS আপডেট বা ফ্যাক্টরি রিসেট দিলে আবার সেটআপ করতে হতে পারে। (iPhone 14/15/16 US মডেলে সিম ট্রে নেই—শুধু eSIM!)।',
        ],
      },
      {
        id: 'sw16-ios-ramdisk-checkm8',
        badge: 'SECTION 16.2',
        titleBn: 'iPhone Hello Screen vs Passcode vs Open Menu — Checkm8 ও Ramdisk সত্যিটা কী',
        titleEn: 'Deep Dive into iPhone Activation States, Checkm8 & Ramdisk Backup',
        image: sw16IphoneDfuImg,
        imageAlt: 'Dark matte smartphone lying flat on blue ESD mat connected by white USB cable in DFU off-screen state',
        imageCaption: 'চিত্র ১৬.১: DFU মোডে থাকা iPhone — Checkm8 ও Ramdisk প্রসেসে সঠিক DFU টাইমিং ও ভালো USB ক্যাবল অপরিহার্য।',
        body:
          'iPhone সার্ভিসিংয়ে "বাইপাস" শব্দটি শুনলেই সবাই এক রকম ভাবেন—কিন্তু আসলে ৪টি সম্পূর্ণ আলাদা অবস্থা আছে। এই পার্থক্য না বুঝে কাজ নিলে সিগন্যাল, কল বা ফ্যাক্টরি রিসেটের পর বড় ঝামেলা হয়!',
        points: [
          'Checkm8 হার্ডওয়্যার এক্সপ্লয়েট সীমা: কেবল A7 থেকে A11 চিপের ডিভাইসে (iPhone 5s থেকে iPhone X এবং কিছু iPad) কার্যকর। iPhone XR, XS, 11, 12, 13, 14, 15, 16 (A12+) মডেলে Checkm8 কাজ করে না।',
          'Passcode / Disabled State (সাপোর্টেড A9–A11): Ramdisk বুট করে আসল Activation Ticket ফাইল ব্যাকআপ নেওয়া গেলে রিস্টোরের পরও সিগন্যাল, কল ও ডেটা সবই সচল থাকে (তবে ফ্যাক্টরি রিসেট দিলে আবার লক হবে)।',
          'Hello Screen (রিসেট করা অবস্থায়): আগে থেকে অ্যাক্টিভেশন ফাইল থাকে না—তাই সিগন্যালসহ বাইপাসে আলাদা পেইড রেজিস্ট্রেশন লাগে, আর ফ্রি/সাধারণ বাইপাসে শুধু Wi-Fi চলে (কল/SIM চলে না)।',
          'Open Menu (FMI On কিন্তু স্ক্রিন খোলা): যদি কাস্টমারের আসল মালিকানা নিশ্চিত থাকে ও Apple Account জানা না থাকে—কখনোই সরাসরি রিসেট দেবেন না! রিসেট দিলে সেটি স্থায়ী Activation Lock-এ আটকে যাবে।',
        ],
        warning:
          'আইনি ও নৈতিক নিয়ম: চোরাই বা Lost Mode ("This iPhone has been lost — call this number") দেখানো কোনো ডিভাইস কখনোই আনলক বা বাইপাস করবেন না। এটি আইনত দণ্ডনীয় অপরাধ।',
      },
    ],
    tables: [
      {
        title: 'iPhone Activation অবস্থা ও বাস্তব সক্ষমতা ম্যাট্রিক্স',
        headers: ['ডিভাইসের অবস্থা', 'Checkm8/Ramdisk সাপোর্ট', 'রিসেট দিলে থাকে?', 'SIM/কল সাপোর্ট', 'গুরুত্বপূর্ণ নোট'],
        rows: [
          ['Passcode / Unavailable (6s–X)', 'হ্যাঁ (Backup Ticket)', 'না', 'হ্যাঁ (ব্যাকআপসহ)', 'কখনোই আগে রিস্টোর দেবেন না!'],
          ['Hello Screen (6s–X)', 'হ্যাঁ (পেইড/Wi-Fi)', 'না', 'পেইড মেথডে হ্যাঁ', 'ফ্রি মেথডে শুধু Wi-Fi'],
          ['Open Menu (FMI On)', 'মালিকানা সাপেক্ষ', 'না', 'হ্যাঁ (চালু আছে)', 'কখনোই Erase দেবেন না'],
          ['XR / 11–16 (A12+)', 'না (Checkm8 নেই)', '—', 'শুধু অফিসিয়াল', 'অফিসিয়াল প্রুফ/Invoice ছাড়া নয়'],
          ['MDM Remote Management', 'সফটওয়্যার টুল/বাইপাস', 'সাধারণত না', 'হ্যাঁ', 'OTA আপডেট/Reset-এ ফিরে আসে'],
        ],
      },
    ],
    vivaQuestions: [
      {
        question: 'Passcode লকড iPhone 8 হাতে পেলে প্রথমেই 3uTools/iTunes দিয়ে Restore না করে Ramdisk নেওয়া হয় কেন?',
        answer:
          'Restore দিলে ফোনের ভেতরের আসল Activation Ticket মুছে গিয়ে সেটি Hello Screen হয়ে যায়। আগে Ramdisk দিয়ে টিকিট ব্যাকআপ নিলে রিস্টোরের পরও সিম/কল চালু রাখা যায়।',
      },
      {
        question: 'iPhone 11 বা 13-এ Checkm8 Ramdisk কাজ করে না কেন?',
        answer:
          'Checkm8 কেবল A7–A11 (iPhone 5s থেকে X) বুটরমের হার্ডওয়্যার ত্রুটির ওপর কাজ করে। A12 এবং তার পরের চিপগুলোতে Apple সেটি স্থায়ীভাবে বন্ধ করে দিয়েছে।',
      },
    ],
    searchKeywords:
      'carrier lock sim lock country lock region lock r-sim esim t-mobile at&t sprint verizon docomo korea ramdisk checkm8 hello screen passcode open menu bypass iphone fmi',
  },

  /* =========================================================
   * CHAPTER 17: REMOTE SERVICING, SERVER AUTH & PRO TOOLS
   * ========================================================= */
  {
    id: 'sw17',
    number: '17',
    trackerKey: BUILT_IN_SW_CH17_KEY,
    category: 'Professional',
    titleBn: 'অধ্যায় ১৭: রিমোট সফটওয়্যার সার্ভিসিং, USB Redirector, Server Auth ও প্রো টুল তুলনা',
    titleEn: 'Remote USB Sharing (USB Redirector / FlexiHub), Auth Credits, E-Token & Paid Tool Selection',
    shortTitleBn: 'অধ্যায় ১৭: রিমোট সার্ভিসিং ও প্রো টুল',
    subtitleBn: 'ঘরে বসে দেশ-বিদেশের ফোন কাজ করার সেটআপ, Auth/Credit প্রতারণা এড়ানো ও টুল নির্বাচন গাইড',
    topicsSummary:
      'AnyDesk/TeamViewer + USB Redirector/FlexiHub, Server Auth/Credit/E-Token সিস্টেম, Tool Renting সতর্কতা ও UnlockTool/Pandora/Chimera/DFT Pro/Griffin/Cheetah/AMT/Octoplus তুলনা।',
    equivalentPages: 8,
    equivalentPagesLabel: 'প্রায় ৮ পৃষ্ঠা সমমান',
    imageCount: 1,
    intro:
      'আজকের সফটওয়্যার সার্ভিসিং শুধু দোকানে বসে নেই—একজন দক্ষ টেকনিশিয়ান নিজের পিসি থেকেই অন্য জেলা বা অন্য দেশের ফোন মেরামত করে আয় করেন। কিন্তু সঠিক USB শেয়ারিং টুল, Server Auth/Credit-এর হিসাব এবং কোন কাজের জন্য কোন পেইড টুল কেনা সাশ্রয়ী তা না জানলে অনেক টাকা অকারণে নষ্ট হয়ে যায়।',
    objectives: [
      'USB Redirector ও FlexiHub ব্যবহার করে নিরাপদে রিমোট ফোন ফ্ল্যাশিং ও আনলক সেটআপ শেখা।',
      'Server Auth, Credit ও E-Token কীভাবে কাজ করে এবং স্ক্যাম থেকে বাঁচার উপায় জানা।',
      'UnlockTool, Pandora, Chimera, DFT Pro, Griffin, Cheetah, AMT ও Octoplus-এর আসল শক্তি ও পার্থক্য বোঝা।',
    ],
    sections: [
      {
        id: 'sw17-remote-setup',
        badge: 'SECTION 17.1',
        titleBn: 'রিমোট সফটওয়্যার সার্ভিসিং — USB Redirector / FlexiHub প্রো ওয়ার্কফ্লো',
        titleEn: 'Setting Up Zero-Drop Remote USB Servicing Sessions',
        image: sw17RemoteDeskImg,
        imageAlt: 'Tidy mobile software servicing desk with multi-port USB hub, braided cables and two Android smartphones on blue ESD mat',
        imageCaption: 'চিত্র ১৭.১: রিমোট সার্ভিসিংয়ের জন্য স্থির ইন্টারনেট, পাওয়ার্ড USB হাব ও ভালো ডেটা ক্যাবল।',
        body:
          'AnyDesk বা TeamViewer শুধু স্ক্রিন দেখায়—ফোনের USB পোর্ট অন্য পিসিতে পাঠানোর জন্য দরকার হয় Virtual USB Sharing সফটওয়্যার।',
        points: [
          'ক্লায়েন্ট পিসিতে যা থাকবে: AnyDesk (বা RustDesk/TeamViewer) + USB Redirector Technician Edition / FlexiHub Client + স্থির ব্রডব্যান্ড ইন্টারনেট (মোবাইল হটস্পটে EDL/BROM ড্রপ হয়)।',
          'টেকনিশিয়ান পিসিতে যা থাকবে: USB Redirector Technician (নিজের পাবলিক IP/ডোমেইন বা FlexiHub/VirtualHere অ্যাকাউন্ট) + সব মূল USB ড্রাইভার ও পেইড টুল।',
          'নিরাপত্তা নিয়ম: রিমোট সেশনের পর ক্লায়েন্ট পিসির USB Sharing অবশ্যই বন্ধ করুন এবং শুধু কাজের প্রয়োজন ছাড়া অন্য কোনো ব্যক্তিগত ফাইল খুলবেন না।',
          'গোল্ডেন টিপ: বড় 4GB–6GB ROM রিমোট USB দিয়ে ফ্ল্যাশ না করে ক্লায়েন্ট পিসিতেই আগে ডাউনলোড করে স্থানীয়ভাবে ফ্ল্যাশ করুন—এতে সময় ও ব্রিক ঝুঁকি ৯০% কমে।',
        ],
      },
      {
        id: 'sw17-server-auth-credits',
        badge: 'SECTION 17.2',
        titleBn: 'Server Auth, Credits, E-Token ও প্রতারণা এড়ানোর নিয়ম',
        titleEn: 'Understanding Official Server Auth, Tool Credits & Scam Prevention',
        body:
          'নতুন Xiaomi, Oppo, Realme, OnePlus ও Samsung ফোনে হাই-সিকিউরিটি এনক্রিপশনের কারণে অনেক কাজ অফলাইন টুলে হয় না—তখন সার্ভার ক্রেডিট বা E-Token Auth লাগে।',
        points: [
          'Credits (Pay-Per-Job): যেমন SamFW, Chimera, AMT বা Griffin-এ প্রতি কাজের জন্য ১–৫ ক্রেডিট কাটে। সবসময় আগে মডেল ও Android ভার্সন সাপোর্টেড কি না অফিসিয়াল পেজে মিলিয়ে ক্রেডিট কিনুন।',
          'E-Token / OnePlus-Realme Auth: ফ্যাক্টরি অথোরাইজেশন সেশন যা সাধারণত একবার লগইন করে একটি নির্দিষ্ট ফ্ল্যাশের জন্য ব্যবহৃত হয়।',
          'স্ক্যাম সতর্কতা: Telegram/Facebook-এ অবিশ্বাস্য সস্তা "ক্র্যাক টুল" বা অচেনা লোকের কাছ থেকে "২ দিনের রেন্ট অ্যাকাউন্ট" নেবেন না—ক্র্যাক ফাইলে প্রায়ই Ransomware বা ব্যাংকিং ডেটা চুরির Trojan থাকে!',
          'সর্বদা রিফান্ড নীতি আগে জেনে নিন: কাজ ফেল হলে ক্রেডিট ফেরত আসবে কি না এবং সার্ভিস টাইম কতক্ষণ তা লিখিত নিশ্চিত করে কাজ নিন।',
        ],
      },
    ],
    tables: [
      {
        title: 'জনপ্রিয় প্রফেশনাল সফটওয়্যার টুল তুলনা (কোন কাজের জন্য কোনটি সেরা)',
        headers: ['টুলের নাম', 'মূল শক্তি / সেরা কাজ', 'লাইসেন্স ধরন', 'বাংলাদেশের দোকানে দরকার?'],
        rows: [
          ['UnlockTool', 'সবচেয়ে অল-রাউন্ডার: FRP, Mi, Oppo, Vivo, MTK, QCOM, iOS', '৩/৬/১২ মাস অ্যাক্টিভেশন', 'অবশ্যই (১ম পছন্দ)'],
          ['Pandora Box/Digital', 'MediaTek ও Unisoc/SPD-এ সবচেয়ে শক্তিশালী ও IMEI/NV ফিক্স', 'বক্স বা ডিজিটাল ১২ মাস', 'অত্যন্ত জরুরি'],
          ['Chimera Tool', 'Samsung Exynos/KG/Cert ও Motorola/Huawei/Pixel', 'বার্ষিক লাইসেন্স', 'মিড/প্রো দোকানের জন্য'],
          ['UMT (Pro / QcFire)', 'Qualcomm EDL ও বাজেট MTK/FRP কাজের স্থির টুল', 'ডঙ্গল + বার্ষিক রিনিউ', 'খুবই ভালো ব্যাকআপ'],
          ['DFT Pro', 'Xiaomi/Redmi/MTK/Qualcomm ও HyperOS/NV ফিক্স', 'বার্ষিক অ্যাক্টিভেশন', 'জনপ্রিয় ২য় টুল'],
          ['Griffin Unlocker', 'সার্ভার FRP/Auth, iOS Ramdisk ও আধুনিক ক্রেডিট কাজ', 'অ্যাক্টিভেশন + ক্রেডিট', 'প্রয়োজন অনুযায়ী'],
          ['Cheetah Tool', 'Samsung, Xiaomi ও SPD/MTK দ্রুত রিপেয়ার', 'বার্ষিক অ্যাক্টিভেশন', 'ভালো বিকল্প'],
          ['AMT (Android Multi)', 'নতুন Tecno/Infinix/Realme/Vivo পে-পার-জব আনলক', 'ক্রেডিট ভিত্তিক', 'ক্রেডিট কাজে দারুণ'],
          ['Octoplus / Z3X', 'ক্লাসিক Samsung, LG ও JTAG/eMMC রিপেয়ার', 'বক্স/ডিজিটাল', 'Samsung স্পেশালিস্ট'],
        ],
      },
    ],
    vivaQuestions: [
      {
        question: 'রিমোট কাজ করার সময় ইন্টারনেটে বড় ফাইল ফ্ল্যাশ করলে কী ঝুঁকি থাকে?',
        answer:
          'কানেকশন সামান্য ড্রপ করলেই ফ্ল্যাশ মাঝপথে কেটে ফোন ডেড বুট (Hard Brick) হতে পারে। তাই বড় ফার্মওয়্যার ফ্ল্যাশের ক্ষেত্রে ফাইলটি ক্লায়েন্ট পিসিতেই চালানো নিরাপদ।',
      },
      {
        question: 'ফ্রি ক্র্যাক (Crack) সফটওয়্যার ব্যবহার না করার মূল কারণ কী?',
        answer:
          'ক্র্যাক টুলগুলোতে প্রায়ই ভাইরাস/ট্রোজান/র‍্যানসমওয়্যার থাকে যা আপনার পিসির পাসওয়ার্ড, কাস্টমারের ছবি ও পেইড লাইসেন্স চুরি করে ফেলে, এবং ফোন ব্রিক হওয়ার ঝুঁকি থাকে।',
      },
    ],
    searchKeywords:
      'remote রিমোট usb redirector flexihub virtualhere anydesk rustdesk server auth credit e-token unlocktool pandora chimera dft pro griffin cheetah amt octoplus crack',
  },

  /* =========================================================
   * CHAPTER 18: FBE DATA RECOVERY, MALWARE/DEBLOAT & LOGCAT
   * ========================================================= */
  {
    id: 'sw18',
    number: '18',
    trackerKey: BUILT_IN_SW_CH18_KEY,
    category: 'Intermediate',
    titleBn: 'অধ্যায় ১৮: ডেটা রিকভারি (FBE বাস্তবতা), অ্যাডওয়্যার/ম্যালওয়্যার রিমুভ, ADB Debloat ও Logcat',
    titleEn: 'File-Based Encryption (FBE) Reality, Adware Removal, ADB AppControl & Logcat Debugging',
    shortTitleBn: 'অধ্যায় ১৮: FBE, Debloat ও Logcat',
    subtitleBn: 'ফ্যাক্টরি রিসেটের পর ছবি ফেরত আসে কি না, পপ-আপ অ্যাড ক্লিন ও ক্র্যাশ লগ পড়া',
    topicsSummary:
      'FBE (File-Based Encryption) বাস্তবতা, Factory Reset ডেটা রিকভারি মিথ, রুট ছাড়া Pop-up Adware/Malware রিমুভ, ADB AppControl Debloat ও Logcat ক্র্যাশ ডায়াগনসিস।',
    equivalentPages: 8,
    equivalentPagesLabel: 'প্রায় ৮ পৃষ্ঠা সমমান',
    imageCount: 0,
    intro:
      'প্রতিদিনই দোকানে কাস্টমার আসেন—"ভাই আমার ফোন রিসেট হয়ে গেছে, সব ছবি ফেরত এনে দেন" অথবা "স্ক্রিন জ্বালালেই অশ্লীল অ্যাড আসে"। একজন সৎ ও দক্ষ টেকনিশিয়ানের জানা উচিত আধুনিক Android-এ কী আসলেই সম্ভব আর কী সম্পূর্ণ অসম্ভব, এবং রুট ছাড়াই কীভাবে নিরাপদে ভাইরাস/অ্যাডওয়্যার ও ব্লোটওয়্যার পরিষ্কার করা যায়।',
    objectives: [
      'File-Based Encryption (FBE) কী এবং কেন আধুনিক ফোনে ফ্যাক্টরি রিসেটের পর ডেটা রিকভারি অসম্ভব তা স্পষ্টভাবে বোঝা।',
      'ফ্যাক্টরি রিসেট না দিয়েই লুকানো Pop-up Adware / Malware অ্যাপ শনাক্ত করে মুছে ফেলা।',
      'ADB Debloat (ADB AppControl / pm uninstall) দিয়ে স্লো ফোনকে রুট ছাড়াই দ্রুত করা।',
      'Logcat ব্যবহার করে যেকোনো অ্যাপ ক্র্যাশ বা বুট-লুপের আসল এরর লাইন খুঁজে বের করা।',
    ],
    sections: [
      {
        id: 'sw18-fbe-reality',
        badge: 'SECTION 18.1',
        titleBn: 'আধুনিক Android-এ ডেটা রিকভারি — FBE Encryption-এর আসল সত্য',
        titleEn: 'The Truth About Factory Reset Data Recovery (FBE & Hardware Keys)',
        body:
          'Android 7 থেকে FDE এবং Android 10–16 থেকে বাধ্যতামূলক File-Based Encryption (FBE) চালু রয়েছে। এতে প্রতিটি ফাইল একটি হার্ডওয়্যার-সুরক্ষিত কী (TEE/Keymaster) দিয়ে এনক্রিপ্ট থাকে।',
        points: [
          'ফ্যাক্টরি রিসেট দিলে কী হয়: সিস্টেম মূল ডিক্রিপশন কীটি স্থায়ীভাবে মুছে ফেলে এবং TRIM/Discard কমান্ড চালায়। ফলে পৃথিবীর কোনো সফটওয়্যার বা বক্স দিয়েই সেই মুছে ফেলা ছবি/ভিডিও ফেরত আনা সম্ভব নয়!',
          'কখন ডেটা রিকভারি আসলেই সম্ভব: (১) Google Photos / Google Drive / Xiaomi Cloud ব্যাকআপ চালু থাকলে, (২) বাহ্যিক MicroSD কার্ডে থাকলে, (৩) ফোন বুটলুপ/ভাঙা স্ক্রিন কিন্তু রিসেট হয়নি—তখন স্ক্রিন/বোর্ড সারিয়ে বা ADB/OTG দিয়ে।',
          'প্রতারণা এড়ান: কোনো কাস্টমারকে মিথ্যা আশ্বাস দিয়ে রিসেট হওয়া ফোনের রিকভারির নামে টাকা নেবেন না—এতেই আপনার দোকানের সুনাম ও বিশ্বাস সবচেয়ে বেশি বাড়ে।',
        ],
      },
      {
        id: 'sw18-adware-debloat',
        badge: 'SECTION 18.2',
        titleBn: 'ফ্যাক্টরি রিসেট ছাড়াই Pop-up Adware/Malware রিমুভ ও ADB Debloat',
        titleEn: 'Safe Non-Root Malware Removal & ADB Debloat Workflow',
        body:
          'অনেক কাস্টমারের ফোনে নামহীন/আইকনহীন অ্যাপ ঢুকে সারাক্ষণ ফুল-স্ক্রিন অ্যাড দেখায়। সেগুলো Settings থেকে সহজে আনইনস্টল হয় না কারণ তারা Device Admin বা Overlay পারমিশন নিয়ে নেয়।',
        points: [
          'ধাপ ১ (Safe Mode): ফোনটি Safe Mode-এ চালু করুন (পাওয়ার মেনুতে Power Off চেপে ধরে রাখুন)—এতে সব থার্ড-পার্টি ভাইরাস অ্যাপ থেমে যাবে।',
          'ধাপ ২ (Device Admin সরান): Settings → Security → Device Admin Apps থেকে অচেনা অ্যাপগুলোর টিক তুলে দিন → তারপর Apps লিস্টে সবার নিচে/সাদা ফাঁকা আইকনওয়ালা অ্যাপ আনইনস্টল করুন।',
          'ধাপ ৩ (ADB দিয়ে লুকানো ভাইরাস/ব্লোটওয়্যার ডিলিট): USB Debugging চালু করে পিসিতে নিচের ADB কমান্ড বা ADB AppControl সফটওয়্যার দিয়ে অপ্রয়োজনীয় অ্যাপগুলো নিরাপদে মুছে ফেলুন।',
          'সতর্কতা: কখনোই com.android.systemui, com.google.android.gms, phone/telephony বা launcher-এর মতো কোর সিস্টেম প্যাকেজ আনইনস্টল করবেন না—এতে ফোন বুটলুপে পড়বে।',
        ],
        commands: [
          {
            label: 'ফোনের সব থার্ড-পার্টি অ্যাপ তালিকা',
            command: 'adb shell pm list packages -3',
            note: 'এখান থেকে অচেনা বা সন্দেহজনক প্যাকেজ নামটি শনাক্ত করুন।',
          },
          {
            label: 'রুট ছাড়াই নির্দিষ্ট অ্যাপ/ব্লোটওয়্যার রিমুভ',
            command: 'adb shell pm uninstall -k --user 0 <package.name>',
            note: 'বড় <package.name> জায়গায় আসল প্যাকেজ নাম বসান; রিসেটে চাইলে ফিরে আসে।',
          },
          {
            label: 'ভুল করে সরানো সিস্টেম অ্যাপ ফেরত আনুন',
            command: 'adb shell cmd package install-existing <package.name>',
            note: 'ফ্যাক্টরি রিসেট ছাড়াই অ্যাপটি আবার চালু হয়ে যাবে।',
          },
          {
            label: 'শুধু এরর/ক্র্যাশ লগ দেখুন (Logcat)',
            command: 'adb logcat *:E',
            note: 'অ্যাপ ক্র্যাশ বা বুট-লুপের ঠিক কারণ খুঁজে পেতে এটি সেরা প্রো টুল।',
          },
        ],
      },
    ],
    tables: [
      {
        title: 'ডেটা রিকভারি বাস্তবতা গাইড (কাস্টমারকে যা সত্যি বলতে হবে)',
        headers: ['পরিস্থিতি', 'রিকভারি সম্ভব?', 'সঠিক সমাধান পথ'],
        rows: [
          ['Factory Reset হয়ে গেছে (Android 10–16)', 'না (FBE Encryption)', 'শুধু Cloud/Google Photos/SD কার্ড চেক করুন'],
          ['স্ক্রিন ভাঙা / টাচ কাজ করে না', 'হ্যাঁ (১০০%)', 'টেম্পোরারি ডিসপ্লে বা OTG মাউস/HDMI দিয়ে ব্যাকআপ'],
          ['মাদারবোর্ড ডেড (eMMC ভালো)', 'সাপোর্টেড মডেলে সম্ভব', 'বোর্ড রিপেয়ার / CPU+UFS বোর্ড সোয়াপ'],
          ['ডিলিট ছবি (সম্প্রতি, রিসেট হয়নি)', 'আংশিক সম্ভব', 'গ্যালারির Trash / Recently Deleted / Cloud'],
          ['পপ-আপ ভাইরাস / অ্যাডওয়্যার', 'হ্যাঁ (রিসেট ছাড়াই)', 'Safe Mode + Device Admin + ADB Uninstall'],
        ],
      },
    ],
    vivaQuestions: [
      {
        question: 'Android 14 ফোনে ফ্যাক্টরি রিসেট দেওয়ার পর ছবি উদ্ধার করা যায় না কেন?',
        answer:
          'File-Based Encryption (FBE) ব্যবস্থায় রিসেটের সাথে সাথে হার্ডওয়্যার-ভিত্তিক এনক্রিপশন কী মুছে ফেলা হয়, ফলে স্টোরেজে থাকা অবশিষ্ট ডেটা পড়া সম্পূর্ণ অসম্ভব।',
      },
      {
        question: 'রুট ছাড়া ADB দিয়ে সিস্টেম অ্যাপ ডিলিট করলে ভুল হলে কী ফ্যাক্টরি রিসেট দিতে হবে?',
        answer:
          'না! "adb shell cmd package install-existing <package.name>" কমান্ড দিলেই সেটি আগের মতো ফিরে আসে।',
      },
    ],
    searchKeywords:
      'data recovery ডেটা রিকভারি fbe encryption factory reset photo recovery malware adware virus পপ আপ অ্যাড safe mode debloat adb appcontrol logcat pm uninstall',
  },

  /* =========================================================
   * CHAPTER 19: SOFTWARE WORKSHOP SOP, LEGAL/BTRC & PRICING
   * ========================================================= */
  {
    id: 'sw19',
    number: '19',
    trackerKey: BUILT_IN_SW_CH19_KEY,
    category: 'Professional',
    titleBn: 'অধ্যায় ১৯: সফটওয়্যার ওয়ার্কশপ SOP, আইনি নিরাপত্তা (BTRC/মালিকানা) ও সার্ভিস প্রাইসিং',
    titleEn: 'Software Intake SOP, Ownership Verification, Legal Compliance, 15-Point QC & BD Pricing',
    shortTitleBn: 'অধ্যায় ১৯: SOP, আইনি সুরক্ষা ও প্রাইসিং',
    subtitleBn: 'চোরাই ফোন থেকে বাঁচার নিয়ম, লিখিত ডেড-রিস্ক সম্মতি, ফাইনাল QC ও বাংলাদেশের বাস্তব রেট চার্ট',
    topicsSummary:
      'কাস্টমারের NID/ক্যাশ মেমো যাচাই, চোরাই ফোন ও আইনি নিরাপত্তা (BTRC নিয়ম), Data-Loss/Dead-Risk পলিসি, ১৫-পয়েন্ট ফাইনাল সফটওয়্যার QC চেকলিস্ট ও বাংলাদেশি সার্ভিস প্রাইসিং।',
    equivalentPages: 8,
    equivalentPagesLabel: 'প্রায় ৮ পৃষ্ঠা সমমান',
    imageCount: 1,
    intro:
      'সফটওয়্যার আনলক ও IMEI কাজের ঝুঁকি অনেক সময় হার্ডওয়্যারের চেয়েও বেশি—একটি ভুল চোরাই ফোনের কাজ নিলে বড় আইনি বিপদ হতে পারে, আর আগেই লিখিত অনুমতি না নিলে "আমার জরুরি ছবি মুছে গেছে" বলে কাস্টমার ঝামেলা করতে পারেন। এই অধ্যায়ে একটি নিরাপদ, সৎ ও লাভজনক সফটওয়্যার সার্ভিস সেন্টার চালানোর সম্পূর্ণ নিয়ম দেওয়া হলো।',
    objectives: [
      'ফোন লক বা IMEI কাজের আগে বৈধ মালিকানা যাচাই (NID ও ক্যাশ মেমো) ও রেজিস্টার রক্ষার নিয়ম।',
      'লিখিত Data-Loss ও Software Dead-Risk সম্মতি নেওয়ার সঠিক প্রক্রিয়া।',
      'ডেলিভারির আগে ১৫-পয়েন্ট সফটওয়্যার ফাইনাল QC চেকলিস্ট অনুসরণ করা।',
      'বাংলাদেশের বাস্তব বাজার অনুযায়ী ন্যায্য ও লাভজনক সফটওয়্যার সার্ভিস প্রাইসিং বোঝা।',
    ],
    sections: [
      {
        id: 'sw19-legal-sop',
        badge: 'SOP 19.1',
        titleBn: 'আইনি নিরাপত্তা, মালিকানা যাচাই ও ডেড-রিস্ক সম্মতি (অত্যন্ত জরুরি)',
        titleEn: 'Ownership Verification, Anti-Stolen Policy & Written Dead-Risk Consent',
        image: sw19SopDeskImg,
        imageAlt: 'Clean smartphone repair customer intake and final check desk with phone showing emerald green test screen in anti-static tray',
        imageCaption: 'চিত্র ১৯.১: ফোন গ্রহণ ও ডেলিভারির আগে পরিষ্কার QC ডেস্ক, লগবুক এবং লিখিত ইনস্পেকশন প্রক্রিয়া।',
        body:
          'সফটওয়্যার টেকনিশিয়ানের প্রথম ও সবচেয়ে বড় সুরক্ষা হলো বৈধ কাগজপত্র যাচাই। কোনো অজানা বা সন্দেহজনক ফোন কখনোই তাড়াহুড়োয় আনলক করবেন না।',
        points: [
          'মালিকানা যাচাই: Screen Lock, FRP, Mi Account, iCloud বা Baseband/IMEI কাজের আগে কাস্টমারের আসল বক্স/ক্যাশ মেমো এবং NID ফটোকপি বা ছবি নিয়ে রেজিস্টারে ফোন নাম্বার ও IMEI লিখে রাখুন।',
          'Lost Mode / চোরাই ফোন: ফোনে "Lost", "Stolen" বা অন্য কারও মোবাইল নাম্বার দেখালে সাথে সাথে কাজ ফিরিয়ে দিন।',
          'IMEI আইনগত নিয়ম: কেবলমাত্র মাদারবোর্ডের/বক্সের অরিজিনাল IMEI নষ্ট (Null/0000/Invalid) হলে সেটি পুনরুদ্ধার (Restore Original IMEI) করুন। কখনোই অবৈধভাবে অন্যের IMEI পরিবর্তন বা ক্লোন করবেন না।',
          'লিখিত Data-Loss ও Dead-Risk সম্মতি: আনলক, ফ্ল্যাশ বা eMMC কাজে "ডেটা মুছে যেতে পারে" এবং "আগে থেকে দুর্বল eMMC থাকলে ফোন ডেড হতে পারে"—কাজ শুরুর আগেই পরিষ্কার জানিয়ে লিখিত সই নিন।',
        ],
        warning:
          'যেকোনো আনলক/IMEI সার্ভিসের ক্ষেত্রে দোকান মালিক ও টেকনিশিয়ান উভয়ের সুরক্ষার জন্য কমপক্ষে ৬–১২ মাস কাস্টমার ইনটেক রেজিস্টার (IMEI + NID + তারিখ) সংরক্ষণ করুন।',
      },
    ],
    qcChecklist: [
      '০১. ফোন কোনো এরর ছাড়াই স্বাভাবিকভাবে বুট ও রিস্টার্ট হচ্ছে',
      '০২. *#06# ডায়ালে আসল IMEI 1 ও IMEI 2 সঠিক দেখাচ্ছে',
      '০৩. Settings → About Phone-এ Baseband Version স্বাভাবিক আছে',
      '০৪. উভয় সিমে নেটওয়ার্ক, ভয়েস কল (শোনা/বলা) ও 4G/5G ডেটা চলছে',
      '০৫. Wi-Fi চালু হচ্ছে, কানেক্ট হচ্ছে ও MAC Address ঠিক আছে',
      '০৬. Bluetooth চালু ও পেয়ারিং ঠিক আছে',
      '০৭. প্রাইমারি/রিয়ার ও ফ্রন্ট ক্যামেরা এবং ফ্ল্যাশলাইট কাজ করছে',
      '০৮. স্পিকার, ইয়ারপিস, মাইক্রোফোন ও ভাইব্রেশন ঠিক আছে',
      '০৯. Proximity, Auto-Rotate (Gyro) ও Light সেন্সর কাজ করছে',
      '১০. চার্জিং ও ফাস্ট চার্জিং শতাংশ স্বাভাবিকভাবে বাড়ছে',
      '১১. ফিঙ্গারপ্রিন্ট / ফেস লক সেটআপ ও আনলক ঠিক আছে',
      '১২. নতুন কোনো অপ্রয়োজনীয় Google/Mi/Apple Account লগইন অবস্থায় নেই',
      '১৩. Google Play Store / YouTube চালু আছে ও ইন্টারনেট কাজ করছে',
      '১৪. ব্যাটারি ড্রেন বা অতিরিক্ত গরম হওয়ার লক্ষণ নেই',
      '১৫. সিম ট্রে, মেমোরি কার্ড, ব্যাক-কভার ও গ্রাহকের সব জিনিস বুঝিয়ে দেওয়া হয়েছে',
    ],
    tables: [
      {
        title: 'বাংলাদেশের বাস্তব সফটওয়্যার সার্ভিস প্রাইসিং গাইড (সাধারণ রেফারেন্স)',
        headers: ['সার্ভিস ধরন', 'সাধারণ রেঞ্জ (৳)', 'গুরুত্বপূর্ণ মন্তব্য'],
        rows: [
          ['সাধারণ Flashing / Hang on Logo', '৩০০ – ৮০০ ৳', 'মডেল ও ROM সাইজ অনুযায়ী'],
          ['Screen Lock / Pattern Reset', '৩০০ – ৬০০ ৳', 'FRP আলাদা থাকলে চার্জ যোগ হবে'],
          ['Google FRP Unlock (Android 8–15)', '৩০০ – ১,২০০ ৳', 'সিকিউরিটি প্যাচ ও সার্ভার কস্ট অনুযায়ী'],
          ['Xiaomi Mi Account / NV Corrupt Fix', '৬০০ – ২,৫০০ ৳', 'Auth/Server লাগলে দাম বাড়বে'],
          ['Samsung KG / MDM / Official FRP', '১,০০০ – ৪,০০০ ৳+', 'Binary ও সার্ভার রেট অনুযায়ী'],
          ['Baseband / Original IMEI Restore', '৮০০ – ২,৫০০ ৳', 'CPU ধরন (MTK/QCOM/Exynos) অনুযায়ী'],
          ['iPhone iTunes Restore / Error Fix', '৫০০ – ১,২০০ ৳', 'হার্ডওয়্যার না হলে'],
          ['iPhone Passcode Backup / Bypass (6s–X)', '১,২০০ – ৩,৫০০ ৳', 'সাপোর্টেড মডেল ও রেজিস্ট্রেশন ফি'],
          ['ISP / EasyJTAG Dead Boot Recovery', '১,৫০০ – ৪,০০০ ৳', 'বোর্ড খোলা ও ঝুঁকি বিবেচনায়'],
          ['eMMC / UFS IC Replace + Programming', '২,৫০০ – ৬,০০০ ৳+', 'চিপের দাম আলাদাভাবে যোগ করুন'],
        ],
      },
    ],
    vivaQuestions: [
      {
        question: 'আনলক বা IMEI কাজের আগে বক্স/ক্যাশ মেমো ও NID চাওয়া কেন বাধ্যতামূলক?',
        answer:
          'চোরাই বা হারানো ফোনে কাজ করলে আইনগত ঝামেলা ও জরিমানার ঝুঁকি থাকে। বৈধ মালিকানা যাচাই ও রেজিস্টার রাখলে টেকনিশিয়ান ও দোকান সম্পূর্ণ সুরক্ষিত থাকে।',
      },
      {
        question: 'সফটওয়্যার কাজের পরেও ডেলিভারির আগে ১৫-পয়েন্ট QC করার মূল সুবিধা কী?',
        answer:
          'Wi-Fi, Baseband, ক্যামেরা, সেন্সর বা চার্জিংয়ের কোনো লুকানো সমস্যা আগেই ধরা পড়ে—ফলে কাস্টমারের রিটার্ন, ঝামেলা ও অপ্রয়োজনীয় দোষারোপ প্রায় শূন্যে নেমে আসে।',
      },
    ],
    searchKeywords:
      'sop legal btrc nid cash memo ownership stolen dead risk data loss qc checklist pricing প্রাইসিং রেট চার্ট সার্ভির্স চার্জ bangladesh software shop',
  },

  /* =========================================================
   * CHAPTER 20: SAMSUNG CSC, SAFE FIRMWARE, HYPEROS & ANDROID 14–16 FRP
   * ========================================================= */
  {
    id: 'sw20',
    number: '20',
    trackerKey: BUILT_IN_SW_CH20_KEY,
    category: 'Master CPU & Locks',
    titleBn: 'অধ্যায় ২০: Samsung CSC, নিরাপদ Firmware সোর্সিং, HyperOS ও Android 14–16 FRP আপডেট',
    titleEn: 'Samsung CSC Change (Call Recording), Verified Firmware Sources, Xiaomi HyperOS & Modern FRP',
    shortTitleBn: 'অধ্যায় ২০: CSC, HyperOS ও নতুন FRP',
    subtitleBn: 'Samsung কল রেকর্ডিং CSC, ভাইরাস-মুক্ত ROM ডাউনলোড, HyperOS BL ও Android 14/15/16 FRP পরিবর্তন',
    topicsSummary:
      'Samsung CSC পরিবর্তন (Call Recording/OTA), আসল ভাইরাস-মুক্ত Stock Firmware সোর্সিং ও MD5 চেক, Xiaomi HyperOS Bootloader আনলক ও Android 14/15/16 FRP সিকিউরিটি আপডেট।',
    equivalentPages: 9,
    equivalentPagesLabel: 'প্রায় ৯ পৃষ্ঠা সমমান',
    imageCount: 0,
    intro:
      'প্রতি বছরই Samsung, Xiaomi ও Google নতুন সিকিউরিটি পরিবর্তন আনে। ২০২৪–২০২৬ সময়ে যে ৪টি আধুনিক আপডেট না জানলে নিজেকে আপ-টু-ডেট রাখা যায় না, তা হলো—Samsung CSC পরিবর্তন করে বৈধ কল রেকর্ডিং ও দ্রুত আপডেট চালু করা, ফেক/ম্যালওয়্যারযুক্ত ROM এড়িয়ে আসল ফার্মওয়্যার খোঁজা, Xiaomi HyperOS বুটলোডার নিয়ম এবং Android 14/15/16-এর নতুন FRP সিকিউরিটি।',
    objectives: [
      'Samsung ফোনের CSC কোড (যেমন BKD, INS, SEK, THL, XID) পরিবর্তন করে ফিচার ও আপডেট নিয়ন্ত্রণ শেখা।',
      'ফেক/ভাইরাসযুক্ত ওয়েবসাইট এড়িয়ে আসল অফিশিয়াল Stock Firmware ডাউনলোড ও MD5/Checksum যাচাই করা।',
      'Xiaomi HyperOS ও নতুন Bootloader Unlock নিয়মাবলি ও কমন এরর বোঝা।',
      'Android 14/15/16-এর নতুন FRP পরিবর্তন (TalkBack/Alliance বন্ধ, Server/EDL/BROM/ADB ভিত্তিক সমাধান) জানা।',
    ],
    sections: [
      {
        id: 'sw20-samsung-csc',
        badge: 'SECTION 20.1',
        titleBn: 'Samsung CSC পরিবর্তন — কল রেকর্ডিং, VoLTE ও দ্রুত OTA আপডেট',
        titleEn: 'Samsung Multi-CSC Switching Without Losing Knox',
        body:
          'Samsung ফোনের দেশের বৈশিষ্ট্য (Call Recording, Samsung Pay, Caller ID, 5G ব্যান্ড ও OTA আপডেট সময়) নির্ভর করে তার ৩-অক্ষরের CSC (Consumer Software Customization) কোডের ওপর।',
        points: [
          'জনপ্রিয় CSC কোড: BKD (Bangladesh), INS (India — বিল্ট-ইন অটো কল রেকর্ডিং!), THL / XXV (Thailand/Vietnam — দ্রুত আপডেট ও কল রেকর্ডিং), SEK (Ukraine — কল রেকর্ডিং)।',
          'নিরাপদ পরিবর্তন (Knox ট্রিপ হয় না): *#0*# টেস্ট মেনু বা ADB Enable করে SamFW Tool / Chimera দিয়ে একই Multi-CSC (OXM/OLM) গ্রুপের ভেতর CSC বদলানো যায়—কোনো ডেটাও হারায় না!',
          'সতর্কতা: কেবল তখনই কাজ করবে যখন ফোনের ফার্মওয়্যারে Multi-CSC সাপোর্ট থাকে এবং ক্যারিয়ার-লকড (US/Canada) মডেল না হয়।',
          'কাজ শেষে *#1234# ডায়াল করে নিশ্চিত হোন CSC পরিবর্তন হয়েছে এবং ডায়ালার → Settings-এ Record Calls অপশন এসেছে কি না।',
        ],
      },
      {
        id: 'sw20-safe-firmware',
        badge: 'SECTION 20.2',
        titleBn: 'ভাইরাস-মুক্ত আসল Stock Firmware সোর্সিং ও MD5 / Hash চেক',
        titleEn: 'Safe Official Firmware Downloads & Corrupt ZIP Prevention',
        body:
          'অর্ধেক সফটওয়্যার ব্রিক ও পিসি ভাইরাস আক্রান্ত হয় ভুল বা করাপ্টেড ফার্মওয়্যার ফাইল ডাউনলোড করার কারণে। কখনোই শুধু Google-এ সার্চ করে প্রথম অচেনা লিংক থেকে ROM নামাবেন না!',
        points: [
          'Samsung: Frija, Bifrost বা SamFW / SamMobile (সঠিক মডেল নম্বর ও সমান/উঁচু Binary মিলিয়ে)।',
          'Xiaomi / Redmi / POCO: অফিশিয়াল Fastboot ROM (.tgz) ব্যবহার করুন—Recovery ROM (.zip) দিয়ে EDL/Mi Flash ফ্ল্যাশ হয় না।',
          'Motorola / Google Pixel / Nothing: Rescue and Smart Assistant (RSA), Google Official Flash Tool (flash.android.com)।',
          'ZIP / TAR Extract নিয়ম: সবসময় 7-Zip দিয়ে এক্সট্রাক্ট করুন এবং ডেস্কটপের খুব ছোট পাথে রাখুন (যেমন C:\\ROM\\)—বাংলা অক্ষর বা স্পেসওয়ালা ফোল্ডার নামে SP Flash / Mi Flash এরর দেয়!',
          'MD5 Checksum মিলিয়ে নিন: ডাউনলোড অসম্পূর্ণ থাকলে Odin বা QFIL মাঝপথে আটকে ফোন সফট-ব্রিক হয়।',
        ],
      },
      {
        id: 'sw20-hyperos-frp',
        badge: 'SECTION 20.3',
        titleBn: 'Xiaomi HyperOS Bootloader ও Android 14 / 15 / 16 FRP আপডেট বাস্তবতা',
        titleEn: 'HyperOS Unlock Restrictions & Modern Android FRP Evolution',
        body:
          'MIUI-এর যুগ শেষ হয়ে Xiaomi-তে HyperOS এসেছে, আর Google প্রতি ৬ মাসে Android 14/15/16-এ পুরোনো সব ফ্রি FRP বাইপাস ট্রিক (TalkBack, YouTube, Alliance Shield, Browser APK) বন্ধ করে দিচ্ছে।',
        points: [
          'HyperOS Bootloader Unlock সীমা: এখন Xiaomi Community অ্যাপে অ্যাকাউন্টের বয়স, দৈনিক কোটা ও অনুমোদন লাগে এবং একটি অ্যাকাউন্ট থেকে বছরে সীমিত সংখ্যক ডিভাইস আনলক করা যায়। তাই অযথা প্রতিশ্রুতি দেবেন না।',
          'Android 14/15/16 FRP বাস্তবতা: বেশিরভাগ ফোনেই "Install Unknown Apps" ও পুরোনো Settings বাইপাস ব্লক থাকে। তাই পেশাদার টেকনিশিয়ানের মূল ভরসা হলো: (১) Samsung *#0*# / Download Mode বা Paid Server FRP, (২) MediaTek BROM/Preloader মেথড (UnlockTool/Pandora/AMT), (৩) Qualcomm EDL 9008 / Testpoint, (৪) Unisoc Diag/FDL।',
          'Android 15/16 নতুন সতর্কতা: ফ্যাক্টরি রিসেটের আগে সবসময় কাস্টমারকে নিজের Google/Samsung/Mi পাসওয়ার্ড মনে আছে কি না নিশ্চিত করতে বলুন—এতে অকারণ FRP ঝামেলাই তৈরি হয় না।',
        ],
      },
    ],
    tables: [
      {
        title: 'দ্রুত রেফারেন্স: জনপ্রিয় ও নিরাপদ Firmware ডাউনলোড সোর্স চার্ট',
        headers: ['ব্র্যান্ড', 'নিরাপদ সোর্স / টুল', 'ফরম্যাট', 'বিশেষ চেক'],
        rows: [
          ['Samsung', 'Frija / SamFW / SamMobile', '.zip (AP/BL/CP/CSC)', 'মডেল + Binary (U1/U2/U3) মিলান'],
          ['Xiaomi / Redmi / POCO', 'Official Fastboot TGZ / MiFirm', '.tgz (Fastboot)', 'Region (Global/IN/CN) ও ARB চেক'],
          ['Google Pixel', 'flash.android.com / Developers', '.zip (Factory)', 'Bootloader স্ট্যাটাস'],
          ['Motorola', 'Lenovo RSA (Software Fix)', 'XML Firmware', 'অটোমেটিক সঠিক বিল্ড নেয়'],
          ['OPPO / Realme / OnePlus', 'অফিশিয়াল Support / Authorized', '.ofp / .ozip', 'Region ও Auth চেক'],
          ['Vivo / iQOO', 'Authorized / Split ROM', 'Scatter / QFIL XML', 'সঠিক PCB/PD ভার্সন'],
          ['Tecno / Infinix / Itel', 'Trusted Transsion Stock Repo', 'Scatter / PAC', 'Build Number হুবহু মিলান'],
          ['Apple iPhone / iPad', 'ipsw.me / 3uTools / Apple Devices', '.ipsw (Signed)', 'সবুজ (Signed) ভার্সন ছাড়া নয়'],
        ],
      },
    ],
    vivaQuestions: [
      {
        question: 'Samsung ফোনে CSC পরিবর্তন করে INS বা THL দিলে কি Knox (0x1) ট্রিপ হয়?',
        answer:
          'না, অফিসিয়াল Multi-CSC গ্রুপের ভেতর *#0*# বা ADB দিয়ে CSC পরিবর্তন করলে Knox 0x0 থাকে ও ফোনের ওয়ারেন্টি/ব্যাংকিং অ্যাপে সমস্যা হয় না।',
      },
      {
        question: 'ফ্ল্যাশ করার সময় C:\\Users\\নাম\\নতুন ফোল্ডার\\ROM রাখলে অনেক টুল এরর দেয় কেন?',
        answer:
          'Mi Flash, SP Flash ও QFIL-এর মতো অনেক টুল লম্বা পাথ, স্পেস বা বাংলা/ইউনিকোড অক্ষর পড়তে পারে না। তাই সবসময় C:\\ROM\\ এর মতো ছোট ইংরেজি পাথে ফাইল রাখুন।',
      },
    ],
    searchKeywords:
      'samsung csc call recording ins bkd thl sek oxl multi-csc frija samfw sammobile firmware download md5 checksum xiaomi hyperos bootloader android 14 15 16 frp talkback',
  },
];

export const SOFTWARE_BONUS_EQUIV_PAGES = SOFTWARE_BONUS_CHAPTERS.reduce(
  (sum, ch) => sum + ch.equivalentPages,
  0
);
