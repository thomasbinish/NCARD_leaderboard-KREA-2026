# NorthCARD Assessment Leaderboard

**MBA 2025–27 · Data Science Track**  
Foundations of Data Science · ML & Advanced EDA

---

## 📁 Folder Structure

```
leaderboard/
├── index.html        ← Main entry point (open this in browser)
├── css/
│   └── styles.css    ← All visual styles + print styles
├── js/
│   ├── data.js       ← Student data + data abstraction layer
│   └── app.js        ← All dashboard logic, render, print features
└── README.md         ← This file
```

---

## 🖨️ Print & Export Features

### Print Current Page
Click **Print Page** in the toolbar to print the currently visible page of results,
respecting all active search, group, sorting, and pagination filters.

### Print All Filtered Results
Click **Print All** to print every student matching current search/filter criteria,
ignoring pagination. Useful for full-class reports.

### Print Student Report
When a search returns exactly one student, a **Student Report** button appears.
Click it to generate a professional one-page report including:
- Student name, roll number, group
- FDS score, ML & EDA score, average
- Rank and percentile
- Integrity status
- Group context
- Institution branding

All print views open in a new tab for review before printing or saving as PDF.

---

## 👁️ View Modes

The **View Mode** bar below the controls provides optional sharing modes:

| Mode | Description |
|------|-------------|
| **Public mode** | Hides the Analytics tab — safe for student-facing sharing |
| **Hide scores below N** | Hides students with avg below a threshold (admin use) |
| **Read-only student view** | Disables the search bar — for display-only kiosks |

---

## 🔄 Updating Student Data

### Option A — Edit `js/data.js` directly
Update the `RAW` array. Each record:
```js
{ name: "Student Name", roll: "MBA202527-001", fds: 45, ml: 42, group: "A" }
```
- `fds` / `ml`: number (0–50), `null` for missing, `0` for absent
- No other file needs to change.

### Option B — Load from JSON file
```js
// In data.js, change getStudentData() to:
function getStudentData() {
  return DataLoader.fromJSON('./students.json');
}
```
JSON format: `[{ "name": "...", "roll": "...", "fds": 45, "ml": 42, "group": "A" }, ...]`

### Option C — Load from CSV file
```js
function getStudentData() {
  return DataLoader.fromCSV('./students.csv');
}
```
CSV format (header required): `name,roll,fds,ml,group`

### Option D — Google Sheets (live data)
1. Open your Google Sheet with student data
2. **File → Share → Publish to web → Comma-separated values (.csv)**
3. Copy the published URL
```js
function getStudentData() {
  return DataLoader.fromGoogleSheet('https://docs.google.com/spreadsheets/d/.../pub?output=csv');
}
```
> ⚠️ Note: Google Sheets CORS policies may block cross-origin fetches.
> For production, consider a proxy or use the Sheets API with a service account.

### Option E — REST API (future-ready)
```js
function getStudentData() {
  return DataLoader.fromAPI('https://your-backend.com/api/students');
}
```
API must return a JSON array matching the same structure.

---

## 🚀 Deployment Options

### Option A — GitHub Pages (Recommended — Free)

**Step-by-step:**

1. Go to [github.com](https://github.com) and sign in (or create an account)
2. Click **New repository** → name it `leaderboard` → set to **Public** → Create
3. Upload all files:
   - Click **Upload files**
   - Drag the entire `leaderboard/` folder contents (index.html, css/, js/, README.md)
   - Commit the upload
4. Go to **Settings → Pages**
5. Under **Source**, select `main` branch → folder `/root (/)` → **Save**
6. Wait ~60 seconds — your URL will be:  
   `https://YOUR-USERNAME.github.io/leaderboard/`

**To update data:**
- Edit `js/data.js` on GitHub directly (pencil icon) → commit → site updates automatically

---

### Option B — Netlify (Easiest — Free)

**Drag-and-drop in 60 seconds:**

1. Go to [netlify.com](https://netlify.com) → sign up free
2. On the dashboard, find the **"Want to deploy a new site without connecting to Git?"** box
3. **Drag your `leaderboard/` folder** into that box
4. Done! You get a URL like `https://random-name-123.netlify.app`

**Custom URL:**
- Go to **Site settings → Domain management → Add custom domain**

**Password protection:**
- Go to **Site settings → Access control → Password protection**
- Enable and set a password (useful for faculty-only access)

**To update data:**
- Re-drag the folder with updated `js/data.js` — Netlify redeploys automatically

---

### Option C — Vercel (Best for developers)

**Step-by-step:**

1. Push your files to a GitHub repository (see Option A, steps 1–3)
2. Go to [vercel.com](https://vercel.com) → sign in with GitHub
3. Click **Add New → Project** → Import your `leaderboard` repository
4. Leave all settings as default → click **Deploy**
5. Your site is live at: `https://leaderboard.vercel.app` (or similar)

**Automatic updates:**
- Every time you push changes to GitHub, Vercel redeploys automatically in ~10 seconds

**Custom domain:**
- Go to **Project Settings → Domains → Add** your domain

---

## 🔒 Privacy Considerations

- This dashboard is a **static site** — no server, no database, no login system
- All student data lives in `js/data.js` — keep the repository **private** if you don't want data public
- For a **public URL with hidden scores**, use the built-in **View Mode** options
- For access control, use Netlify's password protection (Option B)
- For single-student lookup, share the URL with a pre-filled search:  
  `https://your-url.com/?q=MBA202527-006` *(future enhancement)*

---

## 🛠️ Technical Notes

- **No build step required** — pure HTML, CSS, and vanilla JavaScript
- **Works offline** — open `index.html` directly in any browser
- **All fonts** load from Google Fonts (requires internet for first load; cached thereafter)
- **Theme** (dark/light) is saved in `localStorage` and persists across sessions
- **Print** opens a new tab for preview — save as PDF using browser's print dialog

---

*NorthCARD MBA 2025–27 · Data Science Assessment · Internal Use Only*
