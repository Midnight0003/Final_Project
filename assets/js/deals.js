// Deals, goals, and activity log behavior.

function renderManagerDealsAndGoals() {
      const openDeals = db.deals.filter(deal => !['Closed-Won', 'Closed-Lost'].includes(deal.stage));
      const closeoutBody = document.getElementById('managerCloseoutTableBody');
      if (closeoutBody) {
        closeoutBody.innerHTML = openDeals.map(deal => {
          const lead = db.leads.find(item => item.leadId === deal.leadId);
          const rep = managerSalesReps.find(user => user.userId === lead?.assignedUserId);
          return `
            <tr class="hover:bg-[#131926]/70 transition">
              <td class="py-3 px-4"><div class="font-semibold text-white">${escapeHtml(deal.dealName)}</div><div class="font-mono text-[11px] text-slate-400">Deal #${deal.dealId}</div></td>
              <td class="py-3 px-4 text-slate-300">${escapeHtml(rep ? `${rep.firstName} ${rep.lastName}` : 'Unassigned')}</td>
              <td class="py-3 px-4 font-semibold text-white tabular-nums">${formatCurrency(deal.amount)}</td>
              <td class="py-3 px-4"><span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">${escapeHtml(deal.stage)}</span></td>
              <td class="py-3 px-4 font-mono text-xs text-slate-400">${escapeHtml(deal.closingDate || '—')}</td>
            </tr>
          `;
        }).join('') || '<tr><td colspan="5" class="py-6 text-center text-xs text-slate-400">No open deals need closeout.</td></tr>';
      }
      renderManagerGoals();
    }

    function renderManagerGoals() {
      const container = document.getElementById('managerGoalsList');
      if (!container) return;
      container.innerHTML = managerGoals.map(goal => `
        <article class="p-4 rounded-xl bg-[#131926] border border-slate-800 space-y-2">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 class="text-sm font-semibold text-white">${escapeHtml(goal.title)}</h3>
              <p class="text-xs text-slate-400 mt-1">Set by ${escapeHtml(goal.adminName)} · Due ${escapeHtml(goal.dueDate)}</p>
            </div>
          </div>
          <p class="text-xs leading-relaxed text-slate-300">${escapeHtml(goal.description)}</p>
          <p class="text-xs text-slate-300"><span class="font-semibold text-slate-200">Target:</span> ${escapeHtml(goal.targetMetric)} — ${escapeHtml(goal.targetValue)}</p>
        </article>
      `).join('') || '<p class="text-xs text-slate-400 py-3">No Admin goals have been assigned yet.</p>';
    }

    function renderAdminManagerGoals() {
      const body = document.getElementById('adminManagerGoalsTableBody');
      if (!body) return;
      body.innerHTML = managerGoals.map(goal => `
        <tr class="hover:bg-[#131926]/70 transition">
          <td class="py-3 px-4 text-slate-300">${escapeHtml(goal.adminName)}</td>
          <td class="py-3 px-4"><div class="font-semibold text-white">${escapeHtml(goal.title)}</div><div class="text-xs text-slate-400 mt-1">${escapeHtml(goal.description)}</div></td>
          <td class="py-3 px-4 text-slate-300">${escapeHtml(goal.targetMetric)}: ${escapeHtml(goal.targetValue)}</td>
          <td class="py-3 px-4 font-mono text-xs text-slate-400">${escapeHtml(goal.dueDate)}</td>
        </tr>
      `).join('') || '<tr><td colspan="4" class="py-6 text-center text-xs text-slate-400">No manager goals have been created.</td></tr>';
    }

    async function submitManagerGoal(event) {
      event.preventDefault();
      try {
        const result = await requestAuthApi('manager_goal_create', {
          title: document.getElementById('goalTitle').value.trim(),
          description: document.getElementById('goalDescription').value.trim(),
          targetMetric: document.getElementById('goalMetric').value.trim(),
          targetValue: document.getElementById('goalValue').value,
          dueDate: document.getElementById('goalDueDate').value
        });
        await loadManagerGoals();
        event.target.reset();
        showToast(result.message, 'success');
        renderAll();
      } catch (error) {
        showToast(error.message || 'Could not create the manager goal.', 'error');
      }
    }

    function renderDealsAndActivities() {
      const isAdmin = getCurrentUser()?.role === 'Admin';
      document.getElementById('dealsTableBody').innerHTML = db.deals.map(d => {
        const selected = d.dealId === appState.selectedDealId;
        const isClosed = ['Closed-Won', 'Closed-Lost'].includes(d.stage);
        return `
          <tr onclick="selectDeal(${d.dealId})" class="cursor-pointer transition ${selected ? 'bg-indigo-600/15' : 'hover:bg-[#131926]/70'}">
            <td class="py-3 px-4">
              <div class="font-semibold text-white">${escapeHtml(d.dealName)}</div>
              <div class="font-mono text-[11px] text-slate-400">Deal #${d.dealId} · Lead #${d.leadId}</div>
            </td>
            <td class="py-3 px-4 font-semibold text-white tabular-nums">${formatCurrency(d.amount)}</td>
            <td class="py-3 px-4"><span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#131926] text-slate-200 border border-slate-700">${escapeHtml(d.stage)}</span></td>
            <td class="py-3 px-4 font-mono text-xs text-slate-400">${escapeHtml(d.closingDate)}</td>
            <td class="py-3 px-4 text-right space-x-1 whitespace-nowrap" onclick="event.stopPropagation()">
              ${isAdmin && !isClosed ? `<button type="button" onclick="closeDealAction(${d.dealId})" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/20 transition cursor-pointer">Close Won</button>` : ''}
              <button type="button" onclick="openEditDealModal(${d.dealId})" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#131926] text-slate-200 border border-slate-700 hover:bg-[#192234] transition cursor-pointer">Edit</button>
              <button type="button" onclick="deleteDealAction(${d.dealId})" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-500/10 text-rose-300 border border-rose-500/30 hover:bg-rose-500/20 transition cursor-pointer">Delete</button>
            </td>
          </tr>
        `;
      }).join('') || '<tr><td colspan="5" class="py-6 text-center text-xs text-slate-400">No deals available.</td></tr>';

      const deal = db.deals.find(d => d.dealId === appState.selectedDealId);
      const titleEl = document.getElementById('selectedDealTitle');
      const subEl = document.getElementById('selectedDealSubtitle');
      const logBtn = document.getElementById('openLogActivityBtn');
      const listEl = document.getElementById('dealActivitiesList');

      if (!deal) {
        titleEl.textContent = 'No Deal Selected';
        subEl.textContent = 'Select a deal row to manage logs';
        logBtn.disabled = true;
        listEl.innerHTML = '<p class="text-xs text-slate-400">Select a deal to view logs.</p>';
        return;
      }

      titleEl.textContent = deal.dealName;
      subEl.textContent = `Deal #${deal.dealId} · ${formatCurrency(deal.amount)}`;
      logBtn.disabled = false;

      const logs = db.activities.filter(a => a.dealId === deal.dealId);
      listEl.innerHTML = logs.map(a => {
        const author = db.users.find(u => u.userId === a.userId);
        return `
          <div class="p-3.5 rounded-xl bg-[#131926] border border-slate-800 space-y-2">
            <div class="flex items-center justify-between gap-2">
              <span class="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">${escapeHtml(a.activityType)}</span>
              <div class="flex items-center gap-1.5">
                <span class="px-2 py-0.5 rounded text-[10px] font-semibold ${a.isDone ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/30' : 'bg-slate-700/40 text-slate-300 border border-slate-600'}">${a.isDone ? 'Done' : 'Open'}</span>
                ${isAdmin ? `<button type="button" onclick="setActivityDoneAction(${a.activityId}, ${!a.isDone})" class="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/20 transition cursor-pointer">${a.isDone ? 'Reopen' : 'Mark done'}</button>` : ''}
                <button type="button" onclick="openEditActivityModal(${a.activityId})" class="px-2 py-0.5 rounded text-[11px] font-semibold bg-[#0d111a] text-slate-200 border border-slate-700 hover:bg-[#192234] transition cursor-pointer">Edit</button>
                <button type="button" onclick="deleteActivityAction(${a.activityId})" class="px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-500/10 text-rose-300 border border-rose-500/30 hover:bg-rose-500/20 transition cursor-pointer">Delete</button>
              </div>
            </div>
            <p class="text-xs text-slate-200 leading-relaxed">${escapeHtml(a.description)}</p>
            <div class="text-[11px] text-slate-400">Logged by ${escapeHtml(author ? `${author.firstName} ${author.lastName}` : 'Staff')} · <span class="font-mono">${escapeHtml(a.loggedAt.slice(0, 10))}</span></div>
          </div>
        `;
      }).join('') || '<p class="text-xs text-slate-400 py-4">No activity logs for this deal yet.</p>';
    }

    function closeDealAction(dealId) {
      if (getCurrentUser()?.role !== 'Admin') return;
      const deal = db.deals.find(item => item.dealId === dealId);
      if (!deal || ['Closed-Won', 'Closed-Lost'].includes(deal.stage)) return;
      openModal('Close Deal as Won', `
        <div class="space-y-4">
          <p class="text-sm text-slate-300">Confirm that the target was reached for <span class="font-semibold text-white">${escapeHtml(deal.dealName)}</span>. This will mark it Closed-Won and add a note to its activity log.</p>
          <div class="flex justify-end gap-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl bg-[#131926] text-slate-300 text-xs font-semibold cursor-pointer">Cancel</button>
            <button type="button" onclick="confirmCloseDeal(${dealId})" class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer">Confirm Closed-Won</button>
          </div>
        </div>
      `);
    }

    async function confirmCloseDeal(dealId) {
      try {
        const result = await mutateCrm('DEAL_CLOSE', { dealId });
        closeModal();
        showToast(result.message, 'success');
        renderAll();
      } catch (error) {
        showToast(error.message || 'Could not close the deal.', 'error');
      }
    }

    async function setActivityDoneAction(activityId, isDone) {
      if (getCurrentUser()?.role !== 'Admin') return;
      try {
        const result = await mutateCrm('ACTIVITY_SET_DONE', { activityId, isDone });
        showToast(result.message, 'success');
        renderAll();
      } catch (error) {
        showToast(error.message || 'Could not update the activity status.', 'error');
      }
    }

    function selectDeal(dealId) {
      appState.selectedDealId = dealId;
      renderDealsAndActivities();
    }

    function openCreateDealModal(presetLeadId = null) {
      const leadOpts = db.leads.map(l => `<option value="${l.leadId}" ${presetLeadId === l.leadId ? 'selected' : ''}>Lead #${l.leadId} (${escapeHtml(l.status)})</option>`).join('');
      const reps = getCurrentUser()?.role === 'Manager'
        ? managerSalesReps
        : db.users.filter(user => user.role === 'SalesRep');
      const userOpts = reps.map(u => `<option value="${u.userId}">${escapeHtml(u.firstName)} ${escapeHtml(u.lastName)}</option>`).join('');
      openModal('New Deal', `
        <form onsubmit="submitCreateDeal(event)" class="space-y-3">
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Deal Name</label>
            <input id="dName" type="text" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Amount (PHP)</label>
              <input id="dAmount" type="number" step="0.01" min="0" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Stage</label>
              <select id="dStage" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white">
                <option>Proposal</option><option>Negotiation</option><option>Closed-Won</option><option>Closed-Lost</option>
              </select>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Lead</label>
              <select id="dLeadId" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white">${leadOpts}</select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Assigned Rep</label>
              <select id="dUserId" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white">${userOpts}</select>
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Closing Date</label>
            <input id="dClosing" type="date" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl bg-[#131926] text-slate-300 text-xs font-semibold cursor-pointer">Cancel</button>
            <button type="submit" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer">Add Deal</button>
          </div>
        </form>
      `);
    }

    async function submitCreateDeal(e) {
      e.preventDefault();
      try {
        const result = await mutateCrm('DEAL_CREATE', {
          dealName: document.getElementById('dName').value,
          amount: Number(document.getElementById('dAmount').value),
          stage: document.getElementById('dStage').value,
          leadId: Number(document.getElementById('dLeadId').value),
          assignedUserId: Number(document.getElementById('dUserId').value),
          closingDate: document.getElementById('dClosing').value
        });
        appState.selectedDealId = Number(result.data.dealId);
        closeModal();
        showToast(result.message, 'success');
        switchTab('deals');
      } catch (error) {
        showToast(error.message || 'Could not add the deal.', 'error');
      }
    }

    function openEditDealModal(id) {
      const deal = db.deals.find(d => d.dealId === id);
      if (!deal) return;
      const editableStages = getCurrentUser()?.role === 'Manager'
        ? Array.from(new Set(['Proposal', 'Negotiation', deal.stage]))
        : ['Proposal', 'Negotiation', 'Closed-Won', 'Closed-Lost'];
      openModal(`Edit Deal #${id}`, `
        <form onsubmit="submitEditDeal(event, ${id})" class="space-y-3">
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Deal Name</label>
            <input id="edName" type="text" value="${escapeHtml(deal.dealName)}" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Stage</label>
            <select id="edStage" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white">
              ${editableStages.map(s => `<option ${deal.stage === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Amount (PHP)</label>
            <input id="edAmount" type="number" step="0.01" min="0" value="${deal.amount}" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl bg-[#131926] text-slate-300 text-xs font-semibold cursor-pointer">Cancel</button>
            <button type="submit" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer">Save Changes</button>
          </div>
        </form>
      `);
    }

    async function submitEditDeal(e, id) {
      e.preventDefault();
      try {
        const result = await mutateCrm('DEAL_UPDATE', {
          dealId: id,
          dealName: document.getElementById('edName').value,
          stage: document.getElementById('edStage').value,
          amount: Number(document.getElementById('edAmount').value)
        });
        closeModal();
        showToast(result.message, 'success');
        renderAll();
      } catch (error) {
        showToast(error.message || 'Could not update the deal.', 'error');
      }
    }

    function deleteDealAction(id) {
      requestDeleteConfirmation('DEAL_DELETE', id);
    }

    function openActivityModal() {
      const dealId = appState.selectedDealId;
      if (!dealId) return;
      openModal(`Add Activity Log — Deal #${dealId}`, `
        <form onsubmit="submitCreateActivity(event, ${dealId})" class="space-y-3">
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Type</label>
            <select id="actType" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white">
              <option>Call</option><option>Email</option><option>Meeting</option><option>Note</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Details</label>
            <textarea id="actDesc" rows="3" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white"></textarea>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl bg-[#131926] text-slate-300 text-xs font-semibold cursor-pointer">Cancel</button>
            <button type="submit" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer">Add Log</button>
          </div>
        </form>
      `);
    }

    async function submitCreateActivity(e, dealId) {
      e.preventDefault();
      try {
        const result = await mutateCrm('ACTIVITY_CREATE', {
          dealId,
          activityType: document.getElementById('actType').value,
          description: document.getElementById('actDesc').value
        });
        closeModal();
        showToast(result.message, 'success');
        renderAll();
      } catch (error) {
        showToast(error.message || 'Could not add the activity log.', 'error');
      }
    }

    function openEditActivityModal(activityId) {
      const act = db.activities.find(a => a.activityId === activityId);
      if (!act) return;
      openModal(`Update Activity #${activityId}`, `
        <form onsubmit="submitEditActivity(event, ${activityId})" class="space-y-3">
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Type</label>
            <select id="editActType" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white">
              ${['Call', 'Email', 'Meeting', 'Note'].map(t => `<option ${act.activityType === t ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Details</label>
            <textarea id="editActDesc" rows="3" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white">${escapeHtml(act.description)}</textarea>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl bg-[#131926] text-slate-300 text-xs font-semibold cursor-pointer">Cancel</button>
            <button type="submit" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer">Update Activity</button>
          </div>
        </form>
      `);
    }

    async function submitEditActivity(e, activityId) {
      e.preventDefault();
      try {
        const result = await mutateCrm('ACTIVITY_UPDATE', {
          activityId,
          activityType: document.getElementById('editActType').value,
          description: document.getElementById('editActDesc').value
        });
        closeModal();
        showToast(result.message, 'success');
        renderAll();
      } catch (error) {
        showToast(error.message || 'Could not update the activity.', 'error');
      }
    }

    function deleteActivityAction(activityId) {
      requestDeleteConfirmation('ACTIVITY_DELETE', activityId);
    }
