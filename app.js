const STORAGE_KEYS = {
  server: "pharma_catalog_server",
  cart: "pharma_cart_state",
};

const LOW_STOCK_THRESHOLD = 20;
const ORDER_DELAY_MS = 350;
const FETCH_DELAY_MS = 200;

const seedCatalog = [
  {
    id: "MED-1001",
    name: "Paracetamol 500mg",
    category: "Analgesic",
    description: "Pain reliever and fever reducer suitable for mild to moderate pain.",
    isActive: true,
    batches: [
      {
        batchNumber: "P500-A",
        expiryDate: "2026-02-01",
        price: 3.5,
        quantity: 120,
        capacity: 140,
      },
      {
        batchNumber: "P500-B",
        expiryDate: "2025-11-15",
        price: 3.4,
        quantity: 60,
        capacity: 90,
      },
    ],
  },
  {
    id: "MED-1002",
    name: "Amoxicillin 250mg",
    category: "Antibiotic",
    description: "Broad-spectrum antibiotic used to treat a wide variety of bacterial infections.",
    isActive: true,
    batches: [
      {
        batchNumber: "AMX-LOT1",
        expiryDate: "2026-08-12",
        price: 8.25,
        quantity: 42,
        capacity: 60,
      },
      {
        batchNumber: "AMX-LOT2",
        expiryDate: "2025-04-04",
        price: 7.95,
        quantity: 8,
        capacity: 40,
      },
    ],
  },
  {
    id: "MED-1003",
    name: "Cetirizine 10mg",
    category: "Antihistamine",
    description: "Fast-acting allergy relief tablet effective for rhinitis and skin allergies.",
    isActive: true,
    batches: [
      {
        batchNumber: "CTZ-NEW",
        expiryDate: "2027-01-30",
        price: 4.5,
        quantity: 200,
        capacity: 220,
      },
    ],
  },
  {
    id: "MED-1004",
    name: "Metformin 850mg",
    category: "Endocrine",
    description: "Helps control blood sugar levels for patients with type 2 diabetes.",
    isActive: false,
    batches: [
      {
        batchNumber: "MET-REST",
        expiryDate: "2025-09-18",
        price: 6.9,
        quantity: 54,
        capacity: 80,
      },
    ],
  },
  {
    id: "MED-1005",
    name: "ORS Sachets",
    category: "Electrolytes",
    description: "Oral rehydration salts sachets for rapid fluid replacement.",
    isActive: true,
    batches: [
      {
        batchNumber: "ORS-01",
        expiryDate: "2026-05-09",
        price: 1.45,
        quantity: 12,
        capacity: 50,
      },
    ],
  },
  {
    id: "MED-1006",
    name: "Vitamin D3 1000 IU",
    category: "Supplements",
    description: "Daily vitamin D supplement to support bone health.",
    isActive: true,
    batches: [
      {
        batchNumber: "VD3-001",
        expiryDate: "2026-12-12",
        price: 5.75,
        quantity: 0,
        capacity: 80,
      },
    ],
  },
];

const lastUpdatedLabel = document.querySelector("#lastUpdatedLabel");
const refreshButton = document.querySelector("#refreshButton");
const catalogList = document.querySelector("#catalogList");
const detailPanel = document.querySelector(".detail-panel");
const detailContent = document.querySelector("#detailContent");
const cartItemsContainer = document.querySelector("#cartItems");
const cartTotalEl = document.querySelector("#cartTotal");
const cartItemCountEl = document.querySelector("#cartItemCount");
const submitOrderButton = document.querySelector("#submitOrderButton");
const orderFeedbackEl = document.querySelector("#orderFeedback");
const searchInput = document.querySelector("#searchInput");
const categoryFilter = document.querySelector("#categoryFilter");
const availabilityFilter = document.querySelector("#availabilityFilter");

let catalogData = [];
let selectedProductId = null;
let cart = loadCartFromStorage();
let isRefreshing = false;

initializeServerData();
setupEventListeners();
renderCart();
refreshCatalog(true);

function initializeServerData() {
  const existingData = localStorage.getItem(STORAGE_KEYS.server);
  if (!existingData) {
    localStorage.setItem(STORAGE_KEYS.server, JSON.stringify(seedCatalog));
  }
}

