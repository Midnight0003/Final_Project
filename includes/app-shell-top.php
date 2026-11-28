  <div id="workspaceShell" class="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 flex gap-6 relative">
    <!-- Mobile Backdrop -->
    <div id="sidebarBackdrop" class="fixed inset-0 z-40 bg-black/65 backdrop-blur-xs hidden lg:hidden"></div>

    <!-- Sidebar Navigation (Toggled via Burger Icon #burgerBtn) -->
    <aside id="sidebar" class="sidebar shrink-0 p-3.5 select-none">
      <div class="h-full flex flex-col justify-between space-y-6 overflow-y-auto">
        <div class="space-y-6">
          <div>
            <p class="sidebar-section-title px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">Workspace</p>
            <nav class="space-y-1" id="navMenu" aria-label="Primary CRM Navigation">
              <button type="button" data-tab="dashboard" id="dashboard" class="nav-item <?= ($pageUserRole ?? '') === 'SalesRep' ? 'hidden' : '' ?> w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium text-left transition cursor-pointer">
                <span class="flex items-center gap-2.5 min-w-0">
                  <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>
                  <span class="sidebar-label truncate">Dashboard</span>
                </span>
              </button>

              <button type="button" data-tab="contacts" id="adminContactsNav" class="nav-item <?= ($pageUserRole ?? '') === 'Admin' ? 'hidden' : '' ?> w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium text-left transition cursor-pointer">
                <span class="flex items-center gap-2.5 min-w-0">
                  <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                  <span class="sidebar-label truncate"><?= ($pageUserRole ?? '') === 'SalesRep' ? 'Dashboard' : 'Contacts' ?></span>
                </span>
                <span id="countContacts" class="sidebar-badge font-mono text-xs px-2 py-0.5 rounded-full bg-[#131926] text-slate-300 border border-slate-700/70 tabular-nums <?= ($pageUserRole ?? '') === 'SalesRep' ? 'hidden' : '' ?>">0</span>
              </button>

              <button type="button" data-tab="leads" class="nav-item w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium text-left transition cursor-pointer">
                <span class="flex items-center gap-2.5 min-w-0">
                  <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>
                  <span id="leadsNavLabel" class="sidebar-label truncate">Leads</span>
                </span>
                <span id="countLeads" class="sidebar-badge font-mono text-xs px-2 py-0.5 rounded-full bg-[#131926] text-slate-300 border border-slate-700/70 tabular-nums">0</span>
              </button>

              <button type="button" data-tab="deals" class="nav-item w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium text-left transition cursor-pointer">
                <span class="flex items-center gap-2.5 min-w-0">
                  <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  <span class="sidebar-label truncate"><?= ($pageUserRole ?? '') === 'SalesRep' ? 'Products &amp; Offers' : (($pageUserRole ?? '') === 'Manager' ? 'Deals &amp; Goals' : 'Deals &amp; Logs') ?></span>
                </span>
                <span id="countDeals" class="sidebar-badge font-mono text-xs px-2 py-0.5 rounded-full bg-[#131926] text-slate-300 border border-slate-700/70 tabular-nums">0</span>
              </button>
            </nav>
          </div>

          <div>
            <p id="accountAdminSectionTitle" class="sidebar-section-title px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">Account &amp; Admin</p>
            <nav class="space-y-1">
              <button type="button" data-tab="profile" class="nav-item w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium text-left transition cursor-pointer">
                <span class="flex items-center gap-2.5 min-w-0">
                  <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                  <span class="sidebar-label truncate">My Profile</span>
                </span>
              </button>

              <button type="button" data-tab="team" id="adminTeamNav" class="nav-item hidden w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium text-left transition cursor-pointer">
                <span class="flex items-center gap-2.5 min-w-0">
                  <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
                  <span class="sidebar-label truncate">Team</span>
                </span>
                <span id="countUsers" class="sidebar-badge font-mono text-xs px-2 py-0.5 rounded-full bg-[#131926] text-slate-300 border border-slate-700/70 tabular-nums">0</span>
              </button>
            </nav>
          </div>
        </div>

      </div>
    </aside>

    <!-- Main Content Views -->
    <main class="flex-1 min-w-0 space-y-6">
      <!-- Active Session Strip -->
      <div class="bg-[#0d111a] rounded-2xl border border-slate-800/90 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-10 h-10 rounded-xl bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 flex items-center justify-center shrink-0 font-bold text-sm" id="sessionAvatarInitials">ME</div>
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <span id="bannerUserName" class="text-sm font-semibold text-white truncate">Authenticated User</span>
              <span id="bannerPositionTag" class="text-xs font-medium px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">Position</span>
            </div>
          </div>
        </div>
        <div class="flex items-center gap-2 self-end sm:self-center shrink-0">
          <a href="profile.php" id="topProfileLink" class="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-[#131926] text-slate-200 border border-slate-700 hover:bg-[#192234] transition">
            My Profile
          </a>
          <button type="button" onclick="signOutToPortal()" class="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-500 transition cursor-pointer">
            Sign Out
          </button>
        </div>
      </div>
