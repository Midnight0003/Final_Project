<?php
$dealsPageUserRole = isset($pageUserRole) ? (string) $pageUserRole : '';
?>
<?php if ($dealsPageUserRole === 'SalesRep'): ?>
      <section id="tab-products" class="space-y-6">
        <div>
          <h1 class="text-xl sm:text-2xl font-bold text-white tracking-tight">Products &amp; Offers</h1>
          <p class="text-sm text-slate-400">Browse current offers and available stock. Reservations and sales are recorded against a customer and deducted from inventory.</p>
        </div>
        <div class="bg-[#0d111a] rounded-2xl border border-slate-800/90 overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="border-b border-slate-800 bg-[#131926] text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th class="py-3 px-4">Item Name</th>
                  <th class="py-3 px-4">Quantity</th>
                  <th class="py-3 px-4">Price (PHP)</th>
                  <th class="py-3 px-4">Availability</th>
                  <th class="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody id="salesProductsTableBody" class="divide-y divide-slate-800/80 text-sm"></tbody>
            </table>
          </div>
        </div>
      </section>
<?php elseif ($dealsPageUserRole === 'Manager'): ?>
      <section id="tab-deals" class="space-y-6">
        <div>
          <h1 class="text-xl sm:text-2xl font-bold text-white tracking-tight">Deals &amp; Goals</h1>
          <p class="text-sm text-slate-400">Review open deals assigned to your team and the goals set by Admin.</p>
        </div>

        <div class="bg-[#0d111a] rounded-2xl border border-slate-800/90 overflow-hidden">
          <div class="px-5 py-3.5 border-b border-slate-800">
            <h2 class="text-sm font-semibold text-white">Deals to Close Out</h2>
            <p class="text-xs text-slate-400 mt-1">Deals remain here until marked Closed-Won or Closed-Lost.</p>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="border-b border-slate-800 bg-[#131926] text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th class="py-3 px-4">Deal</th>
                  <th class="py-3 px-4">Representative</th>
                  <th class="py-3 px-4">Amount (PHP)</th>
                  <th class="py-3 px-4">Stage</th>
                  <th class="py-3 px-4">Closing</th>
                </tr>
              </thead>
              <tbody id="managerCloseoutTableBody" class="divide-y divide-slate-800/80 text-sm"></tbody>
            </table>
          </div>
        </div>

        <div class="bg-[#0d111a] rounded-2xl border border-slate-800/90 p-5">
          <h2 class="text-sm font-semibold text-white mb-4">Goals Set by Admin</h2>
          <div id="managerGoalsList" class="space-y-3"></div>
        </div>
      </section>

      <section id="inventoryManagement" class="space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 class="text-xl font-bold text-white tracking-tight">Product Inventory</h2>
            <p class="text-sm text-slate-400">Manage items, prices, stock quantities, and product release status.</p>
          </div>
          <button type="button" onclick="openCreateProductModal()" class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-500 transition cursor-pointer">+ Add Item</button>
        </div>
        <div class="bg-[#0d111a] rounded-2xl border border-slate-800/90 overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="border-b border-slate-800 bg-[#131926] text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th class="py-3 px-4">Item Name</th><th class="py-3 px-4">Quantity</th><th class="py-3 px-4">Price (PHP)</th><th class="py-3 px-4">Availability</th><th class="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody id="managedProductsTableBody" class="divide-y divide-slate-800/80 text-sm"></tbody>
            </table>
          </div>
        </div>
        <div class="bg-[#0d111a] rounded-2xl border border-slate-800/90 overflow-hidden">
          <div class="px-5 py-3.5 border-b border-slate-800"><h3 class="text-sm font-semibold text-white">Recent Reservations &amp; Sales</h3></div>
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="border-b border-slate-800 bg-[#131926] text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th class="py-3 px-4">Date</th><th class="py-3 px-4">Customer</th><th class="py-3 px-4">Customer Email</th><th class="py-3 px-4">Item</th><th class="py-3 px-4">Action</th><th class="py-3 px-4">Quantity</th><th class="py-3 px-4">Unit Price (PHP)</th><th class="py-3 px-4">Sales Representative</th>
                </tr>
              </thead>
              <tbody id="productTransactionsTableBody" class="divide-y divide-slate-800/80 text-sm"></tbody>
            </table>
          </div>
        </div>
      </section>
<?php else: ?>
      <section id="tab-deals" class="space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 class="text-xl sm:text-2xl font-bold text-white tracking-tight">Deals &amp; Activity Logs</h1>
            <p class="text-sm text-slate-400">Update deal valuations and stages, and add or edit interaction logs.</p>
          </div>
          <button type="button" onclick="openCreateDealModal()" class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-500 transition cursor-pointer">+ New Deal</button>
        </div>

        <div class="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div class="xl:col-span-7 bg-[#0d111a] rounded-2xl border border-slate-800/90 overflow-hidden">
            <div class="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
              <h2 class="text-sm font-semibold text-white">Deals</h2><span class="text-xs text-slate-400">Click a deal row to inspect logs</span>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="border-b border-slate-800 bg-[#131926] text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <th class="py-3 px-4">Deal</th><th class="py-3 px-4">Amount (PHP)</th><th class="py-3 px-4">Stage</th><th class="py-3 px-4">Closing</th><th class="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody id="dealsTableBody" class="divide-y divide-slate-800/80 text-sm"></tbody>
              </table>
            </div>
          </div>
          <div class="xl:col-span-5 bg-[#0d111a] rounded-2xl border border-slate-800/90 p-5 space-y-4">
            <div class="flex items-start justify-between gap-2 border-b border-slate-800 pb-3">
              <div><span class="text-[11px] text-indigo-400 font-semibold uppercase tracking-wider">Activity Logs</span><h2 id="selectedDealTitle" class="text-base font-bold text-white">Select a Deal</h2><p id="selectedDealSubtitle" class="text-xs text-slate-400 mt-0.5">Choose a deal to add or edit logs</p></div>
              <button type="button" id="openLogActivityBtn" onclick="openActivityModal()" disabled class="px-3 py-1.5 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-500 disabled:opacity-40 transition shrink-0 cursor-pointer">+ Add Log</button>
            </div>
            <div id="dealActivitiesList" class="space-y-3 max-h-[460px] overflow-y-auto pr-1"></div>
          </div>
        </div>
      </section>

      <section id="inventoryManagement" class="space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div><h2 class="text-xl font-bold text-white tracking-tight">Product Inventory</h2><p class="text-sm text-slate-400">Manage items, prices, stock quantities, and product release status.</p></div>
          <button type="button" onclick="openCreateProductModal()" class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-500 transition cursor-pointer">+ Add Item</button>
        </div>
        <div class="bg-[#0d111a] rounded-2xl border border-slate-800/90 overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead><tr class="border-b border-slate-800 bg-[#131926] text-[11px] font-semibold uppercase tracking-wider text-slate-400"><th class="py-3 px-4">Item Name</th><th class="py-3 px-4">Quantity</th><th class="py-3 px-4">Price (PHP)</th><th class="py-3 px-4">Availability</th><th class="py-3 px-4 text-right">Actions</th></tr></thead>
              <tbody id="managedProductsTableBody" class="divide-y divide-slate-800/80 text-sm"></tbody>
            </table>
          </div>
        </div>
        <div class="bg-[#0d111a] rounded-2xl border border-slate-800/90 overflow-hidden">
          <div class="px-5 py-3.5 border-b border-slate-800"><h3 class="text-sm font-semibold text-white">Recent Reservations &amp; Sales</h3></div>
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead><tr class="border-b border-slate-800 bg-[#131926] text-[11px] font-semibold uppercase tracking-wider text-slate-400"><th class="py-3 px-4">Date</th><th class="py-3 px-4">Customer</th><th class="py-3 px-4">Customer Email</th><th class="py-3 px-4">Item</th><th class="py-3 px-4">Action</th><th class="py-3 px-4">Quantity</th><th class="py-3 px-4">Unit Price (PHP)</th><th class="py-3 px-4">Sales Representative</th></tr></thead>
              <tbody id="productTransactionsTableBody" class="divide-y divide-slate-800/80 text-sm"></tbody>
            </table>
          </div>
        </div>
      </section>

      <section class="space-y-4">
        <div class="bg-[#0d111a] rounded-2xl border border-slate-800/90 p-5">
          <h2 class="text-sm font-semibold text-white">Set Goals for Managers</h2>
          <p class="text-xs text-slate-400 mt-1 mb-4">Goals created here are visible to all Managers.</p>
          <form onsubmit="submitManagerGoal(event)" class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label for="goalTitle" class="block text-xs font-semibold text-slate-300 mb-1">Goal title</label>
              <input id="goalTitle" type="text" required maxlength="160" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
            </div>
            <div>
              <label for="goalMetric" class="block text-xs font-semibold text-slate-300 mb-1">Target metric</label>
              <input id="goalMetric" type="text" required maxlength="100" placeholder="e.g. Monthly sales" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
            </div>
            <div class="md:col-span-2">
              <label for="goalDescription" class="block text-xs font-semibold text-slate-300 mb-1">Description</label>
              <textarea id="goalDescription" required maxlength="5000" rows="3" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white"></textarea>
            </div>
            <div>
              <label for="goalValue" class="block text-xs font-semibold text-slate-300 mb-1">Target value</label>
              <input id="goalValue" type="number" min="0" step="0.01" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
            </div>
            <div>
              <label for="goalDueDate" class="block text-xs font-semibold text-slate-300 mb-1">Due date</label>
              <input id="goalDueDate" type="date" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
            </div>
            <div class="md:col-span-2 flex justify-end pt-1">
              <button type="submit" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer">Create Goal</button>
            </div>
          </form>
        </div>
        <div class="bg-[#0d111a] rounded-2xl border border-slate-800/90 overflow-hidden">
          <div class="px-5 py-3.5 border-b border-slate-800"><h2 class="text-sm font-semibold text-white">Goals Assigned to Managers</h2></div>
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead><tr class="border-b border-slate-800 bg-[#131926] text-[11px] font-semibold uppercase tracking-wider text-slate-400"><th class="py-3 px-4">Created By</th><th class="py-3 px-4">Goal</th><th class="py-3 px-4">Target</th><th class="py-3 px-4">Due</th></tr></thead>
              <tbody id="adminManagerGoalsTableBody" class="divide-y divide-slate-800/80 text-sm"></tbody>
            </table>
          </div>
        </div>
      </section>
<?php endif; ?>
