
/* ==========================================
   GM MART - STORE CONFIGURATION
========================================== */

// Firebase Console se apni config yahan paste karna:
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_STORAGE_BUCKET",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};

// Firebase Authentication mein banaye gaye admin ka email:
const ADMIN_EMAIL = "YOUR_ADMIN_EMAIL";

const WHATSAPP_NUMBER = "923260668844";
const INSTAGRAM_URL = "https://www.instagram.com/gmmart.okara/";

const categories = [
  { name: "Snacks", icon: "🍿", description: "Chips, nimko & more" },
  { name: "Cold Drinks", icon: "🥤", description: "Drinks & beverages" },
  { name: "Biscuits & Bakery", icon: "🍪", description: "Biscuits & bakery items" },
  { name: "Rice & Pulses", icon: "🍚", description: "Rice, daal & beans" },
  { name: "Flour & Grains", icon: "🌾", description: "Flour & grain essentials" },
  { name: "Cooking Essentials", icon: "🫙", description: "Oil, ghee & more" },
  { name: "Spices & Masalas", icon: "🌶️", description: "Spices & seasonings" },
  { name: "Tea & Coffee", icon: "☕", description: "Tea, coffee & drinks" },
  { name: "Dairy & Breakfast", icon: "🥛", description: "Breakfast essentials" },
  { name: "Chocolates & Sweets", icon: "🍫", description: "Sweet treats" },
  { name: "Skin Care", icon: "🧴", description: "Daily skin care" },
  { name: "Hair Care", icon: "🧖", description: "Shampoo & hair care" },
  { name: "Personal Care", icon: "🧼", description: "Personal hygiene" },
  { name: "Home Cleaners", icon: "🧹", description: "Home cleaning products" },
  { name: "Laundry", icon: "🧺", description: "Washing & laundry items" },
  { name: "Dishwashing", icon: "🫧", description: "Dishwashing essentials" },
  { name: "Stationery", icon: "✏️", description: "Pens, pencils & paper" },
  { name: "Baby Care", icon: "🍼", description: "Baby essentials" },
  { name: "Kitchen Essentials", icon: "🍽️", description: "Everyday kitchen needs" },
  { name: "Other Essentials", icon: "🛍️", description: "More everyday products" }
];

let db = null;
let auth = null;
let storage = null;
let products = [];
let selectedCategory = "All";
let firebaseReady = false;

const $ = (id) => document.getElementById(id);

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#039;"
  })[char]);
}

function safeImage(url) {
  if (!url) return "";
  try {
    const parsed = new URL(url, location.href);
    return ["https:", "http:"].includes(parsed.protocol) ? parsed.href : "";
  } catch {
    return "";
  }
}

function placeholderImage() {
  return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="450"><rect width="100%" height="100%" fill="#f1f1ef"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#999" font-family="Arial" font-size="26">GM MART</text></svg>'
  );
}

function initFirebase() {
  if (!window.firebase) {
    console.warn("Firebase libraries could not load.");
    return;
  }

  if (!firebaseConfig.apiKey || firebaseConfig.apiKey === "YOUR_API_KEY") {
    console.warn("Add your Firebase configuration in script.js.");
    renderProducts();
    return;
  }

  try {
    firebase.initializeApp(firebaseConfig);
    auth = firebase.auth();
    db = firebase.firestore();
    storage = firebase.storage();
    firebaseReady = true;

    db.collection("products").onSnapshot(snapshot => {
      products = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      products.sort((a, b) => {
        const featured = Number(Boolean(b.featured)) - Number(Boolean(a.featured));
        return featured || (a.name || "").localeCompare(b.name || "");
      });
      renderProducts();
      renderAdminProducts();
      updateStats();
    }, error => {
      console.error(error);
      $("productGrid").innerHTML = '<div class="empty-state">Unable to load products. Please check the store connection.</div>';
    });
  } catch (error) {
    console.error("Firebase setup error:", error);
  }
}

