// Usage: npm run make-admin -- you@example.com   (sign up on the site first)
const db = require('../db');
const email = (process.argv[2] || '').trim().toLowerCase();
const { changes } = db.prepare('UPDATE users SET is_admin = 1 WHERE email = ?').run(email);
console.log(changes ? `${email} is now an admin. Refresh the website.` : 'No account with that email. Sign up first.');
process.exitCode = changes ? 0 : 1;