function loadCartFromStorage() {
  const stored = localStorage.getItem(STORAGE_KEYS.cart);
  if (!stored) return [];
  try {
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.warn("Failed to parse cart state; resetting.", error);
    return [];
  }
}

function saveCartToStorage() {
  localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart));
}

function setupEventListeners() {
  searchInput.addEventListener("input", debounce(renderCatalog, 120));
  categoryFilter.addEventListener("change", renderCatalog);
  availabilityFilter.addEventListener("change", renderCatalog);

  refreshButton.addEventListener("click", () => refreshCatalog(false));
  window.addEventListener("focus", () => refreshCatalog(false));

  catalogList.addEventListener("click", (event) => {
    const card = event.target.closest(".catalog-card");
    if (!card) return;
    selectProduct(card.dataset.productId);
  });

  submitOrderButton.addEventListener("click", handleSubmitOrder);
}

function refreshCatalog(isInitial) {
  if (isRefreshing) return;
  isRefreshing = true;
  setLoadingState(true);
  fetchCatalogData()
    .then((data) => {
      catalogData = data;
      updateFilters();
      renderCatalog();
      renderCart();
      if (selectedProductId) {
        const product = catalogData.find((item) => item.id === selectedProductId);
        renderProductDetail(product || null);
      }
      updateLastUpdatedLabel(isInitial);
    })
    .catch((error) => {
      console.error("Failed to refresh catalog", error);
      showOrderFeedback(
        "Unable to refresh stock information right now. Please try again.",
        "error"
      );
    })
    .finally(() => {
      isRefreshing = false;
      setLoadingState(false);
    });
}

function setLoadingState(isLoading) {
  if (isLoading) {
    refreshButton.disabled = true;
    refreshButton.textContent = "Refreshing...";
  } else {
    refreshButton.disabled = false;
    refreshButton.textContent = "Refresh Stock";
  }
}

function updateLastUpdatedLabel(isInitial) {
  if (!lastUpdatedLabel) return;
  if (isInitial) {
    lastUpdatedLabel.textContent = "Updated just now";
  } else {
    const now = new Date();
    lastUpdatedLabel.textContent = `Updated ${now.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    })}`;
  }
}

function fetchCatalogData() {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      try {
        const stored = localStorage.getItem(STORAGE_KEYS.server);
        if (!stored) {
          initializeServerData();
        }
        const parsed = JSON.parse(localStorage.getItem(STORAGE_KEYS.server));
        const mutated = simulateStockDrift(parsed);
        localStorage.setItem(STORAGE_KEYS.server, JSON.stringify(mutated));
        resolve(deepClone(mutated));
      } catch (error) {
        reject(error);
      }
    }, FETCH_DELAY_MS);
  });
}

function simulateStockDrift(data) {
  return data.map((product) => {
    if (!product.isActive) {
      return { ...product };
    }
    const batches = product.batches.map((batch) => {
      const maxQuantity = typeof batch.capacity === "number" ? batch.capacity : batch.quantity;
      const delta = getRandomInt(-3, 3);
      const nextQuantity = clamp(batch.quantity + delta, 0, maxQuantity);
      return { ...batch, quantity: nextQuantity };
    });
    return { ...product, batches };
  });
}

function updateFilters() {
  const existingCategories = new Set(["all"]);
  const fragment = document.createDocumentFragment();

  catalogData
    .map((product) => product.category)
    .filter(Boolean)
    .forEach((category) => {
      const normalized = category.toLowerCase();
      if (existingCategories.has(normalized)) return;
      existingCategories.add(normalized);
      const option = document.createElement("option");
      option.value = category;
      option.textContent = category;
      fragment.appendChild(option);
    });

  // Reset options while preserving current selection if possible.
  const currentValue = categoryFilter.value;
  categoryFilter.innerHTML = "";
  const defaultOption = document.createElement("option");
  defaultOption.value = "all";
  defaultOption.textContent = "All categories";
  categoryFilter.appendChild(defaultOption);
  categoryFilter.appendChild(fragment);

  if (existingCategories.has(currentValue.toLowerCase())) {
    categoryFilter.value = currentValue;
  }
}

