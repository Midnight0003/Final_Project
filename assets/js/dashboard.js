// Dashboard and manager team summaries.

function renderManagerTeam() {
      const user = getCurrentUser();
      if (user?.role !== 'Manager') return;

      document.getElementById('managerTeamCount').textContent =
        `${managerSalesReps.length} representative${managerSalesReps.length === 1 ? '' : 's'}`;
      document.getElementById('countLeads').textContent = managerSalesReps.length;
      const selectedRep = managerSalesReps.find(rep => rep.userId === appState.managerSelectedRepId);
      document.getElementById('managerTeamLeadFilter').textContent = selectedRep
        ? `Showing leads for ${selectedRep.firstName} ${selectedRep.lastName}`
        : 'Showing leads for all team representatives';
      document.getElementById('managerTeamTableBody').innerHTML = managerSalesReps.map(rep => {
        const repLeads = db.leads.filter(lead => lead.assignedUserId === rep.userId);
        const repDeals = db.deals.filter(deal =>
          deal.assignedUserId === rep.userId && !['Closed-Won', 'Closed-Lost'].includes(deal.stage)
        );
        const pipeline = repDeals.reduce((total, deal) => total + Number(deal.amount || 0), 0);
        const productSales = managerProductSales.find(sales => sales.salesRepId === rep.userId);
        const contactInfo = [
          rep.email,
          rep.phone,
          rep.age ? `Age ${rep.age}` : '',
          rep.address,
          rep.workHistory
        ].filter(Boolean).map(escapeHtml).join('<br>');
        return `
          <tr class="hover:bg-[#131926]/70 transition">
            <td class="py-3 px-4">
              <div class="font-semibold text-white">${escapeHtml(rep.firstName)} ${escapeHtml(rep.lastName)}</div>
              <div class="text-xs text-slate-400 mt-1">${escapeHtml(rep.positionTitle || getPositionTitle(rep.positionId, rep.role))}</div>
            </td>
            <td class="py-3 px-4 text-xs leading-5 text-slate-300">${contactInfo}</td>
            <td class="py-3 px-4 text-slate-200 tabular-nums">${repLeads.length}</td>
            <td class="py-3 px-4 text-slate-200 tabular-nums">${repDeals.length}</td>
            <td class="py-3 px-4 text-slate-200 tabular-nums">${formatCurrency(pipeline)}</td>
            <td class="py-3 px-4 text-slate-200 tabular-nums">${productSales?.unitsSold || 0}</td>
            <td class="py-3 px-4 text-slate-200 tabular-nums">${formatCurrency(productSales?.salesRevenue || 0)}</td>
            <td class="py-3 px-4 text-right">
              <button type="button" onclick="filterManagerTeamLeads(${rep.userId})" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-500/25 transition cursor-pointer">View Leads</button>
            </td>
          </tr>
        `;
      }).join('') || '<tr><td colspan="8" class="py-6 text-center text-xs text-slate-400">No Sales Representatives have been added yet.</td></tr>';
    }

    function filterManagerTeamLeads(userId = null) {
      appState.managerSelectedRepId = userId;
      appState.leadStatusFilter = 'All';
      const selectedRep = managerSalesReps.find(rep => rep.userId === userId);
      document.getElementById('managerTeamLeadFilter').textContent = userId
        ? `Showing leads for ${selectedRep ? `${selectedRep.firstName} ${selectedRep.lastName}` : 'selected representative'}`
        : 'Showing leads for all team representatives';
      renderLeads();
      document.getElementById('leadsWorkspaceView').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function renderDashboard() {
      const activeLeads = db.leads.filter(l => l.status !== 'Unqualified').length;
      const pipelineTotal = db.deals
        .filter(d => d.stage !== 'Closed-Lost')
        .reduce((sum, d) => sum + Number(d.amount || 0), 0);

      document.getElementById('kpiContacts').textContent = db.contacts.length;
      document.getElementById('kpiLeads').textContent = activeLeads;
      document.getElementById('kpiPipelineValue').textContent = formatCurrency(pipelineTotal);
      document.getElementById('kpiActivities').textContent = db.activities.length;

      const stages = ['Proposal', 'Negotiation', 'Closed-Won', 'Closed-Lost'];
      document.getElementById('stageBreakdownList').innerHTML = stages.map(st => {
        const matching = db.deals.filter(d => d.stage === st);
        const amount = matching.reduce((s, d) => s + Number(d.amount || 0), 0);
        const pct = pipelineTotal > 0 ? Math.min(100, Math.round((amount / pipelineTotal) * 100)) : 0;
        return `
          <div class="space-y-1.5">
            <div class="flex items-center justify-between text-xs">
              <span class="font-medium text-slate-300">${st} <span class="text-slate-500">(${matching.length})</span></span>
              <span class="font-semibold text-white tabular-nums">${formatCurrency(amount)}</span>
            </div>
            <div class="w-full h-2 rounded-full bg-[#131926] overflow-hidden">
              <div class="h-full bg-indigo-500 rounded-full" style="width: ${pct}%"></div>
            </div>
          </div>
        `;
      }).join('');

      document.getElementById('recentActivitiesList').innerHTML = db.activities.slice(0, 5).map(act => {
        const deal = db.deals.find(d => d.dealId === act.dealId);
        const author = db.users.find(u => u.userId === act.userId);
        return `
          <div class="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
            <div>
              <div class="flex items-center gap-2">
                <span class="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">${escapeHtml(act.activityType)}</span>
                <span class="text-xs font-semibold text-white">${escapeHtml(deal ? deal.dealName : `Deal #${act.dealId}`)}</span>
              </div>
              <p class="text-xs text-slate-400 mt-1">${escapeHtml(act.description)}</p>
            </div>
            <div class="text-right shrink-0">
              <div class="text-xs font-medium text-slate-300">${escapeHtml(author ? `${author.firstName} ${author.lastName}` : 'Staff')}</div>
              <div class="font-mono text-[10px] text-slate-500">${escapeHtml(act.loggedAt.slice(0, 10))}</div>
            </div>
          </div>
        `;
      }).join('') || '<p class="text-xs text-slate-400 py-4">No activity logs yet.</p>';
    }
