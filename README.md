# PriceScout Pakistan: Price Comparison and Nearby Shops

Search for any product (phones, clothes, groceries, beauty, home appliances), compare **live prices from 14 real Pakistani online stores**, see the **AI fair price range**, and get the **address of the nearest shop** that sells it.

Built only with **HTML, CSS, JavaScript, Tailwind CSS, React, Node.js (Express) and MongoDB**.

**Live website:** https://priceout.vercel.app

---

## Features

| Feature | What it does |
|---|---|
| **Live store search** | One search asks every relevant store in parallel. Results are saved in MongoDB and reused for 6 hours. If every store fails, the last saved prices are shown and marked as old. Without saved prices, a clear error is shown and nothing is saved. |
| **Describe it** | Type what you want in English or Roman Urdu, for example *"ammi ke liye kala lawn suit 5000 se kam"*. The AI turns it into a search, a category and a budget filter. |
| **Same product at every store** | Titles are matched by brand and model number. Storage size, variant (Pro/Max/Plus), PTA status, used phones and accessories are told apart, so an *iPhone 16* is never compared with an *iPhone 16 Pro Max* or a phone case. If only one title mentions PTA and the prices are more than 25% apart, they are treated as different versions. |
| **AI fair price range** | Every price saved for the product (all stores, every day it was seen) gives a fair range: unusual prices are dropped, then the 25th–75th percentile is taken. Gemini explains the result in plain words but never invents numbers. |
| **"I'm about to buy this"** | Enter the price a shop is asking. You get a verdict (Best / Good / Fair / Overpriced), how much you could save, and the cheaper stores with the **address of their nearest branch**. When you type a product name, only that exact version is compared. |
| **Out of stock → alternative** | If the item is out of stock, the page shows the cheapest store that has it and lists the address of its nearest branch. |
| **Nearby shops** | Real shops from OpenStreetMap, stored in MongoDB with a `2dsphere` index and listed nearest first (`$geoNear`) with name, address, distance, phone and opening hours. |
| **Sales near me** | Real discounts from store websites (last 3 days). Branches of chains with a sale today get a **SALE** badge. |
| **Roles** | Every account is a **user**, **manager** or **admin**. A higher role can do everything the lower ones can, plus more on the dashboard (see *Login and roles*). |
| **Login** | Sign up and log in with an email and password to save a history of searches, opened products and price checks ("My history"). The page has tabs for logging in and signing up, and a button to show the password. Visitors who are not logged in can search and view, and a notice tells them that nothing is saved. There is no password reset. |
| **UX** | Light and dark mode, mobile-first layout, loading skeletons, empty and error states, and an accessible search combobox. |

---

## Stores compared

| Category | Stores |
|---|---|
| Electronics | iShopping.pk, Shophive, Mega.pk, Friends Home, Al-Fatah |
| Clothes and fashion | Gul Ahmed, J. (Junaid Jamshed), Outfitters, Limelight, Bonanza Satrangi, Nishat Linen, Maria B, Edenrobe, Al-Fatah, iShopping.pk |
| Grocery | Al-Fatah, iShopping.pk |
| Beauty | Saeed Ghani, J. (Junaid Jamshed), Al-Fatah, iShopping.pk |
| Home and appliances | Friends Home, Mega.pk, Gul Ahmed, Nishat Linen, Al-Fatah, iShopping.pk |

### Scraping politely and legally

- Every request first checks the store's **robots.txt** (RFC 9309 parser; the longest matching rule wins). Disallowed pages are never fetched.
- Each store gets at most **one request every 2 seconds**.
- The User-Agent honestly identifies the app: `PriceScoutBot/1.0 (student price-comparison project)`.
- Only public search pages are read, the same pages a visitor sees. Results are cached so stores are not asked again for 6 hours.
- Each store is an **adapter** (`server/src/scrapers/stores.js`) with three parsers: Magento HTML, the Shopify `search/suggest.json` endpoint, and Mega.pk. When a store fails, only that store is affected (`Promise.allSettled` with a 20-second timeout per store).

