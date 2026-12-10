# AURA LIVING — Modern Full-Stack E-Commerce Platform

A production-grade, database-driven e-commerce platform built with Python, Django, vanilla modern JavaScript, and custom responsive CSS. Designed with an editorial, minimalist aesthetic inspired by high-end design houses (Braun, Aesop, Apple, Teenage Engineering) rather than generic AI templates.

---

## 🌟 Key Highlights & Architecture

- **Visual Identity:** Clean typography, warm neutral palette, editorial serif accents, subtle hover transitions, zero generic gradients or neon glows.
- **Strict Zero Horizontal Overflow:** Mobile-first architecture tested from **320px** to **1920px** screen widths across phones, tablets, laptops, and ultra-wide desktop monitors.
- **Dynamic Shopping Bag:** Slide-out drawer with real-time AJAX quantity adjustment, free-shipping threshold meter ($100), and full dedicated shopping cart page.
- **Server-Side Price & Inventory Integrity:** All prices, discounts, and inventory stocks are calculated and verified atomically on the server (`select_for_update`) to prevent race conditions or client-side tampering.
- **Order Lifecycle & Tracking:** Orders transition smoothly through `Pending` → `Confirmed` → `Processing` → `Shipped` → `Delivered`, with courier tracking numbers and customer receipts.
- **Dedicated Admin Dashboard (`/dashboard/`):** Executive KPI cards (Revenue, Orders, AOV, Low Stock Alerts), complete Product CRUD, Category CRUD, Order management, and Customer directory.
- **Standard Django Admin (`/admin/`):** Full model registration with search filters and inline relations.

---

## 🛠️ Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | Semantic HTML5, Custom Responsive CSS3 (CSS Grid, Flexbox, Fluid Typography), Vanilla JavaScript (ES6+), Google Fonts (*Plus Jakarta Sans* & *Playfair Display*) |
| **Backend** | Python 3.13+, Django 6.1+ |
| **Database** | SQLite (development) with direct PostgreSQL compatibility via standard Django ORM |
| **Authentication** | Django Auth, session management, CSRF middleware, Argon2/PBKDF2 password hashing |
| **Media Handling** | Pillow, Cloud CDN-ready Unsplash imagery & local media file uploads |

---

## 🚀 Quick Start & Installation

### 1. Prerequisites
- Python 3.10+ installed
- Git

### 2. Clone and Setup Environment
```bash
# Navigate to project directory
cd e-commerce

# Create virtual environment
python -m venv venv

# Activate virtual environment
# On Windows (PowerShell):
.\venv\Scripts\Activate.ps1
# On macOS / Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
```

### 3. Environment Variables
Copy the example environment configuration:
```bash
# Windows
copy .env.example .env

# macOS / Linux
cp .env.example .env
```

### 4. Database Migrations & Preloaded Sample Data
Run the migrations and seed script to populate realistic high-resolution products, categories, reviews, variants, and test users:
```bash
python manage.py migrate
python manage.py seed_data
```

The `seed_data` command automatically provisions:
- **16 realistic products** across 4 categories (Living & Workspace, Acoustics & Audio, Ceramics & Tableware, Apparel & Carry)
- **High-res photography**, gallery images, material/color/size variants, and verified customer reviews
- **Superuser Admin Account** and a **Demo Customer Account**
- **Sample historical orders** to populate dashboard KPIs immediately

### 5. Launch Development Server
```bash
python manage.py runserver
```
Visit your store at: **`http://127.0.0.1:8000/`**

---

## 🔑 Preloaded Test Accounts

| Role | Username | Password | Access Area |
|---|---|---|---|
| **Store Administrator** | `admin` | `admin123456` | Full Store + `/dashboard/` + `/admin/` |
| **Demo Customer** | `customer` | `customer123456` | Storefront + Account Portal (`/accounts/profile/`) |

---

## 📂 Project Directory Structure

