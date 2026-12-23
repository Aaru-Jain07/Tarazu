// 13 Indian languages + English. Missing keys fall back to English per key, never a broken key on screen.
export const LANGS = [
  ['en', 'English'], ['hi', 'हिन्दी'], ['mr', 'मराठी'], ['bn', 'বাংলা'], ['te', 'తెలుగు'], ['ta', 'தமிழ்'], ['gu', 'ગુજરાતી'],
  ['ur', 'اردو'], ['kn', 'ಕನ್ನಡ'], ['or', 'ଓଡ଼ିଆ'], ['ml', 'മലയാളം'], ['pa', 'ਪੰਜਾਬੀ'], ['as', 'অসমীয়া'],
];
export const SPEECH = { en: 'en-IN', hi: 'hi-IN', mr: 'mr-IN', bn: 'bn-IN', te: 'te-IN', ta: 'ta-IN', gu: 'gu-IN', ur: 'ur-IN', kn: 'kn-IN', or: 'or-IN', ml: 'ml-IN', pa: 'pa-IN', as: 'as-IN' };
const D = {
  en: { nav_home: 'Home', nav_features: 'Features', nav_how: 'How it works', nav_faq: 'FAQ', cta_try: 'Try the live demo', cta_how: 'See how it works',
    kicker: 'AI for kirana shops · 13 Indian languages', tagline: 'Har hisaab, barabar.', hero_sub: 'Speak your khata in your own language. Tarazu writes it down, tells you what to restock and how much, shows whose udhaar is safe, and keeps a record nobody can quietly change.',
    a1: 'Bolo khata', a1s: 'Say it like you say it. Tarazu writes it.', a2: 'Stock, as a range', a2s: 'Not "order 4". "You will sell 91 to 108, order 4 to be safe."',
    a3: 'Bharosa score', a3s: 'Whose udhaar is safe, and why, in plain words.', a4: 'Pakka khata', a4s: 'A khata that shows if anyone edits it, and a passbook for your bank.',
    tab_bolo: 'Bolo khata', tab_stock: 'Stock', tab_udhaar: 'Udhaar', tab_pakka: 'Pakka khata', mic: 'Tap and speak', save: 'Save to khata', readback: 'Read it back',
    munim_hi: 'Namaste! I am Munim ji. Shall I tell you whose udhaar is pending the longest, or what to restock today?', lang: 'Language', demo_t: 'Try it on a sample shop', skip: 'Skip', sound: 'Tap for sound' },
  hi: { nav_home: 'होम', nav_features: 'फ़ीचर', nav_how: 'कैसे काम करता है', nav_faq: 'सवाल-जवाब', cta_try: 'लाइव डेमो आज़माएँ', cta_how: 'कैसे काम करता है',
    kicker: 'किराना दुकानों के लिए AI · 13 भारतीय भाषाएँ', tagline: 'हर हिसाब, बराबर।', hero_sub: 'अपनी भाषा में बोलकर खाता लिखिए। तराज़ू लिखता है, बताता है क्या और कितना मँगवाना है, किसका उधार सुरक्षित है, और ऐसा रिकॉर्ड रखता है जिसे कोई चुपचाप बदल न सके।',
    a1: 'बोलो खाता', a1s: 'जैसे बोलते हैं, वैसे बोलिए। तराज़ू लिखेगा।', a2: 'स्टॉक, एक रेंज में', a2s: '"4 मँगवाओ" नहीं, "91 से 108 बिकेंगे, सुरक्षित रहने को 4 मँगवाओ।"',
    a3: 'भरोसा स्कोर', a3s: 'किसका उधार सुरक्षित है और क्यों, सीधे शब्दों में।', a4: 'पक्का खाता', a4s: 'ऐसा खाता जो बदलने पर पकड़ में आए, और बैंक के लिए पासबुक।',
    tab_bolo: 'बोलो खाता', tab_stock: 'स्टॉक', tab_udhaar: 'उधार', tab_pakka: 'पक्का खाता', mic: 'दबाइए और बोलिए', save: 'खाते में लिखें', readback: 'पढ़कर सुनाएँ',
    munim_hi: 'नमस्ते! मैं मुनीम जी हूँ। बताऊँ किसका उधार सबसे पुराना है, या आज क्या मँगवाना है?', lang: 'भाषा', demo_t: 'एक नमूना दुकान पर आज़माइए', skip: 'छोड़ें', sound: 'आवाज़ के लिए दबाएँ' },
  mr: { nav_home: 'होम', nav_features: 'वैशिष्ट्ये', nav_how: 'कसे चालते', nav_faq: 'प्रश्नोत्तरे', cta_try: 'लाइव्ह डेमो पाहा', cta_how: 'कसे चालते ते पाहा',
    kicker: 'किराणा दुकानांसाठी AI · 13 भारतीय भाषा', tagline: 'प्रत्येक हिशोब, बरोबर.', hero_sub: 'तुमच्या भाषेत बोलून खाते लिहा. तराजू लिहितो, काय आणि किती मागवायचे ते सांगतो, कोणाची उधारी सुरक्षित आहे ते दाखवतो.',
    a1: 'बोला खाते', a2: 'स्टॉक, एका रेंजमध्ये', a3: 'भरोसा स्कोअर', a4: 'पक्के खाते', tab_bolo: 'बोला खाते', tab_stock: 'स्टॉक', tab_udhaar: 'उधारी', tab_pakka: 'पक्के खाते', mic: 'दाबा आणि बोला', save: 'खात्यात लिहा', readback: 'वाचून दाखवा',
    munim_hi: 'नमस्कार! मी मुनीमजी. कोणाची उधारी सर्वात जुनी आहे ते सांगू, की आज काय मागवायचे?', lang: 'भाषा', demo_t: 'नमुना दुकानावर वापरून पाहा', skip: 'वगळा', sound: 'आवाजासाठी दाबा' },
  bn: { nav_home: 'হোম', nav_features: 'বৈশিষ্ট্য', nav_how: 'কীভাবে কাজ করে', nav_faq: 'প্রশ্নোত্তর', cta_try: 'লাইভ ডেমো দেখুন', cta_how: 'কীভাবে কাজ করে',
    kicker: 'মুদি দোকানের জন্য AI · ১৩টি ভারতীয় ভাষা', tagline: 'প্রতিটি হিসাব, সমান সমান।', hero_sub: 'নিজের ভাষায় বলে খাতা লিখুন। তরাজু লিখে রাখে, বলে কী আর কতটা আনাতে হবে, কার বাকি নিরাপদ।',
    a1: 'বলো খাতা', a2: 'স্টক, একটি পরিসরে', a3: 'ভরসা স্কোর', a4: 'পাকা খাতা', tab_bolo: 'বলো খাতা', tab_stock: 'স্টক', tab_udhaar: 'বাকি', tab_pakka: 'পাকা খাতা', mic: 'চাপুন আর বলুন', save: 'খাতায় লিখুন', readback: 'পড়ে শোনান',
    munim_hi: 'নমস্কার! আমি মুনিমজি। কার বাকি সবচেয়ে পুরোনো বলব, নাকি আজ কী আনাতে হবে?', lang: 'ভাষা', demo_t: 'একটি নমুনা দোকানে চেষ্টা করুন', skip: 'বাদ দিন', sound: 'শব্দের জন্য চাপুন' },
  te: { nav_home: 'హోమ్', nav_features: 'ఫీచర్లు', nav_how: 'ఎలా పనిచేస్తుంది', nav_faq: 'ప్రశ్నలు', cta_try: 'లైవ్ డెమో చూడండి', cta_how: 'ఎలా పనిచేస్తుంది',
    kicker: 'కిరాణా షాపుల కోసం AI · 13 భారతీయ భాషలు', tagline: 'ప్రతి లెక్క, సరిగ్గా.', hero_sub: 'మీ భాషలో మాట్లాడి ఖాతా రాయండి. తరాజు రాస్తుంది, ఏం ఎంత తెప్పించాలో చెబుతుంది, ఎవరి అప్పు సురక్షితమో చూపిస్తుంది.',
    a1: 'బోలో ఖాతా', a2: 'స్టాక్, ఒక శ్రేణిలో', a3: 'భరోసా స్కోర్', a4: 'పక్కా ఖాతా', tab_bolo: 'బోలో ఖాతా', tab_stock: 'స్టాక్', tab_udhaar: 'అప్పు', tab_pakka: 'పక్కా ఖాతా', mic: 'నొక్కి మాట్లాడండి', save: 'ఖాతాలో రాయండి', readback: 'చదివి వినిపించండి',
    munim_hi: 'నమస్కారం! నేను మునీమ్ జీ. ఎవరి అప్పు ఎక్కువ కాలంగా ఉందో చెప్పనా, లేదా ఈరోజు ఏం తెప్పించాలో?', lang: 'భాష', demo_t: 'నమూనా షాపులో ప్రయత్నించండి', skip: 'దాటవేయి', sound: 'శబ్దం కోసం నొక్కండి' },
  ta: { nav_home: 'முகப்பு', nav_features: 'அம்சங்கள்', nav_how: 'எப்படி வேலை செய்கிறது', nav_faq: 'கேள்விகள்', cta_try: 'நேரடி டெமோ', cta_how: 'எப்படி வேலை செய்கிறது',
    kicker: 'மளிகைக் கடைகளுக்கான AI · 13 இந்திய மொழிகள்', tagline: 'ஒவ்வொரு கணக்கும், சரியாக.', hero_sub: 'உங்கள் மொழியில் பேசி கணக்கு எழுதுங்கள். தராசு எழுதும், எதை எவ்வளவு வாங்க வேண்டும் என்று சொல்லும், யாருடைய கடன் பாதுகாப்பானது என்று காட்டும்.',
    a1: 'பேசு கணக்கு', a2: 'சரக்கு, ஒரு வரம்பில்', a3: 'நம்பிக்கை மதிப்பெண்', a4: 'உறுதியான கணக்கு', tab_bolo: 'பேசு கணக்கு', tab_stock: 'சரக்கு', tab_udhaar: 'கடன்', tab_pakka: 'உறுதி கணக்கு', mic: 'அழுத்திப் பேசுங்கள்', save: 'கணக்கில் சேர்', readback: 'படித்துக் காட்டு',
    munim_hi: 'வணக்கம்! நான் முனீம் ஜி. யாருடைய கடன் நீண்ட நாளாக நிலுவையில் உள்ளது என்று சொல்லட்டுமா?', lang: 'மொழி', demo_t: 'மாதிரி கடையில் முயற்சி செய்யுங்கள்', skip: 'தவிர்', sound: 'ஒலிக்கு அழுத்தவும்' },
  gu: { nav_home: 'હોમ', nav_features: 'સુવિધાઓ', nav_how: 'કેવી રીતે કામ કરે', nav_faq: 'પ્રશ્નો', cta_try: 'લાઇવ ડેમો જુઓ', cta_how: 'કેવી રીતે કામ કરે',
    kicker: 'કરિયાણાની દુકાનો માટે AI · 13 ભારતીય ભાષાઓ', tagline: 'દરેક હિસાબ, બરાબર.', hero_sub: 'તમારી ભાષામાં બોલીને ખાતું લખો. તરાજુ લખે છે, શું અને કેટલું મંગાવવું તે કહે છે, કોનું ઉધાર સુરક્ષિત છે તે બતાવે છે.',
    a1: 'બોલો ખાતું', a2: 'સ્ટોક, એક શ્રેણીમાં', a3: 'ભરોસો સ્કોર', a4: 'પાકું ખાતું', tab_bolo: 'બોલો ખાતું', tab_stock: 'સ્ટોક', tab_udhaar: 'ઉધાર', tab_pakka: 'પાકું ખાતું', mic: 'દબાવો અને બોલો', save: 'ખાતામાં લખો', readback: 'વાંચીને સંભળાવો',
    munim_hi: 'નમસ્તે! હું મુનીમજી. કોનું ઉધાર સૌથી જૂનું છે તે કહું, કે આજે શું મંગાવવું?', lang: 'ભાષા', demo_t: 'નમૂનાની દુકાન પર અજમાવો', skip: 'છોડો', sound: 'અવાજ માટે દબાવો' },
  ur: { nav_home: 'ہوم', nav_features: 'خصوصیات', nav_how: 'یہ کیسے کام کرتا ہے', nav_faq: 'سوال و جواب', cta_try: 'لائیو ڈیمو دیکھیں', cta_how: 'یہ کیسے کام کرتا ہے',
    kicker: 'کریانہ دکانوں کے لیے AI · 13 ہندوستانی زبانیں', tagline: 'ہر حساب، برابر۔', hero_sub: 'اپنی زبان میں بول کر کھاتہ لکھیں۔ ترازو لکھتا ہے، بتاتا ہے کیا اور کتنا منگوانا ہے، اور کس کا ادھار محفوظ ہے۔',
    a1: 'بولو کھاتہ', a2: 'اسٹاک، ایک حد میں', a3: 'بھروسہ اسکور', a4: 'پکا کھاتہ', tab_bolo: 'بولو کھاتہ', tab_stock: 'اسٹاک', tab_udhaar: 'ادھار', tab_pakka: 'پکا کھاتہ', mic: 'دبائیں اور بولیں', save: 'کھاتے میں لکھیں', readback: 'پڑھ کر سنائیں',
    munim_hi: 'السلام علیکم! میں منیم جی ہوں۔ بتاؤں کس کا ادھار سب سے پرانا ہے، یا آج کیا منگوانا ہے؟', lang: 'زبان', demo_t: 'ایک نمونہ دکان پر آزمائیں', skip: 'چھوڑیں', sound: 'آواز کے لیے دبائیں' },
  kn: { nav_home: 'ಮುಖಪುಟ', nav_features: 'ವೈಶಿಷ್ಟ್ಯಗಳು', nav_how: 'ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ', nav_faq: 'ಪ್ರಶ್ನೆಗಳು', cta_try: 'ಲೈವ್ ಡೆಮೊ ನೋಡಿ', cta_how: 'ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ',
    kicker: 'ಕಿರಾಣಿ ಅಂಗಡಿಗಳಿಗೆ AI · 13 ಭಾರತೀಯ ಭಾಷೆಗಳು', tagline: 'ಪ್ರತಿ ಲೆಕ್ಕ, ಸರಿಯಾಗಿ.', hero_sub: 'ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ ಮಾತನಾಡಿ ಖಾತೆ ಬರೆಯಿರಿ. ತರಾಜು ಬರೆಯುತ್ತದೆ, ಏನು ಎಷ್ಟು ತರಿಸಬೇಕು ಎಂದು ಹೇಳುತ್ತದೆ.',
    a1: 'ಬೋಲೋ ಖಾತೆ', a2: 'ಸ್ಟಾಕ್, ಒಂದು ಶ್ರೇಣಿಯಲ್ಲಿ', a3: 'ಭರವಸೆ ಸ್ಕೋರ್', a4: 'ಪಕ್ಕಾ ಖಾತೆ', tab_bolo: 'ಬೋಲೋ ಖಾತೆ', tab_stock: 'ಸ್ಟಾಕ್', tab_udhaar: 'ಸಾಲ', tab_pakka: 'ಪಕ್ಕಾ ಖಾತೆ', mic: 'ಒತ್ತಿ ಮಾತನಾಡಿ', save: 'ಖಾತೆಗೆ ಸೇರಿಸಿ', readback: 'ಓದಿ ಹೇಳಿ',
    munim_hi: 'ನಮಸ್ಕಾರ! ನಾನು ಮುನೀಮ್ ಜೀ. ಯಾರ ಸಾಲ ಹೆಚ್ಚು ದಿನದಿಂದ ಬಾಕಿ ಇದೆ ಎಂದು ಹೇಳಲೇ?', lang: 'ಭಾಷೆ', demo_t: 'ಮಾದರಿ ಅಂಗಡಿಯಲ್ಲಿ ಪ್ರಯತ್ನಿಸಿ', skip: 'ಬಿಡಿ', sound: 'ಧ್ವನಿಗೆ ಒತ್ತಿ' },
  or: { nav_home: 'ହୋମ', nav_features: 'ବୈଶିଷ୍ଟ୍ୟ', nav_how: 'କିପରି କାମ କରେ', nav_faq: 'ପ୍ରଶ୍ନୋତ୍ତର', cta_try: 'ଲାଇଭ ଡେମୋ ଦେଖନ୍ତୁ', cta_how: 'କିପରି କାମ କରେ',
    kicker: 'କିରାଣା ଦୋକାନ ପାଇଁ AI · 13ଟି ଭାରତୀୟ ଭାଷା', tagline: 'ପ୍ରତି ହିସାବ, ସମାନ।', hero_sub: 'ନିଜ ଭାଷାରେ କହି ଖାତା ଲେଖନ୍ତୁ। ତରାଜୁ ଲେଖେ, କ’ଣ ଓ କେତେ ଆଣିବାକୁ ହେବ କହେ।',
    a1: 'କୁହ ଖାତା', a2: 'ଷ୍ଟକ୍, ଏକ ପରିସରରେ', a3: 'ଭରସା ସ୍କୋର', a4: 'ପକ୍କା ଖାତା', tab_bolo: 'କୁହ ଖାତା', tab_stock: 'ଷ୍ଟକ୍', tab_udhaar: 'ବାକି', tab_pakka: 'ପକ୍କା ଖାତା', mic: 'ଦବାନ୍ତୁ ଓ କୁହନ୍ତୁ', save: 'ଖାତାରେ ଲେଖନ୍ତୁ', readback: 'ପଢ଼ି ଶୁଣାନ୍ତୁ',
    munim_hi: 'ନମସ୍କାର! ମୁଁ ମୁନିମ୍ ଜୀ। କାହାର ବାକି ସବୁଠୁ ପୁରୁଣା କହିବି?', lang: 'ଭାଷା', demo_t: 'ଏକ ନମୁନା ଦୋକାନରେ ଚେଷ୍ଟା କରନ୍ତୁ', skip: 'ଛାଡ଼ନ୍ତୁ', sound: 'ଶବ୍ଦ ପାଇଁ ଦବାନ୍ତୁ' },
  ml: { nav_home: 'ഹോം', nav_features: 'സവിശേഷതകൾ', nav_how: 'എങ്ങനെ പ്രവർത്തിക്കുന്നു', nav_faq: 'ചോദ്യങ്ങൾ', cta_try: 'ലൈവ് ഡെമോ കാണുക', cta_how: 'എങ്ങനെ പ്രവർത്തിക്കുന്നു',
    kicker: 'പലചരക്ക് കടകൾക്കുള്ള AI · 13 ഇന്ത്യൻ ഭാഷകൾ', tagline: 'ഓരോ കണക്കും, കൃത്യം.', hero_sub: 'നിങ്ങളുടെ ഭാഷയിൽ പറഞ്ഞ് കണക്ക് എഴുതൂ. തരാസു എഴുതും, എന്ത് എത്ര വാങ്ങണമെന്ന് പറയും.',
    a1: 'പറയൂ കണക്ക്', a2: 'സ്റ്റോക്ക്, ഒരു പരിധിയിൽ', a3: 'വിശ്വാസ സ്കോർ', a4: 'ഉറച്ച കണക്ക്', tab_bolo: 'പറയൂ കണക്ക്', tab_stock: 'സ്റ്റോക്ക്', tab_udhaar: 'കടം', tab_pakka: 'ഉറച്ച കണക്ക്', mic: 'അമർത്തി പറയൂ', save: 'കണക്കിൽ ചേർക്കൂ', readback: 'വായിച്ചു കേൾപ്പിക്കൂ',
    munim_hi: 'നമസ്കാരം! ഞാൻ മുനീം ജി. ആരുടെ കടമാണ് ഏറ്റവും പഴയതെന്ന് പറയട്ടെ?', lang: 'ഭാഷ', demo_t: 'ഒരു മാതൃക കടയിൽ പരീക്ഷിക്കൂ', skip: 'ഒഴിവാക്കുക', sound: 'ശബ്ദത്തിന് അമർത്തൂ' },
  pa: { nav_home: 'ਹੋਮ', nav_features: 'ਖੂਬੀਆਂ', nav_how: 'ਕਿਵੇਂ ਕੰਮ ਕਰਦਾ ਹੈ', nav_faq: 'ਸਵਾਲ-ਜਵਾਬ', cta_try: 'ਲਾਈਵ ਡੈਮੋ ਦੇਖੋ', cta_how: 'ਕਿਵੇਂ ਕੰਮ ਕਰਦਾ ਹੈ',
    kicker: 'ਕਰਿਆਨਾ ਦੁਕਾਨਾਂ ਲਈ AI · 13 ਭਾਰਤੀ ਭਾਸ਼ਾਵਾਂ', tagline: 'ਹਰ ਹਿਸਾਬ, ਬਰਾਬਰ।', hero_sub: 'ਆਪਣੀ ਭਾਸ਼ਾ ਵਿੱਚ ਬੋਲ ਕੇ ਖਾਤਾ ਲਿਖੋ। ਤਰਾਜ਼ੂ ਲਿਖਦਾ ਹੈ, ਦੱਸਦਾ ਹੈ ਕੀ ਅਤੇ ਕਿੰਨਾ ਮੰਗਵਾਉਣਾ ਹੈ।',
    a1: 'ਬੋਲੋ ਖਾਤਾ', a2: 'ਸਟਾਕ, ਇੱਕ ਰੇਂਜ ਵਿੱਚ', a3: 'ਭਰੋਸਾ ਸਕੋਰ', a4: 'ਪੱਕਾ ਖਾਤਾ', tab_bolo: 'ਬੋਲੋ ਖਾਤਾ', tab_stock: 'ਸਟਾਕ', tab_udhaar: 'ਉਧਾਰ', tab_pakka: 'ਪੱਕਾ ਖਾਤਾ', mic: 'ਦਬਾਓ ਤੇ ਬੋਲੋ', save: 'ਖਾਤੇ ਵਿੱਚ ਲਿਖੋ', readback: 'ਪੜ੍ਹ ਕੇ ਸੁਣਾਓ',
    munim_hi: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ਮੈਂ ਮੁਨੀਮ ਜੀ ਹਾਂ। ਦੱਸਾਂ ਕਿਸਦਾ ਉਧਾਰ ਸਭ ਤੋਂ ਪੁਰਾਣਾ ਹੈ?', lang: 'ਭਾਸ਼ਾ', demo_t: 'ਇੱਕ ਨਮੂਨਾ ਦੁਕਾਨ ਤੇ ਅਜ਼ਮਾਓ', skip: 'ਛੱਡੋ', sound: 'ਆਵਾਜ਼ ਲਈ ਦਬਾਓ' },
  as: { nav_home: 'হোম', nav_features: 'বৈশিষ্ট্য', nav_how: 'কেনেকৈ কাম কৰে', nav_faq: 'প্ৰশ্নোত্তৰ', cta_try: 'লাইভ ডেমো চাওক', cta_how: 'কেনেকৈ কাম কৰে',
    kicker: 'দোকানৰ বাবে AI · ১৩টা ভাৰতীয় ভাষা', tagline: 'প্ৰতিটো হিচাপ, সমান।', hero_sub: 'নিজৰ ভাষাত কৈ খাতা লিখক। তৰাজুৱে লিখে, কি আৰু কিমান আনিব লাগে কয়।',
    a1: 'কোৱা খাতা', a2: 'ষ্টক, এটা পৰিসৰত', a3: 'ভৰসা স্ক’ৰ', a4: 'পকা খাতা', tab_bolo: 'কোৱা খাতা', tab_stock: 'ষ্টক', tab_udhaar: 'বাকী', tab_pakka: 'পকা খাতা', mic: 'টিপক আৰু কওক', save: 'খাতাত লিখক', readback: 'পঢ়ি শুনাওক',
    munim_hi: 'নমস্কাৰ! মই মুনিম জী। কাৰ বাকী আটাইতকৈ পুৰণি কওঁ নেকি?', lang: 'ভাষা', demo_t: 'এখন নমুনা দোকানত চেষ্টা কৰক', skip: 'এৰক', sound: 'শব্দৰ বাবে টিপক' },
};
let cur = (() => { try { return localStorage.getItem('tarazu_lang') || 'en'; } catch { return 'en'; } })();
if (!D[cur]) cur = 'en';
const subs = new Set();
export const lang = () => cur;
export const t = k => D[cur]?.[k] ?? D.en[k] ?? k;
export function setLang(l) {
  if (!D[l]) return; cur = l; try { localStorage.setItem('tarazu_lang', l); } catch {}
  document.documentElement.lang = l; document.documentElement.dir = l === 'ur' ? 'rtl' : 'ltr';
  apply(); subs.forEach(f => f(l));
}
export const onLang = f => subs.add(f);
export function apply(root = document) {
  root.querySelectorAll('[data-i18n]').forEach(n => { n.textContent = t(n.dataset.i18n); });
  root.querySelectorAll('[data-i18n-ph]').forEach(n => { n.placeholder = t(n.dataset.i18nPh); });
}
export function langSelect(el) {
  el.innerHTML = LANGS.map(([c, n]) => `<option value="${c}">${n}</option>`).join('');
  el.value = cur; el.addEventListener('change', () => setLang(el.value)); onLang(l => { el.value = l; });
}