---

## Architecture

```mermaid
flowchart LR
  subgraph Client["React + Tailwind (Vite)"]
    Pages --> Ctx["Context: Theme, Location, Auth"]
    Pages --> API["services/api.js"]
  end
  API -- "REST /api" --> Express
  subgraph Server["Node.js + Express"]
    Express["Routes"] --> Controllers --> Services
    Services --> Scrapers["Store scrapers (robots.txt, rate limit)"]
    Services --> Gemini["Gemini AI (describe, advice)"]
    Services --> OSM["OpenStreetMap shop data"]
    Services --> Models["Mongoose models"]
  end
  Models --> DB[(MongoDB)]
  Scrapers --> Stores((14 PK stores))
```

### MongoDB collections

The database is `pricescout` on the local MongoDB server (`mongodb://127.0.0.1:27017`). The live website uses a cloud database.

| Collection | Holds | Key indexes |
|---|---|---|
| `listings` | One product at one store: title, price, original price, stock, image, URL | `url` unique, text index on `title` |
| `listingprices` | Price of each listing on each day it was seen (input for the fair range) | `{listing, date}` unique |
| `searchcache` | Which listings a search returned, and when | `key` unique |
| `shops` | Real shops from OpenStreetMap with address and location | `location` **2dsphere** |
| `shopareas` | Which map areas were already downloaded, so each is downloaded at most once a week | `key` unique |
| `users` | Accounts: name, email, password hash and role | `email` unique |
| `history` | What each user searched, opened and checked | `{user, type, key}` unique |

---

## How the fair price range is worked out

`server/src/utils/priceRange.js` holds `computePriceRange(prices)`, a pure function:

1. Collect every saved price for the product: all stores, every day it was seen.
2. Remove outliers using the IQR rule: anything below Q1 − 1.5×IQR or above Q3 + 1.5×IQR is dropped.
3. **Fair range = 25th to 75th percentile** of what is left, rounded to shop-friendly steps: Rs 10 under 1k, Rs 50 under 10k, Rs 100 under 1 lac, then Rs 500. With only 1–2 prices (or almost no spread), the range is ±5% around the median.
4. The result also includes the median, average, min, max, sample size and a confidence level (low with 1–2 prices, medium with 3–7, high with 8 or more).

Gemini receives only these computed numbers and writes 2–3 sentences of advice plus a shopping tip, such as checking PTA approval. If the AI is unavailable, a template gives the same facts.

**Price check verdicts** (`utils/priceCheck.js`):

| Verdict | Rule |
|---|---|
| **Best** | No store has it cheaper and the price is not above the fair range |
| **Good** | Within 3% of the cheapest store, or at or below the low end of the range |
| **Fair** | Inside the fair range, but a cheaper store exists |
| **Overpriced** | Above the fair range and a cheaper store exists |

---

## Login and roles

**Login with JWT** (`utils/token.js`, `middleware/auth.js`):

1. At login the server checks the password and makes a **JWT**: a text with the user's id and role, signed with the secret key `JWT_SECRET`.
2. The browser keeps the token in an `httpOnly` cookie and sends it with every request.
3. `loadUser` checks the signature and the expiry date (7 days). A changed token has a wrong signature and is refused.
4. The current role is then read from the database, so a new role or a deleted account counts at once.

**Roles** (`utils/roles.js`). `requireRole('manager')` in `routes/index.js` protects a route: visitors get 401, a role that is too low gets 403.

| Can do | User | Manager | Admin |
|---|---|---|---|
| Search, check prices, see and delete own history | ✅ | ✅ | ✅ |
| Dashboard: see statistics, hide or show wrong products | | ✅ | ✅ |
| Dashboard: see all users, change roles, delete accounts | | | ✅ |

Everybody who signs up is a normal user. Make the **first admin** from the terminal, after signing up on the website:

```bash
npm run set-role -- someone@example.com admin
```

