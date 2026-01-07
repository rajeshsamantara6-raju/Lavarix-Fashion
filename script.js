// Configuration
    const defaultConfig = {
      store_name: "LAVARIX",
      tagline: "Your Ultimate Shopping Destination"
    };

    let config = { ...defaultConfig };
    let products = [];
    let currentUser = null;
    let currentView = 'products';
    let selectedCategory = 'all';
    let searchQuery = '';

    // Initialize Element SDK
    if (window.elementSdk) {
      window.elementSdk.init({
        defaultConfig,
        onConfigChange: async (newConfig) => {
          config = { ...newConfig };
          applyConfig();
        },
        mapToCapabilities: () => ({
          recolorables: [],
          borderables: [],
          fontEditable: undefined,
          fontSizeable: undefined
        }),
        mapToEditPanelValues: (config) => new Map([
          ["store_name", config.store_name || defaultConfig.store_name],
          ["tagline", config.tagline || defaultConfig.tagline]
        ])
      });

      if (window.elementSdk.config) {
        config = { ...window.elementSdk.config };
      }
    }

    function applyConfig() {
      document.getElementById('logoBtn').textContent = config.store_name || defaultConfig.store_name;
    }

    // LocalStorage helpers
    function getCartItems() {
      if (!currentUser) return [];
      const cart = localStorage.getItem(`cart_${currentUser.id}`);
      return cart ? JSON.parse(cart) : [];
    }

    function setCartItems(items) {
      if (!currentUser) return;
      localStorage.setItem(`cart_${currentUser.id}`, JSON.stringify(items));
      updateCartCount();
    }

    function getOrders() {
      if (!currentUser) return [];
      const orders = localStorage.getItem(`orders_${currentUser.id}`);
      return orders ? JSON.parse(orders) : [];
    }

    function setOrders(orders) {
      if (!currentUser) return;
      localStorage.setItem(`orders_${currentUser.id}`, JSON.stringify(orders));
    }

    function getUsers() {
      const users = localStorage.getItem('users');
      return users ? JSON.parse(users) : [];
    }

    function setUsers(users) {
      localStorage.setItem('users', JSON.stringify(users));
    }

    function updateCartCount() {
      const count = getCartItems().length;
      document.getElementById('cartCount').textContent = count;
    }

    // Toast notification
    function showToast(message, type = 'success') {
      const existing = document.querySelector('.toast');
      if (existing) existing.remove();

      const toast = document.createElement('div');
      toast.className = `toast ${type}`;
      // toast.innerHTML = `
      //   <span class="toast-icon">${type === 'success' ? '✓' : '✕'}</span>
      //   <span>${message}</span>
      // `;
      if(type === 'success'){
        Swal.fire({
        title: "Success",
        text: `${message}`,
        icon: "success"
});
      }
      else{
        Swal.fire({
        icon: "error",
        title: "Oops...",
        text: `${message}`,
        
});
      }
      // document.body.appendChild(toast);

      setTimeout(() => toast.remove(), 3500);
    }

    // Fetch products from API
    async function fetchProducts() {
      try {
        const response = await fetch('https://fakestoreapi.com/products');
        products = await response.json();
        document.getElementById('loading').style.display = 'none';
        renderProducts();
        renderFilterOptions();
      } catch (error) {
        document.getElementById('loading').innerHTML = `
          <div class="empty-state">
            <div class="empty-state-icon">⚠️</div>
            <div class="empty-state-text">Failed to load products. Please refresh the page.</div>
          </div>
        `;
      }
    }

    // Render filter options
    function renderFilterOptions() {
      const categories = ['all', ...new Set(products.map(p => p.category))];
      const filterOptions = document.getElementById('filterOptions');
      
      filterOptions.innerHTML = categories.map(cat => 
        `<div class="filter-option ${cat === selectedCategory ? 'active' : ''}" data-category="${cat}">
          ${cat.charAt(0).toUpperCase() + cat.slice(1).replace(/-/g, ' ')}
        </div>`
      ).join('');

      filterOptions.querySelectorAll('.filter-option').forEach(opt => {
        opt.addEventListener('click', () => {
          selectedCategory = opt.dataset.category;
          renderProducts();
          renderFilterOptions();
        });
      });
    }

    // Render products
    function renderProducts() {
      const filtered = products.filter(p => {
        const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;
        const matchesSearch = !searchQuery || p.title.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesCategory && matchesSearch;
      });

      const grid = document.getElementById('productsGrid');
      
      if (filtered.length === 0) {
        grid.innerHTML = `
          <div class="empty-state" style="grid-column: 1/-1;">
            <div class="empty-state-icon">🔍</div>
            <div class="empty-state-text">No products found</div>
          </div>
        `;
        return;
      }

      grid.innerHTML = filtered.map(product => `
        <div class="product-card">
          <img class="product-image" src="${product.image}" alt="${product.title}">
          <div class="product-info">
            <div class="product-category">${product.category}</div>
            <div class="product-title">${product.title}</div>
            <div class="product-rating">
              ${`<i class="fa-solid fa-star"></i>`.repeat(Math.round(product.rating?.rate || 4))}
              <span style="color: #888;">(${product.rating?.count || 0})</span>
            </div>
            <div class="product-price"><i class="fa-solid fa-indian-rupee-sign"></i>${product.price.toFixed(2)}</div>
            <div class="product-buttons">
              <button class="product-btn add-to-cart-btn" data-id="${product.id}">Add to Cart</button>
              <button class="product-btn buy-now-btn" data-id="${product.id}">Buy Now</button>
            </div>
          </div>
        </div>
      `).join('');

      // Add event listeners
      grid.querySelectorAll('.add-to-cart-btn').forEach(btn => {
        btn.addEventListener('click', () => addToCart(parseInt(btn.dataset.id)));
      });

      grid.querySelectorAll('.buy-now-btn').forEach(btn => {
        btn.addEventListener('click', () => buyNow(parseInt(btn.dataset.id)));
      });
    }

    // Add to cart
    function addToCart(productId) {
      if (!currentUser) {
        showToast('Please login to add items to cart', 'error');

        document.getElementById('authModal').classList.add('active');
        return;
      }

      const cartItems = getCartItems();
      const existing = cartItems.find(item => item.productId === productId);
      
      if (existing) {
        showToast('Item already in cart!', 'error');
        return;
      }

      cartItems.push({ productId, quantity: 1 });
      setCartItems(cartItems);
      showToast('Added to cart!', 'success');
    }

    // Buy now
    function buyNow(productId) {
      if (!currentUser) {
        showToast('Please login to continue', 'error');
        document.getElementById('authModal').classList.add('active');
        return;
      }
      showPayment([productId]);
    }

    // Render cart
    function renderCart() {
      const cartItems = getCartItems();
      const mainContent = document.getElementById('mainContent');
      
      if (cartItems.length === 0) {
        mainContent.innerHTML = `
          <div class="cart-container">
            <h1 class="section-title">Shopping Cart</h1>
            <div class="empty-state">
              <div class="empty-state-icon">🛒</div>
              <div class="empty-state-text">Your cart is empty</div>
            </div>
          </div>
        `;
        return;
      }

      const cartHtml = cartItems.map((item, index) => {
        const product = products.find(p => p.id === item.productId);
        if (!product) return '';
        
        return `
          <div class="cart-item">
            <img class="cart-item-image" src="${product.image}" alt="${product.title}">
            <div class="cart-item-info">
              <div class="cart-item-category">${product.category}</div>
              <div class="cart-item-title">${product.title}</div>
              <div class="cart-item-price"><i class="fa-solid fa-indian-rupee-sign"></i>${product.price.toFixed(2)}</div>
            </div>
            <div class="cart-item-actions">
              <button class="cart-btn-action remove-btn" data-index="${index}">Remove</button>
              <button class="cart-btn-action buy-item-btn" data-product-id="${product.id}">Buy Now</button>
            </div>
          </div>
        `;
      }).join('');

      // Show checkout button if more than 1 item
      const checkoutButton = cartItems.length > 1 ? `
        <div style="margin-top: 2rem; text-align: center;">
          <button class="form-btn primary-btn" id="checkoutAllBtn" style="max-width: 400px; margin: 0 auto;">
            Proceed to Checkout (${cartItems.length} items)
          </button>
        </div>
      ` : '';

      mainContent.innerHTML = `
        <div class="cart-container">
          <h1 class="section-title">Shopping Cart</h1>
          ${cartHtml}
          ${checkoutButton}
        </div>
      `;

      // Add event listeners
      mainContent.querySelectorAll('.remove-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          const index = parseInt(btn.dataset.index);
          const items = getCartItems();
          items.splice(index, 1);
          setCartItems(items);
          showToast('Removed from cart', 'success');
          renderCart();
        });
      });

      mainContent.querySelectorAll('.buy-item-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          showPayment([parseInt(btn.dataset.productId)]);
        });
      });

      // Checkout all items
      const checkoutBtn = document.getElementById('checkoutAllBtn');
      if (checkoutBtn) {
        checkoutBtn.addEventListener('click', () => {
          const productIds = cartItems.map(item => item.productId);
          showPayment(productIds);
        });
      }
    }

 // light and dark
    // Theme toggle
    const toggleBtn = document.getElementById("theme-toggle");
  const icon = toggleBtn.querySelector("i");

  // Load saved theme
  if (localStorage.getItem("theme") === "dark") {
    document.body.classList.add("dark");
    icon.classList.replace("fa-moon", "fa-sun");
  }

  toggleBtn.addEventListener("click", () => {
    console.log("hello")
    document.body.style.backgroundColor="white";

    if (document.body.classList.contains("dark")) {
      icon.classList.replace("fa-moon", "fa-sun");
      localStorage.setItem("theme", "dark");
    } else {
      icon.classList.replace("fa-sun", "fa-moon");
      localStorage.setItem("theme", "light");
    }
  });


    // Render dashboard
    function renderDashboard() {
      const orders = getOrders();
      const totalOrders = orders.length;
      const totalSpent = orders.reduce((sum, order) => sum + order.total, 0);
      const cartItemsCount = getCartItems().length;

      const mainContent = document.getElementById('mainContent');
      mainContent.innerHTML = `
        <div class="dashboard-container">
          <h1 class="section-title">Dashboard</h1>
          
          <div class="dashboard-stats">
            <div class="stat-card">
              <div class="stat-value">${totalOrders}</div>
              <div class="stat-label">Total Orders</div>
            </div>
            <div class="stat-card">
              <div class="stat-value"><i class="fa-solid fa-indian-rupee-sign"></i>${totalSpent.toFixed(2)}</div>
              <div class="stat-label">Total Spent</div>
            </div>
            <div class="stat-card">
              <div class="stat-value">${cartItemsCount}</div>
              <div class="stat-label">Cart Items</div>
            </div>
          </div>
          
          <div class="dashboard-section">
            <h2 class="dashboard-section-title">Recent Orders</h2>
            ${orders.length > 0 ? orders.slice().reverse().map(order => `
              <div class="order-card">
                <div class="order-header">
                  <div class="order-id">Order #${order.id.slice(-8)}</div>
                  <div class="order-amount"><i class="fa-solid fa-indian-rupee-sign"></i>${order.total.toFixed(2)}</div>
                </div>
                <div class="order-details">
                  <span>📅 ${new Date(order.date).toLocaleDateString()}</span>
                  <span>💳 ${order.paymentMethod}</span>
                  <span>📦 ${order.items} item${order.items > 1 ? 's' : ''}</span>
                </div>
              </div>
            `).join('') : `
              <div class="empty-state">
                <div class="empty-state-icon">📦</div>
                <div class="empty-state-text">No orders yet</div>
              </div>
            `}
          </div>
        </div>
      `;
    }

    // Show payment page
    function showPayment(productIds) {
      currentView = 'payment';
      const selectedProducts = products.filter(p => productIds.includes(p.id));
      const subtotal = selectedProducts.reduce((sum, p) => sum + p.price, 0);
      
      // Calculate fees
      const gstRate = 0.18; // 18% GST
      const gstAmount = subtotal * gstRate;
      const handlingFee = 5.99;
      const deliveryFee = subtotal < 1000 ? 49.99 : 0;
      const total = subtotal + gstAmount + handlingFee + deliveryFee;
      
      // Delivery estimate
      const deliveryDays = subtotal < 1000 ? 3 : 2;
      const expectedDelivery = new Date();
      expectedDelivery.setDate(expectedDelivery.getDate() + deliveryDays);

      const mainContent = document.getElementById('mainContent');
      mainContent.innerHTML = `
        <div class="payment-container">
          <h1 class="section-title">Checkout</h1>
          
          <div class="order-summary">
            <h3 class="summary-title">Order Summary</h3>
            ${selectedProducts.map(p => `
              <div class="summary-row">
                <span>${p.title.slice(0, 50)}${p.title.length > 50 ? '...' : ''}</span>
                <span>${p.price.toFixed(2)}</span>
              </div>
            `).join('')}
            
            <div style="border-top: 2px solid #ddd; margin: 1.5rem 0; padding-top: 1.5rem;">
              <div class="summary-row">
                <span>Subtotal</span>
                <span><i class="fa-solid fa-indian-rupee-sign"></i>${subtotal.toFixed(2)}</span>
              </div>
              <div class="summary-row">
                <span>GST (18%)</span>
                <span><i class="fa-solid fa-indian-rupee-sign"></i>${gstAmount.toFixed(2)}</span>
              </div>
              <div class="summary-row">
                <span>Handling Fee</span>
                <span><i class="fa-solid fa-indian-rupee-sign"></i>${handlingFee.toFixed(2)}</span>
              </div>
              <div class="summary-row">
                <span>Delivery Charges ${subtotal >= 1000 ? '<span style="color: #10b981; font-weight: 700;">(FREE)</span>' : ''}</span>
                <span>${deliveryFee > 0 ? `<i class="fa-solid fa-indian-rupee-sign"></i>` + deliveryFee.toFixed(2) : '<span style="color: #10b981; font-weight: 700;">FREE</span>'}</span>
              </div>
            </div>
            
            <div class="summary-row total">
              <span>Total Amount</span>
              <span><i class="fa-solid fa-indian-rupee-sign"></i>${total.toFixed(2)}</span>
            </div>
            
            <div style="margin-top: 1.5rem; padding: 1rem; background: linear-gradient(135deg, #667eea15, #764ba215); border-radius: 12px; text-align: center;">
              <div style="font-size: 0.9rem; color: #555; margin-bottom: 0.3rem;">📦 Expected Delivery</div>
              <div style="font-size: 1.1rem; font-weight: 700; color: #667eea;">
                ${expectedDelivery.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} 
                (${deliveryDays} days)
              </div>
            </div>
          </div>

          <h3 style="font-size: 1.5rem; font-weight: 700; color: #2d3436; margin-bottom: 1.5rem;">Select Payment Method</h3>
          <div class="payment-methods">
            <div class="payment-method" data-method="Credit Card">
              <div class="payment-icon"><i class="fa-regular fa-credit-card"></i></div>
              <div class="payment-name">Credit Card</div>
            </div>
            <div class="payment-method" data-method="Debit Card">
              <div class="payment-icon"><i class="fa-solid fa-credit-card"></i></div>
              <div class="payment-name">Debit Card</div>
            </div>
            <div class="payment-method" data-method="PayPal">
              <div class="payment-icon"><i class="fa-brands fa-google-pay"></i></div>
              <div class="payment-name">Gpay</div>
            </div>
            <div class="payment-method" data-method="Google Pay">
              <div class="payment-icon"><i class="fa-brands fa-amazon-pay"></i></div>
              <div class="payment-name">Amazon Pay</div>
            </div>
            <div class="payment-method" data-method="Apple Pay">
              <div class="payment-icon"><i class="fa-brands fa-apple-pay"></i></div>
              <div class="payment-name">Apple Pay</div>
            </div>
            <div class="payment-method" data-method="Cryptocurrency">
              <div class="payment-icon">₿</div>
              <div class="payment-name">Crypto</div>
            </div>
          </div>

          <button class="form-btn primary-btn" id="confirmPaymentBtn" disabled>
            Confirm Payment - <i class="fa-solid fa-indian-rupee-sign"></i>${total.toFixed(2)}
          </button>
          <button class="form-btn secondary-btn" id="cancelPaymentBtn">
            Cancel
          </button>
          <button class="form-btn download-invoice-btn" id="downloadInvoiceBtn">

        Download Invoice

          </button>
        </div>
      `;



      let selectedMethod = null;
      
      mainContent.querySelectorAll('.payment-method').forEach(method => {
        method.addEventListener('click', () => {
          mainContent.querySelectorAll('.payment-method').forEach(m => m.classList.remove('selected'));
          method.classList.add('selected');
          selectedMethod = method.dataset.method;
          document.getElementById('confirmPaymentBtn').disabled = false;
        });
      });

      document.getElementById('confirmPaymentBtn').addEventListener('click', () => {
        if (!selectedMethod) return;

        const btn = document.getElementById('confirmPaymentBtn');
        btn.textContent = 'Processing Payment...';
        btn.disabled = true;

        setTimeout(() => {
          // Save order
          const orders = getOrders();
          orders.push({
            id: `order_${Date.now()}`,
            total: total,
            subtotal: subtotal,
            gst: gstAmount,
            handlingFee: handlingFee,
            deliveryFee: deliveryFee,
            paymentMethod: selectedMethod,
            date: new Date().toISOString(),
            expectedDelivery: expectedDelivery.toISOString(),
            items: productIds.length
          });
          setOrders(orders);

          // Remove items from cart
          const cartItems = getCartItems();
          const updatedCart = cartItems.filter(item => !productIds.includes(item.productId));
          setCartItems(updatedCart);

          showToast('Payment successful! Order placed.', 'success');
          showView('products');
        }, 1500);
      });

      document.getElementById('cancelPaymentBtn').addEventListener('click', () => {
        showView('cart');
      });

      

      document.getElementById('downloadInvoiceBtn').addEventListener('click', () => {
  const invoiceContent = `
INVOICE / PAYMENT RECEIPT
===========================================
Store: ${config.store_name || defaultConfig.store_name}
Date: ${new Date().toLocaleString()}
Invoice #: INV-${Date.now()}

PURCHASED ITEMS:
-------------------------------------------
${selectedProducts.map(p => `${p.title}\n  Price: $${p.price.toFixed(2)}`).join('\n\n')}

PAYMENT BREAKDOWN:
-------------------------------------------
Subtotal:              $${subtotal.toFixed(2)}
GST (18%):             $${gstAmount.toFixed(2)}
Handling Fee:          $${handlingFee.toFixed(2)}
Delivery Charges:      ${deliveryFee > 0 ? '$' + deliveryFee.toFixed(2) : 'FREE'}

TOTAL AMOUNT:          $${total.toFixed(2)}
===========================================
Expected Delivery: ${expectedDelivery.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
Delivery Time: ${deliveryDays} days

Payment Method: ${selectedMethod || 'Not Selected Yet'}

Thank you for shopping with us!
  `;

  const blob = new Blob([invoiceContent], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Invoice_${Date.now()}.txt`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  
  showToast('Invoice downloaded successfully!', 'success');
});

// That's it! Just add these three pieces to your existing code.
    }

    // Show view
    function showView(view) {
      currentView = view;
      
      if (view === 'products') {
        document.getElementById('mainContent').innerHTML = '<div class="products-grid" id="productsGrid"></div>';
        renderProducts();
      } else if (view === 'cart') {
        renderCart();
      } else if (view === 'dashboard') {
        renderDashboard();
      }
    }

    // Event listeners
    document.getElementById('logoBtn').addEventListener('click', () => showView('products'));
    
    document.getElementById('filterBtn').addEventListener('click', () => {
      document.getElementById('filterPanel').classList.toggle('active');
    });

    document.getElementById('searchInput').addEventListener('input', (e) => {
      searchQuery = e.target.value;
      renderProducts();
    });

    document.getElementById('loginBtn').addEventListener('click', () => {
      if (currentUser) {
        // Logout
        currentUser = null;
        document.getElementById('loginBtn').textContent = 'Login';
        document.getElementById('dashboardBtn').style.display = 'none';
        showToast('Logged out successfully', 'success');
        showView('products');
        updateCartCount();
      } else {
        // Show login modal
        document.getElementById('authModal').classList.add('active');
      }
    });

    document.getElementById('dashboardBtn').addEventListener('click', () => {
      if (!currentUser) {
        showToast('Please login first', 'error');
        return;
      }
      showView('dashboard');
    });

    document.getElementById('cartBtn').addEventListener('click', () => {
      if (!currentUser) {
        showToast('Please login to view cart', 'error');
        document.getElementById('authModal').classList.add('active');
        return;
      }
      showView('cart');
    });

    // Auth modal handlers
    document.getElementById('showRegister').addEventListener('click', () => {
      document.getElementById('loginForm').style.display = 'none';
      document.getElementById('registerForm').style.display = 'block';
    });

    document.getElementById('showLogin').addEventListener('click', () => {
      document.getElementById('registerForm').style.display = 'none';
      document.getElementById('loginForm').style.display = 'block';
    });

    document.getElementById('closeAuthModal').addEventListener('click', () => {
      document.getElementById('authModal').classList.remove('active');
    });

    document.getElementById('closeRegisterModal').addEventListener('click', () => {
      document.getElementById('authModal').classList.remove('active');
    });

    // Register
    document.getElementById('registerSubmitBtn').addEventListener('click', (e) => {
      e.preventDefault();
      const username = document.getElementById('registerUsername').value.trim();
      const email = document.getElementById('registerEmail').value.trim();
      const password = document.getElementById('registerPassword').value;

      if (!username || !email || !password) {
        showToast('Please fill all fields', 'error');
        return;
      }

      const users = getUsers();
      const existing = users.find(u => u.email === email);
      
      if (existing) {
        showToast('Email already registered', 'error');
        return;
      }

      users.push({
        id: `user_${Date.now()}`,
        username,
        email,
        password
      });
      setUsers(users);

      showToast('Account created! Please login.', 'success');
      document.getElementById('registerForm').style.display = 'none';
      document.getElementById('loginForm').style.display = 'block';
      
      document.getElementById('registerUsername').value = '';
      document.getElementById('registerEmail').value = '';
      document.getElementById('registerPassword').value = '';
    });

    // Login
    document.getElementById('loginSubmitBtn').addEventListener('click', (e) => {
      e.preventDefault();
      const email = document.getElementById('loginEmail').value.trim();
      const password = document.getElementById('loginPassword').value;

      if (!email || !password) {
        showToast('Please fill all fields', 'error');
        return;
      }

      const users = getUsers();
      const user = users.find(u => u.email === email && u.password === password);

      if (!user) {
        showToast('Invalid email or password', 'error');
        return;
      }

      currentUser = user;
      document.getElementById('loginBtn').textContent = 'Logout';
      document.getElementById('dashboardBtn').style.display = 'block';
      document.getElementById('authModal').classList.remove('active');
      showToast(`Welcome back, ${user.username}!`, 'success');
      updateCartCount();
      
      document.getElementById('loginEmail').value = '';
      document.getElementById('loginPassword').value = '';
    });

    // Initialize
    applyConfig();
    fetchProducts();

    // (function(){function c(){var b=a.contentDocument||a.contentWindow.document;if(b){var d=b.createElement('script');d.innerHTML="window.__CF$cv$params={r:'9b9cd77b930c257c',t:'MTc2NzcxOTU2Mi4wMDAwMDA='};var a=document.createElement('script');a.nonce='';a.src='/cdn-cgi/challenge-platform/scripts/jsd/main.js';document.getElementsByTagName('head')[0].appendChild(a);";b.getElementsByTagName('head')[0].appendChild(d)}}if(document.body){var a=document.createElement('iframe');a.height=1;a.width=1;a.style.position='absolute';a.style.top=0;a.style.left=0;a.style.border='none';a.style.visibility='hidden';document.body.appendChild(a);if('loading'!==document.readyState)c();else if(window.addEventListener)document.addEventListener('DOMContentLoaded',c);else{var e=document.onreadystatechange||function(){};document.onreadystatechange=function(b){e(b);'loading'!==document.readyState&&(document.onreadystatechange=e,c())}}}})();