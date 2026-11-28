      <!-- TAB 6: TEAM & POSITIONS (ADMIN MANAGEMENT) -->
      <section id="tab-team" class="space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 class="text-xl sm:text-2xl font-bold text-white tracking-tight">Team &amp; Positions</h1>
            <p class="text-sm text-slate-400">Review each Manager’s team, shared lead and sales results, and manage personnel assignments.</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" onclick="openCreatePositionModal()" class="px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#131926] text-slate-100 border border-slate-700 hover:bg-[#192234] transition cursor-pointer">
              + Add Position
            </button>
            <button type="button" onclick="openCreateUserModal()" class="px-4 py-2.5 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-500 transition cursor-pointer">
              + Add Person
            </button>
          </div>
        </div>

        <div class="bg-[#0d111a] rounded-2xl border border-slate-800/90 p-5 space-y-4">
          <div>
            <h2 class="text-base font-semibold text-white">Teams by Manager</h2>
            <p class="text-xs text-slate-400 mt-1">Team results use shared server records for leads and product sales.</p>
          </div>
          <div id="adminTeamsList" class="grid grid-cols-1 xl:grid-cols-2 gap-3.5"></div>
        </div>

        <!-- Positions Directory -->
        <div class="bg-[#0d111a] rounded-2xl border border-slate-800/90 p-5 space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="text-base font-semibold text-white">Organizational Positions</h2>
            <span class="text-xs text-slate-400">Each position maps to an access role</span>
          </div>
          <div id="positionsGrid" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5"></div>
        </div>

        <!-- Search & Personnel Table -->
        <div class="bg-[#0d111a] rounded-2xl border border-slate-800/90 p-4 flex flex-col sm:flex-row gap-3">
          <input id="userSearchInput" type="text" placeholder="Search personnel by name, email, position, or role..." class="flex-1 px-3.5 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          <button type="button" onclick="searchUsersAction()" class="px-4 py-2 rounded-xl bg-[#131926] border border-slate-700 text-xs font-semibold text-slate-200 hover:bg-[#192234] transition cursor-pointer">
            Find User
          </button>
        </div>

        <div class="bg-[#0d111a] rounded-2xl border border-slate-800/90 overflow-hidden">
          <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse">
              <thead>
                <tr class="border-b border-slate-800 bg-[#131926] text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th class="py-3 px-4">ID</th>
                  <th class="py-3 px-4">Name</th>
                  <th class="py-3 px-4">Email</th>
                  <th class="py-3 px-4">Position</th>
                  <th class="py-3 px-4">Access Role</th>
                  <th class="py-3 px-4">Manager</th>
                  <th class="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody id="usersTableBody" class="divide-y divide-slate-800/80 text-sm"></tbody>
            </table>
          </div>
        </div>
      </section>
