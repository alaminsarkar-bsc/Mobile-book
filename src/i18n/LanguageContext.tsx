import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

export type AppLanguage = 'bn' | 'en' | 'hi' | 'ur';

export interface LanguageOption {
  code: AppLanguage;
  nativeLabel: string;
  shortLabel: string;
  englishName: string;
  dir: 'ltr' | 'rtl';
}

export const LANGUAGE_STORAGE_KEY = 'alamin_app_lang_v1';

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'en', nativeLabel: 'English', shortLabel: 'EN', englishName: 'English', dir: 'ltr' },
  { code: 'bn', nativeLabel: 'বাংলা', shortLabel: 'বাং', englishName: 'Bangla', dir: 'ltr' },
  { code: 'hi', nativeLabel: 'हिन्दी', shortLabel: 'हिं', englishName: 'Hindi', dir: 'ltr' },
  { code: 'ur', nativeLabel: 'اردو', shortLabel: 'اردو', englishName: 'Urdu', dir: 'rtl' },
];

export interface TranslationStrings {
  nav: {
    repairBook: string;
    shop: string;
    training: string;
    courses: string;
    remote: string;
    desk: string;
    tools: string;
    admin: string;
    account: string;
    accessPdf: string;
    pdfShort: string;
    menu: string;
    home: string;
    walletBalance: string;
    refreshReload: string;
    academyStore: string;
    readerAccount: string;
    supportLegal: string;
    verifyCert: string;
    myWallet: string;
    myOrders: string;
    myCertificates: string;
    profileSecurity: string;
    sellerAdmin: string;
    signIn: string;
    signOut: string;
    readFreeSample: string;
    accessPdfToken: string;
    call: string;
    whatsapp: string;
    refundPolicy: string;
    termsConditions: string;
    accountOverview: string;
    academySubtitle: string;
    closeMenu: string;
    openMenu: string;
    cartItems: string;
    backToHome: string;
    verifyShort: string;
    walletShort: string;
    ordersShort: string;
    certsShort: string;
    profileShort: string;
    liveShort: string;
    bookShort: string;
    hardwareBookSub: string;
    softwareToolsSub: string;
    liveTrainingSub: string;
    videoCoursesSub: string;
    remoteServiceSub: string;
    remoteDeskSub: string;
    toolsDriversSub: string;
    verifyCertSub: string;
    sellerAdminSub: string;
    myAccountSub: string;
  };
  mobileTitles: {
    storefront: string;
    shop: string;
    training: string;
    courses: string;
    remote: string;
    desk: string;
    tools: string;
    certificates: string;
    account: string;
    reader: string;
    admin: string;
    terms: string;
    refund: string;
  };
  hero: {
    book01Badge: string;
    book02Badge: string;
    book03Badge: string;
    chapters18: string;
    chapters12: string;
    chapters15: string;
    pagesLabel: string;
    trainingStripEyebrow: string;
    trainingStripTitle: string;
    liveTrainingBtn: string;
    remoteUnlockBtn: string;
    readFreeSampleBtn: string;
    instantTokenLabel: string;
    author: string;
    curriculum: string;
    length: string;
    delivery: string;
    accessTokenPdf: string;
    digitalLicensePrice: string;
    save: string;
    paymentMethodsNote: string;
    comboTitle: string;
    comboDesc: string;
    buyHardware: string;
    buySoftware: string;
    buyIphone: string;
    buyBothPrefix: string;
    salesPaused: string;
    haveToken: string;
    tokenProtectedReader: string;
    switchToHardware: string;
    switchToSoftware: string;
    switchToIphone: string;
    hwFeat1: string;
    hwFeat2: string;
    hwFeat3: string;
    hwFeat4: string;
    swFeat1: string;
    swFeat2: string;
    swFeat3: string;
    swFeat4: string;
    ipFeat1: string;
    ipFeat2: string;
    ipFeat3: string;
    ipFeat4: string;
  };
  home: {
    browseSoftwareLicenses: string;
    browseHardwareTools: string;
    applyLiveTraining: string;
    buySoftwarePdf: string;
    buyHardwarePdf: string;
    buyIphonePdf: string;
    softwareAndTools: string;
    driversAndPinouts: string;
    myAccount: string;
    videoCourses: string;
    remoteService: string;
    verifyCertShort: string;
    freeSampleFooter: string;
    accountWalletFooter: string;
    myOrdersFooter: string;
  };
  common: {
    language: string;
    selectLanguage: string;
    antiCopyHint: string;
    loadingAcademy: string;
    loadingTagline: string;
  };
  offline: {
    bannerText: string;
  };
  updateBanner: {
    androidApp: string;
    windowsApp: string;
    availablePrefix: string;
    currentVersion: string;
    updateBtn: string;
    dismissLabel: string;
  };
  desk: {
    sharingTitle: string;
    sharingDesc: string;
    showPreview: string;
    hidePreview: string;
    chatAndFiles: string;
    stopSharing: string;
  };
}

