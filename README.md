# CivicSense AI
**Report. Analyze. Resolve. Transform.**

A full-stack hackathon starter for AI-assisted civic issue reporting and smart-city operations.

## Included
- Responsive React + TypeScript dashboard UI
- Citizen issue reporting with image selection and location fields
- Complaint list, filters, status tracking and detail view
- Admin overview, analytics, departments and interactive OpenStreetMap view
- Demo AI analysis clearly labelled as simulated
- Express REST API with MongoDB/Mongoose models
- JWT authentication and role-based middleware
- Environment-variable configuration

## Requirements
- Node.js 20+
- MongoDB local instance or MongoDB Atlas connection string

## Run
1. Install root dependencies:
   ```bash
   npm install
   ```
2. Install client and server dependencies:
   ```bash
   npm --prefix client install
   npm --prefix server install
   ```
3. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI` and `JWT_SECRET`.
4. Start both apps:
   ```bash
   npm run dev
   ```
5. Open the Vite URL shown in the terminal. API runs on port 5000.

Sign in to the dashboard with an existing account, or create a citizen account. Complaints are loaded from MongoDB; citizens see their own reports, while staff and administrator accounts see reports allowed by their role. New reports are saved to MongoDB. If the API is hosted somewhere other than `http://localhost:5000`, set the client's `VITE_API_URL` to the API server origin (without `/api`).

Dashboard activity and category charts are calculated from the complaint records visible to the signed-in user. Activity can be filtered to the last 7 or 30 days; resolved counts use the complaint status history.

The Departments page shows the configured departments even when their complaint count is zero, plus any additional department names found in the records. Open, resolved and critical counts come from database records. Use its refresh button to reload records.

The city map uses OpenStreetMap tiles and plots complaints with saved coordinates. Pin the location on the map when filing a report; older reports without coordinates remain in the list but cannot be placed on the map. Map tiles require an internet connection and include OpenStreetMap attribution.

Administrators can open **Users & Access** to list accounts and assign citizen or department staff roles; department staff also need a department assignment. The signed-in administrator and other administrator accounts are protected from changes by government administrators. **Settings** lets each user update their name and change their password after confirming the current password.

## Free public deployment (Render + private GitHub)

The root `Dockerfile` builds the frontend and API into one Render web service, so the website and API share one public domain. The service can run while this computer is off. Render's Free web service sleeps after 15 minutes without traffic and can take about a minute to wake up. Deployment uses a private GitHub repository as the source; Render hosts and runs the app. The `.gitignore` and `.dockerignore` files exclude local environment files and dependencies.

1. Before making the site public, change the administrator password in **Settings**.
2. Create a **private** GitHub repository and push this project to it. Do not upload `server/.env`; it is excluded by `.gitignore`.
3. In Render, connect the GitHub repository and create a Blueprint from its `render.yaml`. The Blueprint uses a Free Docker web service and generates `JWT_SECRET`.
4. In the Render service's **Environment** settings, set `MONGODB_URI` to the MongoDB Atlas connection string. Never put secrets in source files or chat.
5. In Render, open the service's **Connect → Outbound** panel and copy its regional IP ranges. Add those ranges in MongoDB Atlas under **Security → Network Access**. Do not use `0.0.0.0/0`.
6. Open the Render service URL. The first request after idle may take about a minute.

Render Free has usage limits; review the current included usage and avoid adding a payment method if you want to prevent overage charges. The running local app remains bound to `127.0.0.1`.

### Create an administrator account

Run this in PowerShell from the project folder. Use the email of an existing account to promote it (its password stays the same):

```powershell
$env:ADMIN_EMAIL = Read-Host "Admin account email"
npm --prefix server run create-admin
Remove-Item Env:ADMIN_EMAIL
```

To create a new administrator instead, also set a name and password before running the command. Enter the password securely; it is stored only as a hash:

```powershell
$env:ADMIN_EMAIL = Read-Host "Admin email"
$env:ADMIN_NAME = Read-Host "Admin name"
$securePassword = Read-Host "Admin password" -AsSecureString
$env:ADMIN_PASSWORD = [System.Net.NetworkCredential]::new("", $securePassword).Password
npm --prefix server run create-admin
Remove-Item Env:ADMIN_EMAIL, Env:ADMIN_NAME, Env:ADMIN_PASSWORD
```

## Demo mode
The frontend includes clearly labelled demonstration records so the interface is immediately presentable. The API is ready for MongoDB-backed records. Do not present demonstration metrics as live city statistics.

## Real AI integrations
The `server/src/services/aiService.js` module is a safe integration point. It currently returns a transparent demo analysis. Connect a real vision/LLM provider on the server only, using environment variables. Never expose provider keys in frontend code. AI output must remain a recommendation and should be reviewed by an authorized person.

## Important
This is a hackathon-ready starter, not a certified emergency dispatch system. Citizen reports are unverified until reviewed. For real deployment, add production-grade testing, audit logging, upload storage/scanning, email/SMS provider integration, backups, monitoring, privacy review and security assessment.