function renderCatalog() {
  if (!Array.isArray(catalogData) || catalogData.length === 0) {
    catalogList.innerHTML = '<div class="empty-state">No medicines found.</div>';
    return;
  }

  const query = searchInput.value.trim().toLowerCase();
  const categorySelection = categoryFilter.value;
  const availabilitySelection = availabilityFilter.value;

  const filtered = catalogData.filter((product) => {
    const matchesQuery = product.name.toLowerCase().includes(query);
    const matchesCategory =
      categorySelection === "all" || product.category === categorySelection;
    const totalStock = getTotalStock(product);
    const matchesAvailability =
      availabilitySelection === "all" ||
      (availabilitySelection === "in-stock" && totalStock > 0 && product.isActive) ||
      (availabilitySelection === "out-of-stock" && (totalStock === 0 || !product.isActive));

    return matchesQuery && matchesCategory && matchesAvailability;
  });

  if (filtered.length === 0) {
    catalogList.innerHTML = '<div class="empty-state">No medicines match your search.</div>';
    return;
  }

  const template = document.querySelector("#catalogItemTemplate");
  const fragment = document.createDocumentFragment();

  filtered.forEach((product) => {
    const card = template.content.firstElementChild.cloneNode(true);
    card.dataset.productId = product.id;
    card.querySelector(".product-name").textContent = product.name;
    card.querySelector(".product-category").textContent = product.category;

    const stockLevel = getTotalStock(product);
    const stockLevelEl = card.querySelector(".stock-level");
    stockLevelEl.textContent = `${stockLevel} units available`;

    const badge = card.querySelector(".stock-badge");
    const lowStock = stockLevel > 0 && stockLevel <= LOW_STOCK_THRESHOLD;
    if (lowStock) {
      badge.hidden = false;
      badge.textContent = "Low stock";
      badge.style.background = "var(--color-low-stock)";
    } else if (stockLevel === 0) {
      badge.hidden = false;
      badge.textContent = "Out of stock";
      badge.style.background = "var(--color-danger)";
    } else {
      badge.hidden = true;
      badge.textContent = "";
      badge.style.removeProperty("background");
    }

    const statusEl = card.querySelector(".product-status");
    const availabilityParts = [];
    if (product.isActive) {
      availabilityParts.push('<span class="status-active">Active</span>');
    } else {
      availabilityParts.push('<span class="status-inactive">Inactive</span>');
    }
    if (stockLevel === 0) {
      availabilityParts.push('<span class="status-out">Out of stock</span>');
    }
    statusEl.innerHTML = availabilityParts.join(" · ");

    if (selectedProductId === product.id) {
      card.classList.add("is-selected");
    }

    fragment.appendChild(card);
  });

  catalogList.innerHTML = "";
  catalogList.appendChild(fragment);
}

function selectProduct(productId) {
  selectedProductId = productId;
  const product = catalogData.find((item) => item.id === productId) || null;
  renderProductDetail(product);
  renderCatalog();
}

