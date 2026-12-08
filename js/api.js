/* ==========================================================
   Storage layer.
   - Live mode: Firebase (Firestore + Authentication)
   - Demo mode: localStorage (this browser only)

   The Firebase SDK is loaded from Google's CDN only when needed,
   so the guest page stays light until someone submits an RSVP.
   ========================================================== */
function createRsvpApi(config, importModule) {
  const fb = config.FIREBASE || {};
  const isDemo = !fb.apiKey || !fb.projectId;
  const CDN = "https://www.gstatic.com/firebasejs/10.12.2/";
  const DEMO_KEY = "rsvp-demo-responses";
  const DEMO_SESSION = "rsvp-demo-session";

  class AuthError extends Error {}

  /* ---------- Firebase (lazy) ---------- */
  let sdkPromise = null;
  function sdk() {
    if (!sdkPromise) {
      sdkPromise = Promise.all([
        importModule(CDN + "firebase-app.js"),
        importModule(CDN + "firebase-auth.js"),
        importModule(CDN + "firebase-firestore.js")
      ]).then(([appMod, authMod, fsMod]) => {
        const app = appMod.initializeApp(fb);
        return { a: authMod, fs: fsMod, auth: authMod.getAuth(app), db: fsMod.getFirestore(app) };
      });
      sdkPromise.catch(() => { sdkPromise = null; }); // allow retry after a network blip
    }
    return sdkPromise;
  }
  const isPermission = (e) => e && (e.code === "permission-denied" || e.code === "unauthenticated");

  /* ---------- demo helpers ---------- */
  const readDemo = () => { try { return JSON.parse(localStorage.getItem(DEMO_KEY)) || []; } catch { return []; } };
  const writeDemo = (rows) => { try { localStorage.setItem(DEMO_KEY, JSON.stringify(rows)); } catch {} };
  const demoLoggedIn = () => { try { return sessionStorage.getItem(DEMO_SESSION) === "1"; } catch { return false; } };
  const setDemoLoggedIn = (on) => { try { on ? sessionStorage.setItem(DEMO_SESSION, "1") : sessionStorage.removeItem(DEMO_SESSION); } catch {} };

  async function list() {
    if (isDemo) {
      if (!demoLoggedIn()) throw new AuthError("Unauthorized");
      return readDemo().slice().reverse();
    }
    const { fs, db } = await sdk();
    try {
      const snap = await fs.getDocs(fs.query(fs.collection(db, "rsvps"), fs.orderBy("createdAt", "desc")));
      return snap.docs.map((d) => {
        const r = d.data();
        const ts = r.createdAt && r.createdAt.toDate ? r.createdAt.toDate().toISOString() : "";
        return { id: d.id, ...r, created_at: ts };
      });
    } catch (e) {
      if (isPermission(e)) throw new AuthError("NotAdmin");
      throw e;
    }
  }

  async function logout() {
    if (isDemo) { setDemoLoggedIn(false); return; }
    const { a, auth } = await sdk();
    await a.signOut(auth);
  }

  return {
    isDemo,
    AuthError,
    list,
    logout,

    /** Guest submits an RSVP. */
    async submit(rsvp) {
      const doc = {
        name: rsvp.name,
        email: rsvp.email || "",
        attending: rsvp.attending,
        guests: rsvp.guests,
        dietary: rsvp.dietary || "",
        message: rsvp.message || ""
      };
      if (isDemo) {
        const rows = readDemo();
        rows.push({ id: String(Date.now()), created_at: new Date().toISOString(), ...doc });
        writeDemo(rows);
        await new Promise((r) => setTimeout(r, 500));
        return;
      }
      const { fs, db } = await sdk();
      await fs.addDoc(fs.collection(db, "rsvps"), { ...doc, createdAt: fs.serverTimestamp() });
    },

    /** Admin logs in. Throws AuthError("Unauthorized" | "NotAdmin" | "TooMany"). */
    async login(email, password) {
      if (isDemo) {
        if (password !== config.DEMO_ADMIN_KEY) throw new AuthError("Unauthorized");
        setDemoLoggedIn(true);
        return;
      }
      const { a, auth } = await sdk();
      try {
        await a.signInWithEmailAndPassword(auth, email, password);
      } catch (e) {
        const code = (e && e.code) || "";
        if (code === "auth/too-many-requests") throw new AuthError("TooMany");
        if (/auth\/(invalid-credential|invalid-login-credentials|wrong-password|user-not-found|invalid-email|user-disabled)/.test(code)) {
          throw new AuthError("Unauthorized");
        }
        throw e;
      }
      // Signed in — but is this account on the admin list?
      try {
        await list();
      } catch (e) {
        await logout().catch(() => {});
        throw e;
      }
    },

    /** True if an admin session is already active (Firebase remembers logins). */
    async restore() {
      if (isDemo) return demoLoggedIn();
      const { a, auth } = await sdk();
      const user = await new Promise((resolve) => {
        const stop = a.onAuthStateChanged(auth, (u) => { stop(); resolve(u); });
      });
      return !!user;
    },

    /** Admin deletes one RSVP. */
    async remove(id) {
      if (isDemo) {
        writeDemo(readDemo().filter((r) => r.id !== id));
        return;
      }
      const { fs, db } = await sdk();
      try {
        await fs.deleteDoc(fs.doc(db, "rsvps", id));
      } catch (e) {
        if (isPermission(e)) throw new AuthError("NotAdmin");
        throw e;
      }
    }
  };
}

const RSVP_API = createRsvpApi(CONFIG, (url) => import(url));
