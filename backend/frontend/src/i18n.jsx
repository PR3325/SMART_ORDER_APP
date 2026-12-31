import { createContext, useContext, useEffect, useState } from "react";
import { Globe } from "lucide-react";

const LANG_STORAGE_KEY = "smartorder_lang";

export const SUPPORTED_LANGUAGES = [
  { code: "en-IN", label: "English", nativeLabel: "English", promptName: "English" },
  { code: "ta-IN", label: "Tamil", nativeLabel: "தமிழ்", promptName: "Tamil (தமிழ்)" },
  { code: "hi-IN", label: "Hindi", nativeLabel: "हिन्दी", promptName: "Hindi (हिन्दी)" },
  { code: "te-IN", label: "Telugu", nativeLabel: "తెలుగు", promptName: "Telugu (తెలుగు)" },
  { code: "kn-IN", label: "Kannada", nativeLabel: "ಕನ್ನಡ", promptName: "Kannada (ಕನ್ನಡ)" },
  { code: "ml-IN", label: "Malayalam", nativeLabel: "മലയാളം", promptName: "Malayalam (മലയാളം)" },
];

const TRANSLATIONS = {
  "en-IN": {
    appName: "SmartOrder",
    signInTitle: "Sign in to SmartOrder",
    createAccountTitle: "Create Account",
    signInBtn: "Sign In",
    registerBtn: "Create Account",
    signOut: "Sign Out",
    demoLoginHeading: "Instant Demo Login (All 4 Roles)",
    configure: "Configure",
    previewDemoMode: "Preview Demo Mode (Local Persistence)",
    liveBackendMode: "Live FastAPI Backend",
    notifications: "Notifications",
    allCaughtUp: "All caught up",
    markAllRead: "Mark all read",
    noNotifications: "No notifications yet.",
    unreadUpdates: "unread updates",
    // Nav
    nav_order: "Wholesale Orders",
    nav_orders: "Order History",
    nav_insights: "Smart Alerts",
    nav_homemade: "Homemade Store",
    nav_inventory: "Catalogue & Stock",
    nav_private: "Private Records",
    nav_analytics: "Alerts & Analytics",
    nav_analyst: "AI Analyst",
    nav_automations: "Automations",
    nav_profile: "Shop Profile",
    nav_listings: "My Listings",
    nav_advisor: "AI Business Advisor",
    nav_saved: "Saved Plans",
    // Roles
    role_retailer: "Retailer",
    role_wholesaler: "Wholesaler",
    role_seller: "Homemade Product Seller",
    role_entrepreneur: "New Entrepreneur",
    // Statuses
    status_placed: "Placed",
    status_confirmed: "Confirmed",
    status_packed: "Packed",
    status_out_for_delivery: "Out for Delivery",
    status_delivered: "Delivered",
    status_cancelled: "Cancelled",
    status_accepted: "Accepted",
    status_preparing: "Preparing",
    status_ready_for_pickup: "Ready for Pickup",
    status_matched: "matched",
    status_unmatched: "unmatched",
    status_needs_review: "needs_review",
    status_executed: "Executed",
    status_skipped_disabled: "Skipped (Rule Off)",
    // Actions & Common
    search: "Search",
    add: "Add",
    cancel: "Cancel",
    save: "Save",
    all: "All",
    refresh: "Refresh",
    submitOrder: "Submit Order",
    copyToDraft: "Copy to Draft",
    markPackedNotify: "Mark Packed & Notify",
    preferredOnly: "Preferred Only",
    yourGroceryList: "Your Grocery List",
    activeCatalogue: "Active Catalogue",
    discoverWholesalers: "Discover Wholesalers",
    noOrdersFound: "No orders found",
    noOrdersDesc: "Submit a grocery list to your wholesaler to track fulfillment here.",
    noWholesalers: "No matching wholesalers",
    emptyCartHint: "Add items from the catalogue, manual form, or voice assistant.",
    voiceInput: "Voice Input",
    stopListening: "Stop Listening",
    // Buddy
    talkToAssistant: "Talk to Assistant",
    buddyName: "SmartOrder Buddy",
    buddySubtitle: "Your friendly shop assistant",
    tapToSpeak: "Tap to Speak",
    stopSpeaking: "Stop",
    listening: "Listening...",
    thinking: "Thinking...",
    readAloud: "Read Aloud",
    typePlaceholder: "Or type a message...",
    send: "Send",
    sendToGroceryList: "Send to Grocery List",
    needsReviewQty: "Please enter quantity",
    buddyGreeting: "Vanakkam! Ask me about your orders, make a grocery list by voice, or just chat during quiet shop hours.",
    quick_status: "Check my order status",
    quick_last: "What did I order last time?",
    quick_list: "Help me make a list",
    quick_tips: "Tips for today",
    quick_chat: "Just chat",
    filterAll: "All",
    openAiOrder: "Open AI Smart Order",
    hideAiOrder: "Hide AI Smart Order",
  },
  "ta-IN": {
    appName: "SmartOrder",
    signInTitle: "SmartOrder-ல் உள்நுழையவும்",
    createAccountTitle: "புதிய கணக்கு உருவாக்கவும்",
    signInBtn: "உள்நுழை",
    registerBtn: "கணக்கு உருவாக்கு",
    signOut: "வெளியேறு",
    demoLoginHeading: "விரைவு டெமோ உள்நுழைவு (4 பாத்திரங்கள்)",
    configure: "அமைப்புகள்",
    previewDemoMode: "டெமோ முறை (உள்ளூர் சேமிப்பு)",
    liveBackendMode: "நேரடி FastAPI சர்வர்",
    notifications: "அறிவிப்புகள்",
    allCaughtUp: "அனைத்தும் படிக்கப்பட்டது",
    markAllRead: "அனைத்தையும் படித்ததாக குறி",
    noNotifications: "இன்னும் அறிவிப்புகள் இல்லை.",
    unreadUpdates: "படிக்காத அறிவிப்புகள்",
    nav_order: "மொத்த ஆர்டர்கள்",
    nav_orders: "ஆர்டர் வரலாறு",
    nav_insights: "ஸ்மார்ட் எச்சரிக்கை",
    nav_homemade: "வீட்டுத் தயாரிப்புகள்",
    nav_inventory: "சரக்கு & பட்டியல்",
    nav_private: "தனிப்பட்ட பதிவுகள்",
    nav_analytics: "பகுப்பாய்வு & அலர்ட்",
    nav_analyst: "AI பகுப்பாய்வாளர்",
    nav_automations: "ஆட்டோமேஷன்",
    nav_profile: "கடை விவரம்",
    nav_listings: "என் தயாரிப்புகள்",
    nav_advisor: "AI வணிக ஆலோசகர்",
    nav_saved: "சேமித்த திட்டங்கள்",
    role_retailer: "சில்லறை வியாபாரி",
    role_wholesaler: "மொத்த வியாபாரி",
    role_seller: "வீட்டுத் தயாரிப்பு விற்பனையாளர்",
    role_entrepreneur: "புதிய தொழில்முனைவோர்",
    status_placed: "ஆர்டர் செய்யப்பட்டது",
    status_confirmed: "உறுதிசெய்யப்பட்டது",
    status_packed: "பேக் செய்யப்பட்டது",
    status_out_for_delivery: "விநியோகத்திற்குப் புறப்பட்டது",
    status_delivered: "வழங்கப்பட்டது",
    status_cancelled: "ரத்து செய்யப்பட்டது",
    status_accepted: "ஏற்றுக்கொள்ளப்பட்டது",
    status_preparing: "தயாராகிறது",
    status_ready_for_pickup: "எடுக்கத் தயார்",
    status_matched: "பொருந்தியது",
    status_unmatched: "புதிய பொருள்",
    status_needs_review: "சரிபார்க்கவும்",
    status_executed: "செயல்படுத்தப்பட்டது",
    status_skipped_disabled: "நிறுத்தப்பட்டது",
    search: "தேடு",
    add: "சேர்",
    cancel: "ரத்து",
    save: "சேமி",
    all: "அனைத்தும்",
    refresh: "புதுப்பி",
    submitOrder: "ஆர்டர் அனுப்பு",
    copyToDraft: "மீண்டும் ஆர்டர் செய்",
    markPackedNotify: "பேக் செய்து தகவல் அனுப்பு",
    preferredOnly: "விருப்பக் கடைகள்",
    yourGroceryList: "உங்கள் மளிகைப் பட்டியல்",
    activeCatalogue: "பொருட்கள் பட்டியல்",
    discoverWholesalers: "மொத்த வியாபாரிகளைத் தேடு",
    noOrdersFound: "ஆர்டர்கள் எதுவும் இல்லை",
    noOrdersDesc: "உங்கள் ஆர்டர்களைக் காண மளிகைப் பட்டியலை அனுப்பவும்.",
    noWholesalers: "மொத்த வியாபாரிகள் இல்லை",
    emptyCartHint: "பட்டியல் அல்லது குரல் உதவியாளர் மூலம் பொருட்களைச் சேர்க்கவும்.",
    voiceInput: "குரல் உள்ளீடு",
    stopListening: "நிறுத்து",
    talkToAssistant: "உதவியாளரிடம் பேசு",
    buddyName: "SmartOrder நண்பன்",
    buddySubtitle: "உங்கள் கடை உதவியாளர்",
    tapToSpeak: "பேச அழுத்தவும்",
    stopSpeaking: "நிறுத்து",
    listening: "கேட்கிறேன்...",
    thinking: "யோசிக்கிறேன்...",
    readAloud: "சத்தமாக படி",
    typePlaceholder: "அல்லது இங்கே தட்டச்சு செய்க...",
    send: "அனுப்பு",
    sendToGroceryList: "மளிகைப் பட்டியலில் சேர்",
    needsReviewQty: "அளவை உள்ளிடவும்",
    buddyGreeting: "வணக்கம்! உங்கள் ஆர்டர் நிலை, மளிகைப் பட்டியல் அல்லது கடை விஷயங்களை என்னிடம் எளிதாகப் பேசலாம்.",
    quick_status: "என் ஆர்டர் நிலை என்ன?",
    quick_last: "கடைசியாக என்ன ஆர்டர் செய்தேன்?",
    quick_list: "பட்டியல் போட உதவு",
    quick_tips: "இன்றைய கடை குறிப்புகள்",
    quick_chat: "சும்மா பேசலாம்",
    filterAll: "அனைத்தும்",
    openAiOrder: "AI ஆர்டர் திற",
    hideAiOrder: "AI ஆர்டர் மூடு",
  },
  "hi-IN": {
    appName: "SmartOrder",
    signInTitle: "SmartOrder में साइन इन करें",
    createAccountTitle: "नया खाता बनाएं",
    signInBtn: "साइन इन",
    registerBtn: "खाता बनाएं",
    signOut: "साइन आउट",
    demoLoginHeading: "त्वरित डेमो लॉगिन (सभी 4 भूमिकाएं)",
    configure: "सेटिंग्स",
    previewDemoMode: "डेमो मोड (लोकल सेव)",
    liveBackendMode: "लाइव FastAPI सर्वर",
    notifications: "सूचनाएं",
    allCaughtUp: "सब पढ़ लिया गया",
    markAllRead: "सभी को पढ़ा हुआ करें",
    noNotifications: "अभी कोई सूचना नहीं है।",
    unreadUpdates: "अपठित सूचनाएं",
    nav_order: "थोक ऑर्डर",
    nav_orders: "ऑर्डर इतिहास",
    nav_insights: "स्मार्ट अलर्ट",
    nav_homemade: "घर के बने उत्पाद",
    nav_inventory: "स्टॉक और सूची",
    nav_private: "निजी रिकॉर्ड",
    nav_analytics: "एनालिटिक्स",
    nav_analyst: "AI विश्लेषक",
    nav_automations: "ऑटोमेशन",
    nav_profile: "दुकान प्रोफ़ाइल",
    nav_listings: "मेरी लिस्टिंग",
    nav_advisor: "AI बिज़नेस सलाहकार",
    nav_saved: "सहेजी गई योजनाएं",
    role_retailer: "रिटेलर",
    role_wholesaler: "थोक विक्रेता",
    role_seller: "होममेड विक्रेता",
    role_entrepreneur: "नए उद्यमी",
    status_placed: "ऑर्डर किया गया",
    status_confirmed: "कन्फर्म",
    status_packed: "पैक हो गया",
    status_out_for_delivery: "डिलीवरी के लिए निकला",
    status_delivered: "डिलीवर हो गया",
    status_cancelled: "रद्द",
    status_accepted: "स्वीकृत",
    status_preparing: "तैयार हो रहा है",
    status_ready_for_pickup: "पिकअप के लिए तैयार",
    status_matched: "मिला",
    status_unmatched: "नया आइटम",
    status_needs_review: "जांच करें",
    status_executed: "पूरा हुआ",
    status_skipped_disabled: "बंद नियम",
    search: "खोजें",
    add: "जोड़ें",
    cancel: "रद्द करें",
    save: "सहेजें",
    all: "सभी",
    refresh: "रिफ्रेश",
    submitOrder: "ऑर्डर भेजें",
    copyToDraft: "दोबारा ऑर्डर करें",
    markPackedNotify: "पैक करें और सूचना भेजें",
    preferredOnly: "पसंदीदा थोक विक्रेता",
    yourGroceryList: "आपकी किराना सूची",
    activeCatalogue: "उपलब्ध सामान",
    discoverWholesalers: "थोक विक्रेता खोजें",
    noOrdersFound: "कोई ऑर्डर नहीं मिला",
    noOrdersDesc: "ट्रैक करने के लिए अपने थोक विक्रेता को किराना सूची भेजें।",
    noWholesalers: "कोई थोक विक्रेता नहीं मिला",
    emptyCartHint: "कैटलॉग या वॉइस असिस्टेंट से सामान जोड़ें।",
    voiceInput: "बोलकर लिखें",
    stopListening: "रोकें",
    talkToAssistant: "असिस्टेंट से बात करें",
    buddyName: "SmartOrder साथी",
    buddySubtitle: "आपकी दुकान का सहायक",
    tapToSpeak: "बोलने के लिए दबाएं",
    stopSpeaking: "रोकें",
    listening: "सुन रहा हूँ...",
    thinking: "सोच रहा हूँ...",
    readAloud: "बोलकर सुनाएं",
    typePlaceholder: "या यहाँ लिखें...",
    send: "भेजें",
    sendToGroceryList: "किराना सूची में जोड़ें",
    needsReviewQty: "मात्रा भरें",
    buddyGreeting: "नमस्ते! अपने ऑर्डर का स्टेटस पूछें, बोलकर किराना सूची बनवाएं, या खाली समय में बात करें।",
    quick_status: "मेरे ऑर्डर का स्टेटस क्या है?",
    quick_last: "पिछली बार क्या मंगाया था?",
    quick_list: "लिस्ट बनाने में मदद करें",
    quick_tips: "आज की दुकान टिप्स",
    quick_chat: "बस बात करें",
    filterAll: "सभी",
    openAiOrder: "AI ऑर्डर खोलें",
    hideAiOrder: "AI ऑर्डर बंद करें",
  },
  "te-IN": {
    appName: "SmartOrder",
    signInTitle: "SmartOrder లో సైన్ ఇన్ చేయండి",
    createAccountTitle: "ఖాతా సృష్టించండి",
    signInBtn: "సైన్ ఇన్",
    registerBtn: "ఖాతా తెరవండి",
    signOut: "సైన్ అవుట్",
    demoLoginHeading: "త్వరిత డెమో లాగిన్ (4 పాత్రలు)",
    configure: "సెట్టింగ్‌లు",
    previewDemoMode: "డెమో మోడ్ (లోకల్ సేవ్)",
    liveBackendMode: "లైవ్ FastAPI సర్వర్",
    notifications: "నోటిఫికేషన్లు",
    allCaughtUp: "అన్నీ చదివారు",
    markAllRead: "అన్నీ చదివినట్లు గుర్తించు",
    noNotifications: "ఇంకా నోటిఫికేషన్లు లేవు.",
    unreadUpdates: "చదవని నోటిఫికేషన్లు",
    nav_order: "హోల్‌సేల్ ఆర్డర్లు",
    nav_orders: "ఆర్డర్ చరిత్ర",
    nav_insights: "స్మార్ట్ అలర్ట్‌లు",
    nav_homemade: "ఇంటి తయారీ వస్తువులు",
    nav_inventory: "స్టాక్ & జాబితా",
    nav_private: "ప్రైవేట్ రికార్డులు",
    nav_analytics: "విశ్లేషణలు",
    nav_analyst: "AI విశ్లేషకుడు",
    nav_automations: "ఆటోమేషన్",
    nav_profile: "షాప్ ప్రొఫైల్",
    nav_listings: "నా లిస్టింగ్‌లు",
    nav_advisor: "AI వ్యాపార సలహాదారు",
    nav_saved: "సేవ్ చేసిన ప్లాన్‌లు",
    role_retailer: "రిటైలర్",
    role_wholesaler: "హోల్‌సేలర్",
    role_seller: "హోమ్‌మేడ్ అమ్మకందారు",
    role_entrepreneur: "కొత్త పారిశ్రామికవేత్త",
    status_placed: "ఆర్డర్ చేశారు",
    status_confirmed: "నిర్ధారించబడింది",
    status_packed: "ప్యాక్ చేశారు",
    status_out_for_delivery: "డెలివరీకి బయలుదేరింది",
    status_delivered: "డెలివరీ అయింది",
    status_cancelled: "రద్దు చేయబడింది",
    status_accepted: "అంగీకరించారు",
    status_preparing: "సిద్ధమవుతోంది",
    status_ready_for_pickup: "తీసుకోవడానికి సిద్ధం",
    status_matched: "సరిపోయింది",
    status_unmatched: "కొత్త వస్తువు",
    status_needs_review: "సమీక్షించండి",
    status_executed: "అమలైంది",
    status_skipped_disabled: "ఆపివేయబడింది",
    search: "వెతకండి",
    add: "జోడించు",
    cancel: "రద్దు",
    save: "సేవ్",
    all: "అన్నీ",
    refresh: "రిఫ్రెష్",
    submitOrder: "ఆర్డర్ పంపండి",
    copyToDraft: "మళ్ళీ ఆర్డర్ చేయి",
    markPackedNotify: "ప్యాక్ చేసి తెలియజేయండి",
    preferredOnly: "ఇష్టమైన షాపులు",
    yourGroceryList: "మీ కిరాణా జాబితా",
    activeCatalogue: "అందుబాటులో ఉన్న వస్తువులు",
    discoverWholesalers: "హోల్‌సేలర్లను కనుగొనండి",
    noOrdersFound: "ఆర్డర్లు లేవు",
    noOrdersDesc: "మీ కిరాణా జాబితాను పంపి ఇక్కడ ట్రాక్ చేయండి.",
    noWholesalers: "హోల్‌సేలర్లు కనబడలేదు",
    emptyCartHint: "వాయిస్ అసిస్టెంట్ లేదా జాబితా నుండి వస్తువులను జోడించండి.",
    voiceInput: "వాయిస్ ఇన్‌పుట్",
    stopListening: "ఆపు",
    talkToAssistant: "అసిస్టెంట్‌తో మాట్లాడండి",
    buddyName: "SmartOrder నేస్తం",
    buddySubtitle: "మీ షాప్ సహాయకుడు",
    tapToSpeak: "మాట్లాడటానికి నొక్కండి",
    stopSpeaking: "ఆపు",
    listening: "వింటున్నాను...",
    thinking: "ఆలోచిస్తున్నాను...",
    readAloud: "బిగ్గరగా చదువు",
    typePlaceholder: "లేదా ఇక్కడ టైప్ చేయండి...",
    send: "పంపు",
    sendToGroceryList: "కిరాణా జాబితాలో చేర్చు",
    needsReviewQty: "పరిమాణం నమోదు చేయండి",
    buddyGreeting: "నమస్కారం! మీ ఆర్డర్ స్థితి, కిరాణా జాబితా లేదా షాప్ సలహాల కోసం నాతో మాట్లాడండి.",
    quick_status: "నా ఆర్డర్ స్థితి ఏమిటి?",
    quick_last: "చివరిసారి ఏమి ఆర్డర్ చేశాను?",
    quick_list: "లిస్ట్ చేయడానికి సహాయం చేయి",
    quick_tips: "ఈరోజు టిప్స్",
    quick_chat: "మామూలుగా మాట్లాడుదాం",
    filterAll: "అన్నీ",
    openAiOrder: "AI ఆర్డర్ తెరువు",
    hideAiOrder: "AI ఆర్డర్ మూయి",
  },
  "kn-IN": {
    appName: "SmartOrder",
    signInTitle: "SmartOrder ಗೆ ಸೈನ್ ಇನ್ ಮಾಡಿ",
    createAccountTitle: "ಹೊಸ ಖಾತೆ ತೆರೆಯಿರಿ",
    signInBtn: "ಸೈನ್ ಇನ್",
    registerBtn: "ಖಾತೆ ರಚಿಸಿ",
    signOut: "ಸೈನ್ ಔಟ್",
    demoLoginHeading: "ತ್ವರಿತ ಡೆಮೊ ಲಾಗಿನ್ (4 ಪಾತ್ರಗಳು)",
    configure: "ಸೆಟ್ಟಿಂಗ್ಸ್",
    previewDemoMode: "ಡೆಮೊ ಮೋಡ್ (ಲೋಕಲ್ ಸೇವ್)",
    liveBackendMode: "ಲೈವ್ FastAPI ಸರ್ವರ್",
    notifications: "ಸೂಚನೆಗಳು",
    allCaughtUp: "ಎಲ್ಲಾ ಓದಲಾಗಿದೆ",
    markAllRead: "ಎಲ್ಲಾ ಓದಿದೆ ಎಂದು ಗುರುತಿಸಿ",
    noNotifications: "ಇನ್ನೂ ಸೂಚನೆಗಳಿಲ್ಲ.",
    unreadUpdates: "ಓದದ ಸೂಚನೆಗಳು",
    nav_order: "ಹೋಲ್‌ಸೇಲ್ ಆರ್ಡರ್",
    nav_orders: "ಆರ್ಡರ್ ಇತಿಹಾಸ",
    nav_insights: "ಸ್ಮಾರ್ಟ್ ಎಚ್ಚರಿಕೆ",
    nav_homemade: "ಮನೆ ತಯಾರಿಕೆ ಉತ್ಪನ್ನ",
    nav_inventory: "ಸ್ಟಾಕ್ ಮತ್ತು ಪಟ್ಟಿ",
    nav_private: "ಖಾಸಗಿ ದಾಖಲೆಗಳು",
    nav_analytics: "ವಿಶ್ಲೇಷಣೆ",
    nav_analyst: "AI ವಿಶ್ಲೇಷಕ",
    nav_automations: "ಆಟೋಮೇಷನ್",
    nav_profile: "ಅಂಗಡಿ ವಿವರ",
    nav_listings: "ನನ್ನ ಉತ್ಪನ್ನಗಳು",
    nav_advisor: "AI ವ್ಯಾಪಾರ ಸಲಹೆಗಾರ",
    nav_saved: "ಉಳಿಸಿದ ಯೋಜನೆಗಳು",
    role_retailer: "ಚಿಲ್ಲರೆ ವ್ಯಾಪಾರಿ",
    role_wholesaler: "ಸಗಟು ವ್ಯಾಪಾರಿ",
    role_seller: "ಮನೆ ತಯಾರಿಕೆ ಮಾರಾಟಗಾರ",
    role_entrepreneur: "ಹೊಸ ಉದ್ಯಮಿ",
    status_placed: "ಆರ್ಡರ್ ಮಾಡಲಾಗಿದೆ",
    status_confirmed: "ದೃಢೀಕರಿಸಲಾಗಿದೆ",
    status_packed: "ಪ್ಯಾಕ್ ಆಗಿದೆ",
    status_out_for_delivery: "ವಿತರಣೆಗೆ ಹೊರಟಿದೆ",
    status_delivered: "ತಲುಪಿದೆ",
    status_cancelled: "ರದ್ದು",
    status_accepted: "ಸ್ವೀಕರಿಸಲಾಗಿದೆ",
    status_preparing: "ಸಿದ್ಧವಾಗುತ್ತಿದೆ",
    status_ready_for_pickup: "ಪಡೆಯಲು ಸಿದ್ಧ",
    status_matched: "ಹೊಂದಿದೆ",
    status_unmatched: "ಹೊಸ ವಸ್ತು",
    status_needs_review: "ಪರಿಶೀಲಿಸಿ",
    status_executed: "ಪೂರ್ಣ",
    status_skipped_disabled: "ನಿಲ್ಲಿಸಲಾಗಿದೆ",
    search: "ಹುಡುಕಿ",
    add: "ಸೇರಿಸಿ",
    cancel: "ರದ್ದು",
    save: "ಉಳಿಸಿ",
    all: "ಎಲ್ಲಾ",
    refresh: "ರಿಫ್ರೆಶ್",
    submitOrder: "ಆರ್ಡರ್ ಕಳುಹಿಸಿ",
    copyToDraft: "ಮತ್ತೆ ಆರ್ಡರ್ ಮಾಡಿ",
    markPackedNotify: "ಪ್ಯಾಕ್ ಮಾಡಿ ತಿಳಿಸಿ",
    preferredOnly: "ನೆಚ್ಚಿನ ಅಂಗಡಿಗಳು",
    yourGroceryList: "ನಿಮ್ಮ ದಿನಸಿ ಪಟ್ಟಿ",
    activeCatalogue: "ಲಭ್ಯವಿರುವ ವಸ್ತುಗಳು",
    discoverWholesalers: "ಸಗಟು ವ್ಯಾಪಾರಿಗಳನ್ನು ಹುಡುಕಿ",
    noOrdersFound: "ಆರ್ಡರ್‌ಗಳು ಕಂಡುಬಂದಿಲ್ಲ",
    noOrdersDesc: "ಟ್ರ್ಯಾಕ್ ಮಾಡಲು ನಿಮ್ಮ ದಿನಸಿ ಪಟ್ಟಿಯನ್ನು ಕಳುಹಿಸಿ.",
    noWholesalers: "ಸಗಟು ವ್ಯಾಪಾರಿಗಳು ಸಿಗಲಿಲ್ಲ",
    emptyCartHint: "ಪಟ್ಟಿ ಅಥವಾ ಧ್ವನಿ ಸಹಾಯಕರ ಮೂಲಕ ಸೇರಿಸಿ.",
    voiceInput: "ಧ್ವನಿ ಇನ್‌ಪುಟ್",
    stopListening: "ನಿಲ್ಲಿಸಿ",
    talkToAssistant: "ಸಹಾಯಕರೊಂದಿಗೆ ಮಾತನಾಡಿ",
    buddyName: "SmartOrder ಮಿತ್ರ",
    buddySubtitle: "ನಿಮ್ಮ ಅಂಗಡಿ ಸಹಾಯಕ",
    tapToSpeak: "ಮಾತನಾಡಲು ಒತ್ತಿ",
    stopSpeaking: "ನಿಲ್ಲಿಸಿ",
    listening: "ಕೇಳುತ್ತಿದ್ದೇನೆ...",
    thinking: "ಯೋಚಿಸುತ್ತಿದ್ದೇನೆ...",
    readAloud: "ಗಟ್ಟಿಯಾಗಿ ಓದಿ",
    typePlaceholder: "ಅಥವಾ ಇಲ್ಲಿ ಟೈಪ್ ಮಾಡಿ...",
    send: "ಕಳುಹಿಸಿ",
    sendToGroceryList: "ದಿನಸಿ ಪಟ್ಟಿಗೆ ಸೇರಿಸಿ",
    needsReviewQty: "ಪ್ರಮಾಣ ನಮೂದಿಸಿ",
    buddyGreeting: "ನಮಸ್ಕಾರ! ನಿಮ್ಮ ಆರ್ಡರ್ ಸ್ಥಿತಿ, ದಿನಸಿ ಪಟ್ಟಿ ಅಥವಾ ಅಂಗಡಿ ಸಲಹೆಗಳಿಗಾಗಿ ನನ್ನೊಂದಿಗೆ ಮಾತನಾಡಿ.",
    quick_status: "ನನ್ನ ಆರ್ಡರ್ ಸ್ಥಿತಿ ಏನು?",
    quick_last: "ಕಳೆದ ಬಾರಿ ಏನು ಆರ್ಡರ್ ಮಾಡಿದ್ದೆ?",
    quick_list: "ಪಟ್ಟಿ ಮಾಡಲು ಸಹಾಯ ಮಾಡಿ",
    quick_tips: "ಇಂದಿನ ಸಲಹೆಗಳು",
    quick_chat: "ಸುಮ್ಮನೆ ಮಾತನಾಡೋಣ",
    filterAll: "ಎಲ್ಲಾ",
    openAiOrder: "AI ಆರ್ಡರ್ ತೆರೆಯಿರಿ",
    hideAiOrder: "AI ಆರ್ಡರ್ ಮುಚ್ಚಿ",
  },
  "ml-IN": {
    appName: "SmartOrder",
    signInTitle: "SmartOrder-ൽ സൈൻ ഇൻ ചെയ്യുക",
    createAccountTitle: "പുതിയ അക്കൗണ്ട് ഉണ്ടാക്കുക",
    signInBtn: "സൈൻ ഇൻ",
    registerBtn: "അക്കൗണ്ട് ഉണ്ടാക്കുക",
    signOut: "പുറത്തിറങ്ങുക",
    demoLoginHeading: "വേഗത്തിലുള്ള ഡെമോ ലോഗിൻ (4 റോളുകൾ)",
    configure: "ക്രമീകരണങ്ങൾ",
    previewDemoMode: "ഡെമോ മോഡ് (ലോക്കൽ സേവ്)",
    liveBackendMode: "ലൈവ് FastAPI സെർവർ",
    notifications: "അറിയിപ്പുകൾ",
    allCaughtUp: "എല്ലാം വായിച്ചു",
    markAllRead: "എല്ലാം വായിച്ചതായി അടയാളപ്പെടുത്തുക",
    noNotifications: "ഇതുവരെ അറിയിപ്പുകൾ ഇല്ല.",
    unreadUpdates: "വായിക്കാത്ത അറിയിപ്പുകൾ",
    nav_order: "ഹോൾസെയിൽ ഓർഡറുകൾ",
    nav_orders: "ഓർഡർ ചരിത്രം",
    nav_insights: "സ്മാർട്ട് അലേർട്ടുകൾ",
    nav_homemade: "വീട്ടിലുണ്ടാക്കിയവ",
    nav_inventory: "സ്റ്റോക്ക് & പട്ടിക",
    nav_private: "സ്വകാര്യ രേഖകൾ",
    nav_analytics: "അനലിറ്റിക്സ്",
    nav_analyst: "AI അനലിസ്റ്റ്",
    nav_automations: "ഓട്ടോമേഷൻ",
    nav_profile: "കട വിവരം",
    nav_listings: "എന്റെ ഉൽപ്പന്നങ്ങൾ",
    nav_advisor: "AI ബിസിനസ് ഉപദേശകൻ",
    nav_saved: "സേവ് ചെയ്ത പ്ലാനുകൾ",
    role_retailer: "റീട്ടെയിലർ",
    role_wholesaler: "ഹോൾസെയിലർ",
    role_seller: "ഹോംമേഡ് വിൽപ്പനക്കാരൻ",
    role_entrepreneur: "പുതിയ സംരംഭകൻ",
    status_placed: "ഓർഡർ ചെയ്തു",
    status_confirmed: "സ്ഥിരീകരിച്ചു",
    status_packed: "പാക്ക് ചെയ്തു",
    status_out_for_delivery: "ഡെലിവറിക്ക് പുറപ്പെട്ടു",
    status_delivered: "എത്തിച്ചു",
    status_cancelled: "റദ്ദാക്കി",
    status_accepted: "സ്വീകരിച്ചു",
    status_preparing: "തയ്യാറാക്കുന്നു",
    status_ready_for_pickup: "എടുക്കാൻ തയ്യാർ",
    status_matched: "ചേർന്നു",
    status_unmatched: "പുതിയ ഇനം",
    status_needs_review: "പരിശോധിക്കുക",
    status_executed: "നടപ്പാക്കി",
    status_skipped_disabled: "നിർത്തിവച്ചു",
    search: "തിരയുക",
    add: "ചേർക്കുക",
    cancel: "റദ്ദാക്കുക",
    save: "സേവ് ചെയ്യുക",
    all: "എല്ലാം",
    refresh: "പുതുക്കുക",
    submitOrder: "ഓർഡർ അയയ്ക്കുക",
    copyToDraft: "വീണ്ടും ഓർഡർ ചെയ്യുക",
    markPackedNotify: "പാക്ക് ചെയ്ത് അറിയിക്കുക",
    preferredOnly: "ഇഷ്ടപ്പെട്ട കടകൾ",
    yourGroceryList: "നിങ്ങളുടെ പലചരക്ക് പട്ടിക",
    activeCatalogue: "ലഭ്യമായ ഉൽപ്പന്നങ്ങൾ",
    discoverWholesalers: "ഹോൾസെയിലർമാരെ കണ്ടെത്തുക",
    noOrdersFound: "ഓർഡറുകൾ ഇല്ല",
    noOrdersDesc: "ഓർഡറുകൾ കാണാൻ പലചരക്ക് പട്ടിക അയയ്ക്കുക.",
    noWholesalers: "ഹോൾസെയിലർമാരെ കണ്ടെത്തിയില്ല",
    emptyCartHint: "പട്ടികയിൽ നിന്നോ വോയിസ് അസിസ്റ്റന്റിൽ നിന്നോ ചേർക്കുക.",
    voiceInput: "വോയിസ് ഇൻപുട്ട്",
    stopListening: "നിർത്തുക",
    talkToAssistant: "സഹായിയോട് സംസാരിക്കുക",
    buddyName: "SmartOrder കൂട്ടുകാരൻ",
    buddySubtitle: "നിങ്ങളുടെ കട സഹായി",
    tapToSpeak: "സംസാരിക്കാൻ അമർത്തുക",
    stopSpeaking: "നിർത്തുക",
    listening: "കേൾക്കുന്നു...",
    thinking: "ആലോചിക്കുന്നു...",
    readAloud: "ഉറക്കെ വായിക്കുക",
    typePlaceholder: "അല്ലെങ്കിൽ ഇവിടെ ടൈപ്പ് ചെയ്യുക...",
    send: "അയയ്ക്കുക",
    sendToGroceryList: "പട്ടികയിൽ ചേർക്കുക",
    needsReviewQty: "അളവ് നൽകുക",
    buddyGreeting: "നമസ്കാരം! നിങ്ങളുടെ ഓർഡർ വിവരങ്ങൾ, പട്ടിക തയ്യാറാക്കൽ അല്ലെങ്കിൽ കട വിശേഷങ്ങൾ എന്നോട് ചോദിക്കാം.",
    quick_status: "എന്റെ ഓർഡർ നില എന്താണ്?",
    quick_last: "കഴിഞ്ഞ തവണ എന്താണ് ഓർഡർ ചെയ്തത്?",
    quick_list: "പട്ടിക തയ്യാറാക്കാൻ സഹായിക്കുക",
    quick_tips: "ഇന്നത്തെ ടിപ്സ്",
    quick_chat: "കുറച്ച് സംസാരിക്കാം",
    filterAll: "എല്ലാം",
    openAiOrder: "AI ഓർഡർ തുറക്കുക",
    hideAiOrder: "AI ഓർഡർ അടയ്ക്കുക",
  },
};