function renderProductDetail(product) {
  if (!product) {
    detailPanel.dataset.defaultState = "true";
    detailContent.innerHTML = "<p>Select a medicine to view its information and available batches.</p>";
    return;
  }

  detailPanel.dataset.defaultState = "false";

  const totalStock = getTotalStock(product);
  const activeLabel = product.isActive ? "Active" : "Inactive";
  const statusClass = product.isActive ? "status-active" : "status-inactive";
  const lowStock = totalStock > 0 && totalStock <= LOW_STOCK_THRESHOLD;

  const batchesRows = product.batches
    .map((batch) => {
      const availabilityLabel = batch.quantity > 0 ? `${batch.quantity}` : "0";
      return `
        <tr>
          <td>${batch.batchNumber}</td>
          <td>${formatDate(batch.expiryDate)}</td>
          <td>${formatCurrency(batch.price)}</td>
          <td>${availabilityLabel}</td>
        </tr>
      `;
    })
    .join("");

  const availableBatches = product.batches.filter((batch) => batch.quantity > 0);
  const canOrder = product.isActive && availableBatches.length > 0 && totalStock > 0;

  detailContent.innerHTML = `
    <div class="detail-header">
      <h3>${product.name}</h3>
      <span class="detail-chip">${product.category}</span>
    </div>
    <div class="detail-section">
      <span class="detail-chip ${statusClass}">${activeLabel}</span>
      <div class="detail-grid">
        <div>
          <strong>Total stock</strong>
          <span>${totalStock} units</span>
        </div>
        <div>
          <strong>SKU</strong>
          <span>${product.id}</span>
        </div>
      </div>
      ${lowStock ? '<p class="low-stock-info">Low inventory — consider restocking soon.</p>' : ""}
      ${!product.isActive ? '<p class="inactive-hint">This product is inactive. It cannot be ordered until reactivated.</p>' : ""}
    </div>
    <div class="detail-section">
      <strong>Description</strong>
      <p>${product.description}</p>
    </div>
    <div class="detail-section">
      <strong>Batch availability</strong>
      <table class="batch-table">
        <thead>
          <tr>
            <th>Batch</th>
            <th>Expiry</th>
            <th>Unit price</th>
            <th>Qty</th>
          </tr>
        </thead>
        <tbody>
          ${batchesRows}
        </tbody>
      </table>
    </div>
    ${
      canOrder
        ? `
          <form id="addToCartForm" class="detail-form" autocomplete="off">
            <div class="form-row">
              <label>
                Batch
                <select id="batchSelect" required>
                  ${availableBatches
                    .map(
                      (batch) => `
                        <option value="${batch.batchNumber}">
                          ${batch.batchNumber} — ${batch.quantity} units available
                        </option>
                      `
                    )
                    .join("")}
                </select>
              </label>
              <label>
                Quantity
                <input
                  id="quantityInput"
                  type="number"
                  min="1"
                  step="1"
                  value="1"
                  required
                />
              </label>
            </div>
            <button type="submit" class="primary-button">Add to cart</button>
            <p id="detailFeedback" class="feedback-inline" aria-live="polite"></p>
          </form>
        `
        : '<p class="inactive-hint">Not available for ordering.</p>'
    }
  `;

  const addToCartForm = detailContent.querySelector("#addToCartForm");
  if (addToCartForm) {
    const batchSelect = addToCartForm.querySelector("#batchSelect");
    const quantityInput = addToCartForm.querySelector("#quantityInput");
    const feedback = addToCartForm.querySelector("#detailFeedback");

    const updateQuantityMax = () => {
      const selectedBatch = product.batches.find(
        (batch) => batch.batchNumber === batchSelect.value
      );
      const maxQty = selectedBatch ? selectedBatch.quantity : 0;
      quantityInput.max = String(Math.max(maxQty, 1));
      if (Number(quantityInput.value) > maxQty) {
        quantityInput.value = String(Math.max(maxQty, 1));
      }
      feedback.textContent = "";
      feedback.classList.remove("error");
    };

    batchSelect.addEventListener("change", updateQuantityMax);
    updateQuantityMax();

    addToCartForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const selectedBatch = product.batches.find(
        (batch) => batch.batchNumber === batchSelect.value
      );

      if (!selectedBatch) {
        feedback.textContent = "Please select a valid batch.";
        feedback.classList.add("error");
        return;
      }

      const requestQty = Number(quantityInput.value);
      if (!Number.isInteger(requestQty) || requestQty <= 0) {
        feedback.textContent = "Enter a valid quantity.";
        feedback.classList.add("error");
        return;
      }

      const freshProduct = catalogData.find((item) => item.id === product.id);
      const freshBatch = freshProduct?.batches.find(
        (batch) => batch.batchNumber === selectedBatch.batchNumber
      );

      if (!freshProduct || !freshProduct.isActive) {
        feedback.textContent = "This product is no longer active.";
        feedback.classList.add("error");
        return;
      }

      if (!freshBatch || freshBatch.quantity <= 0) {
        feedback.textContent = "This batch is out of stock.";
        feedback.classList.add("error");
        return;
      }

      if (requestQty > freshBatch.quantity) {
        feedback.textContent = `Only ${freshBatch.quantity} units remain in this batch.`;
        feedback.classList.add("error");
        return;
      }

      addItemToCart({
        productId: product.id,
        productName: product.name,
        batchNumber: freshBatch.batchNumber,
        unitPrice: freshBatch.price,
        quantity: requestQty,
      });
      feedback.textContent = `${requestQty} unit${requestQty > 1 ? "s" : ""} added to cart.`;
      feedback.classList.remove("error");
    });
  }
}

