// Shared API, navigation, and application startup.
const STORAGE_KEY = 'midnight_enterprises_crm_state_v1';
    const AUTH_TOKEN_KEY = 'midnight_enterprises_crm_access_token';
    const AUTH_API_URL = 'api/auth.php';
    let csrfToken = '';
    let accessToken = '';
    let managerSalesReps = [];
    let directoryUsers = [];
    let adminTeamGroups = [];
    let teamDirectoryLoaded = false;
    let inventoryProducts = [];
    let productTransactions = [];
    let salesRepSalesSummary = { salesCount: 0, unitsSold: 0, salesRevenue: 0 };
    let managerProductSales = [];
    let managerGoals = [];
// Saving JWT Tokens in Logins
    function storeAccessToken(token) {
      if (typeof token !== 'string' || token === '') {
        throw new Error('The server did not return an authentication token.');
      }
      try {
        sessionStorage.setItem(AUTH_TOKEN_KEY, token);
      } catch {
        throw new Error('Browser session storage is required to keep you signed in.');
      }
      accessToken = token;
    }
// Clearing the JWT Token on Logout
    function clearAccessToken() {
      accessToken = '';
      try {
        sessionStorage.removeItem(AUTH_TOKEN_KEY);
      } catch {
        showToast('Could not clear the saved authentication token.', 'error');
      }
    }
// Making Authenticated API Requests
    async function requestAuthApi(action, payload = {}, method = 'POST', retryCsrf = true) {
      const options = {
        method,
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' }
      };
      if (accessToken) options.headers.Authorization = `Bearer ${accessToken}`;
      if (method === 'POST') {
        options.body = JSON.stringify({ action, ...payload });
        if (csrfToken) options.headers['X-CSRF-Token'] = csrfToken;
      }
      const response = await fetch(method === 'GET' ? `${AUTH_API_URL}?action=${encodeURIComponent(action)}` : AUTH_API_URL, options);
      const result = await response.json();
      if (!response.ok || !result.ok) {
        if (response.status === 401 && action !== 'login') {
          clearAccessToken();
          throw new Error('Sign in required.');
        }
        if (
          retryCsrf &&
          method === 'POST' &&
          response.status === 403 &&
          result.message === 'Your session token expired. Refresh the page and try again.'
        ) {
          try {
            const session = await requestAuthApi('me', {}, 'GET', false);
            csrfToken = session.data.csrfToken;
            return await requestAuthApi(action, payload, method, false);
          } catch {
            throw new Error(result.message);
          }
        }
        throw new Error(result.message || 'The server request failed.');
      }
      return result;
    }
// Applying Authenticated User Data
    function applyAuthenticatedUser(user) {
      const appUser = {
        ...user,
        userId: Number(user.userId),
        positionId: Number(user.positionId)
      };
      const existingIndex = db.users.findIndex(entry => entry.userId === appUser.userId);
      if (existingIndex >= 0) db.users[existingIndex] = { ...db.users[existingIndex], ...appUser };
      else db.users.push(appUser);
      appState.authenticated = true;
      appState.currentUserId = appUser.userId;
      appState.activeTab = 'dashboard';
    }
// Loading Manager Sales Team Data
    async function loadManagerSalesTeam() {
      const result = await requestAuthApi('manager_team', {}, 'GET');
      managerSalesReps = result.data.team;
      db.users = db.users.filter(user => !managerSalesReps.some(rep => rep.userId === user.userId));
      db.users.push(...managerSalesReps);
      persistDb();
      managerProductSales = result.data.productSales.map(sales => ({
        ...sales,
        salesRepId: Number(sales.salesRepId),
        unitsSold: Number(sales.unitsSold),
        salesRevenue: Number(sales.salesRevenue)
      }));
    }
// Loading Team Directory Data
    async function loadTeamDirectory() {
      const result = await requestAuthApi('team_directory', {}, 'GET');
      directoryUsers = result.data.users;
      db.users = result.data.users;
      db.positions = result.data.positions;
      teamDirectoryLoaded = true;
      persistDb();
    }
    async function loadAdminTeamOverview() {
      const result = await requestAuthApi('admin_team_overview', {}, 'GET');
      adminTeamGroups = result.data.teams;
    }