const LanguageContext = createContext({
  lang: "en-IN",
  setLang: () => {},
  languageMeta: SUPPORTED_LANGUAGES[0],
  t: (key, fallback) => fallback || key,
  translateStatus: (s) => s,
});

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved && SUPPORTED_LANGUAGES.some((l) => l.code === saved)) return saved;
    } catch {
      // ignore
    }
    return "en-IN";
  });

  useEffect(() => {
    try {
      localStorage.setItem(LANG_STORAGE_KEY, lang);
    } catch {
      // ignore
    }
    document.documentElement.lang = lang.split("-")[0];
  }, [lang]);

  const setLang = (code) => {
    if (SUPPORTED_LANGUAGES.some((l) => l.code === code)) {
      setLangState(code);
    }
  };

  const languageMeta =
    SUPPORTED_LANGUAGES.find((l) => l.code === lang) || SUPPORTED_LANGUAGES[0];

  const t = (key, fallback) => {
    const dict = TRANSLATIONS[lang] || TRANSLATIONS["en-IN"];
    return dict[key] || TRANSLATIONS["en-IN"][key] || fallback || key;
  };

  const translateStatus = (status) => {
    const norm = String(status || "")
      .trim()
      .toLowerCase()
      .replaceAll(" ", "_");
    const dict = TRANSLATIONS[lang] || TRANSLATIONS["en-IN"];
    const key = `status_${norm}`;
    return dict[key] || TRANSLATIONS["en-IN"][key] || String(status || "").replaceAll("_", " ");
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, languageMeta, t, translateStatus }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}

