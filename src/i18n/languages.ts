export type AppLanguageCode =
  | 'en'
  | 'hi'
  | 'gu'
  | 'mr'
  | 'pa'
  | 'bn'
  | 'ta'
  | 'te'
  | 'kn'
  | 'ml';

export interface LanguagePack {
  code: AppLanguageCode;
  nativeName: string;
  shortLabel: string;
  ttsLang: string;
  fontFamily: string;
  breakingBadge: string;
  defaultTopHeadline: string;
  defaultBottomHeadline: string;
  tickerSuffix: string;
  ui: {
    studioReady: string;
    heroTag: string;
    heroHeading: string;
    heroSub: string;
    blank169: string;
    reels916: string;
    square11: string;
    social45: string;
    channelLabel: string;
    searchPlaceholder: string;
    categoriesTitle: string;
    seeAll: string;
    showLess: string;
    allFormats: string;
    allLanguages: string;
    homeNav: string;
    projectsNav: string;
    favouritesNav: string;
    framesNav: string;
    createBtn: string;
    saveBtn: string;
    exportBtn: string;
  };
  sampleLines: string[];
}

export const LANGUAGE_PACKS: Record<AppLanguageCode, LanguagePack> = {
  en: {
    code: 'en',
    nativeName: 'English',
    shortLabel: 'EN',
    ttsLang: 'en-IN',
    fontFamily: 'Inter',
    breakingBadge: 'BREAKING NEWS',
    defaultTopHeadline: 'LIVE 24x7 • NATIONAL & GLOBAL BREAKING DESK',
    defaultBottomHeadline: 'Major Update: Key announcements & live studio coverage right now',
    tickerSuffix: 'Stay tuned for fastest live updates',
    ui: {
      studioReady: 'Studio Ready',
      heroTag: 'Broadcast News Studio',
      heroHeading: 'Create TV-Grade News Bulletins',
      heroSub: 'live templates • Multi-language headlines, chroma key & audio',
      blank169: 'Blank 16:9 HD',
      reels916: '9:16 Reels',
      square11: '1:1 Square',
      social45: '4:5 Social',
      channelLabel: 'Channel',
      searchPlaceholder: 'Search news, Shorts, Sports, Gujarati, Hindi, Tamil...',
      categoriesTitle: 'Categories',
      seeAll: 'See All',
      showLess: 'Show Less',
      allFormats: 'All Formats',
      allLanguages: 'All Languages',
      homeNav: 'Home',
      projectsNav: 'Projects',
      favouritesNav: 'Saved',
      framesNav: 'Frames',
      createBtn: 'Create Bulletin',
      saveBtn: 'Save',
      exportBtn: 'Export',
    },
    sampleLines: [
      'BREAKING NEWS: Major cabinet decision brings big relief to citizens',
      'LIVE REPORT: High alert across metro stations, heavy security deployed',
      'WEATHER ALERT: IMD forecasts heavy showers & winds over next 48 hours',
      'MARKET PULSE: Sensex & Nifty hit fresh highs led by banking and IT stocks',
      'SPORTS FLASH: Thrilling last-over finish secures dramatic series victory',
      'TECH UPDATE: Next-gen AI tools & smart features roll out nationwide',
    ],
  },

  hi: {
    code: 'hi',
    nativeName: 'हिन्दी',
    shortLabel: 'हिन्दी',
    ttsLang: 'hi-IN',
    fontFamily: 'Noto Sans Devanagari',
    breakingBadge: 'बड़ी खबर',
    defaultTopHeadline: 'LIVE • देश-दुनिया की सबसे बड़ी और ताज़ा खबर',
    defaultBottomHeadline: 'इस वक्त की बड़ी खबर: राजधानी से ताज़ा अपडेट और विशेष विश्लेषण',
    tickerSuffix: 'हर बड़ी खबर के लिए हमारे साथ जुड़े रहें',
    ui: {
      studioReady: 'स्टूडियो तैयार',
      heroTag: 'न्यूज़ ब्रॉडकास्ट स्टूडियो',
      heroHeading: 'टीवी जैसा न्यूज़ बुलेटिन बनाएं',
      heroSub: 'लाइव टेम्पलेट • सभी भाषाओं में हेडलाइन, क्रोमा की और ऑडियो',
      blank169: 'नया 16:9 HD',
      reels916: '9:16 रील्स',
      square11: '1:1 स्क्वायर',
      social45: '4:5 सोशल',
      channelLabel: 'चैनल',
      searchPlaceholder: 'खोजें न्यूज़, स्पोर्ट्स, मौसम, गुजरात, हिन्दी...',
      categoriesTitle: 'श्रेणियां',
      seeAll: 'सभी देखें',
      showLess: 'कम देखें',
      allFormats: 'सभी फॉर्मेट',
      allLanguages: 'सभी भाषाएं',
      homeNav: 'होम',
      projectsNav: 'प्रोजेक्ट्स',
      favouritesNav: 'पसंदीदा',
      framesNav: 'फ्रेम्स',
      createBtn: 'नया बनाएं',
      saveBtn: 'सेव',
      exportBtn: 'एक्सपोर्ट',
    },
    sampleLines: [
      'बड़ी खबर: आम जनता को बड़ी राहत, कैबिनेट बैठक में अहम फैसला मंजूर',
      'लाइव रिपोर्ट: प्रमुख स्थानों पर कड़ी सुरक्षा व्यवस्था, पुलिस बल तैनात',
      'मौसम अलर्ट: अगले 48 घंटों में कई जिलों में तेज बारिश और हवाओं की चेतावनी',
      'बाज़ार अपडेट: शेयर बाजार में जोरदार उछाल, आईटी व बैंकिंग सेक्टर चमके',
      'खेल समाचार: रोमांचक मुकाबले में शानदार जीत, फैंस में जश्न का माहौल',
      'टेक न्यूज़: नए AI फीचर्स और दमदार टेक्नोलॉजी की हुई भारत में लॉन्चिंग',
    ],
  },

  gu: {
    code: 'gu',
    nativeName: 'ગુજરાતી',
    shortLabel: 'ગુજરાતી',
    ttsLang: 'gu-IN',
    fontFamily: 'Noto Sans Gujarati',
    breakingBadge: 'તાજા સમાચાર',
    defaultTopHeadline: 'LIVE • ગુજરાત અને દેશ-વિદેશના સૌથી ઝડપી સમાચાર',
    defaultBottomHeadline: 'મોટા સમાચાર: મહત્વના નિર્ણયો અને ગ્રાઉન્ડ રિપોર્ટ જુઓ લાઇવ',
    tickerSuffix: 'સૌથી ઝડપી સમાચાર માટે જોડાયેલા રહો',
    ui: {
      studioReady: 'સ્ટુડિયો તૈયાર',
      heroTag: 'ગુજરાતી ન્યૂઝ સ્ટુડિયો',
      heroHeading: 'ટીવી જેવા સમાચાર બુલેટિન બનાવો',
      heroSub: 'લાઇવ ટેમ્પલેટ્સ • ગુજરાતી, હિન્દી અને અંગ્રેજી સપોર્ટ',
      blank169: 'નવું 16:9 HD',
      reels916: '9:16 રીલ્સ',
      square11: '1:1 સ્ક્વેર',
      social45: '4:5 સોશિયલ',
      channelLabel: 'ચેનલ',
      searchPlaceholder: 'શોધો સમાચાર, હવામાન, ક્રિકેટ, ગુજરાતી...',
      categoriesTitle: 'શ્રેણીઓ',
      seeAll: 'બધું જુઓ',
      showLess: 'ઓછું જુઓ',
      allFormats: 'બધા ફોર્મેટ',
      allLanguages: 'બધી ભાષાઓ',
      homeNav: 'હોમ',
      projectsNav: 'પ્રોજેક્ટ્સ',
      favouritesNav: 'સેવ કરેલ',
      framesNav: 'ફ્રેમ્સ',
      createBtn: 'નવું બનાવો',
      saveBtn: 'સેવ',
      exportBtn: 'એક્સપોર્ટ',
    },
    sampleLines: [
      'તાજા સમાચાર: જનતા માટે મોટા રાહતના સમાચાર, સરકારનો મહત્વનો નિર્ણય',
      'લાઇવ રિપોર્ટ: શહેરના મુખ્ય વિસ્તારોમાં પોલીસ બંદોબસ્ત સઘન બનાવાયો',
      'હવામાન એલર્ટ: આગામી 48 કલાકમાં રાજ્યમાં ગાજવીજ સાથે ભારે વરસાદની આગાહી',
      'બજાર સમાચાર: શેરબજારમાં તેજીનો માહોલ, સોના-ચાંદીના ભાવમાં મોટો ઉછાળો',
      'સ્પોર્ટ્સ ન્યૂઝ: રોમાંચક મેચમાં શાનદાર વિજય, ક્રિકેટ ચાહકોમાં ઉત્સાહ',
      'ભરતી અપડેટ: યુવાનો માટે સરકારી નોકરી અને પરીક્ષાની નવી તારીખ જાહેર',
    ],
  },

  mr: {
    code: 'mr',
    nativeName: 'मराठी',
    shortLabel: 'मराठी',
    ttsLang: 'mr-IN',
    fontFamily: 'Noto Sans Devanagari',
    breakingBadge: 'मोठी बातमी',
    defaultTopHeadline: 'LIVE • महाराष्ट्र आणि देशातील सर्वात वेगवान बातम्या',
    defaultBottomHeadline: 'ताज्या बातम्या: मुख्य घडामोडी आणि थेट प्रक्षेपण पहा आत्ताच',
    tickerSuffix: 'ताज्या घडामोडींसाठी पाहत राहा',
    ui: {
      studioReady: 'स्टुडिओ सज्ज',
      heroTag: 'मराठी न्यूज स्टुडिओ',
      heroHeading: 'टीव्हीसारखे न्यूज बुलेटिन बनवा',
      heroSub: 'लाइव्ह टेम्पलेट्स • मराठी, हिंदी व इंग्लिश सपोर्ट',
      blank169: 'नवीन 16:9 HD',
      reels916: '9:16 रील्स',
      square11: '1:1 स्क्वेअर',
      social45: '4:5 सोशल',
      channelLabel: 'चॅनेल',
      searchPlaceholder: 'शोधा बातम्या, हवामान, क्रीडा, मराठी...',
      categoriesTitle: 'विभाग',
      seeAll: 'सर्व पहा',
      showLess: 'कमी पहा',
      allFormats: 'सर्व फॉरमॅट',
      allLanguages: 'सर्व भाषा',
      homeNav: 'होम',
      projectsNav: 'प्रोजेक्ट्स',
      favouritesNav: 'जतन केलेले',
      framesNav: 'फ्रेम्स',
      createBtn: 'नवीन बनवा',
      saveBtn: 'सेव्ह',
      exportBtn: 'एक्सपोर्ट',
    },
    sampleLines: [
      'मोठी बातमी: मंत्रिमंडळ बैठकीत सर्वसामान्यांसाठी अत्यंत महत्त्वाचा निर्णय जाहीर',
      'थेट प्रक्षेपण: राज्यातील प्रमुख शहरांमध्ये कडक सुरक्षा व्यवस्था तैनात',
      'हवामान अंदाज: पुढील ४८ तासांत मुसळधार पावसाचा इशारा, सतर्कतेचे आवाहन',
      'बाजारभाव: शेअर बाजारात जोरदार तेजी, सोन्याचे दर नव्या उच्चांकावर',
      'क्रीडा वार्ता: अटीतटीच्या सामन्यात शानदार विजय, चाहत्यांचा जल्लोष',
      'नोकरी अपडेट: स्पर्धा परीक्षा आणि नव्या सरकारी भरतीची अधिकृत घोषणा',
    ],
  },

  pa: {
    code: 'pa',
    nativeName: 'ਪੰਜਾਬੀ',
    shortLabel: 'ਪੰਜਾਬੀ',
    ttsLang: 'pa-IN',
    fontFamily: 'Noto Sans Gurmukhi',
    breakingBadge: 'ਵੱਡੀ ਖ਼ਬਰ',
    defaultTopHeadline: 'LIVE • ਪੰਜਾਬ ਅਤੇ ਦੇਸ਼-ਵਿਦੇਸ਼ ਦੀਆਂ ਤਾਜ਼ਾ ਖ਼ਬਰਾਂ',
    defaultBottomHeadline: 'ਇਸ ਵੇਲੇ ਦੀ ਵੱਡੀ ਖ਼ਬਰ: ਮੁੱਖ ਅਪਡੇਟ ਅਤੇ ਖ਼ਾਸ ਰਿਪੋਰਟ ਲਾਈਵ ਦੇਖੋ',
    tickerSuffix: 'ਤਾਜ਼ਾ ਖ਼ਬਰਾਂ ਲਈ ਸਾਡੇ ਨਾਲ ਜੁੜੇ ਰਹੋ',
    ui: {
      studioReady: 'ਸਟੂਡੀਓ ਤਿਆਰ',
      heroTag: 'ਪੰਜਾਬੀ ਨਿਊਜ਼ ਸਟੂਡੀਓ',
      heroHeading: 'ਟੀਵੀ ਵਰਗੇ ਨਿਊਜ਼ ਬੁਲੇਟਿਨ ਬਣਾਓ',
      heroSub: 'ਲਾਈਵ ਟੈਂਪਲੇਟ • ਸਾਰੀਆਂ ਭਾਸ਼ਾਵਾਂ ਵਿੱਚ ਖ਼ਬਰਾਂ',
      blank169: 'ਨਵਾਂ 16:9 HD',
      reels916: '9:16 ਰੀਲਜ਼',
      square11: '1:1 ਸਕੁਏਅਰ',
      social45: '4:5 ਸੋਸ਼ਲ',
      channelLabel: 'ਚੈਨਲ',
      searchPlaceholder: 'ਖ਼ਬਰਾਂ, ਖੇਡਾਂ, ਮੌਸਮ, ਪੰਜਾਬੀ ਲੱਭੋ...',
      categoriesTitle: 'ਸ਼੍ਰੇਣੀਆਂ',
      seeAll: 'ਸਭ ਦੇਖੋ',
      showLess: 'ਘੱਟ ਦੇਖੋ',
      allFormats: 'ਸਾਰੇ ਫਾਰਮੈਟ',
      allLanguages: 'ਸਾਰੀਆਂ ਭਾਸ਼ਾਵਾਂ',
      homeNav: 'ਹੋਮ',
      projectsNav: 'ਪ੍ਰੋਜੈਕਟ',
      favouritesNav: 'ਸੇਵ ਕੀਤੇ',
      framesNav: 'ਫਰੇਮ',
      createBtn: 'ਨਵਾਂ ਬਣਾਓ',
      saveBtn: 'ਸੇਵ',
      exportBtn: 'ਐਕਸਪੋਰਟ',
    },
    sampleLines: [
      'ਵੱਡੀ ਖ਼ਬਰ: ਲੋਕਾਂ ਨੂੰ ਵੱਡੀ ਰਾਹਤ, ਕੈਬਨਿਟ ਮੀਟਿੰਗ ਵਿੱਚ ਅਹਿਮ ਫੈਸਲਾ ਮਨਜ਼ੂਰ',
      'ਲਾਈਵ ਰਿਪੋਰਟ: ਮੁੱਖ ਥਾਵਾਂ ਤੇ ਸੁਰੱਖਿਆ ਦੇ ਸਖ਼ਤ ਪ੍ਰਬੰਧ, ਪੁਲਿਸ ਤਾਇਨਾਤ',
      'ਮੌਸਮ ਅਲਰਟ: ਅਗਲੇ 48 ਘੰਟਿਆਂ ਵਿੱਚ ਤੇਜ਼ ਹਵਾਵਾਂ ਅਤੇ ਭਾਰੀ ਮੀਂਹ ਦੀ ਚੇਤਾਵਨੀ',
      'ਮੰਡੀ ਭਾਅ: ਸ਼ੇਅਰ ਬਾਜ਼ਾਰ ਵਿੱਚ ਜ਼ਬਰਦਸਤ ਉਛਾਲ, ਸੋਨੇ-ਚਾਂਦੀ ਦੇ ਰੇਟ ਵਧੇ',
      'ਖੇਡ ਜਗਤ: ਰੋਮਾਂਚਕ ਮੈਚ ਵਿੱਚ ਸ਼ਾਨਦਾਰ ਜਿੱਤ, ਪ੍ਰਸ਼ੰਸਕਾਂ ਵਿੱਚ ਖੁਸ਼ੀ ਦੀ ਲਹਿਰ',
      'ਨੌਕਰੀ ਅਪਡੇਟ: ਨਵੀਂ ਸਰਕਾਰੀ ਭਰਤੀ ਅਤੇ ਪ੍ਰੀਖਿਆ ਦੀਆਂ ਤਰੀਕਾਂ ਦਾ ਐਲਾਨ',
    ],
  },

  bn: {
    code: 'bn',
    nativeName: 'বাংলা',
    shortLabel: 'বাংলা',
    ttsLang: 'bn-IN',
    fontFamily: 'Noto Sans Bengali',
    breakingBadge: 'বড় খবর',
    defaultTopHeadline: 'LIVE • বাংলা ও দেশের সবচেয়ে দ্রুত তাজা খবর',
    defaultBottomHeadline: 'এই মুহূর্তের বড় খবর: সরাসরি স্টুডিও থেকে বিস্তারিত আপডেট দেখুন',
    tickerSuffix: 'প্রতিটি তাজা খবরের জন্য সাথে থাকুন',
    ui: {
      studioReady: 'স্টুডিও প্রস্তুত',
      heroTag: 'বাংলা নিউজ স্টুডিও',
      heroHeading: 'টিভি মানের নিউজ বুলেটিন তৈরি করুন',
      heroSub: 'লাইভ টেমপ্লেট • বাংলা, হিন্দি এবং ইংরেজি সাপোর্ট',
      blank169: 'নতুন 16:9 HD',
      reels916: '9:16 রিলস',
      square11: '1:1 স্কয়ার',
      social45: '4:5 সোশ্যাল',
      channelLabel: 'চ্যানেল',
      searchPlaceholder: 'খবর, খেলা, আবহাওয়া, বাংলা খুঁজুন...',
      categoriesTitle: 'বিভাগসমূহ',
      seeAll: 'সব দেখুন',
      showLess: 'কম দেখুন',
      allFormats: 'সব ফরম্যাট',
      allLanguages: 'সব ভাষা',
      homeNav: 'হোম',
      projectsNav: 'প্রজেক্ট',
      favouritesNav: 'সেভড',
      framesNav: 'ফ্রেম',
      createBtn: 'তৈরি করুন',
      saveBtn: 'সেভ',
      exportBtn: 'এক্সপোর্ট',
    },
    sampleLines: [
      'বড় খবর: সাধারণ মানুষের জন্য বড় স্বস্তির সিদ্ধান্ত, নতুন প্রকল্পের ঘোষণা',
      'সরাসরি রিপোর্ট: শহরের গুরুত্বপূর্ণ এলাকায় কড়া নিরাপত্তা ব্যবস্থা জারি',
      'আবহাওয়ার খবর: আগামী ৪৮ ঘণ্টায় ঝোড়ো হাওয়া ও ভারী বৃষ্টির সতর্কতা',
      'বাজার দর: শেয়ার বাজারে বড় উত্থান, সোনা ও রুপোর দামে নতুন রেকর্ড',
      'খেলার খবর: রোমাঞ্চকর ম্যাচে দারুণ জয়, উল্লাসে মাতল সমর্থকরা',
      'চাকরির খবর: সরকারি নিয়োগ ও পরীক্ষার নতুন সময়সূচি প্রকাশ',
    ],
  },

  ta: {
    code: 'ta',
    nativeName: 'தமிழ்',
    shortLabel: 'தமிழ்',
    ttsLang: 'ta-IN',
    fontFamily: 'Noto Sans Tamil',
    breakingBadge: 'அவசர செய்தி',
    defaultTopHeadline: 'LIVE • தமிழ்நாடு மற்றும் தேசிய முக்கிய செய்திகள்',
    defaultBottomHeadline: 'முக்கிய செய்தி: நேரலை செய்தி மற்றும் விரிவான அலசல் இப்போது காண்க',
    tickerSuffix: 'விரைவான செய்திகளுக்கு இணைந்திருங்கள்',
    ui: {
      studioReady: 'ஸ்டுடியோ தயார்',
      heroTag: 'தமிழ் செய்தி ஸ்டுடியோ',
      heroHeading: 'டிவி தர செய்தி புல்லட்டின் உருவாக்கவும்',
      heroSub: 'லைவ் டெம்ப்ளேட்கள் • தமிழ் மற்றும் அனைத்து இந்திய மொழிகள்',
      blank169: 'புதிய 16:9 HD',
      reels916: '9:16 ரீல்ஸ்',
      square11: '1:1 சதுரம்',
      social45: '4:5 சோஷியல்',
      channelLabel: 'சேனல்',
      searchPlaceholder: 'செய்திகள், விளையாட்டு, வானிலை தேடுக...',
      categoriesTitle: 'பிரிவுகள்',
      seeAll: 'அனைத்தும்',
      showLess: 'சுருக்குக',
      allFormats: 'அனைத்து வடிவம்',
      allLanguages: 'அனைத்து மொழி',
      homeNav: 'முகப்பு',
      projectsNav: 'திட்டங்கள்',
      favouritesNav: 'சேமித்தவை',
      framesNav: 'பிரேம்கள்',
      createBtn: 'உருவாக்கு',
      saveBtn: 'சேமி',
      exportBtn: 'ஏற்றுமதி',
    },
    sampleLines: [
      'அவசர செய்தி: பொதுமக்களுக்கு பெரும் நிவாரணம் தரும் முக்கிய அறிவிப்பு வெளியீடு',
      'நேரலை அறிக்கை: முக்கிய நகரங்களில் பாதுகாப்பு பலப்படுத்தப்பட்டுள்ளது',
      'வானிலை எச்சரிக்கை: அடுத்த 48 மணி நேரத்தில் பலத்த காற்று மற்றும் மழை வாய்ப்பு',
      'வணிக செய்தி: பங்குச் சந்தையில் புதிய உச்சம், தங்கம் விலை நிலவரம் இதோ',
      'விளையாட்டு: விறுவிறுப்பான போட்டியில் அபார வெற்றி, ரசிகர்கள் கொண்டாட்டம்',
      'வேலைவாய்ப்பு: அரசுப் பணிகள் மற்றும் தேர்வு முடிவுகள் குறித்த முக்கிய அறிவிப்பு',
    ],
  },

  te: {
    code: 'te',
    nativeName: 'తెలుగు',
    shortLabel: 'తెలుగు',
    ttsLang: 'te-IN',
    fontFamily: 'Noto Sans Telugu',
    breakingBadge: 'బ్రేకింగ్ న్యూస్',
    defaultTopHeadline: 'LIVE • తెలుగు రాష్ట్రాలు మరియు జాతీయ ప్రధాన వార్తలు',
    defaultBottomHeadline: 'తాజా వార్త: ముఖ్య ప్రకటనలు మరియు లైవ్ గ్రౌండ్ రిపోర్ట్ చూడండి',
    tickerSuffix: 'తాజా సమాచారం కోసం చూస్తూనే ఉండండి',
    ui: {
      studioReady: 'స్టూడియో సిద్ధం',
      heroTag: 'తెలుగు న్యూస్ స్టూడియో',
      heroHeading: 'టీవీ స్థాయి న్యూస్ బులెటిన్ రూపొందించండి',
      heroSub: 'లైవ్ టెంప్లేట్స్ • తెలుగు మరియు అన్ని భారతీయ భాషలు',
      blank169: 'కొత్త 16:9 HD',
      reels916: '9:16 రీల్స్',
      square11: '1:1 స్క్వేర్',
      social45: '4:5 సోషల్',
      channelLabel: 'ఛానల్',
      searchPlaceholder: 'వార్తలు, క్రీడలు, వాతావరణం వెతకండి...',
      categoriesTitle: 'విభాగాలు',
      seeAll: 'అన్నీ చూడండి',
      showLess: 'తక్కువ చూడండి',
      allFormats: 'అన్ని ఫార్మాట్లు',
      allLanguages: 'అన్ని భాషలు',
      homeNav: 'హోమ్',
      projectsNav: 'ప్రాజెక్ట్స్',
      favouritesNav: 'సేవ్ చేసినవి',
      framesNav: 'ఫ్రేమ్స్',
      createBtn: 'కొత్తది చేయి',
      saveBtn: 'సేవ్',
      exportBtn: 'ఎక్స్‌పోర్ట్',
    },
    sampleLines: [
      'బ్రేకింగ్ న్యూస్: ప్రజలకు భారీ ఊరటనిచ్చే కీలక నిర్ణయం ప్రకటించిన ప్రభుత్వం',
      'లైవ్ రిపోర్ట్: ప్రధాన కూడళ్ల వద్ద కట్టుదిట్టమైన భద్రత, ప్రత్యేక నిఘా',
      'వాతావరణ హెచ్చరిక: రానున్న 48 గంటల్లో పలు జిల్లాల్లో భారీ వర్షాలు',
      'మార్కెట్ అప్‌డేట్: స్టాక్ మార్కెట్లో భారీ లాభాలు, బంగారం ధరల్లో మార్పులు',
      'క్రీడా వార్త: ఉత్కంఠభరిత మ్యాచ్‌లో అద్భుత విజయం, అభిమానుల సంబరాలు',
      'ఉద్యోగ సమాచారం: కొత్త ప్రభుత్వ ఉద్యోగాలు మరియు పరీక్షల తేదీల విడుదల',
    ],
  },

  kn: {
    code: 'kn',
    nativeName: 'ಕನ್ನಡ',
    shortLabel: 'ಕನ್ನಡ',
    ttsLang: 'kn-IN',
    fontFamily: 'Noto Sans Kannada',
    breakingBadge: 'ಮುಖ್ಯ ಸುದ್ದಿ',
    defaultTopHeadline: 'LIVE • ಕರ್ನಾಟಕ ಮತ್ತು ರಾಷ್ಟ್ರೀಯ ಪ್ರಮುಖ ಸುದ್ದಿಗಳು',
    defaultBottomHeadline: 'ಈ ಕ್ಷಣದ ದೊಡ್ಡ ಸುದ್ದಿ: ನೇರ ಪ್ರಸಾರ ಮತ್ತು ಸಂಪೂರ್ಣ ವಿಶ್ಲೇಷಣೆ ನೋಡಿ',
    tickerSuffix: 'ಕ್ಷಣಕ್ಷಣದ ಸುದ್ದಿಗಾಗಿ ನೋಡುತ್ತಿರಿ',
    ui: {
      studioReady: 'ಸ್ಟುಡಿಯೋ ಸಿದ್ಧ',
      heroTag: 'ಕನ್ನಡ ನ್ಯೂಸ್ ಸ್ಟುಡಿಯೋ',
      heroHeading: 'ಟಿವಿ ಮಟ್ಟದ ಸುದ್ದಿ ಬುಲೆಟಿನ್ ರಚಿಸಿ',
      heroSub: 'ಲೈವ್ ಟೆಂಪ್ಲೇಟ್‌ಗಳು • ಎಲ್ಲಾ ಭಾರತೀಯ ಭಾಷೆಗಳಿಗೆ ಬೆಂಬಲ',
      blank169: 'ಹೊಸ 16:9 HD',
      reels916: '9:16 ರೀಲ್ಸ್',
      square11: '1:1 ಸ್ಕ್ವೇರ್',
      social45: '4:5 ಸೋಶಿಯಲ್',
      channelLabel: 'ಚಾನೆಲ್',
      searchPlaceholder: 'ಸುದ್ದಿ, ಕ್ರೀಡೆ, ಹವಾಮಾನ ಹುಡುಕಿ...',
      categoriesTitle: 'ವಿಭಾಗಗಳು',
      seeAll: 'ಎಲ್ಲಾ ನೋಡಿ',
      showLess: 'ಕಡಿಮೆ ನೋಡಿ',
      allFormats: 'ಎಲ್ಲಾ ಫಾರ್ಮ್ಯಾಟ್',
      allLanguages: 'ಎಲ್ಲಾ ಭಾಷೆಗಳು',
      homeNav: 'ಹೋಮ್',
      projectsNav: 'ಪ್ರಾಜೆಕ್ಟ್‌ಗಳು',
      favouritesNav: 'ಉಳಿಸಿದವು',
      framesNav: 'ಫ್ರೇಮ್‌ಗಳು',
      createBtn: 'ಹೊಸದು ರಚಿಸಿ',
      saveBtn: 'ಉಳಿಸಿ',
      exportBtn: 'ರಫ್ತು',
    },
    sampleLines: [
      'ಮುಖ್ಯ ಸುದ್ದಿ: ಸಾರ್ವಜನಿಕರಿಗೆ ಭರ್ಜರಿ ಸಿಹಿಸುದ್ದಿ, ಸಚಿವ ಸಂಪುಟದ ಮಹತ್ವದ ತೀರ್ಮಾನ',
      'ನೇರ ವರದಿ: ನಗರದ ಪ್ರಮುಖ ಸ್ಥಳಗಳಲ್ಲಿ ಬಿಗಿ ಪೊಲೀಸ್ ಬಂದೋಬಸ್ತ್ ನಿಯೋಜನೆ',
      'ಹವಾಮಾನ ಎಚ್ಚರಿಕೆ: ಮುಂದಿನ 48 ಗಂಟೆಗಳಲ್ಲಿ ಭಾರಿ ಮಳೆ ಮತ್ತು ಗಾಳಿಯ ಮುನ್ಸೂಚನೆ',
      'ಮಾರುಕಟ್ಟೆ ಸುದ್ದಿ: ಷೇರು ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ ಭಾರಿ ಏರಿಕೆ, ಚಿನ್ನದ ದರದಲ್ಲಿ ಬದಲಾವಣೆ',
      'ಕ್ರೀಡಾ ಸುದ್ದಿ: ರೋಚಕ ಪಂದ್ಯದಲ್ಲಿ ಭರ್ಜರಿ ಗೆಲುವು, ಅಭಿಮಾನಿಗಳ ಸಂಭ್ರಮ',
      'ಉದ್ಯೋಗ ಮಾಹಿತಿ: ಸರ್ಕಾರಿ ಹುದ್ದೆಗಳ ನೇಮಕಾತಿ ಮತ್ತು ಪರೀಕ್ಷಾ ವೇಳಾಪಟ್ಟಿ ಪ್ರಕಟ',
    ],
  },

  ml: {
    code: 'ml',
    nativeName: 'മലയാളം',
    shortLabel: 'മലയാളം',
    ttsLang: 'ml-IN',
    fontFamily: 'Noto Sans Malayalam',
    breakingBadge: 'പ്രധാന വാർത്ത',
    defaultTopHeadline: 'LIVE • കേരളത്തിലെയും രാജ്യത്തെയും പ്രധാന വാർത്തകൾ',
    defaultBottomHeadline: 'പ്രധാന വാർത്ത: തത്സമയ റിപ്പോർട്ടും വിശദാംശങ്ങളും ഇപ്പോൾ കാണാം',
    tickerSuffix: 'ഏറ്റവും പുതിയ വാർത്തകൾക്കായി തുടരുക',
    ui: {
      studioReady: 'സ്റ്റുഡിയോ തയ്യാർ',
      heroTag: 'മലയാളം ന്യൂസ് സ്റ്റുഡിയോ',
      heroHeading: 'ടിവി നിലവാരമുള്ള വാർത്താ ബുള്ളറ്റിൻ നിർമ്മിക്കൂ',
      heroSub: 'ലൈവ് ടെംപ്ലേറ്റുകൾ • എല്ലാ ഇന്ത്യൻ ഭാഷകളിലും പിന്തുണ',
      blank169: 'പുതിയ 16:9 HD',
      reels916: '9:16 റീൽസ്',
      square11: '1:1 സ്ക്വയർ',
      social45: '4:5 സോഷ്യൽ',
      channelLabel: 'ചാനൽ',
      searchPlaceholder: 'വാർത്തകൾ, കായികം, കാലാവസ്ഥ തിരയുക...',
      categoriesTitle: 'വിഭാഗങ്ങൾ',
      seeAll: 'എല്ലാം കാണുക',
      showLess: 'ചുരുക്കുക',
      allFormats: 'എല്ലാ ഫോർമാറ്റും',
      allLanguages: 'എല്ലാ ഭാഷകളും',
      homeNav: 'ഹോം',
      projectsNav: 'പ്രോജക്ടുകൾ',
      favouritesNav: 'സേവ് ചെയ്തവ',
      framesNav: 'ഫ്രെയിമുകൾ',
      createBtn: 'നിർമ്മിക്കുക',
      saveBtn: 'സേവ്',
      exportBtn: 'എക്സ്പോർട്ട്',
    },
    sampleLines: [
      'പ്രധാന വാർത്ത: പൊതുജനങ്ങൾക്ക് വലിയ ആശ്വാസമായി മന്ത്രിസഭയുടെ സുപ്രധാന തീരുമാനം',
      'തത്സമയ റിപ്പോർട്ട്: പ്രധാന കേന്ദ്രങ്ങളിൽ സുരക്ഷ ശക്തമാക്കി പോലീസ് വിന്യാസം',
      'കാലാവസ്ഥാ മുന്നറിയിപ്പ്: അടുത്ത 48 മണിക്കൂറിൽ ശക്തമായ മഴയ്ക്കും കാറ്റിനും സാധ്യത',
      'വിപണി വാർത്ത: ഓഹരി വിപണിയിൽ കുതിപ്പ്, സ്വർണവിലയിൽ മാറ്റം',
      'കായിക വാർത്ത: ആവേശകരമായ മത്സരത്തിൽ തകർപ്പൻ വിജയം, ആരാധകർ ആഘോഷത്തിൽ',
      'തൊഴിൽ വാർത്ത: പുതിയ സർക്കാർ നിയമന വിജ്ഞാപനവും പരീക്ഷാ തീയതിയും പുറത്തിറങ്ങി',
    ],
  },
};