// Loading Inventory Data
    async function loadInventory() {
      const result = await requestAuthApi('product_list', {}, 'GET');
      inventoryProducts = result.data.products.map(product => ({
        ...product,
        productId: Number(product.productId),
        quantity: Number(product.quantity),
        price: Number(product.price)
      }));
      if (getCurrentUser()?.role === 'SalesRep') {
        const salesResult = await requestAuthApi('sales_rep_product_sales', {}, 'GET');
        salesRepSalesSummary = {
          salesCount: Number(salesResult.data.salesCount),
          unitsSold: Number(salesResult.data.unitsSold),
          salesRevenue: Number(salesResult.data.salesRevenue)
        };
      }
      if (getCurrentUser()?.role !== 'SalesRep') {
        const transactionResult = await requestAuthApi('product_transactions', {}, 'GET');
        productTransactions = transactionResult.data.transactions;
      } else {
        productTransactions = [];
      }
    }
// Loading Customer Data and Migrating Legacy Contacts
    async function loadCustomers() {
      const result = await requestAuthApi('customer_list', {}, 'GET');
      const customers = result.data.customers;
      if (!db.customerStorageMigrated) {
        const customerIdMap = new Map();
        for (const legacyCustomer of db.contacts) {
          const legacyEmail = String(legacyCustomer.email || '').trim().toLowerCase();
          let customer = customers.find(entry => entry.email.toLowerCase() === legacyEmail);
          if (!customer) {
            const created = await requestAuthApi('customer_create', {
              firstName: legacyCustomer.firstName,
              lastName: legacyCustomer.lastName,
              email: legacyCustomer.email,
              phone: legacyCustomer.phone,
              birthday: legacyCustomer.birthday || '',
              gender: legacyCustomer.gender || '',
              address: legacyCustomer.address
            });
            customer = created.data.customer;
            customers.push(customer);
          }
          customerIdMap.set(Number(legacyCustomer.contactId), Number(customer.contactId));
        }
        db.leads = db.leads.map(lead => ({
          ...lead,
          contactId: customerIdMap.get(Number(lead.contactId)) || Number(lead.contactId)
        }));
        db.customerTouches = (db.customerTouches || []).map(touch => ({
          ...touch,
          contactId: customerIdMap.get(Number(touch.contactId)) || Number(touch.contactId)
        }));
        db.customerStorageMigrated = true;
      }
      db.contacts = customers;
      db.nextIds.contact = customers.reduce(
        (nextId, customer) => Math.max(nextId, Number(customer.contactId) + 1),
        Number(db.nextIds.contact) || 1
      );
      persistDb();
    }
    function createCrmClientId() {
      const bytes = crypto.getRandomValues(new Uint8Array(16));
      bytes[6] = (bytes[6] & 15) | 64;
      bytes[8] = (bytes[8] & 63) | 128;
      const hex = Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('');
      return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    }
    async function loadCrmWorkspace() {
      const currentUser = getCurrentUser();
      if (!currentUser) return;
      if (!db.crmClientId) db.crmClientId = createCrmClientId();
      if (!db.crmLegacyImportComplete && !db.crmLegacySnapshot) {
        db.crmLegacySnapshot = {
          leads: db.leads,
          deals: db.deals,
          activities: db.activities
        };
        persistDb();
      }
      const migratedUserIds = new Set(db.crmImportedForUserIds || []);
      if (!db.crmLegacyImportComplete && !migratedUserIds.has(currentUser.userId)) {
        try {
          const importResult = await requestAuthApi('crm_legacy_import', {
            clientId: db.crmClientId,
            leads: db.crmLegacySnapshot.leads,
            deals: db.crmLegacySnapshot.deals,
            activities: db.crmLegacySnapshot.activities
          });
          if (currentUser.role !== 'Admin' || Number(importResult.data.skippedInvalid) === 0) {
            db.crmImportedForUserIds = [...migratedUserIds, currentUser.userId];
          }
          if (currentUser.role === 'Admin'
            && Number(importResult.data.notInTeam) === 0
            && Number(importResult.data.skippedInvalid) === 0) {
            db.crmLegacySnapshot = null;
            db.crmLegacyImportComplete = true;
          } else if (Number(importResult.data.notInTeam) > 0 || Number(importResult.data.skippedInvalid) > 0) {
            showToast('Some saved CRM records need review or Admin access before they can be synchronized.', 'info');
          }
          persistDb();
        } catch (error) {
          showToast(`Saved CRM data could not be fully synchronized: ${error.message}`, 'error');
        }
      }
      const result = await requestAuthApi('crm_workspace', {}, 'GET');
      db.leads = result.data.leads.map(lead => ({
        ...lead,
        leadId: Number(lead.leadId),
        contactId: lead.contactId === null ? null : Number(lead.contactId),
        assignedUserId: Number(lead.assignedUserId)
      }));
      db.deals = result.data.deals.map(deal => ({
        ...deal,
        dealId: Number(deal.dealId),
        leadId: Number(deal.leadId),
        assignedUserId: Number(deal.assignedUserId),
        amount: Number(deal.amount)
      }));
      db.activities = result.data.activities.map(activity => ({
        ...activity,
        activityId: Number(activity.activityId),
        dealId: Number(activity.dealId),
        userId: activity.userId === null ? null : Number(activity.userId),
        isDone: Boolean(activity.isDone)
      }));
      db.nextIds.lead = db.leads.reduce((next, lead) => Math.max(next, lead.leadId + 1), 1);
      db.nextIds.deal = db.deals.reduce((next, deal) => Math.max(next, deal.dealId + 1), 1);
      db.nextIds.activity = db.activities.reduce((next, activity) => Math.max(next, activity.activityId + 1), 1);
      persistDb();
    }
    async function mutateCrm(operation, payload = {}) {
      const result = await requestAuthApi('crm_mutation', { operation, ...payload });
      try {
        await loadCrmWorkspace();
        if (getCurrentUser()?.role === 'Admin') await loadAdminTeamOverview();
      } catch (error) {
        showToast(`Saved successfully, but the latest CRM data could not be loaded: ${error.message}`, 'error');
      }
      return result;
    }