/* CATEGORY DISPLAY */
function renderCategories() {
  $("categoryGrid").innerHTML = categories.map(category => `
    <button class="category-card ${selectedCategory === category.name ? "selected" : ""}"
      data-category="${escapeHTML(category.name)}">
      <span class="category-icon">${category.icon}</span>
      <span><strong>${escapeHTML(category.name)}</strong><small>${escapeHTML(category.description)}</small></span>
    </button>
  `).join("");

  const options = categories.map(category =>
    `<option value="${escapeHTML(category.name)}">${escapeHTML(category.name)}</option>`
  ).join("");

  $("categoryFilter").innerHTML = '<option value="All">All Categories</option>' + options;
  $("productCategory").innerHTML = options;
}

function chooseCategory(category) {
  selectedCategory = category;
  $("categoryFilter").value = category;
  $("productHeading").textContent = category === "All" ? "Explore Products" : category;
  renderCategories();
  renderProducts();
  $("products").scrollIntoView({ behavior: "smooth" });
}

/* PRODUCTS */
function renderProducts() {
  const search = $("searchInput").value.trim().toLowerCase();

  const filtered = products.filter(product => {
    const categoryMatch = selectedCategory === "All" || product.category === selectedCategory;
    const searchMatch = !search ||
      (product.name || "").toLowerCase().includes(search) ||
      (product.category || "").toLowerCase().includes(search) ||
      (product.description || "").toLowerCase().includes(search);

    return categoryMatch && searchMatch;
  });

  $("productCount").textContent = `${filtered.length} product${filtered.length === 1 ? "" : "s"}`;

  if (!filtered.length) {
    $("productGrid").innerHTML = '<div class="empty-state">No products found in this category yet. Please check back soon.</div>';
    return;
  }

  $("productGrid").innerHTML = filtered.map(product => `
    <article class="product-card" data-open-product="${escapeHTML(product.id)}" tabindex="0">
      <div class="product-image">
        <img src="${escapeHTML(safeImage(product.image) || placeholderImage())}" alt="${escapeHTML(product.name)}">
        ${product.featured ? '<span class="featured-tag">FEATURED</span>' : ""}
      </div>
      <div class="product-info">
        <span class="product-category">${escapeHTML(product.category || "Essentials")}</span>
        <h3>${escapeHTML(product.name || "Product")}</h3>
        <p>${escapeHTML((product.description || "Contact us to ask about this product.").slice(0, 85))}</p>
      </div>
    </article>
  `).join("");
}

/* PRODUCT DETAILS */
function openProduct(productId) {
  const product = products.find(item => item.id === productId);
  if (!product) return;

  const related = products.filter(item =>
    item.id !== product.id && item.category === product.category
  ).slice(0, 4);

  const message = encodeURIComponent(
    `Hello GM MART! I would like to ask about this product: ${product.name}`
  );

  $("productDetails").innerHTML = `
    <div class="product-detail-layout">
      <img src="${escapeHTML(safeImage(product.image) || placeholderImage())}" alt="${escapeHTML(product.name)}">
      <div>
        <span class="product-category">${escapeHTML(product.category || "Essentials")}</span>
        <h2>${escapeHTML(product.name)}</h2>
        <p>${escapeHTML(product.description || "For more information about this product, please contact GM MART.")}</p>
        <div class="detail-actions">
          <a class="primary-btn" href="https://wa.me/${WHATSAPP_NUMBER}?text=${message}" target="_blank" rel="noopener">Ask About This Product →</a>
          <a class="outline-btn" href="${INSTAGRAM_URL}" target="_blank" rel="noopener">Instagram ↗</a>
        </div>
      </div>
    </div>
    ${related.length ? `
      <h3 class="related-title">Related Products</h3>
      <div class="related-products">
        ${related.map(item => `
          <div class="related-item" data-related-product="${escapeHTML(item.id)}">
            <img src="${escapeHTML(safeImage(item.image) || placeholderImage())}" alt="${escapeHTML(item.name)}">
            <span>${escapeHTML(item.name)}</span>
          </div>
        `).join("")}
      </div>` : ""}
  `;

  showModal("productModal");
}

