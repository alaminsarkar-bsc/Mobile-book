/**
 * Exact-match static UI translation dictionary.
 * Maps hardcoded Bengali UI phrases to English (en), Hindi (hi), and Urdu (ur).
 * Strictly applied via exact trimmed match (never substring replacement) so
 * Firestore database content, user comments, product names, and chat messages
 * remain untouched.
 */
export type NonDefaultUiLang = 'en' | 'hi' | 'ur';

export interface StaticUiEntry {
  en: string;
  hi: string;
  ur: string;
}

export const STATIC_UI_DICTIONARY: Record<string, StaticUiEntry> = {
  // Common actions & buttons
  'কপি': { en: 'Copy', hi: 'कॉपी', ur: 'کاپی' },
  'কপি করুন': { en: 'Copy', hi: 'कॉपी करें', ur: 'کاپی کریں' },
  'কপি হয়েছে': { en: 'Copied', hi: 'कॉपी हो गया', ur: 'کاپی ہو گیا' },
  'কপি হয়েছে': { en: 'Copied', hi: 'कॉपी हो गया', ur: 'کاپی ہو گیا' },
  'বন্ধ করুন': { en: 'Close', hi: 'बंद करें', ur: 'بند کریں' },
  'বাতিল করুন': { en: 'Cancel', hi: 'रद्द करें', ur: 'منسوخ کریں' },
  'সেভ করুন': { en: 'Save', hi: 'सहेजें', ur: 'محفوظ کریں' },
  'সাবমিট করুন': { en: 'Submit', hi: 'सबमिट करें', ur: 'جمع کریں' },
  'মুছে ফেলুন': { en: 'Delete', hi: 'हटाएं', ur: 'حذف کریں' },
  'ডাউনলোড করুন': { en: 'Download', hi: 'डाउनलोड करें', ur: 'ڈاؤن لوڈ کریں' },
  'কল করুন': { en: 'Call', hi: 'कॉल करें', ur: 'کال کریں' },
  'কানেক্ট করুন': { en: 'Connect', hi: 'कनेक्ट करें', ur: 'کنیکٹ کریں' },
  'ডিসকানেক্ট': { en: 'Disconnect', hi: 'डिस्कनेक्ट', ur: 'ڈس کنیکٹ' },
  'এখনই দেখুন': { en: 'View Now', hi: 'अभी देखें', ur: 'ابھی دیکھیں' },
  'রিফ্রেশ করুন': { en: 'Refresh', hi: 'रिफ्रेश करें', ur: 'ریفریش کریں' },
  'আবার চেষ্টা করুন': { en: 'Try Again', hi: 'फिर से कोशिश करें', ur: 'دوبارہ کوشش کریں' },
  'এডিটোরিয়াল ভিউতে ফিরুন': { en: 'Back to Editorial View', hi: 'एडिटोरियल व्यू पर वापस जाएं', ur: 'ایڈیٹوریل ویو پر واپس جائیں' },
  'হোমে ফিরুন': { en: 'Back to Home', hi: 'होम पर वापस जाएं', ur: 'ہوم پر واپس جائیں' },
  'অ্যাপ থেকে বের হতে আবার Back চাপুন': { en: 'Press Back again to exit the app', hi: 'ऐप से बाहर जाने के लिए फिर से Back दबाएं', ur: 'ایپ سے نکلنے کے لیے دوبارہ Back دبائیں' },
  'আল আমিন হার্ডওয়্যার একাডেমি': { en: 'Al Amin Hardware Academy', hi: 'अल अमीन हार्डवेयर एकेडमी', ur: 'الامین ہارڈویئر اکیڈمی' },
  'আল আমিন হার্ডওয়্যার একাডেমি': { en: 'Al Amin Hardware Academy', hi: 'अल अमीन हार्डवेयर एकेडमी', ur: 'الامین ہارڈویئر اکیڈمی' },
  'সাইন ইন করুন': { en: 'Sign In', hi: 'साइन इन करें', ur: 'سائن ان کریں' },
  'লগইন করুন': { en: 'Login', hi: 'लॉगिन करें', ur: 'لاگ ان کریں' },
  'অবস্থা': { en: 'Status', hi: 'स्थिति', ur: 'حالت' },
  'পাঠান': { en: 'Send', hi: 'भेजें', ur: 'بھیجیں' },

  // Storefront / Books / Syllabus / Combos
  'কম্বো বান্ডেল প্যাক — বই + ভিডিও কোর্স একসাথে সাশ্রয়ে': {
    en: 'Combo Bundle Packs — Books + Video Courses Together at Savings',
    hi: 'कॉम्बो बंडल पैक — बुक्स + वीडियो कोर्स एक साथ बचत में',
    ur: 'کومبو بنڈل پیک — کتابیں + ویڈیو کورسز ایک ساتھ بچت کے ساتھ',
  },
  'একটি পেমেন্টেই নির্দিষ্ট PDF বই এবং একাধিক পেইড ভিডিও কোর্স সাথে সাথেই আনলক করুন।': {
    en: 'Unlock the selected PDF book and multiple paid video courses instantly with one payment.',
    hi: 'एक ही पेमेंट में चुनी गई PDF बुक और कई पेड वीडियो कोर्स तुरंत अनलॉक करें।',
    ur: 'ایک ہی ادائیگی میں منتخب PDF کتاب اور متعدد پیڈ ویڈیو کورسز فوراً انلاک کریں۔',
  },
  'Al Amin Hardware Academy · অধ্যায়ভিত্তিক সিলেবাস': {
    en: 'Al Amin Hardware Academy · Chapter-wise Syllabus',
    hi: 'Al Amin Hardware Academy · अध्यायवार सिलेबस',
    ur: 'Al Amin Hardware Academy · باب وار نصاب',
  },
  'Hardware Book — সম্পূর্ণ সূচিপত্র (18 Chapters)': {
    en: 'Hardware Book — Complete Syllabus (18 Chapters)',
    hi: 'Hardware Book — संपूर्ण विषय-सूची (18 Chapters)',
    ur: 'Hardware Book — مکمل نصاب (18 Chapters)',
  },
  'Software Book — সম্পূর্ণ সূচিপত্র (12 Chapters)': {
    en: 'Software Book — Complete Syllabus (12 Chapters)',
    hi: 'Software Book — संपूर्ण विषय-सूची (12 Chapters)',
    ur: 'Software Book — مکمل نصاب (12 Chapters)',
  },
  'iPhone Diagnosis & Micro-Soldering — সম্পূর্ণ সূচিপত্র': {
    en: 'iPhone Diagnosis & Micro-Soldering — Complete Syllabus',
    hi: 'iPhone Diagnosis & Micro-Soldering — संपूर्ण विषय-सूची',
    ur: 'iPhone Diagnosis & Micro-Soldering — مکمل نصاب',
  },
  'বইয়ের প্রতিটি অধ্যায়ে প্র্যাকটিক্যাল সার্কিট বিশ্লেষণ, ডায়াগনোসিস ধাপ ও সমাধান।': {
    en: 'Practical circuit analysis, diagnosis steps, and real fault solutions in every chapter.',
    hi: 'किताब के हर अध्याय में प्रैक्टिकल सर्किट विश्लेषण, डायग्नोसिस स्टेप्स और समाधान।',
    ur: 'کتاب کے ہر باب میں عملی سرکٹ تجزیہ، تشخیصی مراحل اور حل۔',
  },
  '1+1 Combo Offer Active: এই বইটির সাথে অপর বইটিও সম্পূর্ণ ফ্রি পাবেন!': {
    en: '1+1 Combo Offer Active: Get the other book completely free with this purchase!',
    hi: '1+1 कॉम्बो ऑफर सक्रिय: इस किताब के साथ दूसरी किताब भी बिल्कुल मुफ्त मिलेगी!',
    ur: '1+1 کومبو آفر فعال: اس کتاب کے ساتھ دوسری کتاب بھی بالکل مفت ملے گی!',
  },
  'আমাদের Android অ্যাপ (APK) ডাউনলোড': {
    en: 'Download our Android App (APK)',
    hi: 'हमारा Android ऐप (APK) डाउनलोड करें',
    ur: 'ہماری Android ایپ (APK) ڈاؤن لوڈ کریں',
  },
  'আমাদের Windows PC অ্যাপ (.EXE)': {
    en: 'Our Windows PC App (.EXE)',
    hi: 'हमारा Windows PC ऐप (.EXE)',
    ur: 'ہماری Windows PC ایپ (.EXE)',
  },
  'আমাদের প্রত্যাশা': {
    en: 'Our Mission',
    hi: 'हमारा उद्देश्य',
    ur: 'ہمارا مقصد',
  },

  // Reviews
  'এখনো কোনো রিভিউ নেই — প্রথম রেটিং ও রিভিউটি আপনিই দিন!': {
    en: 'No reviews yet — be the first to leave a rating and review!',
    hi: 'अभी कोई समीक्षा नहीं है — पहली रेटिंग और समीक्षा आप ही दें!',
    ur: 'ابھی کوئی جائزہ نہیں ہے — پہلی ریٹنگ اور جائزہ آپ ہی دیں!',
  },
  'আপনার অভিজ্ঞতা জানান (১–৫ স্টার রেটিং ও রিভিউ)': {
    en: 'Share your experience (1–5 star rating & review)',
    hi: 'अपना अनुभव साझा करें (1–5 स्टार रेटिंग और समीक्षा)',
    ur: 'اپنا تجربہ شیئر کریں (1–5 اسٹار ریٹنگ اور جائزہ)',
  },
  'আপনার রেটিং ও রিভিউ পরিবর্তন করুন': {
    en: 'Update your rating & review',
    hi: 'अपनी रेटिंग और समीक्षा बदलें',
    ur: 'اپنی ریٹنگ اور جائزہ تبدیل کریں',
  },
  'আপনার রেটিং ও রিভিউ আপডেট হয়েছে।': {
    en: 'Your rating and review have been updated.',
    hi: 'आपकी रेटिंग और समीक्षा अपडेट हो गई है।',
    ur: 'آپ کی ریٹنگ اور جائزہ اپ ڈیٹ ہو گیا ہے۔',
  },
  'ধন্যবাদ! আপনার রেটিং ও রিভিউ প্রকাশিত হয়েছে।': {
    en: 'Thank you! Your rating and review have been published.',
    hi: 'धन्यवाद! आपकी रेटिंग और समीक्षा प्रकाशित हो गई है।',
    ur: 'شکریہ! آپ کی ریٹنگ اور جائزہ شائع کر دیا گیا ہے۔',
  },
  'আপনার রিভিউটি মুছে ফেলা হয়েছে।': {
    en: 'Your review has been deleted.',
    hi: 'आपकी समीक्षा हटा दी गई है।',
    ur: 'آپ کا جائزہ حذف کر دیا گیا ہے۔',
  },
  'রিভিউ লোড করতে সমস্যা হয়েছে।': {
    en: 'Unable to load reviews right now.',
    hi: 'समीक्षाएं लोड करने में समस्या हुई।',
    ur: 'جائزے لوڈ کرنے میں مسئلہ پیش آیا۔',
  },
  'রিভিউ শেয়ার': { en: 'Share Review', hi: 'रिव्यू शेयर करें', ur: 'جائزہ شیئر کریں' },
  'সার্টিফিকেট শেয়ার': { en: 'Share Certificate', hi: 'सर्टिफिकेट शेयर करें', ur: 'سرٹیفکیٹ شیئر کریں' },
  'শিক্ষার্থীদের রেটিং ও রিভিউ দেখুন': {
    en: 'View student ratings & reviews',
    hi: 'छात्रों की रेटिंग और समीक्षाएं देखें',
    ur: 'طلبہ کی ریٹنگز اور جائزے دیکھیں',
  },
  'মতামত লিখুন (ঐচ্ছিক — শুধু স্টার রেটিং দিয়েও সাবমিট করতে পারবেন)...': {
    en: 'Write a comment (optional — you can also submit with a star rating only)...',
    hi: 'अपनी राय लिखें (वैकल्पिक — सिर्फ स्टार रेटिंग देकर भी सबमिट कर सकते हैं)...',
    ur: 'اپنی رائے لکھیں (اختیاری — صرف اسٹار ریٹنگ سے بھی جمع کر سکتے ہیں)...',
  },

  // Remote Desk
  'আপনার ডিভাইস শেয়ার করুন': {
    en: 'Share Your Device',
    hi: 'अपना डिवाइस शेयर करें',
    ur: 'اپنا ڈیوائس شیئر کریں',
  },
  'আপনার ৯ সংখ্যার আইডি (Your ID)': {
    en: 'Your 9-digit ID (Your ID)',
    hi: 'आपकी 9 अंकों की आईडी (Your ID)',
    ur: 'آپ کی 9 ہندسوں کی آئی ڈی (Your ID)',
  },
  'আপনার আইডি': { en: 'Your ID', hi: 'आपकी आईडी', ur: 'آپ کی آئی ڈی' },
  'আইডি কপি': { en: 'Copy ID', hi: 'आईडी कॉपी', ur: 'آئی ڈی کاپی' },
  'আইডি কপি হয়েছে': { en: 'ID Copied', hi: 'आईडी कॉपी हुई', ur: 'آئی ڈی کاپی ہو گئی' },
  'আইডি বসান': { en: 'Paste ID', hi: 'आईडी पेस्ट करें', ur: 'آئی ڈی پیسٹ کریں' },
  'আইডি লিংক': { en: 'ID Link', hi: 'आईडी लिंक', ur: 'آئی ڈی لنک' },
  'Allow Remote Control · এই আইডি ও পিন পার্টনারকে দিন': {
    en: 'Allow Remote Control · Share this ID & PIN with your partner',
    hi: 'Allow Remote Control · यह आईडी और पिन पार्टनर को दें',
    ur: 'Allow Remote Control · یہ آئی ڈی اور پن پارٹنر کو دیں',
  },
  'Control Remote Device · ডেস্কটপ বা মোবাইল থেকে কন্ট্রোল করুন': {
    en: 'Control Remote Device · Connect from desktop or mobile',
    hi: 'Control Remote Device · डेस्कटॉप या मोबाइल से कंट्रोल करें',
    ur: 'Control Remote Device · ڈیسک ٹاپ یا موبائل سے کنٹرول کریں',
  },
  'অনলাইন · রিকোয়েস্টের অপেক্ষায়': {
    en: 'Online · Waiting for request',
    hi: 'ऑनलाइन · अनुरोध की प्रतीक्षा',
    ur: 'آن لائن · درخواست کا انتظار',
  },
  'এক্সেপ্ট ও শেয়ার': { en: 'Accept & Share', hi: 'स्वीकार करें और शेयर करें', ur: 'قبول کریں اور شیئر کریں' },
  'চ্যাট ও ফাইল': { en: 'Chat & Files', hi: 'चैट और फ़ाइलें', ur: 'چیٹ اور فائلیں' },
  'শেয়ার বন্ধ করুন': { en: 'Stop Sharing', hi: 'शेयर बंद करें', ur: 'شیئر بند کریں' },
  'প্রিভিউ দেখান': { en: 'Show Preview', hi: 'प्रीव्यू दिखाएं', ur: 'پریویو دکھائیں' },
  'প্রিভিউ লুকান': { en: 'Hide Preview', hi: 'प्रीव्यू छिपाएं', ur: 'پریویو چھپائیں' },
  'কথা বলার জন্য মাইক্রোফোন চালু রাখুন (Voice Support)': {
    en: 'Keep microphone enabled for voice support',
    hi: 'बातचीत के लिए माइक्रोफोन चालू रखें (Voice Support)',
    ur: 'بات چیت کے لیے مائیکروفون آن رکھیں (Voice Support)',
  },
  'কপি করা টেক্সট, সিরিয়াল বা লিংক সরাসরি দুই ডিভাইসে আদান-প্রদান করুন।': {
    en: 'Exchange copied text, serial numbers, or links directly between both devices.',
    hi: 'कॉपी किया गया टेक्स्ट, सीरियल या लिंक दोनों डिवाइस के बीच सीधे साझा करें।',
    ur: 'کاپی شدہ ٹیکسٹ، سیریل یا لنک دونوں ڈیوائسز کے درمیان براہ راست شیئر کریں۔',
  },
  'আগে যেসব আইডিতে যুক্ত হয়েছেন, সেগুলো দ্রুত ব্যবহারের জন্য এখানে দেখাবে।': {
    en: 'Previously connected IDs will appear here for quick access.',
    hi: 'पहले कनेक्ट की गई आईडी त्वरित उपयोग के लिए यहां दिखेंगी।',
    ur: 'پہلے سے منسلک آئی ڈیز فوری رسائی کے لیے یہاں دکھیں گی۔',
  },
  'এই মোবাইল ব্রাউজারে ফুল স্ক্রিন শেয়ার বন্ধ আছে। তাই': {
    en: 'Full screen sharing is disabled in this mobile browser. Therefore',
    hi: 'इस मोबाइल ब्राउज़र में फुल स्क्रीन शेयर बंद है। इसलिए',
    ur: 'اس موبائل براؤزر میں فل اسکرین شیئر بند ہے۔ اس لیے',
  },
  'P2P সংযোগ তৈরি হচ্ছে...': {
    en: 'Establishing P2P connection...',
    hi: 'P2P कनेक्शन बन रहा है...',
    ur: 'P2P کنکشن بن رہا ہے...',
  },
  'আঁকা': { en: 'Draw', hi: 'ड्रॉ', ur: 'ڈرا' },
  'PiP বন্ধ করুন': { en: 'Close PiP', hi: 'PiP बंद करें', ur: 'PiP بند کریں' },
  'Picture-in-Picture (ভাসমান ছোট স্ক্রিন)': {
    en: 'Picture-in-Picture (Floating Mini Screen)',
    hi: 'Picture-in-Picture (फ़्लोटिंग मिनी स्क्रीन)',
    ur: 'Picture-in-Picture (چھوٹی تیرتی اسکرین)',
  },
  'PiP চালু করা যায়নি। পার্টনারের স্ক্রিন/ভিডিও চালু থাকা অবস্থায় আবার চেষ্টা করুন।': {
    en: 'Could not start PiP. Try again while the partner screen/video is active.',
    hi: 'PiP चालू नहीं हो सका। पार्टनर की स्क्रीन/वीडियो चालू होने पर फिर कोशिश करें।',
    ur: 'PiP شروع نہیں ہو سکا۔ پارٹنر کی اسکرین/ویڈیو آن ہونے پر دوبارہ کوشش کریں۔',
  },
  'অনুমতি বাকি — Allow চাপুন': {
    en: 'Permission pending — tap Allow',
    hi: 'अनुमति बाकी — Allow दबाएं',
    ur: 'اجازت باقی — Allow دبائیں',
  },
  'Allow নোটিফিকেশন': { en: 'Allow Notifications', hi: 'Allow नोटिफिकेशन', ur: 'Allow نوٹیفکیشن' },
  'Admin লাইভ অ্যালার্ট': { en: 'Admin Live Alerts', hi: 'Admin लाइव अलर्ट', ur: 'Admin لائیو الرٹس' },

  // PWA Install Modal
  'অ্যাপ ইতিমধ্যেই ইনস্টল করা আছে': {
    en: 'App is already installed',
    hi: 'ऐप पहले से इंस्टॉल है',
    ur: 'ایپ پہلے ہی انسٹال ہے',
  },
  'আপনি এখন Al Amin Hardware Academy অ্যাপ মুডেই ব্যবহার করছেন।': {
    en: 'You are currently using Al Amin Hardware Academy in app mode.',
    hi: 'आप अभी Al Amin Hardware Academy को ऐप मोड में उपयोग कर रहे हैं।',
    ur: 'آپ اس وقت Al Amin Hardware Academy ایپ موڈ میں استعمال کر رہے ہیں۔',
  },
  'সরাসরি Windows পিসির জন্য আসল .EXE সফটওয়্যার ডাউনলোড করুন।': {
    en: 'Download the official Windows PC .EXE installer directly.',
    hi: 'Windows पीसी के लिए सीधे असली .EXE सॉफ्टवेयर डाउनलोड करें।',
    ur: 'Windows پی سی کے لیے براہ راست اصلی .EXE سافٹ ویئر ڈاؤن لوڈ کریں۔',
  },
  'নিচের বাটনে ক্লিক করলেই ১ ক্লিকে অ্যাপ ইনস্টল হবে।': {
    en: 'Click the button below to install the app in 1 tap.',
    hi: 'नीचे दिए गए बटन पर क्लिक करते ही 1 क्लिक में ऐप इंस्टॉल होगा।',
    ur: 'نیچے دیے گئے بٹن پر کلک کریں اور 1 کلک میں ایپ انسٹال کریں۔',
  },
  'নতুন Chrome / Edge ট্যাবে খুললে ১ ক্লিকেই ইনস্টল হবে': {
    en: 'Open in a new Chrome / Edge tab for 1-click install',
    hi: 'नए Chrome / Edge टैब में खोलने पर 1 क्लिक में इंस्टॉल होगा',
    ur: 'نئے Chrome / Edge ٹیب میں کھولنے پر 1 کلک میں انسٹال ہوگا',
  },
  'মোবাইল এবং Windows PC-তে Al Amin Academy অ্যাপ ইনস্টল করুন': {
    en: 'Install the Al Amin Academy App on Mobile & Windows PC',
    hi: 'मोबाइल और Windows PC पर Al Amin Academy ऐप इंस्टॉल करें',
    ur: 'موبائل اور Windows PC پر Al Amin Academy ایپ انسٹال کریں',
  },
  '১ ক্লিকেই Windows PC (.EXE), Android এবং iPhone-এ অ্যাপ ইনস্টল করে বই, সফটওয়্যার শপ, লাইভ ট্রেনিং ও ভিডিও কোর্স সরাসরি অ্যাপের মতো ব্যবহার করুন।': {
    en: 'Install in 1 click on Windows PC (.EXE), Android & iPhone to access books, shop, live training & video courses like a native app.',
    hi: '1 क्लिक में Windows PC (.EXE), Android और iPhone पर इंस्टॉल करें और किताबें, शॉप, लाइव ट्रेनिंग और वीडियो कोर्स ऐप की तरह चलाएं।',
    ur: '1 کلک میں Windows PC (.EXE)، Android اور iPhone پر انسٹال کریں اور کتابیں، شاپ، لائیو ٹریننگ اور ویڈیو کورسز ایپ کی طرح استعمال کریں۔',
  },
  'কয়েক সেকেন্ডের মধ্যেই ফোনে পূর্ণাঙ্গ অ্যাপ হিসেবে ইনস্টল হয়ে যাবে।': {
    en: 'It will install as a full app on your phone within seconds.',
    hi: 'कुछ ही सेकंड में फोन में पूरा ऐप इंस्टॉल हो जाएगा।',
    ur: 'چند سیکنڈ میں فون پر مکمل ایپ کے طور پر انسٹال ہو جائے گی۔',
  },

  // Auth & Account & Wallet & Orders & Cart
  'আপনার অ্যাকাউন্টে সাইন ইন করুন': {
    en: 'Sign in to your account',
    hi: 'अपने अकाउंट में साइन इन करें',
    ur: 'اپنے اکاؤنٹ میں سائن ان کریں',
  },
  'Google দিয়ে ১-ক্লিকে সাইন ইন করুন': {
    en: 'Sign in with Google in 1 click',
    hi: 'Google से 1-क्लिक में साइन इन करें',
    ur: 'Google سے 1 کلک میں سائن ان کریں',
  },
  'Google দিয়ে Gmail যুক্ত করুন': {
    en: 'Link Gmail with Google',
    hi: 'Google से Gmail जोड़ें',
    ur: 'Google سے Gmail منسلک کریں',
  },
  'Google ১-ক্লিকে ফিরে যান': {
    en: 'Back to 1-click Google Sign In',
    hi: 'Google 1-क्लिक पर वापस जाएं',
    ur: 'Google 1 کلک پر واپس جائیں',
  },
  'Gmail ও পাসওয়ার্ড': { en: 'Gmail & Password', hi: 'Gmail और पासवर्ड', ur: 'Gmail اور پاس ورڈ' },
  'Gmail ঠিকানা': { en: 'Gmail Address', hi: 'Gmail पता', ur: 'Gmail پتہ' },
  'আপনার Gmail': { en: 'Your Gmail', hi: 'आपका Gmail', ur: 'آپ کا Gmail' },
  'আপনার Gmail ঠিকানা': { en: 'Your Gmail Address', hi: 'आपका Gmail पता', ur: 'آپ کا Gmail پتہ' },
  'Gmail ভেরিফিকেশন সম্পন্ন করুন': {
    en: 'Complete Gmail verification',
    hi: 'Gmail सत्यापन पूरा करें',
    ur: 'Gmail تصدیق مکمل کریں',
  },
  'Gmail সাইন-ইন সম্পন্ন করুন': {
    en: 'Complete Gmail sign-in',
    hi: 'Gmail साइन-इन पूरा करें',
    ur: 'Gmail سائن ان مکمل کریں',
  },
  'অ্যাকাউন্ট খুলুন ও ভেরিফাই করুন': {
    en: 'Create Account & Verify',
    hi: 'अकाउंट बनाएं और सत्यापित करें',
    ur: 'اکاؤنٹ بنائیں اور تصدیق کریں',
  },
  'এনক্রিপ্টেড ভেরিফাইড লগইন': {
    en: 'Encrypted verified login',
    hi: 'एन्क्रिप्टेड सत्यापित लॉगिन',
    ur: 'انکرپٹڈ تصدیق شدہ لاگ ان',
  },
  'OTP কোড পাঠান': { en: 'Send OTP Code', hi: 'OTP कोड भेजें', ur: 'OTP کوڈ بھیجیں' },
  'OTP লিংক': { en: 'OTP Link', hi: 'OTP लिंक', ur: 'OTP لنک' },
  'আপনার Gmail ও মোবাইল OTP ভেরিফিকেশন স্ট্যাটাস।': {
    en: 'Your Gmail and mobile OTP verification status.',
    hi: 'आपका Gmail और मोबाइल OTP सत्यापन स्टेटस।',
    ur: 'آپ کی Gmail اور موبائل OTP تصدیق کی حالت۔',
  },
  'আপনার মোবাইল নম্বরটি সফলভাবে ভেরিফাই করা আছে।': {
    en: 'Your mobile number is successfully verified.',
    hi: 'आपका मोबाइल नंबर सफलतापूर्वक सत्यापित है।',
    ur: 'آپ کا موبائل نمبر کامیابی سے تصدیق شدہ ہے۔',
  },
  'আপনার কার্ট এখন খালি': {
    en: 'Your cart is currently empty',
    hi: 'आपका कार्ट अभी खाली है',
    ur: 'آپ کی کارٹ ابھی خالی ہے',
  },
  'আমার রেফারেল কোড যুক্ত রাখুন': {
    en: 'Keep my referral code applied',
    hi: 'मेरा रेफरल कोड लागू रखें',
    ur: 'میرا ریفرل کوڈ لاگو رکھیں',
  },
  'এই লিংক দিয়ে কেউ অর্ডার করলে আপনি ওয়ালেট বোনাস পাবেন।': {
    en: 'You will earn a wallet bonus when someone orders using this link.',
    hi: 'इस लिंक से कोई ऑर्डर करेगा तो आपको वॉलेट बोनस मिलेगा।',
    ur: 'اس لنک سے کسی کے آرڈر کرنے پر آپ کو والٹ بونس ملے گا۔',
  },
  'আপনার সার্চ বা ফিল্টারের সাথে কোনো অর্ডার মেলেনি।': {
    en: 'No orders match your search or filter.',
    hi: 'आपकी खोज या फ़िल्टर से कोई ऑर्डर नहीं मिला।',
    ur: 'آپ کی تلاش یا فلٹر سے کوئی آرڈر نہیں ملا۔',
  },
  'আপনি এখনো লাইভ ট্রেনিংয়ের জন্য কোনো আবেদন জমা দেননি।': {
    en: 'You have not submitted any live training applications yet.',
    hi: 'आपने अभी तक लाइव ट्रेनिंग के लिए कोई आवेदन जमा नहीं किया है।',
    ur: 'آپ نے ابھی تک لائیو ٹریننگ کے لیے کوئی درخواست جمع نہیں کروائی۔',
  },
  'কাস্টম সার্ভিস আবেদন করুন': {
    en: 'Request Custom Service',
    hi: 'कस्टम सर्विस का अनुरोध करें',
    ur: 'کسٹم سروس کی درخواست کریں',
  },
  'আপনার পুরো নাম লিখুন': { en: 'Enter your full name', hi: 'अपना पूरा नाम लिखें', ur: 'اپنا پورا نام لکھیں' },
  'আপনার প্রশ্ন লিখুন...': { en: 'Write your question...', hi: 'अपना प्रश्न लिखें...', ur: 'اپنا سوال لکھیں...' },
  'District / City (জেলা / শহর)': { en: 'District / City', hi: 'जिला / शहर', ur: 'ضلع / شہر' },
  'Full Address (কুরিয়ার ডেলিভারির জন্য)': {
    en: 'Full Address (for courier delivery)',
    hi: 'पूरा पता (कूरियर डिलीवरी के लिए)',
    ur: 'مکمل پتہ (کورئیر ڈیلیوری کے لیے)',
  },
  'Short Bio / Note (ঐচ্ছিক)': { en: 'Short Bio / Note (Optional)', hi: 'छोटा परिचय / नोट (वैकल्पिक)', ur: 'مختصر تعارف / نوٹ (اختیاری)' },
  'Step 1 · শিক্ষার্থীর তথ্য (Student Information)': {
    en: 'Step 1 · Student Information',
    hi: 'Step 1 · छात्र की जानकारी',
    ur: 'Step 1 · طالب علم کی معلومات',
  },
  'TrxID এখানে পেস্ট করুন (e.g. BL94X72M8Q)': {
    en: 'Paste TrxID here (e.g. BL94X72M8Q)',
    hi: 'TrxID यहां पेस्ट करें (उदा. BL94X72M8Q)',
    ur: 'TrxID یہاں پیسٹ کریں (مثلاً BL94X72M8Q)',
  },
  'Clipboard থেকে TrxID পেস্ট করুন': {
    en: 'Paste TrxID from clipboard',
    hi: 'क्लिपबोर्ड से TrxID पेस्ट करें',
    ur: 'کلپ بورڈ سے TrxID پیسٹ کریں',
  },
  'TrxID বা Sender নম্বর দিয়ে ব্যালেন্স চেক...': {
    en: 'Check balance by TrxID or sender number...',
    hi: 'TrxID या सेंडर नंबर से बैलेंस जांचें...',
    ur: 'TrxID یا سینڈر نمبر سے بیلنس چیک کریں...',
  },

  // Contact, Support Chat, Legal, Certificates, Tools
  'MD Al Amin Sarkar-এর সাথে ওয়েবসাইটে সরাসরি লাইভ চ্যাট করুন:': {
    en: 'Chat live on the website directly with MD Al Amin Sarkar:',
    hi: 'MD Al Amin Sarkar से वेबसाइट पर सीधे लाइव चैट करें:',
    ur: 'MD Al Amin Sarkar سے ویب سائٹ پر براہ راست لائیو چیٹ کریں:',
  },
  'MD Al Amin Sarkar-এর সাথে সরাসরি লাইভ চ্যাট, WhatsApp বা ফোনে যোগাযোগ করুন:': {
    en: 'Contact MD Al Amin Sarkar directly via live chat, WhatsApp, or phone:',
    hi: 'MD Al Amin Sarkar से सीधे लाइव चैट, WhatsApp या फोन पर संपर्क करें:',
    ur: 'MD Al Amin Sarkar سے براہ راست لائیو چیٹ، WhatsApp یا فون پر رابطہ کریں:',
  },
  'আপনার সুবিধামতো নিচের যেকোনো একটি মাধ্যমে সরাসরি MD Al Amin Sarkar-এর সাথে কথা বলুন।': {
    en: 'Reach MD Al Amin Sarkar directly using any convenient option below.',
    hi: 'नीचे दिए गए किसी भी माध्यम से सीधे MD Al Amin Sarkar से बात करें।',
    ur: 'نیچے دیے گئے کسی بھی ذریعے سے براہ راست MD Al Amin Sarkar سے بات کریں۔',
  },
  'ওয়েবসাইটে লাইভ চ্যাট করুন': { en: 'Live Chat on Website', hi: 'वेबसाइट पर लाइव चैट करें', ur: 'ویب سائٹ پر لائیو چیٹ کریں' },
  'WhatsApp চ্যাট': { en: 'WhatsApp Chat', hi: 'WhatsApp चैट', ur: 'WhatsApp چیٹ' },
  'WhatsApp-এ যোগাযোগ করুন': { en: 'Contact on WhatsApp', hi: 'WhatsApp पर संपर्क करें', ur: 'WhatsApp پر رابطہ کریں' },
  'WhatsApp-এ TrxID কনফার্মেশন পাঠান': {
    en: 'Send TrxID confirmation on WhatsApp',
    hi: 'WhatsApp पर TrxID पुष्टि भेजें',
    ur: 'WhatsApp پر TrxID تصدیق بھیجیں',
  },
  'অথবা সরাসরি কল বা WhatsApp-এ যোগাযোগ করুন:': {
    en: 'Or contact directly by call or WhatsApp:',
    hi: 'या सीधे कॉल या WhatsApp से संपर्क करें:',
    ur: 'یا براہ راست کال یا WhatsApp پر رابطہ کریں:',
  },
  'কল ও WhatsApp সাপোর্ট:': {
    en: 'Call & WhatsApp Support:',
    hi: 'कॉल और WhatsApp सपोर्ट:',
    ur: 'کال اور WhatsApp سپورٹ:',
  },
  'অফিশিয়াল সার্টিফিকেট যাচাই ও প্রিন্ট পোর্টাল': {
    en: 'Official Certificate Verification & Print Portal',
    hi: 'आधिकारिक सर्टिफिकेट सत्यापन और प्रिंट पोर्टल',
    ur: 'آفیشل سرٹیفکیٹ تصدیق اور پرنٹ پورٹل',
  },
  'Legal Compliance & Lock Removal Policy · আইনগত নীতিমালা': {
    en: 'Legal Compliance & Lock Removal Policy',
    hi: 'कानूनी अनुपालन और लॉक रिमूवल नीति',
    ur: 'قانونی تعمیل اور لاک ریموول پالیسی',
  },
  'Lock Remove & Legal Ownership Notice (আইনগত সতর্কবার্তা):': {
    en: 'Lock Removal & Legal Ownership Notice:',
    hi: 'लॉक रिमूवल और कानूनी स्वामित्व सूचना:',
    ur: 'لاک ریموول اور قانونی ملکیت کا نوٹس:',
  },
  'Web Links (শুধু লেখা ও লিংক)': { en: 'Web Links (Text & Links Only)', hi: 'वेब लिंक (सिर्फ टेक्स्ट और लिंक)', ur: 'ویب لنکس (صرف ٹیکسٹ اور لنک)' },
  'অন্য অ্যাপে শেয়ার করুন': { en: 'Share to Another App', hi: 'अन्य ऐप में शेयर करें', ur: 'دوسری ایپ میں شیئر کریں' },
  'অন্য অ্যাপে সরাসরি শেয়ার করুন': { en: 'Share Directly to Another App', hi: 'सीधे अन्य ऐप में शेयर करें', ur: 'براہ راست دوسری ایپ میں شیئر کریں' },
  'Ready Post Caption (চাইলে এডিট করতে পারবেন)': {
    en: 'Ready Post Caption (editable)',
    hi: 'तैयार पोस्ट कैप्शन (एडिट कर सकते हैं)',
    ur: 'تیار پوسٹ کیپشن (ترمیم ممکن)',
  },
  'PVC কার্ড প্রিন্টের জন্য উচ্চ-রেজোলিউশন Front / Back PNG ডাউনলোড অথবা Print করুন।': {
    en: 'Download high-resolution Front / Back PNG or Print for PVC card printing.',
    hi: 'PVC कार्ड प्रिंट के लिए हाई-रेज़ोल्यूशन Front / Back PNG डाउनलोड या प्रिंट करें।',
    ur: 'PVC کارڈ پرنٹ کے لیے ہائی ریزولوشن Front / Back PNG ڈاؤن لوڈ یا پرنٹ کریں۔',
  },
  'Skip করুন': { en: 'Skip', hi: 'स्किप करें', ur: 'اسکپ کریں' },
  'অ্যাড স্কিপ করে পরের ভিডিও চালু করুন': {
    en: 'Skip ad and play next video',
    hi: 'विज्ञापन स्किप करके अगला वीडियो चलाएं',
    ur: 'اشتہار چھوڑ کر اگلی ویڈیو چلائیں',
  },
  'অর্ডার': { en: 'Order', hi: 'ऑर्डर', ur: 'آرڈر' },
  'অথবা বিকল্প পদ্ধতি': { en: 'Or alternative method', hi: 'या वैकल्पिक तरीका', ur: 'یا متبادل طریقہ' },
  'আসন সংখ্যা:': { en: 'Seats:', hi: 'सीटें:', ur: 'نشستیں:' },
  'আগের অ্যাকাউন্ট': { en: 'Previous Account', hi: 'पिछला अकाउंट', ur: 'پچھلا اکاؤنٹ' },
  'আপনার টাকা সম্পূর্ণ নিরাপদ:': { en: 'Your money is completely safe:', hi: 'आपका पैसा पूरी तरह सुरक्षित है:', ur: 'آپ کی رقم مکمل محفوظ ہے:' },
  'আপনার বর্তমান অভিজ্ঞতা *': { en: 'Your current experience *', hi: 'आपका वर्तमान अनुभव *', ur: 'آپ کا موجودہ تجربہ *' },
  'অ্যাক্সেস সাথে সাথেই আনলক হবে।': { en: 'Access will unlock instantly.', hi: 'एक्सेस तुरंत अनलॉक हो जाएगा।', ur: 'رسائی فوراً انلاک ہو جائے گی۔' },
  'অনুগ্রহ করে আগে ভেরিফাইড Gmail দিয়ে সাইন ইন করুন।': {
    en: 'Please sign in with a verified Gmail first.',
    hi: 'कृपया पहले सत्यापित Gmail से साइन इन करें।',
    ur: 'براہ کرم پہلے تصدیق شدہ Gmail سے سائن ان کریں۔',
  },
  'অনুগ্রহ করে একটি সঠিক স্ক্রিনশট বা ছবি (JPG/PNG) নির্বাচন করুন।': {
    en: 'Please select a valid screenshot or image (JPG/PNG).',
    hi: 'कृपया एक सही स्क्रीनशॉट या फोटो (JPG/PNG) चुनें।',
    ur: 'براہ کرم درست اسکرین شاٹ یا تصویر (JPG/PNG) منتخب کریں۔',
  },
  'অনুগ্রহ করে কমপক্ষে ২ অক্ষরের একটি সঠিক নাম লিখুন।': {
    en: 'Please enter a valid name with at least 2 characters.',
    hi: 'कृपया कम से कम 2 अक्षरों का सही नाम लिखें।',
    ur: 'براہ کرم کم از کم 2 حروف کا درست نام درج کریں۔',
  },
  'আপনার পেমেন্ট তথ্য জমা হয়েছে। অ্যাডমিন যাচাই করে অনুমোদন দিলে আপনার অর্ডার ও অ্যাক্সেস My Orders পেজে চলে আসবে।': {
    en: 'Your payment details have been submitted. Once verified by admin, your order and access will appear in My Orders.',
    hi: 'आपकी पेमेंट जानकारी जमा हो गई है। एडमिन की मंजूरी के बाद आपका ऑर्डर और एक्सेस My Orders में दिखेगा।',
    ur: 'آپ کی ادائیگی کی تفصیلات جمع ہو گئی ہیں۔ ایڈمن کی منظوری کے بعد آپ کا آرڈر اور رسائی My Orders میں نظر آئے گی۔',
  },
  'আপনার ওয়ালেট ব্যালেন্স থেকে পেমেন্ট কেটে অ্যাক্সেস সাথে সাথেই আনলক করা হয়েছে! My Orders থেকে এখনই চালু করতে পারবেন।': {
    en: 'Paid from your wallet balance and unlocked instantly! Launch it now from My Orders.',
    hi: 'वॉलेट बैलेंस से भुगतान होकर तुरंत अनलॉक हो गया! My Orders से अभी शुरू करें।',
    ur: 'والٹ بیلنس سے ادائیگی ہو کر فوراً انلاک ہو گیا! My Orders سے ابھی شروع کریں۔',
  },
  'আপনার ফোনের ব্র্যান্ড ও মডেল লিখুন (যেমন: Samsung A54 বা iPhone 11)।': {
    en: 'Enter your phone brand and model (e.g. Samsung A54 or iPhone 11).',
    hi: 'अपने फोन का ब्रांड और मॉडल लिखें (जैसे: Samsung A54 या iPhone 11)।',
    ur: 'اپنے فون کا برانڈ اور ماڈل لکھیں (مثلاً Samsung A54 یا iPhone 11)۔',
  },
  'কনফার্ম করা সার্ভিস চার্জ (৳) *': {
    en: 'Confirmed Service Charge (৳) *',
    hi: 'पक्का किया गया सर्विस चार्ज (৳) *',
    ur: 'طے شدہ سروس چارج (৳) *',
  },
  'অ্যান্ড্রয়েড মোবাইল হার্ডওয়্যার ও স্কিম্যাটিক রিপেয়ার প্রশিক্ষণ বই': {
    en: 'Android Mobile Hardware & Schematic Repair Training Book',
    hi: 'एंड्रॉइड मोबाइल हार्डवेयर और स्कीमैटिक रिपेयर प्रशिक्षण पुस्तक',
    ur: 'اینڈرائیڈ موبائل ہارڈویئر اور اسکیمیٹک ریپیئر تربیتی کتاب',
  },
  'আইফোন রিপেয়ারিং বেসিক থেকে প্রফেশনাল: ৬টি সার্কিট ডায়াগ্রাম, Panic Full ডিকোডিং ও ৩০টি ভাইভা প্রশ্নোত্তর': {
    en: 'iPhone Repair Basic to Pro: 6 Circuit Diagrams, Panic Full Decoding & 30 Viva Q&As',
    hi: 'आईफोन रिपेयरिंग बेसिक से प्रोफेशनल: 6 सर्किट डायग्राम, Panic Full डिकोडिंग और 30 वाइवा प्रश्नोत्तर',
    ur: 'آئی فون ریپیئرنگ بیسک سے پروفیشنل: 6 سرکٹ ڈایاگرام، Panic Full ڈیکوڈنگ اور 30 وائیوا سوالات',
  },
  '১৫+ বছরের মোবাইল সার্ভিসিং': { en: '15+ years of mobile servicing', hi: '15+ वर्षों का मोबाइल सर्विसिंग', ur: '15+ سالہ موبائل سروسنگ' },
  '৮ বছরের অনলাইন সেবার': { en: '8 years of online service', hi: '8 वर्षों की ऑनलाइन सेवा', ur: '8 سالہ آن لائن سروس' },
  'কাজ ও সাপোর্ট সম্পর্কে জানুন': { en: 'Learn about our work & support', hi: 'काम और सपोर्ट के बारे में जानें', ur: 'کام اور سپورٹ کے بارے میں جانیں' },
  'Member Resources Notice:': { en: 'Member Resources Notice:', hi: 'Member Resources Notice:', ur: 'Member Resources Notice:' },
  'MediaTek, Qualcomm 9008, SPD/Unisoc, Apple 3uTools, eMMC/UFS ISP পিনআউট ও অফিসিয়াল ফার্মওয়্যার লিংক।': {
    en: 'MediaTek, Qualcomm 9008, SPD/Unisoc, Apple 3uTools, eMMC/UFS ISP pinouts & official firmware links.',
    hi: 'MediaTek, Qualcomm 9008, SPD/Unisoc, Apple 3uTools, eMMC/UFS ISP पिनआउट और आधिकारिक फ़र्मवेयर लिंक।',
    ur: 'MediaTek، Qualcomm 9008، SPD/Unisoc، Apple 3uTools، eMMC/UFS ISP پن آؤٹ اور آفیشل فرم ویئر لنکس۔',
  },
};
