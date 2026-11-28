// Product inventory and sales transaction behavior.

function productAvailabilityClass(availability) {
      if (availability === 'Available') return 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30';
      if (availability === 'Pre-release') return 'bg-amber-500/10 text-amber-300 border-amber-500/30';
      if (availability === 'Coming soon') return 'bg-sky-500/10 text-sky-300 border-sky-500/30';
      return 'bg-slate-500/10 text-slate-300 border-slate-500/30';
    }

    function renderSalesProducts() {
      const body = document.getElementById('salesProductsTableBody');
      if (!body) return;
      body.innerHTML = inventoryProducts.map(product => {
        const canTransact = product.availability === 'Available' && product.quantity > 0;
        return `
          <tr class="hover:bg-[#131926]/70 transition">
            <td class="py-3 px-4 font-semibold text-white">${escapeHtml(product.itemName)}</td>
            <td class="py-3 px-4 text-slate-300 tabular-nums">${product.quantity}</td>
            <td class="py-3 px-4 text-slate-200 tabular-nums">${formatCurrency(product.price)}</td>
            <td class="py-3 px-4"><span class="px-2.5 py-0.5 rounded-full text-xs font-semibold border ${productAvailabilityClass(product.availability)}">${escapeHtml(product.availability)}</span></td>
            <td class="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
              ${canTransact ? `
                <button type="button" onclick="openProductTransactionModal(${product.productId}, 'reservation')" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#131926] text-slate-200 border border-slate-700 hover:bg-[#192234] transition cursor-pointer">Reserve</button>
                <button type="button" onclick="openProductTransactionModal(${product.productId}, 'sale')" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-500/25 transition cursor-pointer">Record Sale</button>
              ` : '<span class="text-xs text-slate-500">Unavailable</span>'}
            </td>
          </tr>
        `;
      }).join('') || '<tr><td colspan="5" class="py-6 text-center text-xs text-slate-400">No products or offers are available yet.</td></tr>';
    }

    function renderProductManagement() {
      const body = document.getElementById('managedProductsTableBody');
      if (!body) return;
      body.innerHTML = inventoryProducts.map(product => {
        return `
          <tr class="hover:bg-[#131926]/70 transition ${product.isActive ? '' : 'opacity-60'}">
            <td class="py-3 px-4 font-semibold text-white">${escapeHtml(product.itemName)}${product.isActive ? '' : '<span class="ml-2 text-[10px] uppercase tracking-wide text-slate-400">Archived</span>'}</td>
            <td class="py-3 px-4 text-slate-300 tabular-nums">${product.quantity}</td>
            <td class="py-3 px-4 text-slate-200 tabular-nums">${formatCurrency(product.price)}</td>
            <td class="py-3 px-4"><span class="px-2.5 py-0.5 rounded-full text-xs font-semibold border ${productAvailabilityClass(product.availability)}">${escapeHtml(product.availability)}</span></td>
            <td class="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
              <button type="button" onclick="openEditProductModal(${product.productId})" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#131926] text-slate-200 border border-slate-700 hover:bg-[#192234] transition cursor-pointer">Edit</button>
              <button type="button" onclick="setProductActive(${product.productId}, ${!product.isActive})" class="px-2.5 py-1 rounded-lg text-xs font-semibold ${product.isActive ? 'bg-rose-500/10 text-rose-300 border border-rose-500/30 hover:bg-rose-500/20' : 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/20'} transition cursor-pointer">${product.isActive ? 'Archive' : 'Restore'}</button>
            </td>
          </tr>
        `;
      }).join('') || '<tr><td colspan="5" class="py-6 text-center text-xs text-slate-400">No products have been added.</td></tr>';

      renderProductTransactions();
    }

    function renderProductTransactions() {
      const transactionsBody = document.getElementById('productTransactionsTableBody');
      if (!transactionsBody) return;
      transactionsBody.innerHTML = productTransactions.map(transaction => `
        <tr class="hover:bg-[#131926]/70 transition">
          <td class="py-3 px-4 font-mono text-xs text-slate-400">${escapeHtml(String(transaction.createdAt || '').slice(0, 10))}</td>
          <td class="py-3 px-4 text-slate-200">${escapeHtml(transaction.customerName)}</td>
          <td class="py-3 px-4 text-xs text-slate-300">${escapeHtml(transaction.customerEmail || '—')}</td>
          <td class="py-3 px-4 font-semibold text-white">${escapeHtml(transaction.itemName)}</td>
          <td class="py-3 px-4 text-slate-300">${transaction.action === 'sale' ? 'Sale' : 'Reservation'}</td>
          <td class="py-3 px-4 text-slate-200 tabular-nums">${Number(transaction.quantity)}</td>
          <td class="py-3 px-4 text-slate-200 tabular-nums">${formatCurrency(Number(transaction.unitPrice))}</td>
          <td class="py-3 px-4 text-slate-300">${escapeHtml(transaction.salesRep)}</td>
        </tr>
      `).join('') || '<tr><td colspan="8" class="py-6 text-center text-xs text-slate-400">No reservations or sales have been recorded.</td></tr>';
    }

    function openCreateProductModal() {
      if (!['Admin', 'Manager'].includes(getCurrentUser()?.role)) return;
      openModal('Add Product', `
        <form onsubmit="submitCreateProduct(event)" class="space-y-3">
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Item Name</label>
            <input id="productName" type="text" maxlength="150" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Quantity</label>
              <input id="productQuantity" type="number" min="0" max="1000000" step="1" value="0" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Price (PHP)</label>
              <input id="productPrice" type="number" min="0" max="9999999999.99" step="0.01" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
            </div>
          </div>
          <div>
            <label for="productReleaseStatus" class="block text-xs font-semibold text-slate-300 mb-1">Release Status</label>
            <select id="productReleaseStatus" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white">
              <option value="standard">Standard</option>
              <option value="pre-release">Pre-release</option>
              <option value="coming-soon">Coming soon</option>
            </select>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl bg-[#131926] text-slate-300 text-xs font-semibold cursor-pointer">Cancel</button>
            <button type="submit" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer">Add Product</button>
          </div>
        </form>
      `);
    }

    async function submitCreateProduct(event) {
      event.preventDefault();
      try {
        await requestAuthApi('product_create', {
          itemName: document.getElementById('productName').value,
          quantity: Number(document.getElementById('productQuantity').value),
          price: Number(document.getElementById('productPrice').value),
          preRelease: document.getElementById('productReleaseStatus').value === 'pre-release',
          comingSoon: document.getElementById('productReleaseStatus').value === 'coming-soon'
        });
        await loadInventory();
        closeModal();
        showToast('Product added.', 'success');
        renderAll();
      } catch (error) {
        showToast(error.message || 'Could not add the product.', 'error');
      }
    }

    function openEditProductModal(productId) {
      if (!['Admin', 'Manager'].includes(getCurrentUser()?.role)) return;
      const product = inventoryProducts.find(item => item.productId === productId);
      if (!product) return;
      openModal(`Edit ${product.itemName}`, `
        <form onsubmit="submitEditProduct(event, ${product.productId})" class="space-y-3">
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Item Name</label>
            <input id="editProductName" type="text" maxlength="150" value="${escapeHtml(product.itemName)}" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Quantity</label>
              <input id="editProductQuantity" type="number" min="0" max="1000000" step="1" value="${product.quantity}" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Price (PHP)</label>
              <input id="editProductPrice" type="number" min="0" max="9999999999.99" step="0.01" value="${product.price.toFixed(2)}" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
            </div>
          </div>
          <div>
            <label for="editProductReleaseStatus" class="block text-xs font-semibold text-slate-300 mb-1">Release Status</label>
            <select id="editProductReleaseStatus" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white">
              <option value="standard" ${!product.preRelease && !product.comingSoon ? 'selected' : ''}>Standard</option>
              <option value="pre-release" ${product.preRelease ? 'selected' : ''}>Pre-release</option>
              <option value="coming-soon" ${product.comingSoon ? 'selected' : ''}>Coming soon</option>
            </select>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl bg-[#131926] text-slate-300 text-xs font-semibold cursor-pointer">Cancel</button>
            <button type="submit" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer">Save Changes</button>
          </div>
        </form>
      `);
    }

    async function submitEditProduct(event, productId) {
      event.preventDefault();
      try {
        await requestAuthApi('product_update', {
          productId,
          itemName: document.getElementById('editProductName').value,
          quantity: Number(document.getElementById('editProductQuantity').value),
          price: Number(document.getElementById('editProductPrice').value),
          preRelease: document.getElementById('editProductReleaseStatus').value === 'pre-release',
          comingSoon: document.getElementById('editProductReleaseStatus').value === 'coming-soon'
        });
        await loadInventory();
        closeModal();
        showToast('Product updated.', 'success');
        renderAll();
      } catch (error) {
        showToast(error.message || 'Could not update the product.', 'error');
      }
    }

    async function setProductActive(productId, isActive) {
      const actionLabel = isActive ? 'restore' : 'archive';
      if (!window.confirm(`Are you sure you want to ${actionLabel} this product?`)) return;
      try {
        await requestAuthApi('product_set_active', { productId, isActive });
        await loadInventory();
        showToast(isActive ? 'Product restored.' : 'Product archived.', 'success');
        renderAll();
      } catch (error) {
        showToast(error.message || `Could not ${actionLabel} the product.`, 'error');
      }
    }

    function openProductTransactionModal(productId, transactionType) {
      if (getCurrentUser()?.role !== 'SalesRep') return;
      const product = inventoryProducts.find(item => item.productId === productId);
      if (!product || product.availability !== 'Available' || product.quantity < 1
        || !['reservation', 'sale'].includes(transactionType)) return;
      const isSale = transactionType === 'sale';
      const contacts = db.contacts.slice().sort((first, second) => first.email.localeCompare(second.email));
      const customerOptions = contacts.map(contact =>
        `<option value="${Number(contact.contactId)}">${escapeHtml(contact.email)} — ${escapeHtml(`${contact.firstName} ${contact.lastName}`)}</option>`
      ).join('');
      openModal(`${isSale ? 'Record Sale' : 'Reserve Stock'} · ${product.itemName}`, `
        <form onsubmit="submitProductTransaction(event, ${product.productId}, '${transactionType}')" class="space-y-3">
          <p class="text-xs text-slate-400">This will immediately deduct the quantity from available stock and save a transaction record.</p>
          ${isSale ? `
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Select Customer by Email</label>
              <select id="transactionCustomerContactId" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white">
                <option value="">Choose a customer email</option>
                ${customerOptions}
              </select>
              ${contacts.length ? '' : '<p class="mt-1 text-xs text-amber-300">Add a contact in Contacts before recording a sale.</p>'}
            </div>
          ` : `
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Customer Name</label>
              <input id="transactionCustomerName" type="text" minlength="2" maxlength="160" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
            </div>
          `}
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Quantity (up to ${product.quantity})</label>
            <input id="transactionQuantity" type="number" min="1" max="${product.quantity}" step="1" value="1" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl bg-[#131926] text-slate-300 text-xs font-semibold cursor-pointer">Cancel</button>
            <button type="submit" ${isSale && contacts.length === 0 ? 'disabled' : ''} class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer">${isSale ? 'Record Sale' : 'Confirm Reservation'}</button>
          </div>
        </form>
      `);
    }

    async function submitProductTransaction(event, productId, transactionType) {
      event.preventDefault();
      const payload = {
        productId,
        transactionType,
        quantity: Number(document.getElementById('transactionQuantity').value)
      };
      if (transactionType === 'sale') {
        const contactId = Number(document.getElementById('transactionCustomerContactId').value);
        const contact = db.contacts.find(customer => Number(customer.contactId) === contactId);
        if (!contact) {
          showToast('Choose a customer from Contacts.', 'error');
          return;
        }
        payload.customerName = `${contact.firstName} ${contact.lastName}`;
        payload.customerEmail = contact.email;
      } else {
        payload.customerName = document.getElementById('transactionCustomerName').value;
      }
      try {
        const result = await requestAuthApi('product_transaction', payload);
        await loadInventory();
        closeModal();
        showToast(result.message, 'success');
        renderAll();
      } catch (error) {
        showToast(error.message || 'Could not record the inventory transaction.', 'error');
      }
    }