export const ALL_LANGUAGE_CODES: AppLanguageCode[] = [
  'en',
  'hi',
  'gu',
  'mr',
  'pa',
  'bn',
  'ta',
  'te',
  'kn',
  'ml',
];

const APP_LANG_KEY = 'news-banno-app-lang-v1';

export function getSavedAppLanguage(): AppLanguageCode {
  try {
    const val = localStorage.getItem(APP_LANG_KEY) as AppLanguageCode | null;
    if (val && val in LANGUAGE_PACKS) return val;
  } catch {
    // ignore storage read error
  }
  return 'en';
}

export function setSavedAppLanguage(code: AppLanguageCode): void {
  try {
    localStorage.setItem(APP_LANG_KEY, code);
  } catch {
    // ignore storage write error
  }
}

export function detectTextLanguage(text: string): AppLanguageCode | null {
  if (/[\u0A80-\u0AFF]/.test(text)) return 'gu';
  if (/[\u0A00-\u0A7F]/.test(text)) return 'pa';
  if (/[\u0980-\u09FF]/.test(text)) return 'bn';
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta';
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te';
  if (/[\u0C80-\u0CFF]/.test(text)) return 'kn';
  if (/[\u0D00-\u0D7F]/.test(text)) return 'ml';
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  return null;
}