export function LanguageSelector({ compact = false }) {
  const { lang, setLang } = useLanguage();

  return (
    <label
      className={`inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-slate-700 transition hover:border-indigo-300 ${
        compact ? "h-9" : "py-1.5"
      }`}
    >
      <Globe className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
      <span className="sr-only">Language</span>
      <select
        value={lang}
        onChange={(e) => setLang(e.target.value)}
        aria-label="Select Language"
        className="cursor-pointer bg-transparent pr-1 text-xs font-medium text-slate-800 focus:outline-none"
      >
        {SUPPORTED_LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.nativeLabel}
          </option>
        ))}
      </select>
    </label>
  );
}

export function speakText(text, langCode, onEnd) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const cleaned = String(text || "")
      .replace(/[*_`#]/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!cleaned) return false;

    const utterance = new SpeechSynthesisUtterance(cleaned);
    utterance.lang = langCode || "en-IN";
    utterance.rate = 0.96;
    utterance.pitch = 1;

    const voices = window.speechSynthesis.getVoices() || [];
    const baseLang = utterance.lang.toLowerCase().split("-")[0];
    const exactMatch = voices.find((v) => v.lang.toLowerCase() === utterance.lang.toLowerCase());
    const prefixMatch = voices.find((v) => v.lang.toLowerCase().startsWith(baseLang));
    if (exactMatch || prefixMatch) {
      utterance.voice = exactMatch || prefixMatch;
    }

    if (onEnd) {
      utterance.onend = onEnd;
      utterance.onerror = onEnd;
    }
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeaking() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}
