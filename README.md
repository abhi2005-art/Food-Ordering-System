# Fresh Fare - food ordering website

Node.js (Express) + SQLite (SQL) + HTML, CSS and JavaScript. No PHP, no XAMPP.

## Run it
1. Install Node.js 22.13 or newer from https://nodejs.org
2. Open a terminal in this folder
3. `npm install`
4. `npm start`
5. Open http://localhost:3000  (do not double-click the HTML files)

The database file `db/freshfare.sqlite` is created and filled on first start.
To reset all data, stop the server and delete that file.
An "ExperimentalWarning: SQLite" message on start is harmless.

## Admin page
Sign up on the website, then run `npm run make-admin -- your@email.com` and refresh.

## Tests
`npm test`

## Features
Restaurants and menus, search, sort, veg filter, nutrition details, cart, offers,
delivery fee and GST, sign up and sign in, cash-on-delivery orders, order history and
cancel, drawing note, location autofill, table booking, contact form, admin dashboard,
XML menu at /menu.xml.

## Folders
- `server.js` - all API routes
- `db/schema.sql` - tables; `db/seed.js` - sample restaurants and dishes
- `public/` - pages, styles, scripts, images
- `tests/` - API tests

## Errors fixed from the old version
1. No Node server existed, although pages called localhost:3000 and localhost:4000.
2. Sign In could never work (no server behind it) and there was no sign-up page.
3. `submit_form.php` put user input straight into SQL (SQL injection), stored plain passwords and handled the contact form as a login.
4. The home page file was misspelled `exlpore.php`; other pages linked to `explore.php`.
5. Links pointed to files on your own C: drive.
6. Missing pages: signup, about, contact, privacy, terms, product3, product4 and several ice cream shops.
7. `burgerlist.html` was a copy of the pizza list, so there were no burger restaurants.
8. `IceCreamlist.html` link had the wrong letter case (fails on Linux hosting).
9. `menu.json` named images that did not exist; `static.html` used missing dish1-3.jpg.
10. Payment page said "Order Placed" but saved nothing.
11. Cart items differed in format between pages, and there was no quantity.
12. Prices were trusted from the browser.
13. "More..." buttons wrote into elements that did not exist.
14. Most search boxes and several Add to cart buttons did nothing.
15. Pizza Hut and Brik Oven pages had mismatched descriptions (for example "spicy sausage" on a veg pizza).
16. Layouts used large negative margins and broke on phones.

## Changes to be aware of
- AngularJS (no longer maintained) and Bootstrap were replaced with plain JavaScript and CSS.
- Burger dishes, some other dishes, prices, ratings, areas and the fees are sample data. Edit them in `db/seed.js` before first start, or on the admin page.
- Styled XML (XSLT) is being removed from browsers, so /menu.xml may show as plain XML.
