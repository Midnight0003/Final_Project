// Local CRM data actions and input validation.

function validatePasswordStrength(password) {
      const pwd = String(password || '');
      if (pwd.length < 8) return 'Password must be at least 8 characters long.';
      if (pwd.length > 1024) return 'Password must be no more than 1024 characters long.';
      if (!/[A-Z]/.test(pwd) || !/[a-z]/.test(pwd)) return 'Password must include both uppercase and lowercase letters.';
      if (!/[0-9]/.test(pwd) || !/[^A-Za-z0-9]/.test(pwd)) return 'Password must include at least one number and one special character.';
      return null;
    }

    function validatePhoneNumber(phone) {
      const raw = String(phone || '').trim();
      if (!raw) return 'Phone number is required.';
      if (!/^\+?[\d\s\-()]+$/.test(raw)) return 'Phone number contains invalid characters.';
      const digitsOnly = raw.replace(/\D/g, '');
      if (digitsOnly.length < 7 || digitsOnly.length > 15) return 'Phone number must have between 7 and 15 digits.';
      return null;
    }

    function validatePhilippineMobileNumber(phone) {
      const raw = String(phone || '').trim();
      if (!raw) return 'Phone number is required.';
      return /^9\d{9}$/.test(raw)
        ? null
        : 'Enter 10 digits after +63, starting with 9 (for example, 9175550100).';
    }

    function validateAddress(address) {
      const addr = String(address || '').trim();
      if (!addr) return 'Address is required.';
      if (addr.length < 8) return 'Please enter a complete street or location address (at least 8 characters).';
      if (!/[A-Za-z]{2,}/.test(addr)) return 'Address must include a recognizable street or location name.';
      if (/^[^A-Za-z0-9]+$/.test(addr) || /(.)\1{5,}/.test(addr)) return 'Please enter a valid location address.';
      return null;
    }

    function validateCustomerBirthday(value) {
      if (!value) return null;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'Enter a valid customer birthday.';
      const date = new Date(`${value}T00:00:00Z`);
      if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
        return 'Enter a valid customer birthday.';
      }
      if (value > new Date().toISOString().slice(0, 10)) return 'Birthday cannot be in the future.';
      return null;
    }

    function validateCustomerGender(value) {
      return !value || ['Female', 'Male', 'Non-binary', 'Other', 'Prefer not to say'].includes(value)
        ? null
        : 'Choose a valid gender option.';
    }

    function validateCustomerDetails(customer) {
      if (!String(customer.firstName || '').trim() || !String(customer.lastName || '').trim()) {
        return 'Please provide the customer first and last name.';
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(customer.email || '').trim())) {
        return 'Please enter a valid customer email address.';
      }
      return validatePhilippineMobileNumber(customer.phone)
        || validateAddress(customer.address)
        || validateCustomerBirthday(customer.birthday)
        || validateCustomerGender(customer.gender);
    }


    function backendAction(action, payload = null) {
      const activeUser = getCurrentUser();
      if (!activeUser) {
        return { ok: false, message: 'Please sign in first.' };
      }

      const role = activeUser.role;
      const adminOnly = [
        'LEAD_DELETE',
        'DEAL_DELETE',
        'POSITION_CREATE',
        'USER_CREATE',
        'USER_UPDATE',
        'USER_DELETE'
      ];
      if (adminOnly.includes(action) && role !== 'Admin') {
        return { ok: false, message: `Access restricted to Admin accounts (${role} cannot perform this action).` };
      }
      if (role === 'Manager' && ['POSITION_CREATE', 'USER_CREATE', 'USER_UPDATE', 'USER_DELETE'].includes(action)) {
        return { ok: false, message: 'Team and position administration is restricted to Admin accounts.' };
      }

      // ---- POSITIONS ----
      if (action === 'POSITION_CREATE') {
        const title = String(payload?.title || '').trim();
        const department = String(payload?.department || 'General').trim();
        const posRole = payload?.role || 'SalesRep';
        if (!title) return { ok: false, message: 'Please provide a position title.' };
        if (db.positions.some(p => p.title.toLowerCase() === title.toLowerCase())) {
          return { ok: false, message: 'That position already exists.' };
        }
        const created = {
          positionId: db.nextIds.position++,
          title,
          department: department || 'General',
          role: ['Admin', 'Manager', 'SalesRep'].includes(posRole) ? posRole : 'SalesRep'
        };
        db.positions.push(created);
        persistDb();
        return { ok: true, message: 'Position added.', data: created };
      }

      // ---- USERS & PROFILE ----
      if (action === 'USER_SEARCH') {
        const q = String(payload?.query || '').trim().toLowerCase();
        const matches = q
          ? db.users.filter(u =>
              `${u.firstName} ${u.lastName}`.toLowerCase().includes(q) ||
              u.email.toLowerCase().includes(q) ||
              u.role.toLowerCase().includes(q) ||
              getPositionTitle(u.positionId).toLowerCase().includes(q)
            )
          : db.users;
        return matches.length > 0
          ? { ok: true, message: matches.length === 1 ? 'User found.' : `${matches.length} users found.`, data: matches }
          : { ok: false, message: 'No matching user found.' };
      }

      if (action === 'USER_CREATE') {
        const firstName = String(payload?.firstName || '').trim();
        const lastName = String(payload?.lastName || '').trim();
        const email = String(payload?.email || '').trim();
        const password = String(payload?.password || '');
        const positionId = Number(payload?.positionId);
        const phone = String(payload?.phone || '').trim();
        const address = String(payload?.address || 'Midnight HQ, Makati City').trim();

        if (!firstName || !lastName || !email.includes('@')) {
          return { ok: false, message: 'Please enter valid name and email details.' };
        }
        if (db.users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
          return { ok: false, message: 'A user with this email already exists.' };
        }
        const pwdErr = validatePasswordStrength(password);
        if (pwdErr) return { ok: false, message: pwdErr };
        const phoneErr = validatePhoneNumber(phone);
        if (phoneErr) return { ok: false, message: phoneErr };
        const addrErr = validateAddress(address);
        if (addrErr) return { ok: false, message: addrErr };

        const pos = db.positions.find(p => p.positionId === positionId) || db.positions[0];
        const created = {
          userId: db.nextIds.user++,
          firstName,
          lastName,
          email,
          positionId: pos ? pos.positionId : 2,
          role: pos ? pos.role : 'SalesRep',
          phone,
          address,
          bio: String(payload?.bio || '').trim(),
          createdAt: new Date().toISOString()
        };
        db.users.push(created);
        persistDb();
        return { ok: true, message: 'User added.', data: created };
      }

      if (action === 'USER_UPDATE') {
        const target = db.users.find(u => u.userId === Number(payload?.userId));
        if (!target) return { ok: false, message: 'User not found.' };
        if (payload?.firstName?.trim()) target.firstName = payload.firstName.trim();
        if (payload?.lastName?.trim()) target.lastName = payload.lastName.trim();
        if (payload?.positionId) {
          const pos = db.positions.find(p => p.positionId === Number(payload.positionId));
          if (pos) {
            target.positionId = pos.positionId;
            target.role = pos.role;
          }
        }
        if (payload?.password && String(payload.password).trim().length > 0) {
          const pwdErr = validatePasswordStrength(payload.password);
          if (pwdErr) return { ok: false, message: pwdErr };
        }
        persistDb();
        return { ok: true, message: 'User information updated.', data: target };
      }

      if (action === 'USER_DELETE') {
        const id = Number(payload?.userId);
        if (id === activeUser.userId) {
          return { ok: false, message: 'You cannot remove your own active account.' };
        }
        const idx = db.users.findIndex(u => u.userId === id);
        if (idx === -1) return { ok: false, message: 'User not found.' };
        db.users.splice(idx, 1);
        persistDb();
        return { ok: true, message: 'User removed.' };
      }

      if (action === 'PROFILE_UPDATE') {
        const firstName = String(payload?.firstName || '').trim();
        const lastName = String(payload?.lastName || '').trim();
        const email = String(payload?.email || '').trim();
        const phone = String(payload?.phone || '').trim();
        const address = String(payload?.address || '').trim();
        const bio = String(payload?.bio || '').trim();
        const newPassword = String(payload?.newPassword || '');

        if (!firstName || !lastName || !email.includes('@')) {
          return { ok: false, message: 'Please enter a valid name and email address.' };
        }
        if (db.users.some(u => u.userId !== activeUser.userId && u.email.toLowerCase() === email.toLowerCase())) {
          return { ok: false, message: 'That email address is already in use.' };
        }
        const phoneErr = validatePhoneNumber(phone);
        if (phoneErr) return { ok: false, message: phoneErr };
        const addrErr = validateAddress(address);
        if (addrErr) return { ok: false, message: addrErr };
        if (newPassword.trim().length > 0) {
          const pwdErr = validatePasswordStrength(newPassword);
          if (pwdErr) return { ok: false, message: pwdErr };
        }

        activeUser.firstName = firstName;
        activeUser.lastName = lastName;
        activeUser.email = email;
        activeUser.phone = phone;
        activeUser.address = address;
        activeUser.bio = bio;
        persistDb();
        return { ok: true, message: 'User information updated.', data: activeUser };
      }

      // ---- CONTACTS ----
      if (action === 'CONTACT_SEARCH') {
        const q = String(payload?.query || '').trim().toLowerCase();
        const list = q
          ? db.contacts.filter(c =>
              `${c.firstName} ${c.lastName}`.toLowerCase().includes(q) ||
              c.email.toLowerCase().includes(q) ||
              (c.address || '').toLowerCase().includes(q) ||
              (c.birthday || '').toLowerCase().includes(q) ||
              (c.gender || '').toLowerCase().includes(q)
            )
          : db.contacts;
        return list.length > 0
          ? { ok: true, message: list.length === 1 ? 'Contact found.' : `${list.length} contacts found.`, data: list }
          : { ok: false, message: 'No matching contact found.' };
      }

      // ---- LEADS ----
      if (action === 'LEAD_CREATE') {
        const contactId = Number(payload?.contactId);
        const assignedUserId = Number(payload?.assignedUserId);
        if (!db.contacts.some(c => c.contactId === contactId)) {
          return { ok: false, message: 'Please select a valid contact.' };
        }
        const assignedRep = role === 'Manager'
          ? managerSalesReps.find(user => user.userId === assignedUserId)
          : db.users.find(user => user.userId === assignedUserId && user.role === 'SalesRep');
        if (!assignedRep) {
          return { ok: false, message: 'Assign this lead to a Sales Representative on your team.' };
        }
        const created = {
          leadId: db.nextIds.lead++,
          contactId,
          assignedUserId,
          status: payload?.status || 'New',
          leadSource: String(payload?.leadSource || 'Website').trim(),
          createdAt: new Date().toISOString()
        };
        db.leads.push(created);
        persistDb();
        return { ok: true, message: 'Lead added.', data: created };
      }

      if (action === 'LEAD_UPDATE') {
        const lead = db.leads.find(l => l.leadId === Number(payload?.leadId));
        if (!lead) return { ok: false, message: 'Lead not found.' };
        if (role === 'Manager' && !managerSalesReps.some(user => user.userId === lead.assignedUserId)) {
          return { ok: false, message: 'You can only manage leads assigned to your Sales Representatives.' };
        }
        if (payload?.assignedUserId !== undefined) {
          const assignedUserId = Number(payload.assignedUserId);
          const assignedRep = role === 'Manager'
            ? managerSalesReps.find(user => user.userId === assignedUserId)
            : db.users.find(user => user.userId === assignedUserId && user.role === 'SalesRep');
          if (!assignedRep) return { ok: false, message: 'Assign this lead to a Sales Representative on your team.' };
          lead.assignedUserId = assignedUserId;
        }
        if (payload?.status) lead.status = payload.status;
        if (payload?.leadSource?.trim()) lead.leadSource = payload.leadSource.trim();
        persistDb();
        return { ok: true, message: 'Lead updated.', data: lead };
      }

      if (action === 'LEAD_DELETE') {
        if (role === 'Manager') return { ok: false, message: 'Managers cannot delete sales leads.' };
        const idx = db.leads.findIndex(l => l.leadId === Number(payload?.leadId));
        if (idx === -1) return { ok: false, message: 'Lead not found.' };
        db.leads.splice(idx, 1);
        persistDb();
        return { ok: true, message: 'Lead deleted.' };
      }

      // ---- DEALS ----
      if (action === 'DEAL_CREATE') {
        const dealName = String(payload?.dealName || '').trim();
        const amount = Number(payload?.amount);
        const assignedUserId = Number(payload?.assignedUserId);
        if (!dealName || Number.isNaN(amount) || amount < 0) {
          return { ok: false, message: 'Please provide a valid deal name and amount.' };
        }
        const assignedRep = role === 'Manager'
          ? managerSalesReps.find(user => user.userId === assignedUserId)
          : db.users.find(user => user.userId === assignedUserId && user.role === 'SalesRep');
        if (!assignedRep) {
          return { ok: false, message: 'Assign this deal to a Sales Representative on your team.' };
        }
        const created = {
          dealId: db.nextIds.deal++,
          leadId: Number(payload?.leadId),
          assignedUserId,
          dealName,
          amount: Number(amount.toFixed(2)),
          stage: payload?.stage || 'Proposal',
          closingDate: payload?.closingDate || new Date().toISOString().slice(0, 10)
        };
        db.deals.push(created);
        persistDb();
        return { ok: true, message: 'Deal added.', data: created };
      }

      if (action === 'DEAL_UPDATE') {
        const deal = db.deals.find(d => d.dealId === Number(payload?.dealId));
        if (!deal) return { ok: false, message: 'Deal not found.' };
        if (payload?.dealName?.trim()) deal.dealName = payload.dealName.trim();
        if (payload?.stage) deal.stage = payload.stage;
        if (payload?.amount !== undefined && !Number.isNaN(Number(payload.amount))) {
          deal.amount = Number(Number(payload.amount).toFixed(2));
        }
        persistDb();
        return { ok: true, message: 'Deal updated.', data: deal };
      }

      if (action === 'DEAL_DELETE') {
        const idx = db.deals.findIndex(d => d.dealId === Number(payload?.dealId));
        if (idx === -1) return { ok: false, message: 'Deal not found.' };
        db.deals.splice(idx, 1);
        persistDb();
        return { ok: true, message: 'Deal deleted.' };
      }

      // ---- ACTIVITY LOGS ----
      if (action === 'ACTIVITY_CREATE') {
        const dealId = Number(payload?.dealId);
        const description = String(payload?.description || '').trim();
        if (!db.deals.some(d => d.dealId === dealId)) {
          return { ok: false, message: 'Selected deal not found.' };
        }
        if (!description) {
          return { ok: false, message: 'Please enter an activity description.' };
        }
        const created = {
          activityId: db.nextIds.activity++,
          dealId,
          userId: activeUser.userId,
          activityType: payload?.activityType || 'Note',
          description,
          loggedAt: new Date().toISOString()
        };
        db.activities.unshift(created);
        persistDb();
        return { ok: true, message: 'Log added.', data: created };
      }

      if (action === 'ACTIVITY_UPDATE') {
        const act = db.activities.find(a => a.activityId === Number(payload?.activityId));
        if (!act) return { ok: false, message: 'Activity log not found.' };
        if (payload?.activityType) act.activityType = payload.activityType;
        if (payload?.description?.trim()) act.description = payload.description.trim();
        persistDb();
        return { ok: true, message: 'Activity updated.', data: act };
      }

      if (action === 'ACTIVITY_DELETE') {
        const idx = db.activities.findIndex(a => a.activityId === Number(payload?.activityId));
        if (idx === -1) return { ok: false, message: 'Activity log not found.' };
        db.activities.splice(idx, 1);
        persistDb();
        return { ok: true, message: 'Activity log deleted.' };
      }

      return { ok: false, message: 'Action unavailable.' };
    }
