# Reden & Josefa RSVP site

A static HTML/CSS/JS site, hosted on **Vercel**, with **Firebase** as the database:
**Firestore** stores the RSVPs and **Firebase Authentication** handles the admin login.

- `index.html` is the guest invitation and RSVP form
- `admin.html` (or `/admin` on Vercel) is the admin dashboard. It needs an email and password login, and shows counts, search, filters, CSV export and a delete button for each RSVP.

There's no server code. Firestore security rules (`firebase/firestore.rules`) decide what each person can do:

| Who | Can do |
|---|---|
| Guests (anyone) | **Add** an RSVP, nothing else. They can't read other people's RSVPs. |
| Admins (logged-in users whose email is in the `admins` collection) | **Read** and **delete** RSVPs |

## 1. Set up Firebase (about 10 minutes, free Spark plan)

1. Go to **console.firebase.google.com** and click **Create a project**. Google Analytics isn't needed.
2. **Register a web app.** On the project overview, click the **`</>` (Web)** icon. Give it any nickname and **skip** "Firebase Hosting".
   You'll see a `firebaseConfig = { apiKey: ..., authDomain: ..., ... }` block. Keep it open for step 6.
3. **Turn on the database.** Go to **Build → Firestore Database → Create database**.
   - Location: pick one near you, such as `asia-southeast1` (Singapore).
   - Start in **production mode**.
4. **Paste in the security rules.** Go to **Firestore Database → Rules**, replace everything with the contents of `firebase/firestore.rules`, and click **Publish**.
5. **Create your admin login.**
   1. Go to **Build → Authentication → Get started → Sign-in method → Email/Password → Enable → Save**.
   2. Go to **Authentication → Users → Add user** and enter your email and a strong password.
   3. Go back to **Firestore Database → Data → Start collection**:
      - Collection ID: `admins`
      - Document ID: your email **in lowercase**, exactly as you entered it in step 5.2
      - Add any field, for example `role` = `admin`, then click **Save**.
6. **Connect the site.** Copy the values from step 2 into `js/config.js`:

   ```js
   FIREBASE: {
     apiKey: "AIza...",
     authDomain: "your-project.firebaseapp.com",
     projectId: "your-project",
     storageBucket: "your-project.appspot.com",
     messagingSenderId: "123456789",
     appId: "1:123456789:web:abc123"
   },
   ```

   These values are safe to make public. The security rules are what protect the data.

## 2. Deploy to Vercel

**The easiest way, using GitHub:** push this folder to a GitHub repository. Then in Vercel, choose **Add New → Project → Import** that repository and click **Deploy**. There's nothing to build, so leave every setting as it is.

**Or from the terminal:** run `npx vercel` in this folder, then `npx vercel --prod` to publish.

Your site will be at `https://your-project.vercel.app`, and the admin page at `https://your-project.vercel.app/admin`.

**After deploying:** in Firebase, open **Authentication → Settings → Authorized domains → Add domain** and add your Vercel domain (for example `your-project.vercel.app`), plus any custom domain you use. Without this, the admin login won't work on the live site.

## Adding another admin

1. Go to **Authentication → Users → Add user** and enter their email and a password.
2. Go to **Firestore → Data → admins → Add document**. The Document ID is their email in lowercase.

## Demo mode

While `apiKey` is empty, responses are saved only in the browser they were sent from, and the admin password is `demo`. This is only for previewing the site. It's also why an RSVP sent from one browser doesn't show up in another.

## Customize

- Names, date, venue, reply-by date and the hashtag are in `index.html`.
- The envelope opening screen is at the top of `index.html` (the `invite` block), styled in `css/envelope.css` and animated by `js/envelope.js`. Links that go straight to a section, like `/#rsvp`, skip the envelope.
- Colors are the CSS variables at the top of `css/style.css`.