**Demo accounts** (`services/demoService.js`): with `DEMO_ACCOUNTS=true`, the login page has a button for each role that fills in the email and password of its demo account. You then press *Log in*, and the normal login checks them. With the setting off, demo accounts cannot log in at all. Because anybody can use them, the demo admin sees real email addresses only as `a***@gmail.com` and can only change demo accounts. The demo manager and admin can hide products for everybody, so turn this on for the live website only while you need it.

About `set-role`: it changes the database in `server/.env`. For the live website, open the `users` collection in MongoDB Atlas and set `role` to `admin` for your account.

---

## Project structure

```
semester_project_web/
├── api/index.js                    entry point of the API on Vercel
├── client/                         React + Tailwind (Vite)
│   └── src/
│       ├── components/             SearchBar, ListingCard, CompareTable, PriceRangeCard, AdviceCard,
│       │                           PriceCheckPanel, NearbyShops, DescribeDialog, StoreStatusBar, ...
│       ├── context/                Theme (dark mode), Location (browser GPS), Auth (logged-in user)
│       ├── hooks/                  useFetch (loading/error/abort), useDocumentTitle
│       ├── pages/                  Home, Search, Item, Nearby, PriceCheck, Auth, History, Dashboard, NotFound
│       ├── services/api.js         every HTTP call in one place
│       └── utils/                  PKR formatting, categories, roles
└── server/
    ├── src/
    │   ├── scrapers/               robots.txt, polite fetch, parsers, 14 store adapters
    │   ├── services/               search, compare, nearby shops, gemini, ai, history, manage (dashboard), demo accounts
    │   ├── controllers/  routes/   REST API
    │   ├── middleware/             errorHandler, auth (who is logged in, and which role?)
    │   ├── models/                 Listing, ListingPrice, SearchCache, Shop, ShopArea, User, History
    │   ├── utils/                  matching, priceRange, priceCheck, geo, validation, password, token (JWT), roles
    │   └── jobs/                   warm.js (popular searches), setRole.js (first admin)
    └── tests/                      node:test unit tests
```

Every file starts with a short comment that says what it does, and the main steps inside each function are commented. The code uses plain JavaScript (simple loops, if/else and small named functions) so each part can be followed step by step.

---

## Setup

**Requirements:** Node.js 20+, MongoDB running locally (or an Atlas URI), and internet access (stores, shop data, AI).

```bash
# 1. Install
npm run install:all

# 2. Configure the server
copy server\.env.example server\.env      # macOS/Linux: cp server/.env.example server/.env
#    then put your Gemini key in GEMINI_API_KEY (free key: https://aistudio.google.com/apikey)
#    and a long random text in JWT_SECRET (needed for logging in)

# 3. (Optional) Fill the database with real prices for popular searches (about 1 minute)
npm run warm

# 4. Start the API (terminal 1): http://localhost:5000/api
npm run server

# 5. Start the website (terminal 2): http://localhost:5173
npm run client
```

Run the 39 unit tests with `npm test`. Allow location access in the browser to see shops near you. Without it, distances are measured from central Islamabad.

### Environment variables (`server/.env`)

| Variable | Default | Purpose |
|---|---|---|
| `PORT` | `5000` | API port |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/pricescout` | MongoDB connection |
| `CLIENT_ORIGIN` | `http://localhost:5173` | Allowed CORS origins |
| `JWT_SECRET` | *(empty)* | Secret key that signs the login tokens. Without it nobody can log in; the rest still works. |
| `DEMO_ACCOUNTS` | *(off)* | `true` shows the demo accounts on the login page |
| `GEMINI_API_KEY` | *(empty)* | Turns on AI description search and price advice. Without it, rule-based fallbacks are used. |
| `GEMINI_MODEL` | `gemini-3.5-flash` | Main model (falls back to lighter models if it is busy) |
| `SEARCH_CACHE_HOURS` | `6` | How long a search result is reused |

> **Keep `server/.env` private.** It holds your API key and the JWT secret. Never commit it to git.

### Deploying on Vercel

The website and the API are deployed together as one Vercel project:

