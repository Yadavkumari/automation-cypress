# 🛡️ Self-Healing Cypress Automation Framework

This project is a modern End-to-End (E2E) UI Automation framework built with [Cypress](https://www.cypress.io/). It features a custom **Self-Healing Locator Engine** integrated with the **Page Object Model (POM)** design pattern.

Unlike traditional automation frameworks where a minor UI change (like a modified class name or data attribute) causes the entire test suite to crash, this framework intelligently cycles through a configured array of fallback locators. If a primary locator breaks, it dynamically heals the test using fallback locators, finishes the run, and warns the engineer to update the locator later—drastically reducing pipeline failures and maintenance overhead.

---

## 🚀 Features

- **Custom `cy.getWithFallback()` Command:** Secure local DOM traversal to find elements safely.
- **Automated Fallback Architecture:** Arrays of locators ordered from most specific (e.g., `data-cy`) to most generic (e.g., textual contents).
- **In-Depth Reporting (`cy.printHealingReport`)**: Dumps a summary report of healed elements and failed elements both in the Cypress UI logs and the CLI terminal.
- **Page Object Model (POM):** Clean, maintainable, and scalable test architecture.
- **Automated Video Recording:** Native support for video generation on headless runs.

---

## 🛠️ Prerequisites

Before you begin, ensure you have the following installed to run this project:
- **[Node.js](https://nodejs.org/en/download/)** (v14 or higher)
- **Git** (for cloning the repository)

---

## 📦 Installation & Setup

1. **Clone the repository:**
   ```bash
   git clone <your-repository-url>
   cd Cypress_automation
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

---

## 🎮 Running the Tests

### 1. Interactive UI Mode
To open the interactive Cypress Test Runner, run:
```bash
npx cypress open
```
*Once the window opens, click on **E2E Testing**, choose your browser (e.g., Chrome/Electron), and click on `self_healing.cy.js` to watch the tests run interactively.*

### 2. Headless Mode (CLI & CI/CD Pipelines)
To run the framework in the background (headless) and generate a video recording:
```bash
npx cypress run --spec "cypress/e2e/self_healing.cy.js"
```
*Results will print directly to the terminal, including our custom `[SELF-HEAL 🔧 FIXED]` warnings if any primary locators fail. Videos are automatically saved in the `cypress/videos/` directory.*

---

## 📂 Project Architecture

```text
Cypress_automation/
├── cypress/
│   ├── e2e/
│   │   ├── pages/                   # Page Object Model classes
│   │   │   ├── LoginPage.js         # Locators & methods for Login Page
│   │   │   ├── ProductsPage.js      # Locators & methods for Products Page
│   │   │   └── CheckoutPage.js      # Locators & methods for Checkout Page
│   │   ├── self_healing.cy.js       # The main E2E self-healing test flow
│   │   └── get_locators.cy.js       # Alternative/legacy test file
│   ├── support/
│   │   ├── commands.js              # CORE ENGINE: cy.getWithFallback() & logging logic
│   │   └── e2e.js                   # Global Cypress setup
│   └── videos/                      # (Auto-generated) Video captures of headless runs
├── cypress.config.js                # Core Cypress configuration (video enabled)
├── package.json                     # Node.js dependencies
└── README.md                        # Project documentation
```

---

## 🧠 How the Self-Healing Works (Example)

Within a Page Object (e.g., `ProductsPage.js`), we define elements like this:

```javascript
addToCartBtn: {
    label: 'Add to Cart Button',
    selectors: [
        '[data-cy="nav-products"]',              // Tier 1: Primary ID (Expected to break occasionally)
        'button.rw-btn-primary:not([disabled])', // Tier 2: CSS Class Fallback
        'button:not([disabled]):contains("Add")',// Tier 3: Semantic Text Fallback
    ],
}
```

When Cypress calls `this.heal('addToCartBtn')`:
1. It looks for `Tier 1`. If found, the test continues normally.
2. If `Tier 1` is **NOT** found (due to a developer UI change), it does NOT fail. It logs an internal `MISS`.
3. It recursively moves to `Tier 2`. If found, it logs `[SELF-HEAL 🔧] consider updating your primary selector` and proceeds successfully.
4. At the end of the test suite, `cy.printHealingReport()` provides a digest of all healed elements to fix later without failing the CI pipeline!
