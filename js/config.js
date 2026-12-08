/* ==========================================================
   CONFIG — the only file you need to edit to go live.

   Firebase console → Project settings (⚙) → General →
   "Your apps" → Web app → SDK setup and configuration → Config.
   Copy those values into FIREBASE below.

   These values are MEANT to be public. What protects the data is
   firebase/firestore.rules: guests can only ADD an RSVP, and only
   admins (listed in the "admins" collection) can read or delete.

   While apiKey is empty the site runs in DEMO MODE: responses are
   saved only in *this* browser. Demo admin password: demo
   ========================================================== */
const CONFIG = {
  FIREBASE: {
    apiKey: "",
    authDomain: "",
    projectId: "",
    storageBucket: "",
    messagingSenderId: "",
    appId: ""
  },
  DEMO_ADMIN_KEY: "demo"
};
