# simplehuman-discounts

A Shopify extension-only app that applies configurable percentage discounts at checkout using a [Shopify Functions](https://shopify.dev/docs/apps/build/functions). Discount settings are managed natively in the Shopify Admin via a custom UI extension — no external server required.

## How it works

The app consists of two extensions:

### 1. `discount-function` — Shopify Function (TypeScript/Wasm)

Runs at checkout to evaluate cart lines and apply discounts. It supports two discount types:

- **Product (cart line) discount** — applies a percentage off to individual line items
- **Order discount** — applies a percentage off the entire order subtotal

Both discount types and their percentages are configured per-discount-code via the Admin UI extension and stored in a metafield on the discount. The function reads this metafield at runtime to determine what to apply.

**Sale item exclusion:** Product discounts are automatically skipped for any line item that is on sale. A line item is considered on sale when its `compareAtPrice` exists and is greater than its current price. This prevents double-discounting sale items.

**Collection filtering:** Product discounts can optionally be scoped to specific collections. When collection IDs are configured, only line items belonging to those collections receive the product discount. If no collections are specified, the discount applies to all eligible (non-sale) products.

### 2. `discount-ui-js` — Admin UI Extension (Preact/JSX)

Renders inside the Shopify Admin discount creation/edit page. Merchants use it to configure:

| Field | Description |
|---|---|
| Discount class toggles | Enable/disable Product, Order, and Shipping discount types |
| Product discount % | Percentage off for eligible cart line items |
| Order discount % | Percentage off the entire order subtotal |
| Shipping discount % | Percentage off shipping (stored in metafield for future use) |
| Applies to | All products, or specific collections (via collection picker) |

Settings are saved as a JSON metafield (`$app:function-configuration`) on the discount object.

#### Metafield shape

```json
{
  "cartLinePercentage": 20,
  "orderPercentage": 0,
  "deliveryPercentage": 0,
  "collectionIds": ["gid://shopify/Collection/123456789"]
}
```

---

## Project structure

```
simplehuman-discounts/
├── extensions/
│   ├── discount-function/          # Shopify Function
│   │   ├── src/
│   │   │   ├── cart_lines_discounts_generate_run.ts       # Product & order discount logic
│   │   │   ├── cart_lines_discounts_generate_run.graphql  # Input query (cart lines + metafield)
│   │   │   ├── cart_delivery_options_discounts_generate_run.ts
│   │   │   └── cart_delivery_options_discounts_generate_run.graphql
│   │   ├── generated/
│   │   │   └── api.ts              # Auto-generated types from schema
│   │   ├── tests/                  # Vitest unit tests + fixtures
│   │   └── shopify.extension.toml
│   └── discount-ui-js/             # Admin UI Extension
│       ├── src/
│       │   └── DiscountFunctionSettings.jsx
│       └── shopify.extension.toml
├── shopify.app.toml
└── package.json
```

---

## Getting started

### Requirements

- [Node.js](https://nodejs.org/en/download/)
- [Shopify CLI](https://shopify.dev/docs/apps/tools/cli)
- A [Shopify Partner account](https://partners.shopify.com/signup)
- A development store or Shopify Plus sandbox store

### Install dependencies

```shell
npm install
```

### Local development

```shell
npm run dev
```

This starts a local development session via Shopify CLI, connects to your Partner dashboard app, and watches for changes.

### Build

```shell
npm run build
```

### Deploy

```shell
npm run deploy
```

---

## Using the discount in Shopify Admin

1. Go to **Discounts** in your Shopify Admin.
2. Create a new discount — the app's UI extension will appear in the discount configuration form.
3. Toggle which discount classes to enable (Product, Order, Shipping).
4. Set the percentage for each enabled class.
5. Optionally scope the product discount to specific collections using the collection picker.
6. Save the discount and assign a code.

At checkout, any cart using that discount code will have the function evaluate each line item against the configured rules and apply the appropriate discounts.

---

## Developer resources

- [Shopify Functions](https://shopify.dev/docs/apps/build/functions)
- [Discount Functions](https://shopify.dev/docs/apps/build/discounts)
- [Admin UI Extensions](https://shopify.dev/docs/api/admin-extensions)
- [Shopify CLI](https://shopify.dev/docs/apps/tools/cli)
