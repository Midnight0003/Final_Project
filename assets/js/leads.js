// Lead lists and lead form actions.

function renderLeads() {
      document.querySelectorAll('.lead-filter-btn').forEach(btn => {
        const active = btn.dataset.status === appState.leadStatusFilter;
        btn.className = 'lead-filter-btn px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ' + (
          active
            ? 'bg-indigo-600 text-white'
            : 'bg-[#131926] text-slate-300 border border-slate-800 hover:bg-[#192234]'
        );
      });

      const isManager = getCurrentUser()?.role === 'Manager';
      let list = appState.leadStatusFilter === 'All'
        ? db.leads
        : db.leads.filter(l => l.status === appState.leadStatusFilter);
      if (isManager) {
        const teamRepIds = new Set(managerSalesReps.map(rep => rep.userId));
        list = list.filter(lead => teamRepIds.has(lead.assignedUserId));
      }
      if (appState.managerSelectedRepId !== null && isManager) {
        list = list.filter(lead => lead.assignedUserId === appState.managerSelectedRepId);
      }

      document.getElementById('leadsTableBody').innerHTML = list.map(l => {
        const contact = db.contacts.find(c => c.contactId === l.contactId);
        const rep = managerSalesReps.find(u => u.userId === l.assignedUserId)
          || db.users.find(u => u.userId === l.assignedUserId);
        return `
          <tr class="hover:bg-[#131926]/70 transition">
            <td class="py-3 px-4 font-mono text-xs text-slate-400">#${l.leadId}</td>
            <td class="py-3 px-4 font-semibold text-white">${escapeHtml(contact ? `${contact.firstName} ${contact.lastName}` : l.contactId === null ? 'Contact removed' : `Contact #${l.contactId}`)}</td>
            <td class="py-3 px-4 text-slate-300">${escapeHtml(rep ? `${rep.firstName} ${rep.lastName}` : `User #${l.assignedUserId}`)}</td>
            <td class="py-3 px-4 text-xs text-slate-300">${escapeHtml(l.leadSource || '—')}</td>
            <td class="py-3 px-4"><span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">${escapeHtml(l.status)}</span></td>
            <td class="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
              <button type="button" onclick="openEditLeadModal(${l.leadId})" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#131926] text-slate-200 border border-slate-700 hover:bg-[#192234] transition cursor-pointer">Edit</button>
              <button type="button" onclick="openCreateDealModal(${l.leadId})" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-500/25 transition cursor-pointer">+ Deal</button>
              ${isManager ? '' : `<button type="button" onclick="deleteLeadAction(${l.leadId})" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-500/10 text-rose-300 border border-rose-500/30 hover:bg-rose-500/20 transition cursor-pointer">Delete</button>`}
            </td>
          </tr>
        `;
      }).join('') || '<tr><td colspan="6" class="py-6 text-center text-xs text-slate-400">No leads found.</td></tr>';
    }

    function openCreateLeadModal() {
      const contactOpts = db.contacts.map(c => `<option value="${c.contactId}">${escapeHtml(c.firstName)} ${escapeHtml(c.lastName)}</option>`).join('');
      const reps = getCurrentUser()?.role === 'Manager'
        ? managerSalesReps
        : db.users.filter(user => user.role === 'SalesRep');
      const userOpts = reps.map(u => `<option value="${u.userId}">${escapeHtml(u.firstName)} ${escapeHtml(u.lastName)}</option>`).join('');
      openModal('New Lead', `
        <form onsubmit="submitCreateLead(event)" class="space-y-3">
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Contact</label>
            <select id="lContactId" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white">${contactOpts}</select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Assigned Representative</label>
            <select id="lUserId" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white">${userOpts}</select>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Status</label>
              <select id="lStatus" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white">
                <option>New</option><option>Contacted</option><option>Qualified</option><option>Unqualified</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Source</label>
              <input id="lSource" type="text" value="Website" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
            </div>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl bg-[#131926] text-slate-300 text-xs font-semibold cursor-pointer">Cancel</button>
            <button type="submit" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer">Add Lead</button>
          </div>
        </form>
      `);
    }

    async function submitCreateLead(e) {
      e.preventDefault();
      try {
        const result = await mutateCrm('LEAD_CREATE', {
          contactId: Number(document.getElementById('lContactId').value),
          assignedUserId: Number(document.getElementById('lUserId').value),
          status: document.getElementById('lStatus').value,
          leadSource: document.getElementById('lSource').value
        });
        closeModal();
        showToast(result.message, 'success');
        renderAll();
      } catch (error) {
        showToast(error.message || 'Could not add the lead.', 'error');
      }
    }

    function openEditLeadModal(id) {
      const lead = db.leads.find(l => l.leadId === id);
      if (!lead) return;
      const reps = getCurrentUser()?.role === 'Manager'
        ? managerSalesReps
        : db.users.filter(user => user.role === 'SalesRep');
      const repOpts = reps.map(rep => `<option value="${rep.userId}" ${rep.userId === lead.assignedUserId ? 'selected' : ''}>${escapeHtml(rep.firstName)} ${escapeHtml(rep.lastName)}</option>`).join('');
      openModal(`Edit Lead #${id}`, `
        <form onsubmit="submitEditLead(event, ${id})" class="space-y-3">
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Assigned Representative</label>
            <select id="elAssignedUserId" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white">${repOpts}</select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Status</label>
            <select id="elStatus" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white">
              ${['New', 'Contacted', 'Qualified', 'Unqualified'].map(s => `<option ${lead.status === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Source</label>
            <input id="elSource" type="text" value="${escapeHtml(lead.leadSource || '')}" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl bg-[#131926] text-slate-300 text-xs font-semibold cursor-pointer">Cancel</button>
            <button type="submit" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer">Save Changes</button>
          </div>
        </form>
      `);
    }

    async function submitEditLead(e, id) {
      e.preventDefault();
      try {
        const result = await mutateCrm('LEAD_UPDATE', {
          leadId: id,
          assignedUserId: Number(document.getElementById('elAssignedUserId').value),
          status: document.getElementById('elStatus').value,
          leadSource: document.getElementById('elSource').value
        });
        closeModal();
        showToast(result.message, 'success');
        renderAll();
      } catch (error) {
        showToast(error.message || 'Could not update the lead.', 'error');
      }
    }

    function deleteLeadAction(id) {
      requestDeleteConfirmation('LEAD_DELETE', id);
    }
