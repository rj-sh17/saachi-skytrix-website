# Saachi Skytrix Solutions website

React (frontend), Node.js with Express (backend) and MySQL (database).

## Put it online

These steps follow Hostinger's own help page. Other hosts with Node.js 22 or newer and MySQL work in the same way.

1. **Create the web app.** Open Websites, choose Create site, then Web App. Choose your domain, then "Upload your files", and upload the ZIP of this folder.
2. **Check the build settings.**
   - Node version: 22 or 24
   - Package manager: npm
   - Build command: `npm run build`
   - Entry file: `app.js`
3. **Add two environment variables:** `PUBLIC_URL`, which is your real address starting with `https://` and with no `/` at the end, and `SETUP_KEY`, a secret of 12 or more characters. Remove the other rows, then deploy. The website shows a 503 error until the next step.
4. **Create the database.** Open Databases in the website's menu and press Create under Hostinger MySQL. Hostinger adds `DATABASE_URL` to the website by itself.
5. **Deploy again.** The website creates its tables by itself, with your courses, staff and contact details.
6. **Create your admin login.** Open `https://your-domain/setup`, enter the `SETUP_KEY` and choose your own password. This page stops working once an admin exists.
7. **Remove `SETUP_KEY`** from the environment variables.

If the site does not open, read the deployment log. "Could not open the database" means the database details are wrong.

### On cPanel hosting such as Namecheap

1. In **MySQL Databases**, create a database and a user, and add the user to the database with all privileges.
2. In **File Manager**, make a folder such as `website` outside `public_html`, upload the ZIP there and extract it. Do not upload a `node_modules` folder.
3. Open **Setup Node.js App**, then Create Application.
   - Node.js version: 22 or 24
   - Application mode: Production
   - Application root: `website`
   - Application startup file: `app.js`
4. Add the environment variables from `.env.example`.
5. Press **Run NPM Install**, then **Restart**. The ZIP already holds the built website, so no build step is needed.
6. Open `/setup` on your domain to create the admin.

## Daily use

- Admin: `/admin`. Students: `/student`.
- When you add a student, the website shows a registration number and a first password once. Give both to the student. They choose their own password at the first login.
- Payments and certificates cannot be edited or deleted, only cancelled, so the records stay honest.
- "Download for Excel" in each list saves a copy of that list.
- Forgot the admin password: another admin can add a new login under Logins. Create a second admin early for this reason.

## Before real students use it

- Turn on daily backups in the hosting panel, and try restoring one.
- Fill in the fees and durations that show "Ask us".
- Check the course syllabuses, the Privacy page and the certificate wording.
- Test one full case: add a student, record a fee, issue a certificate, scan its QR code, then cancel both.

## Run it on your computer

Install Node.js 22 or newer and MySQL. Create an empty database, copy `.env.example` to `.env`, fill it in with `PUBLIC_URL=http://localhost:3000`, then:

    npm install
    npm run build
    npm start

Open http://localhost:3000/setup.

## Where things are

| Folder or file | What it does |
|---|---|
| `client/src/public.jsx` | Public pages |
| `client/src/admin.jsx`, `student.jsx` | The two portals |
| `client/src/content.js` | Services list, LPU programmes, map links |
| `client/src/styles.css` | Colours and layout |
| `server/api.js` | Every request the pages make, and the rules for each record |
| `server/auth.js` | Passwords and logins |
| `server/schema.js` | Database tables |
| `server/seed-data.json` | Starting courses, staff and contact details, used only the first time |
| `dist/` | The built website. `npm run build` makes it again |

The map picture is © OpenStreetMap contributors, and that credit must stay beside it.