- `vercel.json` installs both folders, builds the React site into `client/dist` and sends every `/api/...` request to `api/index.js`.
- `api/index.js` connects to MongoDB once, then passes each request to the same Express app used locally.
- The live site needs a cloud database. Connect **MongoDB Atlas** (free tier) in Vercel under *Storage*, or add `MONGO_URI` yourself. Then add `GEMINI_API_KEY` and `JWT_SECRET` (a new random text, not the one from your computer) under *Settings → Environment Variables*.

---

## API reference

Base URL `http://localhost:5000/api`. Errors are returned as `{ "error": { "message": "..." } }` with the correct status code.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | API, database and AI status (the database is tested with one small real query) |
| GET | `/search?q=&category=&refresh=1` | Live search across stores. Returns `results`, `range`, `statuses` (per store) and `source` (live, cache or stale). |
| GET | `/suggest?q=` | Instant suggestions from saved listings |
| POST | `/ai/describe` `{ text }` | Description → `{ query, category, maxPrice, minPrice }` |
| GET | `/items/:id` | Item, offers at every store, best deal, alternative if out of stock, similar items, fair range |
| GET | `/items/:id/advice` | AI advice text and tip (cached for 12 hours) |
| GET | `/deals?category=&limit=` | Real current discounts |
| GET | `/stores` | Stores and how many prices are saved for each |
| GET | `/nearby?lat=&lng=&kind=&stores=&radius=` | Real shops with address and distance, nearest first |
| POST | `/price-check` `{ listingId or query, price, lat, lng }` | Verdict, savings and cheaper options with their nearest branch address. `price` is from 1 to 10,000,000. `note` is set when PTA and non-PTA prices are mixed. |
| POST | `/auth/signup` `{ name, email, password }` | Creates an account and logs in |
| POST | `/auth/login` `{ email, password }` | Logs in (puts the JWT in a cookie) |
| POST | `/auth/demo` `{ role }` | Email and password of the demo account of a role, for filling in the form (only with `DEMO_ACCOUNTS=true`) |
| POST | `/auth/logout` | Logs out (removes the cookie) |
| GET | `/auth/me` | The logged-in user (`null` for a visitor), and if demo accounts are on |
| GET | `/history` | The newest 50 history entries of the logged-in user |
| DELETE | `/history` or `/history/:id` | Clears the history, or removes one entry |
| GET | `/manage/stats` | **Manager:** number of products, prices and users |
| GET | `/manage/products?q=` | **Manager:** saved products by title (without `q`: the hidden ones) |
| PATCH | `/manage/products/:id` `{ hidden }` | **Manager:** hides a wrong product, or shows it again |
| GET | `/manage/users` | **Admin:** all accounts |
| PATCH | `/manage/users/:id` `{ role }` | **Admin:** changes a role (not your own) |
| DELETE | `/manage/users/:id` | **Admin:** deletes an account and its history (not your own) |

**Security:**
- every parameter is validated
- JSON bodies are limited to 20 KB
- rate limits: 600 requests per 15 minutes overall, with tighter limits for store searches, AI calls and logging in
- passwords are saved only as salted scrypt hashes (Node's built-in `crypto`)
- login uses a signed JWT (HS256, 7 days) in an `httpOnly`, `sameSite` cookie (https only on the live site)
- every dashboard route checks the role on the server
- every history query includes the user's id, so people only see their own history
- CORS is restricted to the allowed origins
- the error handler never leaks stack traces
- the API key is kept on the server only

---

## Notes and limits

- Prices come from the stores' public websites. A physical branch may charge a slightly different price from its online store.
- Shop names and addresses come from OpenStreetMap volunteers, so some shops in Pakistan may be missing, and some addresses are written in Urdu.
- Distances are measured in a straight line from your location.
- A forgotten password cannot be reset, and email addresses are not verified.
- Logging out removes the token from the browser. The server keeps no list of tokens, so a copied token would work until it expires (at most 7 days).
- The login cookie needs the website and the API on the same domain, as they are on Vercel and in development.
- On Vercel, the first visit after a quiet period is slower because the API has to start again. Each running copy of the API counts its own rate limits and 2-second gaps.
