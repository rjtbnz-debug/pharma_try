# PharmaTry Mobile Ordering Portal

This repository contains a lightweight prototype for a pharmacy-focused mobile ordering experience. It provides catalog browsing, batch-level insights, a persistent cart, and validation to ensure only active, in-stock medicines can be ordered.

## Features

- **Searchable catalog** – instantly filter medicines by name, therapeutic category, and availability status.
- **Product details** – view stock totals, low-inventory warnings, and batch-level pricing/expiry data.
- **Cart management** – add medicines by batch, adjust quantities, remove items, and see order totals. The cart persists across sessions using browser storage.
- **Order submission** – validates medicines against the latest stock snapshot, prevents inactive or out-of-stock orders, and provides confirmation IDs.
- **Real-time stock refresh** – inventory levels automatically refresh when the window regains focus or the user clicks the refresh button, with low-stock badges for quick scanning.

## Running the experience

No build tooling is required—everything is bundled as static assets.

1. Open `index.html` in a modern desktop or mobile browser.
2. Use the catalog search and filters to discover medicines.
3. Select a product to inspect batch details and add the desired quantity to the cart.
4. Review the cart, adjust quantities if needed, and submit the order.

The application stores catalog data and cart contents using `localStorage`. To reset and reseed the demo data, clear the browser's local storage for the page.

## Project structure

```
├── app.js        # Core application logic and UI rendering
├── index.html    # Single-page application shell
├── styles.css    # Styling for the ordering experience
└── README.md
```

## Notes

- Stock levels drift slightly with each refresh to simulate real-time warehouse updates.
- Orders reduce batch quantities server-side (simulated) and return a confirmation reference.
- Inactive or depleted items are highlighted in the cart until removed or adjusted.
