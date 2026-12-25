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
    apiKey: "AIzaSyAlr89KBePvqL0icFqRJPeci966azyZANY",
    authDomain: "rsvp-c0068.firebaseapp.com",
    projectId: "rsvp-c0068",
    storageBucket: "rsvp-c0068.firebasestorage.app",
    messagingSenderId: "732494561499",
    appId: "1:732494561499:web:393f1d1555ec5bce024cfe"
  },
  DEMO_ADMIN_KEY: "demo"
};
