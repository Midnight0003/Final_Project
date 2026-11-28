// Current user profile behavior.

function renderMyProfile() {
      const user = getCurrentUser();
      if (!user) return;
      document.getElementById('profFirstName').value = user.firstName || '';
      document.getElementById('profLastName').value = user.lastName || '';
      document.getElementById('profEmail').value = user.email || '';
      document.getElementById('profAge').value = user.age || '';
      document.getElementById('profPhone').value = user.phone || '';
      document.getElementById('profAddress').value = user.address || '';
      document.getElementById('profWorkHistory').value = user.workHistory || '';
      document.getElementById('profBio').value = user.bio || '';
      document.getElementById('profPositionRole').value = `${getPositionTitle(user.positionId, user.role)} (${user.role})`;
      document.getElementById('profNewPassword').value = '';
    }

    async function submitMyProfileUpdate(e) {
      e.preventDefault();
      const payload = {
        firstName: document.getElementById('profFirstName').value,
        lastName: document.getElementById('profLastName').value,
        email: document.getElementById('profEmail').value,
        age: document.getElementById('profAge').value,
        phone: document.getElementById('profPhone').value,
        address: document.getElementById('profAddress').value,
        workHistory: document.getElementById('profWorkHistory').value,
        bio: document.getElementById('profBio').value,
        newPassword: document.getElementById('profNewPassword').value
      };
      try {
        const result = await requestAuthApi('update_profile', payload);
        const updatedUser = result.data.user;
        const existingIndex = db.users.findIndex(user => user.userId === updatedUser.userId);
        if (existingIndex >= 0) db.users[existingIndex] = { ...db.users[existingIndex], ...updatedUser };
        document.getElementById('profNewPassword').value = '';
        persistDb();
        renderAll();
        showToast(result.message, 'success');
      } catch (error) {
        showToast(error.message || 'Could not save your profile.', 'error');
      }
    }
