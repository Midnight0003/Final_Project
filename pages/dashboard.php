      <!-- TAB 1: DASHBOARD -->
      <section id="tab-dashboard" class="space-y-6">
        <div>
          <h1 class="text-xl sm:text-2xl font-bold text-white tracking-tight">Executive Pipeline Dashboard</h1>
          <p class="text-sm text-slate-400">Overview of contacts, leads, deals, and activity logs.</p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div class="bg-[#0d111a] rounded-2xl border border-slate-800/90 p-5">
            <span class="text-xs font-semibold uppercase tracking-wider text-slate-400">Contacts</span>
            <div id="kpiContacts" class="text-2xl font-bold text-white mt-2 tabular-nums">0</div>
            <p class="text-xs text-slate-400 mt-1">Client records in directory</p>
          </div>
          <div class="bg-[#0d111a] rounded-2xl border border-slate-800/90 p-5">
            <span class="text-xs font-semibold uppercase tracking-wider text-slate-400">Active Leads</span>
            <div id="kpiLeads" class="text-2xl font-bold text-white mt-2 tabular-nums">0</div>
            <p class="text-xs text-slate-400 mt-1">New, Contacted &amp; Qualified</p>
          </div>
          <div class="bg-[#0d111a] rounded-2xl border border-slate-800/90 p-5">
            <span class="text-xs font-semibold uppercase tracking-wider text-slate-400">Open Pipeline</span>
            <div id="kpiPipelineValue" class="text-2xl font-bold text-white mt-2 tabular-nums">₱0.00</div>
            <p class="text-xs text-slate-400 mt-1">Excludes Closed-Lost deals</p>
          </div>
          <div class="bg-[#0d111a] rounded-2xl border border-slate-800/90 p-5">
            <span class="text-xs font-semibold uppercase tracking-wider text-slate-400">Activity Logs</span>
            <div id="kpiActivities" class="text-2xl font-bold text-white mt-2 tabular-nums">0</div>
            <p class="text-xs text-slate-400 mt-1">Recorded calls, emails &amp; meetings</p>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div class="bg-[#0d111a] rounded-2xl border border-slate-800/90 p-5 space-y-4">
            <h2 class="text-base font-semibold text-white">Pipeline by Stage</h2>
            <div id="stageBreakdownList" class="space-y-3.5"></div>
          </div>

          <div class="lg:col-span-2 bg-[#0d111a] rounded-2xl border border-slate-800/90 p-5 space-y-4">
            <div class="flex items-center justify-between">
              <h2 class="text-base font-semibold text-white">Recent Activity Logs</h2>
              <button type="button" onclick="switchTab('deals')" class="text-xs font-semibold text-indigo-400 hover:text-indigo-300 cursor-pointer">Open Deals &amp; Logs →</button>
            </div>
            <div id="recentActivitiesList" class="divide-y divide-slate-800/80"></div>
          </div>
        </div>
      </section>