//Loading Manager Goals Data
    async function loadManagerGoals() {
      const result = await requestAuthApi('manager_goals', {}, 'GET');
      managerGoals = result.data.goals;
    }

    function getCurrentUser() {
      if (!appState.authenticated || !appState.currentUserId) return null;
      return db.users.find(u => u.userId === appState.currentUserId) || null;
    }
// Getting Position Title and Role Badge Title
    function getPositionTitle(positionId, fallbackRole = 'Staff') {
      const pos = db.positions.find(p => p.positionId === Number(positionId));
      return pos ? pos.title : fallbackRole;
    }
// Getting Role Badge Title
    function getRoleBadgeTitle(role) {
      const titles = {
        Admin: 'System Administrator',
        SalesRep: 'Sales Representative',
        Manager: 'Manager'
      };
      return titles[role] || role;
    }
// Displaying Toast Notifications
    function showToast(msg, type = 'success') {
      const container = document.getElementById('toastContainer');
      if (!container) return;
      const el = document.createElement('div');

      const palette = {
        success: 'bg-[#0d111a] border-emerald-500/40 text-slate-100',
        error: 'bg-[#0d111a] border-rose-500/40 text-slate-100',
        info: 'bg-[#0d111a] border-indigo-500/40 text-slate-100'
      }[type] || 'bg-[#0d111a] border-slate-700 text-slate-100';

      el.className = `px-4 py-3 rounded-2xl border shadow-2xl flex items-center justify-between gap-3 pointer-events-auto transition-all duration-200 ${palette}`;
      el.innerHTML = `
        <span class="text-sm font-medium text-slate-100">${escapeHtml(msg)}</span>
        <button type="button" onclick="this.parentElement.remove()" class="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-[#131926] transition cursor-pointer" aria-label="Dismiss notification">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
        </button>
      `;
      container.appendChild(el);
      setTimeout(() => {
        if (el.parentElement) el.remove();
      }, 3400);
    }
