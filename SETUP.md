# Setting up Longbox

There are three parts. Each is a one-time job:

1. **Publish the site** on GitHub Pages (about 5 minutes). After this, Longbox works on any device, but progress is saved on each device separately.
2. **Turn on sync** with a free Supabase project (about 15 minutes). After this, progress follows you between devices.
3. **Install it** on your phone's home screen (optional, 1 minute).

> Dashboard menus on GitHub and Supabase get renamed from time to time. If a label below doesn't match exactly, look for the closest equivalent.

---

## 1. Publish the site

The site deploys automatically from the `main` branch.

1. **Create `main`.** If the repository has no `main` branch yet, open the branch list on GitHub (the branch dropdown → **View all branches**), click **New branch**, name it `main` and base it on the branch with the Longbox code. Alternatively, merge the pull request into `main`.
2. **Make `main` the default branch:** **Settings → General → Default branch**. This keeps the links inside the app pointing at the right files.
3. **Turn on Pages:** **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. **Deploy:** go to **Actions → Check and deploy → Run workflow** and pick `main`. Any later push to `main` deploys automatically.

When the run finishes (about 2 minutes), the site is live at:

```
https://<your-github-username>.github.io/comic-tracker/
```

The repository is **public**, so anyone can see the code and the catalog. Your reading progress is not public: it lives on your devices and, once sync is on, in your own Supabase database behind your sign-in.

---

## 2. Turn on sync (Supabase)

### 2a. Create the project

1. Sign up at [supabase.com](https://supabase.com) and click **New project**. The free plan is enough.
2. Choose a name (e.g. `longbox`), set a database password (you won't need it again, but keep it somewhere safe), and pick the region nearest you.
3. Wait for the project to finish setting up.

### 2b. Create the database table

1. Open **SQL Editor** → **New query**.
2. Copy everything in [`supabase/schema.sql`](supabase/schema.sql), paste it in, and click **Run**. You should see "Success. No rows returned".

This creates one table, `reads`, which only the signed-in owner can read or write. It also creates one function that uploads changes and keeps whichever change is newest.

### 2c. Make it single-user

1. **Authentication → Sign In / Providers**: make sure **Email** is enabled, then turn **off** "Allow new users to sign up". Nobody else can create an account.
2. **Authentication → Users → Add user → Create new user**: enter your email address, any password, and tick **Auto Confirm User**. This is the only account that can sign in. (Longbox signs in by email code, so the password is never used.)

### 2d. Allow sign-in from your site

1. **Authentication → URL Configuration**:
   - **Site URL**: `https://<your-github-username>.github.io/comic-tracker/`
   - **Redirect URLs**: add the same address. If you'll run the site locally, also add `http://localhost:5173/`.
2. **Authentication → Emails → Magic Link** (under Templates): add the code to the email so you can type it instead of tapping the link. Replace the message body with:

   ```html
   <h2>Sign in to Longbox</h2>
   <p>Your code is <strong>{{ .Token }}</strong></p>
   <p>Or <a href="{{ .ConfirmationURL }}">tap here to sign in</a>.</p>
   ```

   The code matters on iPhone: a home-screen app can't receive a link opened from the Mail app, but you can type the code into it.

### 2e. Connect the site to Supabase

1. In Supabase, open **Project Settings → API** (or the **Connect** button at the top). Copy the **Project URL** and the **anon / publishable** key.
2. On GitHub, open **Settings → Secrets and variables → Actions → Variables** tab and create two repository variables:

   | Name | Value |
   |---|---|
   | `SUPABASE_URL` | the Project URL, e.g. `https://abcd1234.supabase.co` |
   | `SUPABASE_ANON_KEY` | the anon / publishable key |

   These two values are designed to be public. What protects your data is the row-level security set up in step 2b. **Never** paste the `service_role` / secret key anywhere.
3. Re-run the deploy: **Actions → Check and deploy → Run workflow** on `main`.

### 2f. Sign in on each device

Open the site and tap the **Sign in** chip at the top right (it said **Local** before sync was set up). Enter your email, then type the 6-digit code from the email or tap its link.

The first time you sign in on a device, any progress already on it is uploaded and merged with everything else. If two devices changed the same issue, the most recent change wins.

The chip shows the sync state: **Synced**, **Syncing**, **Offline** (changes are saved and will upload later) or **Sync error** (open it for details).

### Good to know

- **Free projects pause after about a week of no use.** If that happens, Longbox keeps working on your devices and shows **Sync error**. Open the Supabase dashboard and click **Restore project**; everything syncs once it's back.
- **Backups:** **Account → Download backup** saves a copy of your progress as a file at any time. **Import backup** merges one back in.

---

## 3. Install on your phone

- **iPhone (Safari):** open the site → **Share** → **Add to Home Screen**.
- **Android (Chrome):** open the site → **⋮** menu → **Install app** (or **Add to Home screen**).

The installed app works offline. Stamps made offline sync the next time you're online.

---

## Running it on a computer (optional)

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
npm install
cp .env.example .env.local   # then fill in the two Supabase values (or leave blank for local-only)
npm run dev                  # http://localhost:5173
npm run check                # validate the catalog, type-check and run the tests
```
