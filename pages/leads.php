<?php $leadsPageUserRole = isset($pageUserRole) ? (string) $pageUserRole : ''; ?>
      <!-- TAB 3: LEADS -->
      <section id="tab-leads" class="space-y-6">
        <?php if ($leadsPageUserRole === 'Manager'): ?>
        <div id="managerTeamPanel" class="hidden space-y-6">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 class="text-xl sm:text-2xl font-bold text-white tracking-tight">My Team</h1>
              <p class="text-sm text-slate-400">Review your Sales Representatives, team leads, and recorded product sales.</p>
            </div>
            <button type="button" onclick="openCreateLeadModal()" class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-500 transition cursor-pointer">
              + New Team Lead
            </button>
          </div>

          <div class="bg-[#0d111a] rounded-2xl border border-slate-800/90 overflow-hidden">
            <div class="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h2 class="text-sm font-semibold text-white">Sales Representatives</h2>
                <p class="text-xs text-slate-400 mt-1">Team pipeline and sales recorded from product offers</p>
              </div>
              <span id="managerTeamCount" class="text-xs text-slate-400"></span>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="border-b border-slate-800 bg-[#131926] text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <th class="py-3 px-4">Representative</th>
                    <th class="py-3 px-4">Contact &amp; Profile</th>
                    <th class="py-3 px-4">Leads</th>
                    <th class="py-3 px-4">Open Deals</th>
                    <th class="py-3 px-4">Pipeline</th>
                    <th class="py-3 px-4">Items Sold</th>
                    <th class="py-3 px-4">Product Sales Revenue</th>
                    <th class="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody id="managerTeamTableBody" class="divide-y divide-slate-800/80 text-sm"></tbody>
              </table>
            </div>
          </div>
        </div>
        <?php endif; ?>

        <div id="leadsWorkspaceView" class="space-y-6">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 id="leadsWorkspaceHeading" class="text-xl sm:text-2xl font-bold text-white tracking-tight">Sales Leads</h1>
              <p id="leadsWorkspaceDescription" class="text-sm text-slate-400">Track lead qualification stages and convert leads into deals.</p>
            </div>
            <button type="button" id="leadsNewLeadBtn" onclick="openCreateLeadModal()" class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 text-white hover:bg-indigo-500 transition cursor-pointer">
              + New Lead
            </button>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 id="leadsWorkspaceTitle" class="text-sm font-semibold text-white">Sales Leads</h2>
            <div class="flex items-center gap-2">
              <span id="managerTeamLeadFilter" class="hidden text-xs text-slate-400"></span>
              <button type="button" id="allTeamLeadsBtn" onclick="filterManagerTeamLeads()" class="hidden px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#131926] text-slate-200 border border-slate-700 hover:bg-[#192234] transition cursor-pointer">All Team Leads</button>
            </div>
          </div>

          <div class="bg-[#0d111a] rounded-2xl border border-slate-800/90 p-4 flex flex-wrap items-center gap-1.5" id="leadStatusFilters">
            <button type="button" data-status="All" class="lead-filter-btn px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer">All</button>
            <button type="button" data-status="New" class="lead-filter-btn px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer">New</button>
            <button type="button" data-status="Contacted" class="lead-filter-btn px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer">Contacted</button>
            <button type="button" data-status="Qualified" class="lead-filter-btn px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer">Qualified</button>
            <button type="button" data-status="Unqualified" class="lead-filter-btn px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer">Unqualified</button>
          </div>

          <div class="bg-[#0d111a] rounded-2xl border border-slate-800/90 overflow-hidden">
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="border-b border-slate-800 bg-[#131926] text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <th class="py-3 px-4">ID</th>
                    <th class="py-3 px-4">Contact</th>
                    <th class="py-3 px-4">Assigned Rep</th>
                    <th class="py-3 px-4">Source</th>
                    <th class="py-3 px-4">Status</th>
                    <th class="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead> 
                <tbody id="leadsTableBody" class="divide-y divide-slate-800/80 text-sm"></tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