/* SIDEBAR */
function openSidebar() {
  $("sidebar").classList.add("open");
  $("overlay").classList.add("show");
}
function closeSidebar() {
  $("sidebar").classList.remove("open");
  $("overlay").classList.remove("show");
}

/* MODALS */
function showModal(id) {
  $(id).classList.add("show");
  document.body.style.overflow = "hidden";
}
function hideModal(modal) {
  modal.classList.remove("show");
  if (!$("sidebar").classList.contains("open")) {
    document.body.style.overflow = "";
  }
}

/* ADMIN LOGIN */
async function loginAdmin(event) {
  event.preventDefault();
  $("loginMessage").textContent = "";

  if (!firebaseReady) {
    $("loginMessage").textContent = "Firebase setup is required before admin login.";
    return;
  }

  const email = $("adminEmail").value.trim().toLowerCase();
  const password = $("adminPassword").value;

  if (email !== ADMIN_EMAIL.toLowerCase()) {
    $("loginMessage").textContent = "This account is not authorised as admin.";
    return;
  }

  try {
    await auth.signInWithEmailAndPassword(email, password);
    hideModal($("loginModal"));
    $("loginForm").reset();
    showModal("adminModal");
    $("loginMessage").textContent = "";
  } catch (error) {
    $("loginMessage").textContent = "Login failed. Please check your details.";
    console.error(error);
  }
}

function checkAdmin() {
  if (!auth) return;
  auth.onAuthStateChanged(user => {
    if (user && user.email && user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
      $("adminShortcut").classList.remove("hidden");
    } else {
      $("adminShortcut").classList.remove("hidden");
    }
  });
}

