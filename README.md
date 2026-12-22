# Meter Manager

### Purpose

**Meter Manager** is a web application designed to help **PVACD** manage its water data. It provides tools for spatial visualization, maintenance tracking, and regulatory reporting.

---

### Features

- 🗺️ Interactive map UI for meters and wells  
- 🔧 Meter activities, maintenance history, and preventive maintenance (PM) tracking  
- 📦 Inventory and part usage tracking  
- 📋 Work order and technician assignment system  
- 📑 OSE-compliant reporting endpoint  
- 🛠️ Admin features for editing, merging, and managing records  
- 👥 Role-based access control (techs, admins, etc.)  
- 🛰️ TRSS grid overlays for spatial reference  
- 💧 Continuous monitoring support for observation wells  

---

### Password Security

New and changed passwords must be at least 12 characters and include lowercase
letters, uppercase letters, numbers, and symbols. Passwords that include obvious
account identifiers such as the username, email, full name, or display name are
rejected.

Existing weak passwords do not block users from signing in. After a successful
sign-in, the application records the current password's last known strength
status so the Settings page can warn the user if their current password is weak.
The Settings password section also shows when the password was last changed.

When users type a new password, the UI shows strength feedback immediately. On
blur, the backend checks the candidate password against the Have I Been Pwned
Pwned Passwords range API using k-anonymity: only the first five characters of a
SHA-1 hash are sent, and the raw password is never sent to the third-party
service. Known compromised passwords are rejected when a password is changed.

---

### Tech Stack

| Layer         | Technology           |
|---------------|----------------------|
| **Frontend**  | React + TypeScript   |
| **Backend**   | FastAPI (Python)     |
| **Database**  | PostgreSQL + PostGIS |
| **Container** | Docker Compose       |
| **CI/CD**     | GitHub Actions       |

### Browser storage

Define application-owned localStorage keys in `frontend/src/utils/StorageKeys.ts`.
Use the `meter-manager` prefix, dot-separated scopes and kebab-case names.
Keep layout settings under `meter-manager.user.{id}.layout.{feature}.{property}`.
Use `width-px` for pixel widths and `split-percent` for left panel percentages.
Session and cache keys use `meter-manager.session.*` and `meter-manager.cache.*`.
AuthKit maintains its own keys.

The first signed-in user inherits old browser-wide preferences. Existing personal
settings stay with their original user. Run the migration tests with
`node frontend/tests/storage.test.mjs` using Node 24.

### Meter Manager releases

The expanded sidebar displays the application version from `frontend/package.json`.
Vite includes it at build time. The API has its own version.

1. From `frontend/`, run `npm version patch --no-git-tag-version` for fixes.
   Substitute `minor` for new features or `major` for breaking changes or the
   first stable release. This updates both npm manifests.
2. Add a release summary to `CHANGELOG.md`, run `npm run build` in `frontend/`,
   and commit the changelog and both manifests together.
3. Deploy through the existing `pre-production` and `production` branches.
   Verify the version in the expanded sidebar after each deployment.
4. After production succeeds, tag the exact deployed commit from the repository
   root. Replace the example version and commit SHA with the release values.

```sh
git tag -a v0.3.0 DEPLOYED_COMMIT_SHA -m "Meter Manager v0.3.0"
git push origin v0.3.0
```
