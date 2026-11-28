// Contacts, customer history, and product suggestions.

function customerPhoneInputValue(phone) {
      const digits = String(phone || '').replace(/\D/g, '');
      if (/^09\d{9}$/.test(digits)) return digits.slice(1);
      if (/^9\d{9}$/.test(digits)) return digits;
      if (/^639\d{9}$/.test(digits)) return digits.slice(2);
      return '';
    }

    function formatCustomerPhone(phone) {
      const national = customerPhoneInputValue(phone);
      return national ? `+63 ${national}` : (phone || '—');
    }

function renderContacts() {
      const q = String(document.getElementById('contactSearchInput')?.value || '').trim().toLowerCase();
      const isSalesRep = getCurrentUser()?.role === 'SalesRep';
      if (isSalesRep) renderSalesRepContributionChart();
      const list = q
        ? db.contacts.filter(c =>
            `${c.firstName} ${c.lastName}`.toLowerCase().includes(q) ||
            c.email.toLowerCase().includes(q) ||
            (c.address || '').toLowerCase().includes(q) ||
            (c.birthday || '').toLowerCase().includes(q) ||
            (c.gender || '').toLowerCase().includes(q)
          )
        : db.contacts;

      document.getElementById('contactsTableBody').innerHTML = list.map(c => {
        if (isSalesRep) {
          const history = getCustomerHistory(c.contactId);
          const purchases = history.deals.filter(deal => deal.stage === 'Closed-Won');
          return `
            <tr class="hover:bg-[#131926]/70 transition">
              <td class="py-3 px-4 font-semibold text-white">${escapeHtml(c.firstName)} ${escapeHtml(c.lastName)}</td>
              <td class="py-3 px-4 text-slate-300">${escapeHtml(c.email)}</td>
              <td class="py-3 px-4 font-mono text-xs text-slate-300 tabular-nums">${escapeHtml(formatCustomerPhone(c.phone))}</td>
              <td class="py-3 px-4 text-xs text-slate-300">${escapeHtml(c.birthday || '—')}</td>
              <td class="py-3 px-4 text-xs text-slate-300">${escapeHtml(c.gender || '—')}</td>
              <td class="py-3 px-4 text-xs text-slate-300 max-w-[220px]">${escapeHtml(c.address || '—')}</td>
              <td class="py-3 px-4 text-xs text-slate-300">${history.leads.length} lead${history.leads.length === 1 ? '' : 's'} · ${purchases.length} purchase${purchases.length === 1 ? '' : 's'}</td>
              <td class="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                <button type="button" onclick="openEditContactModal(${c.contactId})" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#131926] text-slate-200 border border-slate-700 hover:bg-[#192234] transition cursor-pointer">Edit</button>
                <button type="button" onclick="openCustomerHistoryModal(${c.contactId})" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#131926] text-slate-200 border border-slate-700 hover:bg-[#192234] transition cursor-pointer">History</button>
                <button type="button" onclick="openCustomerRecommendationsModal(${c.contactId})" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-500/25 transition cursor-pointer">Suggest Products</button>
                <button type="button" onclick="openOfferFollowUpModal(${c.contactId})" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/20 transition cursor-pointer">Log Offer Follow-up</button>
              </td>
            </tr>
          `;
        }
        return `
        <tr class="hover:bg-[#131926]/70 transition">
          <td class="py-3 px-4 font-mono text-xs text-slate-400">#${c.contactId}</td>
          <td class="py-3 px-4 font-semibold text-white">${escapeHtml(c.firstName)} ${escapeHtml(c.lastName)}</td>
          <td class="py-3 px-4 text-slate-300">${escapeHtml(c.email)}</td>
          <td class="py-3 px-4 font-mono text-xs text-slate-300 tabular-nums">${escapeHtml(formatCustomerPhone(c.phone))}</td>
          <td class="py-3 px-4 text-xs text-slate-300">${escapeHtml(c.birthday || '—')}</td>
          <td class="py-3 px-4 text-xs text-slate-300">${escapeHtml(c.gender || '—')}</td>
          <td class="py-3 px-4 text-xs text-slate-300 max-w-[220px]">${escapeHtml(c.address || '—')}</td>
          <td class="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
            <button type="button" onclick="openEditContactModal(${c.contactId})" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#131926] text-slate-200 border border-slate-700 hover:bg-[#192234] transition cursor-pointer">Edit</button>
            <button type="button" onclick="deleteContactAction(${c.contactId})" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-500/10 text-rose-300 border border-rose-500/30 hover:bg-rose-500/20 transition cursor-pointer">Delete</button>
          </td>
        </tr>
      `;
      }).join('') || '<tr><td colspan="8" class="py-6 text-center text-xs text-slate-400">No customers found.</td></tr>';
    }

    function renderSalesRepContributionChart() {
      const currentUser = getCurrentUser();
      const leadCount = db.leads.filter(lead => lead.assignedUserId === currentUser.userId).length;
      const salesCount = salesRepSalesSummary.salesCount;
      const scale = Math.max(leadCount, salesCount, 1);
      document.getElementById('salesRepLeadCount').textContent = leadCount;
      document.getElementById('salesRepSaleCount').textContent = salesCount;
      document.getElementById('salesRepLeadBar').style.width = `${(leadCount / scale) * 100}%`;
      document.getElementById('salesRepSaleBar').style.width = `${(salesCount / scale) * 100}%`;
      document.getElementById('salesRepSalesDetail').textContent =
        `${salesRepSalesSummary.unitsSold} units sold · ${formatCurrency(salesRepSalesSummary.salesRevenue)} revenue`;
    }

    function getCustomerHistory(contactId) {
      const leads = db.leads.filter(lead => lead.contactId === contactId);
      const leadIds = new Set(leads.map(lead => lead.leadId));
      const deals = db.deals.filter(deal => leadIds.has(deal.leadId));
      const dealIds = new Set(deals.map(deal => deal.dealId));
      const activities = db.activities.filter(activity => dealIds.has(activity.dealId));
      const touches = (db.customerTouches || []).filter(touch => touch.contactId === contactId);
      return { leads, deals, activities, touches };
    }

    function openCustomerHistoryModal(contactId) {
      if (getCurrentUser()?.role !== 'SalesRep') return;
      const customer = db.contacts.find(contact => contact.contactId === contactId);
      if (!customer) return;
      const history = getCustomerHistory(contactId);
      const timeline = [
        ...history.leads.map(lead => ({
          date: lead.createdAt,
          label: `Lead · ${lead.status}`,
          detail: `Source: ${lead.leadSource || 'Not recorded'}`
        })),
        ...history.deals.map(deal => ({
          date: deal.closingDate,
          label: `Deal · ${deal.stage}`,
          detail: `${deal.dealName} · ${formatCurrency(deal.amount)}`
        })),
        ...history.activities.map(activity => ({
          date: activity.loggedAt,
          label: `Activity · ${activity.activityType}`,
          detail: activity.description
        })),
        ...history.touches.map(touch => ({
          date: touch.createdAt,
          label: `Offer follow-up · ${touch.offerTitle}`,
          detail: touch.notes
        }))
      ].sort((a, b) => String(b.date).localeCompare(String(a.date)));
      const timelineHtml = timeline.map(item => `
        <li class="border-l border-slate-700 pl-4 pb-4 last:pb-0">
          <div class="text-xs font-semibold text-white">${escapeHtml(item.label)}</div>
          <p class="text-xs text-slate-300 mt-1">${escapeHtml(item.detail)}</p>
          <div class="font-mono text-[10px] text-slate-500 mt-1">${escapeHtml(String(item.date || '').slice(0, 10))}</div>
        </li>
      `).join('') || '<li class="text-xs text-slate-400">No customer history has been recorded yet.</li>';
      openModal(`${customer.firstName} ${customer.lastName} · Customer History`, `
        <div class="space-y-4">
          <div class="rounded-xl bg-[#131926] border border-slate-800 p-3 text-xs text-slate-300">
            ${history.leads.length} leads · ${history.deals.length} deals · ${history.activities.length + history.touches.length} interactions
          </div>
          <ol class="max-h-[55vh] overflow-y-auto">${timelineHtml}</ol>
          <div class="flex justify-end">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl bg-[#131926] text-slate-300 text-xs font-semibold cursor-pointer">Close</button>
          </div>
        </div>
      `);
    }

    function getCustomerProductRecommendations(contactId) {
      const history = getCustomerHistory(contactId);
      const completedPurchaseNames = history.deals
        .filter(deal => deal.stage === 'Closed-Won')
        .map(deal => deal.dealName);
      return {
        basedOnPurchases: completedPurchaseNames.length > 0,
        purchaseCount: completedPurchaseNames.length
      };
    }

    function openCustomerRecommendationsModal(contactId) {
      if (getCurrentUser()?.role !== 'SalesRep') return;
      const customer = db.contacts.find(contact => contact.contactId === contactId);
      if (!customer) return;
      const result = getCustomerProductRecommendations(contactId);
      const availableProducts = inventoryProducts.filter(product => product.isActive);
      const basis = result.basedOnPurchases
        ? `Based on ${result.purchaseCount} completed deal${result.purchaseCount === 1 ? '' : 's'} in this customer's history.`
        : 'No completed purchases are recorded yet; these suggestions use recent deal and activity interests instead.';
      const productOptions = availableProducts.map(product => `
        <label class="flex items-center justify-between gap-3 rounded-xl bg-[#131926] border border-slate-800 p-3 cursor-pointer hover:border-slate-600">
          <span class="flex items-start gap-3 min-w-0">
            <input type="checkbox" name="suggestedProduct" value="${product.productId}" class="mt-0.5 rounded border-slate-600 bg-[#0d111a] text-indigo-500 focus:ring-indigo-500" />
            <span class="min-w-0">
              <span class="block text-sm font-semibold text-white">${escapeHtml(product.itemName)}</span>
              <span class="block text-xs text-slate-400">${formatCurrency(product.price)}</span>
            </span>
          </span>
          <span class="shrink-0 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${productAvailabilityClass(product.availability)}">${escapeHtml(product.availability)}</span>
        </label>
      `).join('');
      openModal(`Product Suggestions for ${escapeHtml(customer.firstName)}`, `
        <form onsubmit="submitCustomerProductSuggestions(event, ${contactId})" class="space-y-4">
          <p class="text-xs text-slate-400">${escapeHtml(basis)}</p>
          <p class="text-xs text-slate-300">Select one or more products from active inventory. Pre-release and coming soon items can also be suggested.</p>
          <div class="space-y-2 max-h-[45vh] overflow-y-auto">
            ${productOptions || '<p class="rounded-xl bg-[#131926] border border-slate-800 p-3 text-sm text-slate-400">There are no active products in inventory to suggest.</p>'}
          </div>
          <div class="flex justify-end gap-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl bg-[#131926] text-slate-300 text-xs font-semibold cursor-pointer">Close</button>
            <button type="submit" ${availableProducts.length ? '' : 'disabled'} class="px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold enabled:hover:bg-indigo-500 disabled:opacity-40 cursor-pointer">Log Selected Products</button>
          </div>
        </form>
      `);
    }

    function submitCustomerProductSuggestions(event, contactId) {
      event.preventDefault();
      const selectedIds = [...document.querySelectorAll('input[name="suggestedProduct"]:checked')]
        .map(input => Number(input.value));
      const selectedProducts = inventoryProducts.filter(product =>
        product.isActive && selectedIds.includes(product.productId)
      );
      if (!selectedProducts.length) {
        showToast('Select at least one active product to log an offer.', 'error');
        return;
      }
      closeModal();
      openOfferFollowUpModal(contactId, selectedProducts.map(product => product.itemName).join(', '));
    }

    function openOfferFollowUpModal(contactId, suggestedOffer = '') {
      if (getCurrentUser()?.role !== 'SalesRep') return;
      const customer = db.contacts.find(contact => contact.contactId === contactId);
      if (!customer) return;
      openModal(`Log Offer Follow-up · ${customer.firstName}`, `
        <form onsubmit="submitOfferFollowUp(event, ${contactId})" class="space-y-3">
          <p class="text-xs text-slate-400">This records an offer follow-up in the customer's local CRM history; it does not send an email or message.</p>
          <div>
            <label for="customerOfferTitle" class="block text-xs font-semibold text-slate-300 mb-1">Offer</label>
            <input id="customerOfferTitle" type="text" required maxlength="160" value="${escapeHtml(suggestedOffer)}" placeholder="Offer or product discussed" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
          </div>
          <div>
            <label for="customerOfferNotes" class="block text-xs font-semibold text-slate-300 mb-1">Follow-up notes</label>
            <textarea id="customerOfferNotes" rows="3" placeholder="What should be discussed with this customer?" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white"></textarea>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl bg-[#131926] text-slate-300 text-xs font-semibold cursor-pointer">Cancel</button>
            <button type="submit" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer">Save Follow-up</button>
          </div>
        </form>
      `);
    }

    function submitOfferFollowUp(event, contactId) {
      event.preventDefault();
      const offerTitle = document.getElementById('customerOfferTitle').value.trim();
      const notes = document.getElementById('customerOfferNotes').value.trim();
      if (!offerTitle) {
        showToast('Enter the offer or product to follow up on.', 'error');
        return;
      }
      db.customerTouches = db.customerTouches || [];
      db.customerTouches.unshift({
        touchId: db.nextIds.customerTouch++,
        contactId,
        userId: getCurrentUser().userId,
        offerTitle,
        notes: notes || 'Offer follow-up noted.',
        createdAt: new Date().toISOString()
      });
      persistDb();
      closeModal();
      showToast('Offer follow-up added to customer history.', 'success');
      renderContacts();
    }

    function searchContactsAction() {
      const res = backendAction('CONTACT_SEARCH', { query: document.getElementById('contactSearchInput').value });
      showToast(res.message, res.ok ? 'success' : 'error');
      renderContacts();
    }

    function openCreateContactModal() {
      openModal(getCurrentUser()?.role === 'SalesRep' ? 'Add Customer' : 'New Contact', `
        <form onsubmit="submitCreateContact(event)" class="space-y-3">
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">First Name</label>
              <input id="cFirstName" type="text" maxlength="80" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Last Name</label>
              <input id="cLastName" type="text" maxlength="80" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Email</label>
            <input id="cEmail" type="email" maxlength="254" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Phone Number</label>
              <div class="flex">
                <span class="px-3 py-2 rounded-l-xl bg-[#131926] border border-r-0 border-slate-700 text-sm text-slate-300">+63</span>
                <input id="cPhone" type="tel" inputmode="numeric" pattern="9[0-9]{9}" minlength="10" maxlength="10" required placeholder="9175550100" class="w-full px-3 py-2 rounded-r-xl bg-[#131926] border border-slate-700 text-sm text-white" />
              </div>
              <p class="text-[11px] text-slate-500 mt-1">Enter 10 digits after +63.</p>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Birthday</label>
              <input id="cBirthday" type="date" max="${new Date().toISOString().slice(0, 10)}" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Gender</label>
            <select id="cGender" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white">
              <option value="">Not specified</option>
              <option>Female</option><option>Male</option><option>Non-binary</option><option>Other</option><option>Prefer not to say</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Address</label>
            <input id="cAddress" type="text" maxlength="255" required placeholder="Street, City" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl bg-[#131926] text-slate-300 text-xs font-semibold cursor-pointer">Cancel</button>
            <button type="submit" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer">Add Contact</button>
          </div>
        </form>
      `);
    }

    async function submitCreateContact(e) {
      e.preventDefault();
      const customer = {
        firstName: document.getElementById('cFirstName').value,
        lastName: document.getElementById('cLastName').value,
        email: document.getElementById('cEmail').value,
        phone: document.getElementById('cPhone').value,
        address: document.getElementById('cAddress').value,
        birthday: document.getElementById('cBirthday').value,
        gender: document.getElementById('cGender').value
      };
      const validationError = validateCustomerDetails(customer);
      if (validationError) {
        showToast(validationError, 'error');
        return;
      }
      try {
        const result = await requestAuthApi('customer_create', customer);
        await loadCustomers();
        closeModal();
        showToast(result.message, 'success');
        renderAll();
      } catch (error) {
        showToast(error.message || 'Could not add the customer.', 'error');
      }
    }

    function openEditContactModal(id) {
      const c = db.contacts.find(x => x.contactId === id);
      if (!c) return;
      openModal(`Edit Contact #${id}`, `
        <form onsubmit="submitEditContact(event, ${id})" class="space-y-3">
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">First Name</label>
              <input id="ecFirstName" type="text" maxlength="80" value="${escapeHtml(c.firstName)}" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Last Name</label>
              <input id="ecLastName" type="text" maxlength="80" value="${escapeHtml(c.lastName)}" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Email</label>
            <input id="ecEmail" type="email" maxlength="254" value="${escapeHtml(c.email)}" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Phone Number</label>
              <div class="flex">
                <span class="px-3 py-2 rounded-l-xl bg-[#131926] border border-r-0 border-slate-700 text-sm text-slate-300">+63</span>
                <input id="ecPhone" type="tel" inputmode="numeric" pattern="9[0-9]{9}" minlength="10" maxlength="10" value="${escapeHtml(customerPhoneInputValue(c.phone))}" required placeholder="9175550100" class="w-full px-3 py-2 rounded-r-xl bg-[#131926] border border-slate-700 text-sm text-white" />
              </div>
              ${c.phone && !customerPhoneInputValue(c.phone) ? '<p class="text-[11px] text-amber-300 mt-1">Saved number needs updating. Enter 10 digits after +63.</p>' : ''}
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Birthday</label>
              <input id="ecBirthday" type="date" max="${new Date().toISOString().slice(0, 10)}" value="${escapeHtml(c.birthday || '')}" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Gender</label>
            <select id="ecGender" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white">
              <option value="">Not specified</option>
              ${['Female', 'Male', 'Non-binary', 'Other', 'Prefer not to say'].map(gender => `<option ${c.gender === gender ? 'selected' : ''}>${gender}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Address</label>
            <input id="ecAddress" type="text" maxlength="255" value="${escapeHtml(c.address || '')}" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl bg-[#131926] text-slate-300 text-xs font-semibold cursor-pointer">Cancel</button>
            <button type="submit" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer">Save Changes</button>
          </div>
        </form>
      `);
    }

    async function submitEditContact(e, id) {
      e.preventDefault();
      const customer = {
        contactId: id,
        firstName: document.getElementById('ecFirstName').value,
        lastName: document.getElementById('ecLastName').value,
        email: document.getElementById('ecEmail').value,
        phone: document.getElementById('ecPhone').value,
        address: document.getElementById('ecAddress').value,
        birthday: document.getElementById('ecBirthday').value,
        gender: document.getElementById('ecGender').value
      };
      const validationError = validateCustomerDetails(customer);
      if (validationError) {
        showToast(validationError, 'error');
        return;
      }
      try {
        const result = await requestAuthApi('customer_update', customer);
        await loadCustomers();
        closeModal();
        showToast(result.message, 'success');
        renderAll();
      } catch (error) {
        showToast(error.message || 'Could not update the customer.', 'error');
      }
    }

    function deleteContactAction(id) {
      requestDeleteConfirmation('CONTACT_DELETE', id);
    }