```
e-commerce/
│
├── accounts/                  # Customer authentication, address book, user profile
│   ├── models.py              # UserProfile, Address models
│   ├── views.py               # Login, Register, Profile, Address management
│   ├── forms.py               # Profile and address forms
│   └── urls.py
│
├── products/                  # Catalog, categorization, variants, reviews
│   ├── models.py              # Category, Product, ProductImage, ProductVariant, ProductReview
│   ├── views.py               # Product list, filters, search, detail, review submission
│   ├── management/commands/   # seed_data command
│   └── urls.py
│
├── cart/                      # Shopping bag and drawer API
│   ├── models.py              # Cart, CartItem
│   ├── views.py               # Add (AJAX), Update, Remove, Drawer-data API
│   ├── utils.py               # Session / user cart reconciliation helper
│   └── urls.py
│
├── orders/                    # Checkout, server-side pricing, inventory reduction
│   ├── models.py              # Order, OrderItem with frozen prices
│   ├── views.py               # Checkout, Place order (atomic), Confirmation, Tracking
│   └── urls.py
│
├── dashboard/                 # Custom store administrator portal
│   ├── views.py               # KPI summary, Product CRUD, Category CRUD, Order updates, Customers
│   ├── forms.py               # Admin forms
│   └── urls.py
│
├── core/                      # Homepage, about, contact, global context processors
│   ├── views.py               # Home, About, Contact, Newsletter, Live-search API
│   ├── context_processors.py  # Global categories, cart badge count, currency
│   └── tests.py               # Comprehensive end-to-end integration tests
│
├── templates/                 # Modular Django HTML5 templates
│   ├── base.html              # Core layout with sticky header, drawer, and footer
│   ├── core/                  # home.html, about.html, contact.html
│   ├── products/              # product_list.html, product_detail.html
│   ├── cart/                  # cart_detail.html
│   ├── orders/                # checkout.html, confirmation.html, order_detail.html
│   ├── accounts/              # login.html, register.html, profile.html
│   ├── dashboard/             # index.html, product_list.html, product_form.html, etc.
│   └── includes/              # Reusable product_card.html
│
├── static/
│   ├── css/
│   │   ├── main.css           # Design system, responsive grid, drawer, toasts
│   │   └── dashboard.css      # Admin dashboard styles
│   └── js/
│       └── main.js            # Vanilla JS drawer, AJAX cart, live search, gallery
│
├── requirements.txt           # Python package dependencies
├── .env.example               # Environment variables template
├── manage.py                  # Django CLI entrypoint
└── README.md                  # System documentation
```

---

## 🧪 Automated Testing

To run the complete automated test suite:
```bash
python manage.py test
```
The test suite covers:
1. Homepage and global context processors
2. Product catalog search, category filters, and price range sorting
3. Product detail views with variants and specifications
4. Cart operations (AJAX add, stock limit checks, line total updates, removal)
5. Atomic checkout flow and inventory stock decrement
6. Customer registration, login, logout, and protected route redirection
7. Administrator dashboard access controls and product CRUD operations

---

## 🔒 Security Best Practices Implemented

- **CSRF Protection:** Enabled on all form submissions and AJAX fetch payloads.
- **Server-Side Validation:** Prices and inventory availability are never trusted from the client; they are checked directly against the database inside an atomic transaction.
- **Password Security:** Salted and hashed passwords with length and common password validators.
- **SQL Injection Prevention:** 100% parameter-safe queries via Django ORM.
- **Route Authorization:** Protected views use `@login_required` and `@user_passes_test(lambda u: u.is_staff or u.is_superuser)`.

---

## 🚢 Production Deployment Instructions

1. **Database:** Set `DATABASE_URL` in `.env` to point to your PostgreSQL instance (e.g. Supabase, RDS, Railway, or Render).
2. **Static Assets:** Run `python manage.py collectstatic --noinput` to compile assets into `staticfiles/` and serve with WhiteNoise or Nginx.
3. **Environment Security:** Set `DEBUG=False` and set `ALLOWED_HOSTS=yourdomain.com`.
4. **WSGI Server:** Run via Gunicorn or Uvicorn:
   ```bash
   gunicorn ecommerce_core.wsgi:application --bind 0.0.0.0:8000 --workers 3
   ```
