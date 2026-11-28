<?php
$contactPageUserRole = isset($pageUserRole) ? (string) $pageUserRole : '';
?>
      <!-- TAB 2: CONTACTS -->
      <section id="tab-contacts" class="space-y-6">
        <?php if ($contactPageUserRole === 'SalesRep'): ?>
        <section class="bg-[#0d111a] rounded-2xl border border-slate-800/90 p-5 space-y-4" aria-labelledby="salesRepContributionTitle">
          <div>
            <h2 id="salesRepContributionTitle" class="text-base font-semibold text-white">My Sales Contribution</h2>
            <p class="text-xs text-slate-400 mt-1">Your assigned leads and recorded product sales.</p>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div class="rounded-xl bg-[#131926] border border-slate-800 p-4">
              <div class="flex items-center justify-between gap-3 text-sm">
                <span class="font-medium text-slate-300">Assigned Leads</span>
                <span id="salesRepLeadCount" class="font-bold text-white tabular-nums">0</span>
              </div>
              <div class="mt-3 h-2 rounded-full bg-slate-800 overflow-hidden" role="img" aria-label="Assigned leads compared with recorded sales">
                <div id="salesRepLeadBar" class="h-full rounded-full bg-indigo-400 transition-all duration-300" style="width: 0%"></div>
              </div>
            </div>
            <div class="rounded-xl bg-[#131926] border border-slate-800 p-4">
              <div class="flex items-center justify-between gap-3 text-sm">
                <span class="font-medium text-slate-300">Recorded Sales</span>
                <span id="salesRepSaleCount" class="font-bold text-white tabular-nums">0</span>
              </div>
              <div class="mt-3 h-2 rounded-full bg-slate-800 overflow-hidden" role="img" aria-label="Recorded sales compared with assigned leads">
                <div id="salesRepSaleBar" class="h-full rounded-full bg-emerald-400 transition-all duration-300" style="width: 0%"></div>
              </div>
              <p id="salesRepSalesDetail" class="text-xs text-slate-400 mt-2">0 products sold · ₱0.00 revenue</p>
            </div>
          </div>
        </section>
        <?php endif; ?>

        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 class="text-xl sm:text-2xl font-bold text-white tracking-tight">Contacts</h1>
            <p class="text-sm text-slate-400"><?= $contactPageUserRole === 'SalesRep' ? 'Manage contacts, review history, and find product suggestions.' : 'Manage contact details and physical addresses.' ?></p>
          </div>
          <button type="button" onclick="openCreateContactModal()" class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-500 transition cursor-pointer">
            <?= $contactPageUserRole === 'SalesRep' ? '+ Add Contact' : '+ New Contact' ?>
          </button>
        </div>

        <div class="bg-[#0d111a] rounded-2xl border border-slate-800/90 p-4 flex flex-col sm:flex-row gap-3">
          <input id="contactSearchInput" type="text" placeholder="Search by name, email, birthday, gender, or address..." class="flex-1 px-3.5 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          <button type="button" onclick="searchContactsAction()" class="px-4 py-2 rounded-xl bg-[#131926] border border-slate-700 text-xs font-semibold text-slate-200 hover:bg-[#192234] transition cursor-pointer">
            Find Contact
          </button>
        </div>

        <div class="bg-[#0d111a] rounded-2xl border border-slate-800/90 overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="border-b border-slate-800 bg-[#131926] text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <?php if ($contactPageUserRole !== 'SalesRep'): ?><th class="py-3 px-4">ID</th><?php endif; ?>
                  <th class="py-3 px-4">Name</th>
                  <th class="py-3 px-4">Email</th>
                  <th class="py-3 px-4">Phone</th>
                  <th class="py-3 px-4">Birthday</th>
                  <th class="py-3 px-4">Gender</th>
                  <th class="py-3 px-4">Address</th>
                  <?php if ($contactPageUserRole === 'SalesRep'): ?>
                    <th class="py-3 px-4">Customer History</th>
                  <?php endif; ?>
                  <th class="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody id="contactsTableBody" class="divide-y divide-slate-800/80 text-sm"></tbody>
            </table>
          </div>
        </div>
      </section>