function addItemToCart(item) {
  const existingIndex = cart.findIndex(
    (entry) => entry.productId === item.productId && entry.batchNumber === item.batchNumber
  );

  if (existingIndex >= 0) {
    const existing = cart[existingIndex];
    const available = getAvailableQuantity(item.productId, item.batchNumber);
    const combinedQty = Math.min(existing.quantity + item.quantity, available);
    const addedQty = combinedQty - existing.quantity;

    cart[existingIndex] = { ...existing, quantity: combinedQty };
    saveCartToStorage();
    renderCart();
    if (addedQty < item.quantity) {
      showOrderFeedback(
        `Only ${available} units available for ${existing.productName} (batch ${existing.batchNumber}). Quantity adjusted.`,
        "error"
      );
    }
  } else {
    cart.push(item);
    saveCartToStorage();
    renderCart();
  }
}

function renderCart() {
  cartItemsContainer.innerHTML = "";
  if (!cart.length) {
    cartItemsContainer.innerHTML = '<div class="empty-state">Your cart is empty.</div>';
    cartTotalEl.textContent = formatCurrency(0);
    cartItemCountEl.textContent = "0";
    return;
  }

  const template = document.querySelector("#cartItemTemplate");
  const fragment = document.createDocumentFragment();
  let totalCost = 0;
  let totalItems = 0;

  cart.forEach((item, index) => {
    const product = catalogData.find((catalogItem) => catalogItem.id === item.productId);
    const batch = product?.batches.find((b) => b.batchNumber === item.batchNumber);
    const availableQty = batch?.quantity ?? 0;
    const isActive = product?.isActive ?? false;
    const itemTotal = item.quantity * item.unitPrice;

    totalCost += itemTotal;
    totalItems += item.quantity;

    const node = template.content.firstElementChild.cloneNode(true);
    node.dataset.index = String(index);

    const nameEl = node.querySelector(".cart-item-name");
    nameEl.textContent = item.productName;

    const metaEl = node.querySelector(".cart-item-meta");
    const metaParts = [
      `Batch ${item.batchNumber}`,
      `${formatCurrency(item.unitPrice)} each`,
      `${item.quantity} units`,
    ];
    if (!isActive) {
      metaParts.push("Inactive");
    }
    metaEl.textContent = metaParts.join(" · ");

    const qtyInput = node.querySelector(".cart-qty");
    qtyInput.value = String(item.quantity);
    qtyInput.max = String(Math.max(availableQty, 1));

    if (!product || !isActive || availableQty === 0 || item.quantity > availableQty) {
      node.classList.add("error");
      const warning = document.createElement("div");
      warning.className = "cart-warning";
      if (!product) {
        warning.textContent = "This product is no longer available.";
      } else if (!isActive) {
        warning.textContent = "Product inactive — remove before ordering.";
      } else if (availableQty === 0) {
        warning.textContent = "Batch out of stock — remove before ordering.";
      } else {
        warning.textContent = `Only ${availableQty} units available — adjust quantity.`;
      }
      const infoContainer = node.querySelector(":scope > div");
      if (infoContainer) {
        infoContainer.appendChild(warning);
      } else {
        node.appendChild(warning);
      }
    }

    qtyInput.addEventListener("change", (event) => {
      const value = Number(event.target.value);
      const updatedValue = Number.isInteger(value) && value > 0 ? value : item.quantity;
      const latestAvailable = getAvailableQuantity(item.productId, item.batchNumber);

      if (!latestAvailable) {
        event.target.value = "0";
        item.quantity = 0;
        saveCartToStorage();
        renderCart();
        showOrderFeedback(
          `${item.productName} batch ${item.batchNumber} is out of stock. Remove it to continue.`,
          "error"
        );
        return;
      }

      if (updatedValue > latestAvailable) {
        event.target.value = String(latestAvailable);
        item.quantity = latestAvailable;
        saveCartToStorage();
        renderCart();
        showOrderFeedback(
          `Quantity adjusted to ${latestAvailable}. Only ${latestAvailable} units available for ${item.productName}.`,
          "error"
        );
        return;
      }

      item.quantity = updatedValue;
      event.target.value = String(updatedValue);
      saveCartToStorage();
      renderCart();
    });

    const removeButton = node.querySelector(".remove-button");
    removeButton.addEventListener("click", () => {
      cart.splice(index, 1);
      saveCartToStorage();
      renderCart();
    });

    fragment.appendChild(node);
  });

  cartItemsContainer.appendChild(fragment);
  cartTotalEl.textContent = formatCurrency(totalCost);
  cartItemCountEl.textContent = String(totalItems);
}

