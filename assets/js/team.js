// Team, user, and position administration.

function renderTeamAndPositions() {
      const teamsContainer = document.getElementById('adminTeamsList');
      if (teamsContainer) {
        teamsContainer.innerHTML = (adminTeamGroups || []).map(team => `
          <section class="rounded-xl border border-slate-800 bg-[#131926] overflow-hidden">
            <div class="px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
              <h3 class="font-semibold text-white">${escapeHtml(team.managerName)}</h3>
              <span class="text-xs text-slate-400">${team.reps.length} ${team.reps.length === 1 ? 'representative' : 'representatives'}</span>
            </div>
            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs">
                <thead class="text-[10px] uppercase tracking-wide text-slate-500">
                  <tr><th class="px-3 py-2">Sales Representative</th><th class="px-3 py-2 text-right">Leads</th><th class="px-3 py-2 text-right">Open Deals</th><th class="px-3 py-2 text-right">Units Sold</th><th class="px-3 py-2 text-right">Sales</th></tr>
                </thead>
                <tbody class="divide-y divide-slate-800/80">
                  ${team.reps.map(rep => `
                    <tr>
                      <td class="px-3 py-2 text-slate-200">${escapeHtml(rep.name)}</td>
                      <td class="px-3 py-2 text-right tabular-nums text-slate-300">${Number(rep.leadCount)}</td>
                      <td class="px-3 py-2 text-right tabular-nums text-slate-300">${Number(rep.openDealCount)}</td>
                      <td class="px-3 py-2 text-right tabular-nums text-slate-300">${Number(rep.unitsSold)}</td>
                      <td class="px-3 py-2 text-right tabular-nums text-emerald-300">${formatCurrency(Number(rep.salesRevenue))}</td>
                    </tr>
                  `).join('') || '<tr><td colspan="5" class="px-3 py-4 text-center text-slate-500">No Sales Representatives assigned.</td></tr>'}
                </tbody>
              </table>
            </div>
          </section>
        `).join('') || '<div class="rounded-xl border border-slate-800 bg-[#131926] px-4 py-6 text-center text-sm text-slate-400">No Manager teams are available.</div>';
      }

      document.getElementById('positionsGrid').innerHTML = db.positions.map(pos => `
        <div class="p-3.5 rounded-xl bg-[#131926] border border-slate-800 flex items-start justify-between gap-2">
          <div>
            <div class="text-sm font-semibold text-white">${escapeHtml(pos.title)}</div>
            <div class="text-xs text-slate-400 mt-0.5">${escapeHtml(pos.department || 'General')}</div>
          </div>
          <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">${escapeHtml(pos.role)}</span>
        </div>
      `).join('');

      const q = String(document.getElementById('userSearchInput')?.value || '').trim().toLowerCase();
      const list = q
        ? directoryUsers.filter(u =>
            `${u.firstName} ${u.lastName}`.toLowerCase().includes(q) ||
            u.email.toLowerCase().includes(q) ||
            u.role.toLowerCase().includes(q) ||
            getPositionTitle(u.positionId).toLowerCase().includes(q) ||
            (directoryUsers.find(manager => manager.userId === u.managerId)?.firstName || '').toLowerCase().includes(q) ||
            (directoryUsers.find(manager => manager.userId === u.managerId)?.lastName || '').toLowerCase().includes(q)
          )
        : directoryUsers;

      document.getElementById('usersTableBody').innerHTML = list.map(u => `
        <tr class="hover:bg-[#131926]/70 transition">
          <td class="py-3 px-4 font-mono text-xs text-slate-400">#${u.userId}</td>
          <td class="py-3 px-4 font-semibold text-white">${escapeHtml(u.firstName)} ${escapeHtml(u.lastName)}</td>
          <td class="py-3 px-4 text-slate-300">${escapeHtml(u.email)}</td>
          <td class="py-3 px-4 text-xs text-slate-200">${escapeHtml(getPositionTitle(u.positionId, u.role))}</td>
          <td class="py-3 px-4"><span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">${escapeHtml(u.role)}</span></td>
          <td class="py-3 px-4 text-xs text-slate-300">${escapeHtml(directoryUsers.find(manager => manager.userId === u.managerId)?.firstName ? `${directoryUsers.find(manager => manager.userId === u.managerId).firstName} ${directoryUsers.find(manager => manager.userId === u.managerId).lastName}` : '—')}</td>
          <td class="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
            <button type="button" onclick="openEditUserModal(${u.userId})" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#131926] text-slate-200 border border-slate-700 hover:bg-[#192234] transition cursor-pointer">Edit</button>
            <button type="button" onclick="deleteUserAction(${u.userId})" class="px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-500/10 text-rose-300 border border-rose-500/30 hover:bg-rose-500/20 transition cursor-pointer">Remove</button>
          </td>
        </tr>
      `).join('') || '<tr><td colspan="7" class="py-6 text-center text-xs text-slate-400">No users found.</td></tr>';
    }

    function searchUsersAction() {
      const query = String(document.getElementById('userSearchInput').value || '').trim().toLowerCase();
      const count = directoryUsers.filter(user =>
        `${user.firstName} ${user.lastName}`.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query) ||
        user.role.toLowerCase().includes(query) ||
        getPositionTitle(user.positionId).toLowerCase().includes(query) ||
        (directoryUsers.find(manager => manager.userId === user.managerId)?.firstName || '').toLowerCase().includes(query) ||
        (directoryUsers.find(manager => manager.userId === user.managerId)?.lastName || '').toLowerCase().includes(query)
      ).length;
      showToast(count ? `${count} registered ${count === 1 ? 'person' : 'people'} found.` : 'No matching registered person found.', count ? 'success' : 'error');
      renderTeamAndPositions();
    }


    function openCreatePositionModal() {
      openModal('Add Position', `
        <form onsubmit="submitCreatePosition(event)" class="space-y-3">
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Position Title</label>
            <input id="posTitle" type="text" required placeholder="Position title" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Department</label>
            <input id="posDept" type="text" value="Sales" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Access Role</label>
            <select id="posRole" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white">
              <option value="SalesRep">SalesRep</option>
              <option value="Manager">Manager</option>
              <option value="Admin">Admin</option>
            </select>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl bg-[#131926] text-slate-300 text-xs font-semibold cursor-pointer">Cancel</button>
            <button type="submit" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer">Save Position</button>
          </div>
        </form>
      `);
    }

    async function submitCreatePosition(e) {
      e.preventDefault();
      try {
        const result = await requestAuthApi('create_position', {
          title: document.getElementById('posTitle').value,
          department: document.getElementById('posDept').value,
          role: document.getElementById('posRole').value
        });
        db.positions.push(result.data.position);
        persistDb();
        closeModal();
        showToast(result.message, 'success');
        renderAll();
      } catch (error) {
        showToast(error.message || 'Could not create the position.', 'error');
      }
    }

    function openCreateUserModal() {
      const posOpts = db.positions.map(p => `<option value="${p.positionId}">${escapeHtml(p.title)} (${escapeHtml(p.role)})</option>`).join('');
      const managerOpts = directoryUsers.filter(user => user.role === 'Manager')
        .map(manager => `<option value="${manager.userId}">${escapeHtml(manager.firstName)} ${escapeHtml(manager.lastName)}</option>`).join('');
      const defaultPosition = db.positions[0];
      const needsManager = defaultPosition?.role === 'SalesRep';
      openModal('Add Team Member', `
        <form onsubmit="submitCreateUser(event)" class="space-y-3">
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">First Name</label>
              <input id="uFirstName" type="text" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Last Name</label>
              <input id="uLastName" type="text" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Email</label>
            <input id="uEmail" type="email" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Age</label>
              <input id="uAge" type="number" min="16" max="120" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Phone</label>
              <input id="uPhone" type="text" required placeholder="Enter phone number" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Position</label>
            <select id="uPositionId" onchange="syncManagerAssignment('uPositionId','uManagerId','uManagerField')" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white">${posOpts}</select>
          </div>
          <div id="uManagerField" class="${needsManager ? '' : 'hidden'}">
            <label class="block text-xs font-semibold text-slate-300 mb-1">Responsible Manager</label>
            <select id="uManagerId" ${needsManager ? 'required' : ''} class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white">
              <option value="">Choose a Manager</option>${managerOpts}
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Password (share with the team member)</label>
            <div class="relative">
              <input id="uPassword" type="password" required maxlength="1024" autocomplete="new-password" placeholder="8+ chars, Aa1!" class="w-full px-3 pr-11 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
              <button type="button" data-password-toggle aria-label="Show password" title="Show password" class="absolute inset-y-0 right-0 px-3 text-slate-400 hover:text-white">
                <svg aria-hidden="true" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z" /><circle cx="12" cy="12" r="3" /></svg>
              </button>
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Address</label>
            <input id="uAddress" type="text" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Work History</label>
            <textarea id="uWorkHistory" rows="3" placeholder="Previous roles, employers, and relevant experience" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white"></textarea>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Confirm Password</label>
            <div class="relative">
              <input id="uConfirmPassword" type="password" required maxlength="1024" autocomplete="new-password" placeholder="Re-enter the password" class="w-full px-3 pr-11 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
              <button type="button" data-password-toggle aria-label="Show password" title="Show password" class="absolute inset-y-0 right-0 px-3 text-slate-400 hover:text-white">
                <svg aria-hidden="true" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z" /><circle cx="12" cy="12" r="3" /></svg>
              </button>
            </div>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl bg-[#131926] text-slate-300 text-xs font-semibold cursor-pointer">Cancel</button>
            <button type="submit" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer">Add User</button>
          </div>
        </form>
      `);
    }

    function syncManagerAssignment(positionSelectId, managerSelectId, fieldId) {
      const position = db.positions.find(item => item.positionId === Number(document.getElementById(positionSelectId)?.value));
      const isSalesRep = position?.role === 'SalesRep';
      const field = document.getElementById(fieldId);
      const managerSelect = document.getElementById(managerSelectId);
      if (field) field.classList.toggle('hidden', !isSalesRep);
      if (managerSelect) {
        managerSelect.required = isSalesRep;
        if (!isSalesRep) managerSelect.value = '';
      }
    }

    async function submitCreateUser(e) {
      e.preventDefault();
      const password = document.getElementById('uPassword').value;
      const confirmPassword = document.getElementById('uConfirmPassword').value;
      if (password !== confirmPassword) {
        showToast('Passwords do not match. Please check the credentials and try again.', 'error');
        return;
      }

      try {
        const positionId = Number(document.getElementById('uPositionId').value);
        const selectedPosition = db.positions.find(position => position.positionId === positionId);
        const result = await requestAuthApi('create_user', {
          firstName: document.getElementById('uFirstName').value,
          lastName: document.getElementById('uLastName').value,
          email: document.getElementById('uEmail').value,
          positionId,
          managerId: selectedPosition?.role === 'SalesRep' ? Number(document.getElementById('uManagerId').value) : null,
          age: Number(document.getElementById('uAge').value),
          phone: document.getElementById('uPhone').value,
          password,
          address: document.getElementById('uAddress').value,
          workHistory: document.getElementById('uWorkHistory').value
        });
        closeModal();
        showToast(result.message, 'success');
        try {
          await loadTeamDirectory();
          await loadAdminTeamOverview();
          renderAll();
        } catch (error) {
          showToast(`User was added, but the team view could not refresh: ${error.message}`, 'error');
        }
      } catch (error) {
        showToast(error.message || 'Could not create the user account.', 'error');
      }
    }

    function openEditUserModal(userId) {
      const u = directoryUsers.find(x => x.userId === userId);
      if (!u) return;
      const posOpts = db.positions.map(p => `<option value="${p.positionId}" ${u.positionId === p.positionId ? 'selected' : ''}>${escapeHtml(p.title)} (${escapeHtml(p.role)})</option>`).join('');
      const managerOpts = directoryUsers.filter(user => user.role === 'Manager')
        .map(manager => `<option value="${manager.userId}" ${Number(u.managerId) === manager.userId ? 'selected' : ''}>${escapeHtml(manager.firstName)} ${escapeHtml(manager.lastName)}</option>`).join('');
      const needsManager = u.role === 'SalesRep';
      openModal(`Edit User #${userId}`, `
        <form onsubmit="submitEditUser(event, ${userId})" class="space-y-3">
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">First Name</label>
              <input id="editUFirstName" type="text" value="${escapeHtml(u.firstName)}" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Last Name</label>
              <input id="editULastName" type="text" value="${escapeHtml(u.lastName)}" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Position</label>
            <select id="editUPositionId" onchange="syncManagerAssignment('editUPositionId','editUManagerId','editUManagerField')" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white">${posOpts}</select>
          </div>
          <div id="editUManagerField" class="${needsManager ? '' : 'hidden'}">
            <label class="block text-xs font-semibold text-slate-300 mb-1">Responsible Manager</label>
            <select id="editUManagerId" ${needsManager ? 'required' : ''} class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white">
              <option value="">Choose a Manager</option>${managerOpts}
            </select>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Email</label>
            <input id="editUEmail" type="email" value="${escapeHtml(u.email)}" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Age</label>
              <input id="editUAge" type="number" min="16" max="120" value="${escapeHtml(u.age || '')}" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-300 mb-1">Phone</label>
              <input id="editUPhone" type="text" value="${escapeHtml(u.phone || '')}" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Address</label>
            <input id="editUAddress" type="text" value="${escapeHtml(u.address || '')}" required class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">Work History</label>
            <textarea id="editUWorkHistory" rows="3" class="w-full px-3 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white">${escapeHtml(u.workHistory || '')}</textarea>
          </div>
          <div>
            <label class="block text-xs font-semibold text-slate-300 mb-1">New Password (Optional)</label>
            <div class="relative">
              <input id="editUPassword" type="password" maxlength="1024" placeholder="Leave blank to keep unchanged" class="w-full px-3 pr-11 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white" />
              <button type="button" data-password-toggle aria-label="Show password" title="Show password" class="absolute inset-y-0 right-0 px-3 text-slate-400 hover:text-white">
                <svg aria-hidden="true" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z" /><circle cx="12" cy="12" r="3" /></svg>
              </button>
            </div>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl bg-[#131926] text-slate-300 text-xs font-semibold cursor-pointer">Cancel</button>
            <button type="submit" class="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer">Save Changes</button>
          </div>
        </form>
      `);
    }

    async function submitEditUser(e, userId) {
      e.preventDefault();
      try {
        const positionId = Number(document.getElementById('editUPositionId').value);
        const selectedPosition = db.positions.find(position => position.positionId === positionId);
        const result = await requestAuthApi('update_user', {
          userId,
          firstName: document.getElementById('editUFirstName').value,
          lastName: document.getElementById('editULastName').value,
          email: document.getElementById('editUEmail').value,
          positionId,
          managerId: selectedPosition?.role === 'SalesRep' ? Number(document.getElementById('editUManagerId').value) : null,
          age: Number(document.getElementById('editUAge').value),
          phone: document.getElementById('editUPhone').value,
          address: document.getElementById('editUAddress').value,
          workHistory: document.getElementById('editUWorkHistory').value,
          password: document.getElementById('editUPassword').value
        });
        closeModal();
        showToast(result.message, 'success');
        try {
          await loadTeamDirectory();
          await loadAdminTeamOverview();
          renderAll();
        } catch (error) {
          showToast(`User was updated, but the team view could not refresh: ${error.message}`, 'error');
        }
      } catch (error) {
        showToast(error.message || 'Could not update the user account.', 'error');
      }
    }

    function deleteUserAction(userId) {
      requestDeleteConfirmation('USER_DELETE', userId);
    }