export const TRANSLATIONS: Record<AppLanguage, TranslationStrings> = {
  bn: {
    nav: {
      repairBook: 'রিপেয়ার বুক',
      shop: 'শপ',
      training: 'লাইভ ট্রেনিং',
      courses: 'কোর্স',
      remote: 'রিমোট',
      desk: 'ডেস্ক',
      tools: 'টুলস',
      admin: 'অ্যাডমিন',
      account: 'অ্যাকাউন্ট',
      accessPdf: 'PDF খুলুন',
      pdfShort: 'PDF',
      menu: 'মেনু',
      home: 'হোম',
      walletBalance: 'ওয়ালেট ব্যালেন্স',
      refreshReload: 'রিফ্রেশ ও রিলোড',
      academyStore: 'একাডেমি ও স্টোর',
      readerAccount: 'পাঠক অ্যাকাউন্ট',
      supportLegal: 'সাপোর্ট ও নীতিমালা',
      verifyCert: 'সার্টিফিকেট যাচাই',
      myWallet: 'আমার ওয়ালেট',
      myOrders: 'আমার অর্ডার',
      myCertificates: 'আমার সার্টিফিকেট',
      profileSecurity: 'প্রোফাইল ও নিরাপত্তা',
      sellerAdmin: 'সেলার ও অ্যাডমিন',
      signIn: 'সাইন ইন',
      signOut: 'সাইন আউট',
      readFreeSample: 'ফ্রি স্যাম্পল পড়ুন',
      accessPdfToken: 'টোকেন দিয়ে PDF খুলুন',
      call: 'কল',
      whatsapp: 'হোয়াটসঅ্যাপ',
      refundPolicy: 'রিফান্ড নীতিমালা',
      termsConditions: 'শর্তাবলী',
      accountOverview: 'অ্যাকাউন্ট ওভারভিউ',
      academySubtitle: 'মোবাইল রিপেয়ার ট্রেনিং একাডেমি',
      closeMenu: 'মেনু বন্ধ করুন',
      openMenu: 'নেভিগেশন মেনু খুলুন',
      cartItems: 'কার্ট',
      backToHome: 'হোমে ফিরুন',
      verifyShort: 'যাচাই',
      walletShort: 'ওয়ালেট',
      ordersShort: 'অর্ডার',
      certsShort: 'সার্টিফিকেট',
      profileShort: 'প্রোফাইল',
      liveShort: 'লাইভ',
      bookShort: 'বই',
      hardwareBookSub: 'হার্ডওয়্যার ও সফটওয়্যার ম্যানুয়াল',
      softwareToolsSub: 'ফ্ল্যাশ টুলস ও লাইসেন্স',
      liveTrainingSub: 'হাতে-কলমে আইসি ও ডেড বুট ব্যাচ',
      videoCoursesSub: 'রেকর্ডেড টেকনিশিয়ান লেসন',
      remoteServiceSub: 'FRP, ফ্ল্যাশিং ও আনলক সাপোর্ট',
      remoteDeskSub: 'স্ক্রিন ও ক্যামেরা শেয়ার (আইডি + পিন)',
      toolsDriversSub: 'USB ড্রাইভার ও ISP পিনআউট',
      verifyCertSub: 'সার্টিফিকেট সিরিয়াল যাচাই',
      sellerAdminSub: 'অর্ডার, পেমেন্ট ও টোকেন কন্ট্রোল',
      myAccountSub: 'ওয়ালেট, অর্ডার ও সার্টিফিকেট',
    },
    mobileTitles: {
      storefront: 'আল আমিন হার্ডওয়্যার একাডেমি',
      shop: 'সফটওয়্যার ও টুলস শপ',
      training: 'লাইভ ট্রেনিং',
      courses: 'ভিডিও কোর্স',
      remote: 'রিমোট সার্ভিস',
      desk: 'রিমোট ডেস্ক',
      tools: 'টুলস ও ড্রাইভার',
      certificates: 'সার্টিফিকেট যাচাই',
      account: 'আমার অ্যাকাউন্ট',
      reader: 'PDF রিডার',
      admin: 'অ্যাডমিন প্যানেল',
      terms: 'শর্তাবলী',
      refund: 'রিফান্ড নীতিমালা',
    },
    hero: {
      book01Badge: 'বই ০১ • হার্ডওয়্যার',
      book02Badge: 'বই ০২ • সফটওয়্যার',
      book03Badge: 'বই ০৩ • আইফোন প্রো',
      chapters18: '১৮ অধ্যায়',
      chapters12: '১২ অধ্যায়',
      chapters15: '১৭ অধ্যায়',
      pagesLabel: 'পৃষ্ঠা',
      trainingStripEyebrow: 'লাইভ ট্রেনিং ব্যাচ • ঢাকা ও অনলাইন',
      trainingStripTitle: 'আইসি রিভলিং, ডেড বুট রিপেয়ার ও জিট্যাগ প্র্যাকটিক্যাল',
      liveTrainingBtn: 'লাইভ ট্রেনিং',
      remoteUnlockBtn: 'রিমোট আনলক',
      readFreeSampleBtn: 'ফ্রি স্যাম্পল পড়ুন',
      instantTokenLabel: 'তাৎক্ষণিক টোকেন অ্যাক্সেস',
      author: 'লেখক',
      curriculum: 'সিলেবাস',
      length: 'পৃষ্ঠা সংখ্যা',
      delivery: 'ডেলিভারি',
      accessTokenPdf: 'টোকেন PDF',
      digitalLicensePrice: 'ডিজিটাল লাইসেন্স মূল্য',
      save: 'ছাড়',
      paymentMethodsNote: 'তাৎক্ষণিক পেমেন্ট: বিকাশ / নগদ / রকেট / Binance USDT',
      comboTitle: 'কম্বো অফার: হার্ডওয়্যার + সফটওয়্যার বই',
      comboDesc: 'দুইটি সম্পূর্ণ ম্যানুয়াল একসাথে নিন ও সাশ্রয় করুন',
      buyHardware: 'হার্ডওয়্যার কিনুন',
      buySoftware: 'সফটওয়্যার কিনুন',
      buyIphone: 'আইফোন প্রো কিনুন',
      buyBothPrefix: 'দুইটি একসাথে কিনুন',
      salesPaused: 'বিক্রি সাময়িক বন্ধ',
      haveToken: 'টোকেন আছে? PDF খুলুন',
      tokenProtectedReader: 'টোকেন-সুরক্ষিত ওয়াটারমার্ক রিডার',
      switchToHardware: 'হার্ডওয়্যার বুক দেখুন',
      switchToSoftware: 'সফটওয়্যার বুক দেখুন',
      switchToIphone: 'আইফোন প্রো বুক দেখুন',
      hwFeat1: 'মাল্টিমিটার, শর্ট কিলার ও হট এয়ারের নিরাপদ ব্যবহার',
      hwFeat2: 'বুট সিকোয়েন্স, PMIC, CPU, UFS ও চার্জিং লাইন ডায়াগনোসিস',
      hwFeat3: 'ডায়োড রিডিং, বোর্ড ভিউ ও স্কেম্যাটিক রিডিং কৌশল',
      hwFeat4: 'ধাপে ধাপে রিয়েল ফল্ট সলিউশন ও প্র্যাকটিক্যাল চেকলিস্ট',
      swFeat1: 'মিডিয়াটেক, কোয়ালকম, Unisoc ও এক্সিনোস ফ্ল্যাশিং গাইড',
      swFeat2: 'FRP, KG, MDM, NV ব্যাকআপ ও ডাউনগ্রেড নিরাপদ প্রক্রিয়া',
      swFeat3: 'UnlockTool, Pandora, AMT, EasyJTAG ও UFI বেসিক অপারেশন',
      swFeat4: 'ড্রাইভার এরর, পোর্ট ডিটেকশন ও ডেড-রিস্ক প্রতিরোধ টিপস',
      ipFeat1: 'iPhone 6–16 ডিসঅ্যাসেম্বলি ও ৮টি সার্কিট ডায়াগ্রাম',
      ipFeat2: 'Panic Full ডিকোডিং, USB-C (CD3217/Ace3) ও গ্রিন-স্ক্রিন জাম্পার',
      ipFeat3: 'eSIM/Dual-SIM, NAND Purple Mode ও iOS 18 Repair Assistant',
      ipFeat4: 'স্যান্ডউইচ স্প্লিট, সম্পূর্ণ Board Swap A2Z ও ৩০টি ভাইভা',
    },
    home: {
      browseSoftwareLicenses: 'সফটওয়্যার লাইসেন্স দেখুন',
      browseHardwareTools: 'হার্ডওয়্যার টুলস দেখুন',
      applyLiveTraining: 'লাইভ ট্রেনিং আবেদন',
      buySoftwarePdf: 'সফটওয়্যার PDF কিনুন',
      buyHardwarePdf: 'হার্ডওয়্যার PDF কিনুন',
      buyIphonePdf: 'আইফোন প্রো PDF কিনুন',
      softwareAndTools: 'সফটওয়্যার ও টুলস',
      driversAndPinouts: 'ড্রাইভার ও পিনআউট',
      myAccount: 'আমার অ্যাকাউন্ট',
      videoCourses: 'ভিডিও কোর্স',
      remoteService: 'রিমোট সার্ভিস',
      verifyCertShort: 'সার্টিফিকেট যাচাই',
      freeSampleFooter: 'ফ্রি স্যাম্পল',
      accountWalletFooter: 'অ্যাকাউন্ট ও ওয়ালেট',
      myOrdersFooter: 'আমার অর্ডার',
    },
    common: {
      language: 'ভাষা',
      selectLanguage: 'ভাষা নির্বাচন করুন',
      antiCopyHint: 'কন্টেন্ট সুরক্ষিত',
      loadingAcademy: 'লোড হচ্ছে... অনুগ্রহ করে অপেক্ষা করুন',
      loadingTagline: 'বই · সফটওয়্যার টুলস · লাইভ ট্রেনিং · রিমোট সার্ভিস',
    },
    offline: {
      bannerText:
        'আপনি এখন অফলাইনে আছেন — ক্যাশ করা পেজ দেখা যাচ্ছে, অর্ডার বা লাইভ চ্যাটের জন্য ইন্টারনেট চালু করুন।',
    },
    updateBanner: {
      androidApp: 'Android অ্যাপ',
      windowsApp: 'Windows PC অ্যাপ',
      availablePrefix: 'নতুন আপডেট পাওয়া গেছে',
      currentVersion: 'বর্তমান ভার্সন',
      updateBtn: 'আপডেট করুন',
      dismissLabel: 'আপডেট বার্তা বন্ধ করুন',
    },
    desk: {
      sharingTitle: 'আপনার স্ক্রিন সরাসরি শেয়ার হচ্ছে',
      sharingDesc:
        'ডাবল স্ক্রিন (ইনফিনিটি মিরর) বন্ধ রাখতে এই উইন্ডোতে আপনার নিজের স্ক্রিনের প্রিভিউ লুকানো রাখা হয়েছে। এখন আপনি অন্য অ্যাপ বা উইন্ডোতে স্বাভাবিকভাবে কাজ করুন — পার্টনার সব পরিষ্কার দেখতে পাবে।',
      showPreview: 'প্রিভিউ দেখান',
      hidePreview: 'প্রিভিউ লুকান',
      chatAndFiles: 'চ্যাট ও ফাইল',
      stopSharing: 'শেয়ার বন্ধ করুন',
    },
  },
  en: {
    nav: {
      repairBook: 'Repair Book',
      shop: 'Shop',
      training: 'Training',
      courses: 'Courses',
      remote: 'Remote',
      desk: 'Desk',
      tools: 'Tools',
      admin: 'Admin',
      account: 'Account',
      accessPdf: 'Access PDF',
      pdfShort: 'PDF',
      menu: 'Menu',
      home: 'Home',
      walletBalance: 'Wallet Balance',
      refreshReload: 'Refresh & Reload',
      academyStore: 'Academy & Store',
      readerAccount: 'Reader Account',
      supportLegal: 'Support & Legal',
      verifyCert: 'Verify Certificate',
      myWallet: 'My Wallet',
      myOrders: 'My Orders',
      myCertificates: 'My Certificates',
      profileSecurity: 'Profile & Security',
      sellerAdmin: 'Seller Admin',
      signIn: 'Sign In',
      signOut: 'Sign Out',
      readFreeSample: 'Read Free Sample',
      accessPdfToken: 'Access PDF with Token',
      call: 'Call',
      whatsapp: 'WhatsApp',
      refundPolicy: 'Refund Policy',
      termsConditions: 'Terms & Conditions',
      accountOverview: 'Account Overview',
      academySubtitle: 'Mobile Repair Training Academy',
      closeMenu: 'Close menu',
      openMenu: 'Open navigation menu',
      cartItems: 'Cart',
      backToHome: 'Back to Home',
      verifyShort: 'Verify',
      walletShort: 'Wallet',
      ordersShort: 'Orders',
      certsShort: 'Certs',
      profileShort: 'Profile',
      liveShort: 'Live',
      bookShort: 'Book',
      hardwareBookSub: 'Hardware & software manuals',
      softwareToolsSub: 'Flash tools & licenses',
      liveTrainingSub: 'Hands-on IC & dead boot batch',
      videoCoursesSub: 'Recorded technician lessons',
      remoteServiceSub: 'FRP, flashing & unlock support',
      remoteDeskSub: 'Screen & camera share (ID + PIN)',
      toolsDriversSub: 'USB drivers & ISP pinouts',
      verifyCertSub: 'Check certificate serial ID',
      sellerAdminSub: 'Orders, payments & tokens',
      myAccountSub: 'Wallet, orders & certificates',
    },
    mobileTitles: {
      storefront: 'Al Amin Hardware Academy',
      shop: 'Software & Tools',
      training: 'Live Training',
      courses: 'Video Courses',
      remote: 'Remote Service',
      desk: 'Remote Desk',
      tools: 'Tools & Drivers',
      certificates: 'Certificates',
      account: 'My Account',
      reader: 'PDF Reader',
      admin: 'Seller Admin',
      terms: 'Terms & Privacy',
      refund: 'Refund Policy',
    },
    hero: {
      book01Badge: 'Book 01 • Hardware',
      book02Badge: 'Book 02 • Software',
      book03Badge: 'Book 03 • iPhone Pro',
      chapters18: '18 Chapters',
      chapters12: '12 Chapters',
      chapters15: '17 Chapters',
      pagesLabel: 'Pages',
      trainingStripEyebrow: 'Live Training Batch • Dhaka & Online',
      trainingStripTitle: 'Hands-On IC Reballing, Dead Boot Repair & JTAG',
      liveTrainingBtn: 'Live Training',
      remoteUnlockBtn: 'Remote Unlock',
      readFreeSampleBtn: 'Read Free Sample',
      instantTokenLabel: 'Instant Token Access',
      author: 'Author',
      curriculum: 'Curriculum',
      length: 'Length',
      delivery: 'Delivery',
      accessTokenPdf: 'Token PDF',
      digitalLicensePrice: 'Digital License Price',
      save: 'Save',
      paymentMethodsNote: 'Instant payment via bKash / Nagad / Rocket / Binance USDT',
      comboTitle: 'Combo Bundle: Hardware + Software Books',
      comboDesc: 'Get both complete manuals together and save more',
      buyHardware: 'Buy Hardware',
      buySoftware: 'Buy Software',
      buyIphone: 'Buy iPhone Pro',
      buyBothPrefix: 'Buy Both',
      salesPaused: 'Sales Paused',
      haveToken: 'Have a Token? Open PDF',
      tokenProtectedReader: 'Token-protected watermarked reader',
      switchToHardware: 'View Hardware Book',
      switchToSoftware: 'View Software Book',
      switchToIphone: 'View iPhone Pro Book',
      hwFeat1: 'Safe multimeter, short killer & hot air station usage',
      hwFeat2: 'Boot sequence, PMIC, CPU, UFS & charging line diagnostics',
      hwFeat3: 'Diode mode readings, boardview & schematic techniques',
      hwFeat4: 'Step-by-step real fault solutions & repair checklists',
      swFeat1: 'MediaTek, Qualcomm, Unisoc & Exynos flashing workflows',
      swFeat2: 'Safe FRP, KG, MDM, NV backup & downgrade methods',
      swFeat3: 'UnlockTool, Pandora, AMT, EasyJTAG & UFI fundamentals',
      swFeat4: 'Driver error fixes, port detection & dead-risk prevention',
      ipFeat1: 'iPhone 6–16 teardown & 8 circuit diagrams',
      ipFeat2: 'Panic Full decoding, USB-C (CD3217/Ace3) & screen jumper',
      ipFeat3: 'eSIM/Dual-SIM, NAND Purple Mode & iOS 18 Repair Assistant',
      ipFeat4: 'Sandwich split, complete Board Swap A2Z & 30 viva Q&As',
    },
    home: {
      browseSoftwareLicenses: 'Browse Software Licenses',
      browseHardwareTools: 'Browse Hardware Tools',
      applyLiveTraining: 'Apply Live Training',
      buySoftwarePdf: 'Buy Software PDF',
      buyHardwarePdf: 'Buy Hardware PDF',
      buyIphonePdf: 'Buy iPhone Pro PDF',
      softwareAndTools: 'Software & Tools',
      driversAndPinouts: 'Drivers & Pinouts',
      myAccount: 'My Account',
      videoCourses: 'Video Courses',
      remoteService: 'Remote Service',
      verifyCertShort: 'Verify Cert',
      freeSampleFooter: 'Free Sample',
      accountWalletFooter: 'Account & Wallet',
      myOrdersFooter: 'My Orders',
    },
    common: {
      language: 'Language',
      selectLanguage: 'Select Language',
      antiCopyHint: 'Content Protected',
      loadingAcademy: 'Loading academy... please wait',
      loadingTagline: 'Books · Software Tools · Live Training · Remote Service',
    },
    offline: {
      bannerText:
        'You are offline — showing cached pages. Turn on internet for orders or live chat.',
    },
    updateBanner: {
      androidApp: 'Android App',
      windowsApp: 'Windows PC App',
      availablePrefix: 'New update available',
      currentVersion: 'Current version',
      updateBtn: 'Update Now',
      dismissLabel: 'Dismiss update notice',
    },
    desk: {
      sharingTitle: 'Your screen is being shared live',
      sharingDesc:
        'To prevent an infinite mirror loop, your local preview is hidden here. Switch to any other app or window normally — your partner can see your screen clearly.',
      showPreview: 'Show Preview',
      hidePreview: 'Hide Preview',
      chatAndFiles: 'Chat & Files',
      stopSharing: 'Stop Sharing',
    },
  },
  hi: {
    nav: {
      repairBook: 'रिपेयर बुक',
      shop: 'शॉप',
      training: 'लाइव ट्रेनिंग',
      courses: 'कोर्स',
      remote: 'रिमोट',
      desk: 'डेस्क',
      tools: 'टूल्स',
      admin: 'एडमिन',
      account: 'अकाउंट',
      accessPdf: 'PDF खोलें',
      pdfShort: 'PDF',
      menu: 'मेनू',
      home: 'होम',
      walletBalance: 'वॉलेट बैलेंस',
      refreshReload: 'रिफ्रेश और रीलोड',
      academyStore: 'एकेडमी और स्टोर',
      readerAccount: 'रीडर अकाउंट',
      supportLegal: 'सपोर्ट और नीतियां',
      verifyCert: 'सर्टिफिकेट जांचें',
      myWallet: 'मेरा वॉलेट',
      myOrders: 'मेरे ऑर्डर',
      myCertificates: 'मेरे सर्टिफिकेट',
      profileSecurity: 'प्रोफाइल और सुरक्षा',
      sellerAdmin: 'सेलर एडमिन',
      signIn: 'साइन इन',
      signOut: 'साइन आउट',
      readFreeSample: 'फ्री सैंपल पढ़ें',
      accessPdfToken: 'टोकन से PDF खोलें',
      call: 'कॉल',
      whatsapp: 'व्हाट्सएप',
      refundPolicy: 'रिफंड पॉलिसी',
      termsConditions: 'नियम व शर्तें',
      accountOverview: 'अकाउंट विवरण',
      academySubtitle: 'मोबाइल रिपेयर ट्रेनिंग एकेडमी',
      closeMenu: 'मेनू बंद करें',
      openMenu: 'नेविगेशन मेनू खोलें',
      cartItems: 'कार्ट',
      backToHome: 'होम पर वापस जाएं',
      verifyShort: 'जांचें',
      walletShort: 'वॉलेट',
      ordersShort: 'ऑर्डर',
      certsShort: 'सर्टिफिकेट',
      profileShort: 'प्रोफाइल',
      liveShort: 'लाइव',
      bookShort: 'बुक',
      hardwareBookSub: 'हार्डवेयर और सॉफ्टवेयर मैनुअल',
      softwareToolsSub: 'फ्लैश टूल्स और लाइसेंस',
      liveTrainingSub: 'प्रैक्टिकल IC और डेड बूट बैच',
      videoCoursesSub: 'रिकॉर्डेड टेक्नीशियन लेसन',
      remoteServiceSub: 'FRP, फ्लैशिंग और अनलॉक सपोर्ट',
      remoteDeskSub: 'स्क्रीन और कैमरा शेयर (ID + PIN)',
      toolsDriversSub: 'USB ड्राइवर और ISP पिनआउट',
      verifyCertSub: 'सर्टिफिकेट सीरियल जांचें',
      sellerAdminSub: 'ऑर्डर, पेमेंट और टोकन कंट्रोल',
      myAccountSub: 'वॉलेट, ऑर्डर और सर्टिफिकेट',
    },
    mobileTitles: {
      storefront: 'अल अमीन हार्डवेयर एकेडमी',
      shop: 'सॉफ्टवेयर और टूल्स',
      training: 'लाइव ट्रेनिंग',
      courses: 'वीडियो कोर्स',
      remote: 'रिमोट सर्विस',
      desk: 'रिमोट डेस्क',
      tools: 'टूल्स और ड्राइवर',
      certificates: 'सर्टिफिकेट जांचें',
      account: 'मेरा अकाउंट',
      reader: 'PDF रीडर',
      admin: 'एडमिन पैनल',
      terms: 'नियम व शर्तें',
      refund: 'रिफंड पॉलिसी',
    },
    hero: {
      book01Badge: 'बुक 01 • हार्डवेयर',
      book02Badge: 'बुक 02 • सॉफ्टवेयर',
      book03Badge: 'बुक 03 • आईफोन प्रो',
      chapters18: '18 अध्याय',
      chapters12: '12 अध्याय',
      chapters15: '17 अध्याय',
      pagesLabel: 'पृष्ठ',
      trainingStripEyebrow: 'लाइव ट्रेनिंग बैच • ढाका और ऑनलाइन',
      trainingStripTitle: 'IC रीबॉलिंग, डेड बूट रिपेयर और JTAG प्रैक्टिकल',
      liveTrainingBtn: 'लाइव ट्रेनिंग',
      remoteUnlockBtn: 'रिमोट अनलॉक',
      readFreeSampleBtn: 'फ्री सैंपल पढ़ें',
      instantTokenLabel: 'तुरंत टोकन एक्सेस',
      author: 'लेखक',
      curriculum: 'सिलेबस',
      length: 'पृष्ठ संख्या',
      delivery: 'डिलीवरी',
      accessTokenPdf: 'टोकन PDF',
      digitalLicensePrice: 'डिजिटल लाइसेंस मूल्य',
      save: 'बचत',
      paymentMethodsNote: 'तुरंत पेमेंट: bKash / Nagad / Rocket / Binance USDT',
      comboTitle: 'कॉम्बो ऑफर: हार्डवेयर + सॉफ्टवेयर बुक',
      comboDesc: 'दोनों संपूर्ण मैनुअल एक साथ लें और बचत करें',
      buyHardware: 'हार्डवेयर खरीदें',
      buySoftware: 'सॉफ्टवेयर खरीदें',
      buyIphone: 'आईफोन प्रो खरीदें',
      buyBothPrefix: 'दोनों खरीदें',
      salesPaused: 'बिक्री रोकी गई है',
      haveToken: 'टोकन है? PDF खोलें',
      tokenProtectedReader: 'टोकन-सुरक्षित वॉटरमार्क रीडर',
      switchToHardware: 'हार्डवेयर बुक देखें',
      switchToSoftware: 'सॉफ्टवेयर बुक देखें',
      switchToIphone: 'आईफोन प्रो बुक देखें',
      hwFeat1: 'मल्टीमीटर, शॉर्ट किलर और हॉट एयर का सुरक्षित उपयोग',
      hwFeat2: 'बूट सीक्वेंस, PMIC, CPU, UFS और चार्जिंग लाइन डायग्नोसिस',
      hwFeat3: 'डायोड रीडिंग, बोर्डव्यू और स्कीमैटिक तकनीक',
      hwFeat4: 'स्टेप-बाय-स्टेप रियल फॉल्ट सॉल्यूशन और चेकलिस्ट',
      swFeat1: 'MediaTek, Qualcomm, Unisoc और Exynos फ्लैशिंग गाइड',
      swFeat2: 'सुरक्षित FRP, KG, MDM, NV बैकअप और डाउनग्रेड तरीके',
      swFeat3: 'UnlockTool, Pandora, AMT, EasyJTAG और UFI बेसिक्स',
      swFeat4: 'ड्राइवर एरर, पोर्ट डिटेक्शन और डेड-रिस्क से बचाव टिप्स',
      ipFeat1: 'iPhone 6–16 टियरडाउन, 6 लैब फोटो और 8 डायग्राम',
      ipFeat2: 'Panic Full, USB-C (CD3217/Ace3) और स्क्रीन जम्पर',
      ipFeat3: 'eSIM/Dual-SIM, NAND Purple Mode और iOS 18',
      ipFeat4: 'सैंडविच स्प्लिट, Board Swap A2Z और 30 वाइवा प्रश्न',
    },
    home: {
      browseSoftwareLicenses: 'सॉफ्टवेयर लाइसेंस देखें',
      browseHardwareTools: 'हार्डवेयर टूल्स देखें',
      applyLiveTraining: 'लाइव ट्रेनिंग आवेदन',
      buySoftwarePdf: 'सॉफ्टवेयर PDF खरीदें',
      buyHardwarePdf: 'हार्डवेयर PDF खरीदें',
      buyIphonePdf: 'आईफोन प्रो PDF खरीदें',
      softwareAndTools: 'सॉफ्टवेयर और टूल्स',
      driversAndPinouts: 'ड्राइवर और पिनआउट',
      myAccount: 'मेरा अकाउंट',
      videoCourses: 'वीडियो कोर्स',
      remoteService: 'रिमोट सर्विस',
      verifyCertShort: 'सर्टिफिकेट जांच',
      freeSampleFooter: 'फ्री सैंपल',
      accountWalletFooter: 'अकाउंट और वॉलेट',
      myOrdersFooter: 'मेरे ऑर्डर',
    },
    common: {
      language: 'भाषा',
      selectLanguage: 'भाषा चुनें',
      antiCopyHint: 'सामग्री सुरक्षित',
      loadingAcademy: 'लोड हो रहा है... कृपया प्रतीक्षा करें',
      loadingTagline: 'बुक्स · सॉफ्टवेयर टूल्स · लाइव ट्रेनिंग · रिमोट सर्विस',
    },
    offline: {
      bannerText:
        'आप अभी ऑफ़लाइन हैं — कैश किए गए पेज दिख रहे हैं। ऑर्डर या लाइव चैट के लिए इंटरनेट चालू करें।',
    },
    updateBanner: {
      androidApp: 'Android ऐप',
      windowsApp: 'Windows PC ऐप',
      availablePrefix: 'नया अपडेट उपलब्ध है',
      currentVersion: 'मौजूदा वर्ज़न',
      updateBtn: 'अपडेट करें',
      dismissLabel: 'अपडेट संदेश बंद करें',
    },
    desk: {
      sharingTitle: 'आपकी स्क्रीन लाइव शेयर हो रही है',
      sharingDesc:
        'डबल स्क्रीन (इन्फिनिटी मिरर) रोकने के लिए यहां आपका प्रीव्यू छिपाया गया है। अब आप किसी भी अन्य ऐप या विंडो में काम करें — पार्टनर को आपकी स्क्रीन साफ दिखाई देगी।',
      showPreview: 'प्रीव्यू दिखाएं',
      hidePreview: 'प्रीव्यू छिपाएं',
      chatAndFiles: 'चैट और फ़ाइलें',
      stopSharing: 'शेयर बंद करें',
    },
  },
  ur: {
    nav: {
      repairBook: 'ریپیئر بک',
      shop: 'شاپ',
      training: 'لائیو ٹریننگ',
      courses: 'کورسز',
      remote: 'ریموٹ',
      desk: 'ڈیسک',
      tools: 'ٹولز',
      admin: 'ایڈمن',
      account: 'اکاؤنٹ',
      accessPdf: 'PDF کھولیں',
      pdfShort: 'PDF',
      menu: 'مینو',
      home: 'ہوم',
      walletBalance: 'والٹ بیلنس',
      refreshReload: 'ریفریش اور ری لوڈ',
      academyStore: 'اکیڈمی اور اسٹور',
      readerAccount: 'ریڈر اکاؤنٹ',
      supportLegal: 'سپورٹ اور پالیسیاں',
      verifyCert: 'سرٹیفکیٹ تصدیق',
      myWallet: 'میرا والٹ',
      myOrders: 'میرے آرڈرز',
      myCertificates: 'میرے سرٹیفکیٹس',
      profileSecurity: 'پروفائل اور سیکیورٹی',
      sellerAdmin: 'سیلر ایڈمن',
      signIn: 'سائن ان',
      signOut: 'سائن آؤٹ',
      readFreeSample: 'فری سیمپل پڑھیں',
      accessPdfToken: 'ٹوکن سے PDF کھولیں',
      call: 'کال',
      whatsapp: 'واٹس ایپ',
      refundPolicy: 'ریفنڈ پالیسی',
      termsConditions: 'شرائط و ضوابط',
      accountOverview: 'اکاؤنٹ خلاصہ',
      academySubtitle: 'موبائل ریپیئر ٹریننگ اکیڈمی',
      closeMenu: 'مینو بند کریں',
      openMenu: 'نیویگیشن مینو کھولیں',
      cartItems: 'کارٹ',
      backToHome: 'ہوم پر واپس جائیں',
      verifyShort: 'تصدیق',
      walletShort: 'والٹ',
      ordersShort: 'آرڈرز',
      certsShort: 'سرٹیفکیٹ',
      profileShort: 'پروفائل',
      liveShort: 'لائیو',
      bookShort: 'بک',
      hardwareBookSub: 'ہارڈویئر اور سافٹ ویئر مینوئل',
      softwareToolsSub: 'فلیش ٹولز اور لائسنس',
      liveTrainingSub: 'عملی IC اور ڈیڈ بوٹ بیچ',
      videoCoursesSub: 'ریکارڈ شدہ ٹیکنیشن اسباق',
      remoteServiceSub: 'FRP، فلیشنگ اور انلاک سپورٹ',
      remoteDeskSub: 'اسکرین اور کیمرا شیئر (ID + PIN)',
      toolsDriversSub: 'USB ڈرائیورز اور ISP پن آؤٹ',
      verifyCertSub: 'سرٹیفکیٹ سیریل چیک کریں',
      sellerAdminSub: 'آرڈرز، ادائیگیاں اور ٹوکن',
      myAccountSub: 'والٹ، آرڈرز اور سرٹیفکیٹس',
    },
    mobileTitles: {
      storefront: 'الامین ہارڈویئر اکیڈمی',
      shop: 'سافٹ ویئر اور ٹولز',
      training: 'لائیو ٹریننگ',
      courses: 'ویڈیو کورسز',
      remote: 'ریموٹ سروس',
      desk: 'ریموٹ ڈیسک',
      tools: 'ٹولز اور ڈرائیورز',
      certificates: 'سرٹیفکیٹ تصدیق',
      account: 'میرا اکاؤنٹ',
      reader: 'PDF ریڈر',
      admin: 'ایڈمن پینل',
      terms: 'شرائط و ضوابط',
      refund: 'ریفنڈ پالیسی',
    },
    hero: {
      book01Badge: 'کتاب 01 • ہارڈویئر',
      book02Badge: 'کتاب 02 • سافٹ ویئر',
      book03Badge: 'کتاب 03 • آئی فون پرو',
      chapters18: '18 ابواب',
      chapters12: '12 ابواب',
      chapters15: '17 ابواب',
      pagesLabel: 'صفحات',
      trainingStripEyebrow: 'لائیو ٹریننگ بیچ • ڈھاکہ اور آن لائن',
      trainingStripTitle: 'IC ری بالنگ، ڈیڈ بوٹ ریپیئر اور JTAG پریکٹیکل',
      liveTrainingBtn: 'لائیو ٹریننگ',
      remoteUnlockBtn: 'ریموٹ انلاک',
      readFreeSampleBtn: 'فری سیمپل پڑھیں',
      instantTokenLabel: 'فوری ٹوکن رسائی',
      author: 'مصنف',
      curriculum: 'نصاب',
      length: 'صفحات',
      delivery: 'ڈیلیوری',
      accessTokenPdf: 'ٹوکن PDF',
      digitalLicensePrice: 'ڈیجیٹل لائسنس قیمت',
      save: 'بچت',
      paymentMethodsNote: 'فوری ادائیگی: bKash / Nagad / Rocket / Binance USDT',
      comboTitle: 'کومبو آفر: ہارڈویئر + سافٹ ویئر کتابیں',
      comboDesc: 'دونوں مکمل مینوئل ایک ساتھ لیں اور بچت کریں',
      buyHardware: 'ہارڈویئر خریدیں',
      buySoftware: 'سافٹ ویئر خریدیں',
      buyIphone: 'آئی فون پرو خریدیں',
      buyBothPrefix: 'دونوں خریدیں',
      salesPaused: 'فروخت عارضی بند ہے',
      haveToken: 'ٹوکن ہے؟ PDF کھولیں',
      tokenProtectedReader: 'ٹوکن سے محفوظ واٹر مارک ریڈر',
      switchToHardware: 'ہارڈویئر بک دیکھیں',
      switchToSoftware: 'سافٹ ویئر بک دیکھیں',
      switchToIphone: 'آئی فون پرو بک دیکھیں',
      hwFeat1: 'ملٹی میٹر، شارٹ کلر اور ہاٹ ایئر کا محفوظ استعمال',
      hwFeat2: 'بوٹ سیکوئنس، PMIC، CPU، UFS اور چارجنگ لائن تشخیص',
      hwFeat3: 'ڈائیوڈ ریڈنگ، بورڈ ویو اور اسکیمیٹک تکنیک',
      hwFeat4: 'مرحلہ وار اصل فالٹ حل اور ریپیئر چیک لسٹ',
      swFeat1: 'MediaTek، Qualcomm، Unisoc اور Exynos فلیشنگ گائیڈ',
      swFeat2: 'محفوظ FRP، KG، MDM، NV بیک اپ اور ڈاؤن گریڈ طریقے',
      swFeat3: 'UnlockTool، Pandora، AMT، EasyJTAG اور UFI بنیادی باتیں',
      swFeat4: 'ڈرائیور ایرر، پورٹ ڈیٹیکشن اور ڈیڈ رسک سے بچاؤ کے ٹپس',
      ipFeat1: 'iPhone 6–16 ٹیرڈاؤن، 6 لیب فوٹوز اور 8 ڈایاگرام',
      ipFeat2: 'Panic Full، USB-C (CD3217/Ace3) اور اسکرین جمپر',
      ipFeat3: 'eSIM/Dual-SIM، NAND Purple Mode اور iOS 18',
      ipFeat4: 'سینڈوچ اسپلٹ، Board Swap A2Z اور 30 وائیوا سوالات',
    },
    home: {
      browseSoftwareLicenses: 'سافٹ ویئر لائسنس دیکھیں',
      browseHardwareTools: 'ہارڈویئر ٹولز دیکھیں',
      applyLiveTraining: 'لائیو ٹریننگ درخواست',
      buySoftwarePdf: 'سافٹ ویئر PDF خریدیں',
      buyHardwarePdf: 'ہارڈویئر PDF خریدیں',
      buyIphonePdf: 'آئی فون پرو PDF خریدیں',
      softwareAndTools: 'سافٹ ویئر اور ٹولز',
      driversAndPinouts: 'ڈرائیورز اور پن آؤٹ',
      myAccount: 'میرا اکاؤنٹ',
      videoCourses: 'ویڈیو کورسز',
      remoteService: 'ریموٹ سروس',
      verifyCertShort: 'سرٹیفکیٹ تصدیق',
      freeSampleFooter: 'فری سیمپل',
      accountWalletFooter: 'اکاؤنٹ اور والٹ',
      myOrdersFooter: 'میرے آرڈرز',
    },
    common: {
      language: 'زبان',
      selectLanguage: 'زبان منتخب کریں',
      antiCopyHint: 'مواد محفوظ ہے',
      loadingAcademy: 'لوڈ ہو رہا ہے... براہ کرم انتظار کریں',
      loadingTagline: 'کتابیں · سافٹ ویئر ٹولز · لائیو ٹریننگ · ریموٹ سروس',
    },
    offline: {
      bannerText:
        'آپ ابھی آف لائن ہیں — محفوظ صفحات دکھائے جا رہے ہیں۔ آرڈر یا لائیو چیٹ کے لیے انٹرنیٹ آن کریں۔',
    },
    updateBanner: {
      androidApp: 'Android ایپ',
      windowsApp: 'Windows PC ایپ',
      availablePrefix: 'نئی اپ ڈیٹ دستیاب ہے',
      currentVersion: 'موجودہ ورژن',
      updateBtn: 'اپ ڈیٹ کریں',
      dismissLabel: 'اپ ڈیٹ نوٹس بند کریں',
    },
    desk: {
      sharingTitle: 'آپ کی اسکرین لائیو شیئر ہو رہی ہے',
      sharingDesc:
        'ڈبل اسکرین (انفینٹی مرر) روکنے کے لیے یہاں آپ کا پریویو چھپایا گیا ہے۔ اب کسی بھی دوسری ایپ یا ونڈو میں کام کریں — پارٹنر کو اسکرین صاف نظر آئے گی۔',
      showPreview: 'پریویو دکھائیں',
      hidePreview: 'پریویو چھپائیں',
      chatAndFiles: 'چیٹ اور فائلیں',
      stopSharing: 'شیئر بند کریں',
    },
  },
};

function readInitialLanguage(): AppLanguage {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (saved === 'bn' || saved === 'en' || saved === 'hi' || saved === 'ur') {
      return saved;
    }
  } catch {
    // Ignore storage read failures (e.g., private browsing)
  }
  return 'en';
}

interface LanguageContextValue {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  currentOption: LanguageOption;
  isRtl: boolean;
  t: TranslationStrings;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<AppLanguage>(readInitialLanguage);

  const setLanguage = (next: AppLanguage) => {
    setLanguageState(next);
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
    } catch {
      // Ignore storage write failures
    }
  };

  const currentOption = useMemo(
    () => LANGUAGE_OPTIONS.find((opt) => opt.code === language) ?? LANGUAGE_OPTIONS[0],
    [language]
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = currentOption.code;
    document.documentElement.dir = currentOption.dir;
  }, [currentOption]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      currentOption,
      isRtl: currentOption.dir === 'rtl',
      t: TRANSLATIONS[language],
    }),
    [language, currentOption]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
