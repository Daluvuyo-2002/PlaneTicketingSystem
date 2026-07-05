# Performance Guide: Remove Blocking execSync Shell Calls

This guide explains why executing synchronous shell commands (`execSync`) inside your Node.js application ruins performance, and how to remove or refactor it in [pageControllers.js](file:///c:/Users/Mr.Magagane/Documents/Practice%20+%20Experiments/PlaneTicketingSystem/controllers/pageControllers.js).

---

## 🐢 The Performance Problem: Event Loop Block
Node.js runs on a single-threaded event loop. When a synchronous process like `child_process.execSync` is executed:

1. The main thread **stops executing all other code**.
2. It waits for the OS to spawn a shell, run the command (e.g. `git status`), query the file tree, and return the result.
3. While this is running, **no other incoming HTTP requests can be accepted**, database queries remain paused, and timers are delayed.

Even though the command in [pageControllers.js](file:///c:/Users/Mr.Magagane/Documents/Practice%20+%20Experiments/PlaneTicketingSystem/controllers/pageControllers.js#L6) runs during module initialization rather than inside a request lifecycle, it slows down server boot times and is a bad practice. If moved inside a route handler under load, it would make the server non-responsive.

---

## 🛠️ Solution A: Delete the Code (Recommended)
Writing a `git_status.txt` file is typically a debugging aid and serves no function in a running airline ticketing system. Unless this file is required by an external build tool, the cleanest solution is to delete it.

### Action: Remove Lines 6-14 in [pageControllers.js](file:///c:/Users/Mr.Magagane/Documents/Practice%20+%20Experiments/PlaneTicketingSystem/controllers/pageControllers.js#L6)
Simply delete this block:
```javascript
// Remove these lines entirely:
try {
    const { execSync } = require('child_process');
    const status = execSync('git status', { encoding: 'utf8' });
    const fs = require('fs');
    fs.writeFileSync('git_status.txt', status);
} catch (e) {
    const fs = require('fs');
    fs.writeFileSync('git_status.txt', 'Error running git status: ' + e.message + '\n' + e.stack);
}
```

---

## 🛠️ Solution B: Refactor to Asynchronous Non-Blocking Execution
If recording the git status is required during runtime, refactor it to spawn the shell process in the background using `child_process.exec` (callback-based) or `util.promisify` (promise-based) to keep the event loop free.

### Asynchronous Refactoring Code:
```javascript
const { exec } = require('child_process');
const fs = require('fs/promises'); // Use promise-based fs

// Spawns shell asynchronously, freeing up Node's event loop immediately
exec('git status', { encoding: 'utf8' }, async (error, stdout, stderr) => {
    try {
        const fileContent = error 
            ? `Error running git status: ${error.message}\n${stderr}` 
            : stdout;
            
        // Non-blocking file write
        await fs.writeFile('git_status.txt', fileContent, 'utf8');
        console.log('[ASYNC] Successfully updated git_status.txt in the background.');
    } catch (writeErr) {
        console.error('Failed to write git_status.txt:', writeErr);
    }
});
```

---

## 💡 Summary of Asynchronous Best Practices
* **Never use `Sync` methods in web processes**: Avoid `fs.readFileSync`, `fs.writeFileSync`, `execSync`, etc. inside web routing logic or app lifecycles.
* **Leverage the Thread Pool**: Asynchronous equivalents execute in the background via Node's libuv thread pool, keeping the main thread free to handle millions of requests concurrently.
