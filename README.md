# Live Job Matcher + CV Checker — Render.com Deployment

One website, two tools:
- **Find Matching Jobs** — live listings from Germany, New Zealand, Canada (via Adzuna), ranked against your CV, Apply goes to the real original posting
- **CV Checker** — instant score + fixes, no AI needed, runs on the server

## Step-by-step: deploy on Render (free)

### 1. Get a free Adzuna key (skip if you already have one)
https://developer.adzuna.com/signup — no card needed. After signup you'll see
an `Application ID` and `Application Key`. Copy both.

### 2. Put the code on GitHub
1. https://github.com/new → name it `live-job-matcher` → Create repository
2. Click **"uploading an existing file"**
3. Open this unzipped folder and select **everything inside it** (api files,
   src folder, server.js, package.json, etc.) — drag it all in at once so it
   sits at the top level of the repo, not nested in an extra folder
4. Commit changes

### 3. Create the Render service
1. Go to https://dashboard.render.com/register — sign up free (GitHub login works)
2. Click **"New +"** (top right) → **"Web Service"**
3. Connect your GitHub account if asked, then select the `live-job-matcher` repo
4. Fill in:
   - **Name:** anything, e.g. `live-job-matcher`
   - **Region:** closest to you
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
   - **Instance Type:** Free
5. Scroll to **Environment Variables**, click **Add Environment Variable**, add:
   - `ADZUNA_APP_ID` = your Adzuna Application ID
   - `ADZUNA_APP_KEY` = your Adzuna Application Key
6. Click **Create Web Service**

### 4. Wait and open
Render shows live build logs. After 2-3 minutes you'll see "Live" with a URL like:
```
https://live-job-matcher.onrender.com
```
Open that on your phone or any browser — that's your permanent link.

**Free tier note:** Render's free web services "sleep" after 15 minutes of no
visitors and take ~30-50 seconds to wake up on the next visit. This is normal
and only affects the first visit after idle time — it's not broken.

## If the build fails on Render
Click into the failed deploy → look at the build log → the actual error is
near the bottom, after "Installing dependencies." Screenshot that exact
section (not just the top summary) and we can debug the real cause.

## Running locally first (optional, recommended)
```bash
npm install
npm run build
ADZUNA_APP_ID=your_id ADZUNA_APP_KEY=your_key npm start
```
Open http://localhost:3000 — both tools fully work locally this way, same
server code that runs on Render.
