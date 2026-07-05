# Security Guide: Path Decoupling & Git History Scrubbing

This guide explains how to remove absolute local filesystem paths containing sensitive user details from your source code and purge them completely from your Git commit history.

---

## 🛠️ Step 1: Decouple Local Paths to Environment Variables
Instead of hardcoding absolute paths inside code files, store them inside your environment configuration (`.env`), which is ignored by version control.

### 1. Add Configuration in `.env`
Add the path definition to your local [.env](file:///c:/Users/Mr.Magagane/Documents/Practice%20+%20Experiments/PlaneTicketingSystem/.env) file:
```env
ASSET_SOURCE_DIR=C:\Users\Mr.Magagane\.gemini\antigravity-ide\brain\0e98f7fe-4245-4bcc-9410-21d33c44b860
```
---Need to Do by 29/06/2026

### 2. Update [pageRoutes.js](file:///c:/Users/Mr.Magagane/Documents/Practice%20+%20Experiments/PlaneTicketingSystem/routes/pageRoutes.js#L9)
Refactor the router file to consume the configuration variable dynamically, adding a fallback check to prevent app crashes if the path is missing:
```javascript
// routes/pageRoutes.js (Line 9)
const sourceDir = process.env.ASSET_SOURCE_DIR;

if (!sourceDir) {
  console.warn("WARNING: ASSET_SOURCE_DIR environment variable is not defined. Skipping asset synchronization.");
} else {
  // Execute sync logic using sourceDir...
}
```

### 3. Update [pageControllers.js](file:///c:/Users/Mr.Magagane/Documents/Practice%20+%20Experiments/PlaneTicketingSystem/controllers/pageControllers.js#L34)
Similarly, update the ticket handler's local variables:
```javascript
// controllers/pageControllers.js (Line 34)
const sourceDir = process.env.ASSET_SOURCE_DIR;
if (sourceDir && fs.existsSync(sourceDir)) {
  // Execute copying logic...
}
```

---

## 🧹 Step 2: Scrub Sensitive Strings from Git History
Simply committing a change that deletes a string from a file **does not delete it from your Git history**. The old string remains in your previous commits. 

To safely share this repository with clients, you must completely purge the sensitive path from your history. We will use the modern, officially recommended tool: **`git-filter-repo`**.

### 1. Install `git-filter-repo`
`git-filter-repo` is written in Python. Run this on your local machine terminal:
```bash
pip install git-filter-repo
```

### 2. Create the Replacement Expressions File
Create a temporary file named `expressions.txt` in your project folder containing the string pattern to rewrite. Specify the replacement value after a `==>` delimiter:

```text
C:\Users\Mr.Magagane\.gemini\antigravity-ide\brain\0e98f7fe-4245-4bcc-9410-21d33c44b860 ==> process.env.ASSET_SOURCE_DIR
Mr.Magagane ==> developer
```

### 3. Run the Scrubbing Command
Execute the filter command to rewrite all historical commits, replacing the target strings across all files, commit messages, and trees:

```bash
git filter-repo --replace-text expressions.txt
```
*Note: Make sure all changes are committed and backed up before executing, as this changes git history. If it warns about a non-fresh clone, you can add `--force` to override.*

### 4. Push Scrubbed History back to GitHub/GitLab
Once rewritten locally, your history will mismatch the remote. You must perform a force-push to update the remote server:

```bash
git push origin --force --all
git push origin --force --tags
```

> [!IMPORTANT]
> **Co-worker Coordination**: Warn other developers working on this project before force-pushing. They must delete their local folders and **re-clone** the repository fresh. Pulling the changes will merge the old, dirty commits back into the new history.

Status: Incomplete (Git Cleanup and process.env)
Work Done By: Daluvuyo Magagane
Date: 23/06/2026
Required Study: process.env and delimiters