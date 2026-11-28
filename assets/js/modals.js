// Shared modal and delete confirmation behavior.

const DELETE_ACTIONS = {
  USER_DELETE: 'team member',
  CONTACT_DELETE: 'contact',
  LEAD_DELETE: 'lead',
  DEAL_DELETE: 'deal',
  ACTIVITY_DELETE: 'activity log'
};

function openModal(title, htmlContent) {
      document.getElementById('modalTitle').textContent = title;
      document.getElementById('modalBody').innerHTML = htmlContent;
      const backdrop = document.getElementById('modalBackdrop');
      backdrop.classList.remove('hidden');
      backdrop.classList.add('flex');
    }

    function closeModal() {
      const backdrop = document.getElementById('modalBackdrop');
      backdrop.classList.add('hidden');
      backdrop.classList.remove('flex');
    }

    function requestDeleteConfirmation(action, id) {
      const entity = DELETE_ACTIONS[action];
      if (!entity) {
        showToast('Unable to confirm this deletion.', 'error');
        return;
      }

      openModal('Confirm deletion', `
        <p class="text-sm text-slate-300">Are you sure you want to delete this ${entity} (#${id})? This action cannot be undone.</p>
        <div class="flex justify-end gap-2 pt-4">
          <button type="button" onclick="closeModal()" class="px-4 py-2 rounded-xl bg-[#131926] text-slate-300 text-xs font-semibold cursor-pointer">Cancel</button>
          <button type="button" onclick="executeConfirmedDelete('${action}', ${Number(id)})" class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer">Delete</button>
        </div>
      `);
    }

    async function executeConfirmedDelete(action, id) {
      if (!Object.prototype.hasOwnProperty.call(DELETE_ACTIONS, action)) {
        showToast('Unable to complete this deletion.', 'error');
        return;
      }
      const idKey = action === 'USER_DELETE' ? 'userId'
        : action === 'CONTACT_DELETE' ? 'contactId'
          : action === 'LEAD_DELETE' ? 'leadId'
            : action === 'DEAL_DELETE' ? 'dealId' : 'activityId';
      let res;
      if (action === 'USER_DELETE') {
        try {
          res = await requestAuthApi('delete_user', { userId: id });
        } catch (error) {
          showToast(error.message || 'Could not remove the user account.', 'error');
          return;
        }
        try {
          await loadTeamDirectory();
          await loadCrmWorkspace();
          await loadAdminTeamOverview();
        } catch (error) {
          closeModal();
          showToast(res.message, 'success');
          showToast(`User was removed, but the team view could not refresh: ${error.message}`, 'error');
          return;
        }
      } else if (action === 'CONTACT_DELETE') {
        try {
          res = await requestAuthApi('customer_delete', { contactId: id });
        } catch (error) {
          showToast(error.message || 'Could not delete the customer.', 'error');
          return;
        }
        try {
          await loadCustomers();
          await loadCrmWorkspace();
          if (getCurrentUser()?.role === 'Admin') await loadAdminTeamOverview();
        } catch (error) {
          closeModal();
          showToast(res.message, 'success');
          showToast(`Contact was deleted, but the CRM view could not refresh: ${error.message}`, 'error');
          return;
        }
      } else {
        try {
          res = await mutateCrm(action, { [idKey]: id });
        } catch (error) {
          showToast(error.message || `Could not delete the ${DELETE_ACTIONS[action]}.`, 'error');
          return;
        }
      }
      if (action === 'DEAL_DELETE' && res.ok && Number(appState.selectedDealId) === id) {
        appState.selectedDealId = db.deals[0]?.dealId || null;
      }
      closeModal();
      showToast(res.message, res.ok ? 'success' : 'error');
      if (res.ok) renderAll();
    }