// Escaping HTML to Prevent XSS
    function escapeHtml(str) {
      return String(str ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
    }
//Disnplaying Currency in PHP Format
    function formatCurrency(val) {
  return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(Number(val || 0));
}
// Setting Sidebar State
    function setSidebarState(open) {
      appState.sidebarOpen = Boolean(open);
      const sidebar = document.getElementById('sidebar');
      const backdrop = document.getElementById('sidebarBackdrop');
      const burgerBtn = document.getElementById('burgerBtn');

      if (sidebar) {
        sidebar.classList.toggle('is-open', appState.sidebarOpen);
        sidebar.classList.toggle('open', appState.sidebarOpen);
      }
      if (backdrop) {
        const showBackdrop = appState.authenticated && appState.sidebarOpen && window.innerWidth < 1024;
        backdrop.classList.toggle('hidden', !showBackdrop);
      }
      if (burgerBtn) {
        burgerBtn.setAttribute('aria-expanded', String(appState.sidebarOpen));
      }
    }
// Handling Burger Menu Click
    function handleBurgerClick() {
      // If not signed in yet, focus the sign-in portal cleanly
      if (!appState.authenticated) {
        const emailInput = document.getElementById('portalEmail');
        if (emailInput) emailInput.focus();
        showToast('Please sign in to access the Dashboard.', 'info');
        return;
      }

      setSidebarState(!appState.sidebarOpen);
    }
// Handling Access Portal Login
    async function handlePortalLogin(e) {
      e.preventDefault();
      const email = document.getElementById('portalEmail').value;
      const password = document.getElementById('portalPassword').value;
      try {
        const result = await requestAuthApi('login', { email, password });
        storeAccessToken(result.data.token);
        csrfToken = result.data.csrfToken;
        applyAuthenticatedUser(result.data.user);
        managerSalesReps = [];
        appState.managerSelectedRepId = null;
        if (result.data.user.role === 'Manager') {
          try {
            await loadManagerSalesTeam();
          } catch (error) {
            showToast(error.message || 'Could not load your Sales Representative team.', 'error');
          }
        }
        document.getElementById('portalPassword').value = '';
        persistDb();
        window.location.href = result.data.user.role === 'SalesRep' ? 'contacts.php' : 'dashboard.php';
      } catch (error) {
        showToast(error.message || 'Could not sign in. Check that the PHP backend is running.', 'error');
      }
    }
// Handling Sign Out to Access Portal
    async function signOutToPortal() {
      try {
        await requestAuthApi('logout', {});
      } catch (error) {
        if (error.message === 'Sign in required.') {
          clearAccessToken();
          csrfToken = '';
          window.location.href = 'access-portal.php';
          return;
        }
        showToast(error.message || 'Could not sign out from the server.', 'error');
        return;
      }
      appState.authenticated = false;
      appState.currentUserId = null;
      clearAccessToken();
      csrfToken = '';
      closeModal();
      window.location.href = 'access-portal.php';
    }
// Synchronizing Shell Visibility Based on Authentication and Role
    function syncShellVisibility() {
      const currentPage = document.body.dataset.page;
      if (!appState.authenticated) {
        if (currentPage !== 'login') window.location.replace('access-portal.php');
        return;
      }
      if (currentPage === 'login') {
        window.location.replace('dashboard.php');
        return;
      }
// Updating UI Elements Based on User Role
      const topSignOutBtn = document.getElementById('topSignOutBtn');
      const sessionDot = document.getElementById('sessionDot');
      const sessionUserLabel = document.getElementById('sessionUserLabel');
      const adminTeamNav = document.getElementById('adminTeamNav');
      const adminContactsNav = document.getElementById('adminContactsNav');
      const leadsNavLabel = document.getElementById('leadsNavLabel');
      const accountAdminSectionTitle = document.getElementById('accountAdminSectionTitle');
      const user = getCurrentUser();
      const isManager = user?.role === 'Manager';
      const isSalesRep = user?.role === 'SalesRep';
      const positionTitle = getRoleBadgeTitle(user.role);
      topSignOutBtn?.classList.remove('hidden');
      adminTeamNav?.classList.toggle('hidden', user?.role !== 'Admin');
      adminContactsNav?.classList.toggle('hidden', user?.role === 'Admin');
      document.getElementById('dashboard')?.classList.toggle('hidden', isSalesRep);
      document.querySelector('[data-tab="leads"]')?.classList.toggle('hidden', isSalesRep);
      if (leadsNavLabel) leadsNavLabel.textContent = isManager ? 'My Team' : 'Leads';
      if (accountAdminSectionTitle) accountAdminSectionTitle.textContent = isManager || isSalesRep ? 'Account' : 'Account & Admin';
      document.getElementById('leadsWorkspaceHeading')?.replaceChildren(
        document.createTextNode(isManager ? 'Team Sales Information' : 'Sales Leads')
      );
      const leadsDescription = document.getElementById('leadsWorkspaceDescription');
      if (leadsDescription) leadsDescription.textContent = isManager
        ? 'Review and update sales leads assigned to your representatives.'
        : 'Track lead qualification stages and convert leads into deals.';
      const leadsTitle = document.getElementById('leadsWorkspaceTitle');
      if (leadsTitle) leadsTitle.textContent = isManager ? 'Team Sales Leads' : 'Sales Leads';
      document.getElementById('leadsNewLeadBtn')?.classList.toggle('hidden', isManager);
      document.getElementById('managerTeamLeadFilter')?.classList.toggle('hidden', !isManager);
      document.getElementById('allTeamLeadsBtn')?.classList.toggle('hidden', !isManager);
      document.getElementById('managerTeamPanel')?.classList.toggle('hidden', !isManager);

      const fullName = `${user.firstName} ${user.lastName}`;
      const initials = `${user.firstName?.[0] || ''}${user.lastName?.[0] || ''}`.toUpperCase() || 'ME';
      if (sessionDot) sessionDot.className = 'w-2 h-2 rounded-full bg-emerald-400';
      if (sessionUserLabel) sessionUserLabel.textContent = fullName;
      const setText = (id, value) => {
        const element = document.getElementById(id);
        if (element) element.textContent = value;
      };
      setText('sessionAvatarInitials', initials);
      setText('bannerUserName', `${fullName} (${user.email})`);
      setText('bannerPositionTag', positionTitle);

      document.querySelectorAll('.nav-item').forEach(button => {
        button.classList.toggle('bg-indigo-600/20', button.dataset.tab === currentPage);
        button.classList.toggle('text-indigo-200', button.dataset.tab === currentPage);
        button.classList.toggle('border-indigo-500/40', button.dataset.tab === currentPage);
        button.classList.toggle('font-semibold', button.dataset.tab === currentPage);
      });
      setSidebarState(appState.sidebarOpen);
    }
// Switching Between Tabs and Handling Role-Based Access
    function switchTab(tabName) {
      if (!appState.authenticated) return;
      const validTabs = ['dashboard', 'contacts', 'leads', 'deals', 'profile', 'team'];
      const activeUser = getCurrentUser();
      let targetTab = validTabs.includes(tabName) ? tabName : 'dashboard';
      if (activeUser?.role === 'SalesRep' && ['dashboard', 'leads', 'team'].includes(targetTab)) {
        targetTab = 'deals';
      }
      if (targetTab === 'contacts' && activeUser?.role === 'Admin') {
        showToast('Contacts are not available in the Admin workspace.', 'info');
        return;
      }
      if (targetTab === 'team' && activeUser?.role !== 'Admin') {
        showToast('Team and position administration is restricted to Admin accounts.', 'error');
        return;
      }
      appState.activeTab = targetTab;
      const pages = {
        dashboard: 'dashboard.php',
        contacts: 'contacts.php',
        leads: 'leads.php',
        deals: 'deals.php',
        profile: 'profile.php',
        team: 'team.php'
      };
      const targetUrl = pages[targetTab];
      setSidebarState(false);
      if (targetUrl && document.body.dataset.page !== targetTab) {
        window.location.href = targetUrl;
        return;
      }
      renderAll();
    }
// Rendering All Components Based on Current State and Role

    function renderAll() {
      if (!appState.authenticated) return;
      syncShellVisibility();

      const setText = (id, value) => {
        const element = document.getElementById(id);
        if (element) element.textContent = value;
      };
      setText('countContacts', db.contacts.length);
      setText('countLeads', getCurrentUser()?.role === 'Manager' ? managerSalesReps.length : db.leads.length);
      setText('countDeals', getCurrentUser()?.role === 'SalesRep' ? inventoryProducts.length : db.deals.length);
      setText('countUsers', directoryUsers.length);

      switch (document.body.dataset.page) {
        case 'dashboard':
          renderDashboard();
          break;
        case 'contacts':
          renderContacts();
          break;
        case 'leads':
          renderLeads();
          renderManagerTeam();
          break;
        case 'deals':
          if (getCurrentUser()?.role === 'SalesRep') {
            renderSalesProducts();
          } else if (getCurrentUser()?.role === 'Manager') {
            renderManagerDealsAndGoals();
            renderProductManagement();
          } else {
            renderDealsAndActivities();
            renderProductManagement();
            renderAdminManagerGoals();
          }
          break;
        case 'profile':
          renderMyProfile();
          break;
        case 'team':
          if (getCurrentUser()?.role === 'Admin' && teamDirectoryLoaded) renderTeamAndPositions();
          break;
      }
    }
// Binding Event Listeners for UI Interactions
    function bindEvents() {
      const burgerBtn = document.getElementById('burgerBtn');
      if (burgerBtn) {
        burgerBtn.addEventListener('click', (event) => {
          event.preventDefault();
          event.stopPropagation();
          handleBurgerClick();
        });
      }
// Handling Access Portal Login Form Submission
      const brandBtn = document.getElementById('brandDashboardBtn');
      if (brandBtn) {
        brandBtn.addEventListener('click', () => {
          if (appState.authenticated) {
            switchTab(getCurrentUser()?.role === 'SalesRep' ? 'contacts' : 'dashboard');
            setSidebarState(true);
          } else {
            document.getElementById('portalEmail')?.focus();
          }
        });
      }

      document.querySelectorAll('.nav-item').forEach(btn => {
        btn.addEventListener('click', () => {
          setSidebarState(false);
          switchTab(btn.dataset.tab);
        });
      });

      document.querySelectorAll('.lead-filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          appState.leadStatusFilter = btn.dataset.status;
          renderLeads();
        });
      });

      document.getElementById('contactSearchInput')?.addEventListener('input', renderContacts);
      document.getElementById('userSearchInput')?.addEventListener('input', renderTeamAndPositions);

      document.getElementById('sidebarBackdrop')?.addEventListener('click', () => {
        setSidebarState(false);
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          closeModal();
          if (window.innerWidth < 1024 && appState.sidebarOpen) {
            setSidebarState(false);
          }
        }
      });

      window.addEventListener('resize', () => {
        setSidebarState(appState.sidebarOpen);
      });
    }

    window.addEventListener('DOMContentLoaded', async () => {
      loadAndValidateDb();
      appState.activeTab = document.body.dataset.page || 'login';
      try {
        accessToken = sessionStorage.getItem(AUTH_TOKEN_KEY) || '';
      } catch {
        showToast('Browser session storage is unavailable. Sign-in may not persist.', 'error');
      }
      try {
        const result = await requestAuthApi('me', {}, 'GET');
        csrfToken = result.data.csrfToken;
        applyAuthenticatedUser(result.data.user);
        if (result.data.user.role === 'Manager') {
          await loadManagerSalesTeam();
        }
        if (result.data.user.role === 'Admin') {
          await loadTeamDirectory();
        }
        await loadInventory();
        if (['Admin', 'Manager'].includes(result.data.user.role)) {
          await loadManagerGoals();
        }
        await loadCustomers();
        await loadCrmWorkspace();
        if (result.data.user.role === 'Admin') await loadAdminTeamOverview();
      } catch (error) {
        if (error.message !== 'Sign in required.') {
          showToast(error.message || 'Could not connect to the PHP backend.', 'error');
        }
      }
      bindEvents();
      syncShellVisibility();
      if (appState.authenticated && document.body.dataset.page !== 'login') renderAll();
    });