function getAvailableQuantity(productId, batchNumber) {
  const product = catalogData.find((item) => item.id === productId);
  if (!product) return 0;
  const batch = product.batches.find((item) => item.batchNumber === batchNumber);
  return batch ? batch.quantity : 0;
}

function getTotalStock(product) {
  return product.batches.reduce((sum, batch) => sum + (batch.quantity || 0), 0);
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(value);
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
  });
}

function showOrderFeedback(message, type = "info") {
  orderFeedbackEl.textContent = message;
  orderFeedbackEl.classList.remove("success", "error");
  if (type === "success") {
    orderFeedbackEl.classList.add("success");
  } else if (type === "error") {
    orderFeedbackEl.classList.add("error");
  }
}

function handleSubmitOrder() {
  if (cart.length === 0) {
    showOrderFeedback("Your cart is empty.", "error");
    return;
  }

  submitOrderButton.disabled = true;
  submitOrderButton.textContent = "Submitting order...";
  showOrderFeedback("Validating order details...", "info");

  fetchCatalogData()
    .then((latestData) => {
      catalogData = latestData;

      const validationErrors = [];
      const serverData = JSON.parse(localStorage.getItem(STORAGE_KEYS.server));

      cart.forEach((item) => {
        const product = latestData.find((entry) => entry.id === item.productId);
        if (!product) {
          validationErrors.push(`${item.productName} is no longer available.`);
          return;
        }
        if (!product.isActive) {
          validationErrors.push(`${item.productName} is inactive.`);
          return;
        }
        const batch = product.batches.find((b) => b.batchNumber === item.batchNumber);
        if (!batch) {
          validationErrors.push(`${item.productName} batch ${item.batchNumber} no longer exists.`);
          return;
        }
        if (batch.quantity === 0) {
          validationErrors.push(`${item.productName} batch ${item.batchNumber} is out of stock.`);
          return;
        }
        if (item.quantity > batch.quantity) {
          validationErrors.push(
            `${item.productName} batch ${item.batchNumber} has only ${batch.quantity} units remaining.`
          );
        }
      });

      if (validationErrors.length > 0) {
        throw new Error(validationErrors.join("\n"));
      }

      const updatedServerData = serverData.map((product) => {
        const cartItemsForProduct = cart.filter((item) => item.productId === product.id);
        if (!cartItemsForProduct.length) return product;

        const updatedBatches = product.batches.map((batch) => {
          const cartItem = cartItemsForProduct.find((item) => item.batchNumber === batch.batchNumber);
          if (!cartItem) return batch;
          return { ...batch, quantity: Math.max(batch.quantity - cartItem.quantity, 0) };
        });

        return { ...product, batches: updatedBatches };
      });

      localStorage.setItem(STORAGE_KEYS.server, JSON.stringify(updatedServerData));

      return new Promise((resolve) => {
        setTimeout(() => resolve(updatedServerData), ORDER_DELAY_MS);
      });
    })
    .then((updatedServerData) => {
      catalogData = deepClone(updatedServerData);
      const confirmationId = `ORD-${Date.now().toString().slice(-6)}`;
      cart = [];
      saveCartToStorage();
      renderCart();
      renderCatalog();
      if (selectedProductId) {
        const product = catalogData.find((item) => item.id === selectedProductId);
        renderProductDetail(product || null);
      }
      updateLastUpdatedLabel(false);
      showOrderFeedback(`Order ${confirmationId} submitted successfully!`, "success");
    })
    .catch((error) => {
      console.warn("Order submission failed", error);
      showOrderFeedback(error.message || "Could not submit order.", "error");
    })
    .finally(() => {
      submitOrderButton.disabled = false;
      submitOrderButton.textContent = "Submit Order";
    });
}

function deepClone(value) {
  return JSON.parse(JSON.stringify(value));
}

function getRandomInt(min, max) {
  const low = Math.ceil(min);
  const high = Math.floor(max);
  return Math.floor(Math.random() * (high - low + 1)) + low;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function debounce(fn, wait = 150) {
  let timeoutId;
  return (...args) => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    timeoutId = setTimeout(() => {
      fn.apply(null, args);
    }, wait);
  };
}