/* ADMIN PRODUCT MANAGEMENT */
async function saveProduct(event) {
  event.preventDefault();
  $("productMessage").textContent = "";

  const user = auth && auth.currentUser;
  if (!user || user.email.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
    $("productMessage").textContent = "Please login as admin first.";
    return;
  }

  const id = $("editProductId").value;
  const file = $("productImage").files[0];

  if (file && (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024)) {
    $("productMessage").textContent = "Please select a JPG, PNG or WEBP image under 5MB.";
    return;
  }

  const saveButton = $("saveProductBtn");
  saveButton.disabled = true;
  saveButton.textContent = "Saving...";

  try {
    let imageUrl = "";

    if (id) {
      const oldProduct = products.find(item => item.id === id);
      imageUrl = oldProduct ? oldProduct.image || "" : "";
    }

    if (file) {
      const imagePath = `products/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
      const imageRef = storage.ref().child(imagePath);
      const upload = await imageRef.put(file);
      imageUrl = await upload.ref.getDownloadURL();
    }

    const productData = {
      name: $("productName").value.trim(),
      category: $("productCategory").value,
      description: $("productDescription").value.trim(),
      image: imageUrl,
      featured: $("productFeatured").checked,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    if (!productData.name) throw new Error("Product name is required.");

    if (id) {
      await db.collection("products").doc(id).update(productData);
    } else {
      productData.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      await db.collection("products").add(productData);
    }

    resetProductForm();
    $("productMessage").textContent = "Product saved successfully.";
  } catch (error) {
    console.error(error);
    $("productMessage").textContent = error.message || "Unable to save product.";
  } finally {
    saveButton.disabled = false;
    saveButton.textContent = "Save Product";
  }
}

function editProduct(id) {
  const product = products.find(item => item.id === id);
  if (!product) return;

  $("editProductId").value = product.id;
  $("productName").value = product.name || "";
  $("productCategory").value = product.category || categories[0].name;
  $("productDescription").value = product.description || "";
  $("productFeatured").checked = Boolean(product.featured);
  $("productImage").value = "";
  $("formTitle").textContent = "Edit Product";
  $("saveProductBtn").textContent = "Update Product";
  $("cancelEditBtn").classList.remove("hidden");
  $("productMessage").textContent = "";
  $("productForm").scrollIntoView({ behavior: "smooth" });
}

function resetProductForm() {
  $("productForm").reset();
  $("editProductId").value = "";
  $("formTitle").textContent = "Add New Product";
  $("saveProductBtn").textContent = "Save Product";
  $("cancelEditBtn").classList.add("hidden");
}

async function deleteProduct(id) {
  const user = auth && auth.currentUser;
  if (!user || user.email.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
    alert("Please login as admin.");
    return;
  }

  if (!confirm("Are you sure you want to delete this product?")) return;

  try {
    await db.collection("products").doc(id).delete();
  } catch (error) {
    console.error(error);
    alert("Could not delete product. Please try again.");
  }
}

function renderAdminProducts() {
  if (!products.length) {
    $("adminProductList").innerHTML = '<p class="empty-state">No products added yet.</p>';
    return;
  }

  $("adminProductList").innerHTML = products.map(product => `
    <div class="admin-product-row">
      <img src="${escapeHTML(safeImage(product.image) || placeholderImage())}" alt="">
      <div>
        <strong>${escapeHTML(product.name)}</strong>
        <small>${escapeHTML(product.category || "")}</small>
      </div>
      <button data-edit="${escapeHTML(product.id)}">Edit</button>
      <button data-delete="${escapeHTML(product.id)}">Delete</button>
    </div>
  `).join("");
}

function updateStats() {
  $("totalProducts").textContent = products.length;
  $("totalCategories").textContent = new Set(products.map(item => item.category).filter(Boolean)).size;
}

/* EVENTS */
document.addEventListener("click", event => {
  const categoryButton = event.target.closest("[data-category]");
  if (categoryButton) {
    chooseCategory(categoryButton.dataset.category);
    return;
  }

  const productCard = event.target.closest("[data-open-product]");
  if (productCard) {
    openProduct(productCard.dataset.openProduct);
    return;
  }

  const relatedItem = event.target.closest("[data-related-product]");
  if (relatedItem) {
    openProduct(relatedItem.dataset.relatedProduct);
    return;
  }

  const editButton = event.target.closest("[data-edit]");
  if (editButton) {
    editProduct(editButton.dataset.edit);
    return;
  }

  const deleteButton = event.target.closest("[data-delete]");
  if (deleteButton) {
    deleteProduct(deleteButton.dataset.delete);
    return;
  }

  if (event.target.matches("[data-close-modal]")) {
    document.querySelectorAll(".modal.show").forEach(hideModal);
  }

  if (event.target.matches("[data-close]")) closeSidebar();
});

$("menuBtn").addEventListener("click", openSidebar);
$("closeMenu").addEventListener("click", closeSidebar);
$("overlay").addEventListener("click", closeSidebar);

$("searchInput").addEventListener("input", renderProducts);
$("searchBtn").addEventListener("click", renderProducts);

$("categoryFilter").addEventListener("change", event => {
  chooseCategory(event.target.value);
});

$("showAllBtn").addEventListener("click", () => chooseCategory("All"));

document.querySelectorAll(".filter-chip").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".filter-chip").forEach(item => item.classList.remove("active"));
    button.classList.add("active");
    chooseCategory(button.dataset.category);
  });
});

$("copyNumber").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText("03260668844");
    $("copyNumber").textContent = "Copied!";
    setTimeout(() => $("copyNumber").textContent = "Copy Number", 1800);
  } catch {
    $("copyNumber").textContent = "Copy not supported";
  }
});

$("adminShortcut").addEventListener("click", () => {
  if (auth && auth.currentUser &&
      auth.currentUser.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()) {
    showModal("adminModal");
  } else {
    showModal("loginModal");
  }
});

$("loginForm").addEventListener("submit", loginAdmin);
$("productForm").addEventListener("submit", saveProduct);
$("cancelEditBtn").addEventListener("click", resetProductForm);

$("logoutBtn").addEventListener("click", async () => {
  if (auth) await auth.signOut();
  hideModal($("adminModal"));
  resetProductForm();
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeSidebar();
    document.querySelectorAll(".modal.show").forEach(hideModal);
  }

  if (event.key === "Enter" && event.target.matches(".product-card")) {
    openProduct(event.target.dataset.openProduct);
  }
});

$("year").textContent = new Date().getFullYear();

renderCategories();
renderProducts();
initFirebase();
