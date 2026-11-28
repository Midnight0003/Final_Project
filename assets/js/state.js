// Shared browser CRM state and persistence.

function createDefaultDb() {
      return {
        positions: [
          { positionId: 1, title: 'Chief Systems Administrator', role: 'Admin', department: 'Operations' },
          { positionId: 2, title: 'Enterprise Account Executive', role: 'SalesRep', department: 'Sales' },
          { positionId: 3, title: 'Regional Sales Manager', role: 'Manager', department: 'Revenue' }
        ],
        users: [],
        contacts: [],
        customerStorageMigrated: false,
        leads: [],
        deals: [],
        activities: [],
        crmClientId: '',
        crmImportedForUserIds: [],
        crmLegacySnapshot: null,
        crmLegacyImportComplete: false,
        customerTouches: [],
        nextIds: { position: 4, user: 1001, contact: 1, lead: 1, deal: 1, activity: 1, customerTouch: 1 }
      };
    }

    let db = createDefaultDb();

    const appState = {
      authenticated: false,
      currentUserId: null,
      activeTab: 'dashboard',
      leadStatusFilter: 'All',
      selectedDealId: null,
      sidebarOpen: false,
      failedAttemptsByEmail: {},
      lockoutUntilByEmail: {},
      managerSelectedRepId: null
    };

    function persistDb() {
      try {
        const safeDb = {
          ...db,
          users: db.users.map(({ passwordSecret, ...user }) => user)
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(safeDb));
      } catch {
        // Ignore storage quota or private mode issues
      }
    }

    function loadAndValidateDb() {
      const fallback = createDefaultDb();
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) {
          db = fallback;
          return;
        }
        const parsed = JSON.parse(raw);
        if (
          !parsed ||
          !Array.isArray(parsed.users) ||
          !Array.isArray(parsed.positions) ||
          !Array.isArray(parsed.contacts) ||
          !Array.isArray(parsed.leads) ||
          !Array.isArray(parsed.deals) ||
          !Array.isArray(parsed.activities)
        ) {
          localStorage.removeItem(STORAGE_KEY);
          db = fallback;
          return;
        }
        // Remove only the fixed sample records from older browser-stored app versions.
        const legacyDemoContactIds = new Set([101, 102, 103]);
        const legacyDemoLeadIds = new Set([201, 202, 203]);
        const legacyDemoDealIds = new Set([301, 302]);
        const legacyDemoUserEmails = new Set([
          'admin@midnightenterprises.com',
          'sales@midnightenterprises.com',
          'manager@midnightenterprises.com'
        ]);
        const leadsToRemove = new Set(parsed.leads
          .filter(lead => legacyDemoLeadIds.has(Number(lead.leadId)) || legacyDemoContactIds.has(Number(lead.contactId)))
          .map(lead => Number(lead.leadId)));
        const dealsToRemove = new Set(parsed.deals
          .filter(deal => legacyDemoDealIds.has(Number(deal.dealId)) || leadsToRemove.has(Number(deal.leadId)))
          .map(deal => Number(deal.dealId)));
        db = {
          positions: parsed.positions,
          users: parsed.users
            .filter(user => !(Number(user.userId) <= 3 && legacyDemoUserEmails.has(String(user.email).toLowerCase())))
            .map(({ passwordSecret, ...user }) => user),
          contacts: parsed.contacts
            .filter(contact => !legacyDemoContactIds.has(Number(contact.contactId)))
            .map(({ companyName, ...contact }) => ({
              ...contact,
              birthday: String(contact.birthday || ''),
              gender: String(contact.gender || '')
            })),
          customerStorageMigrated: parsed.customerStorageMigrated === true,
          crmClientId: typeof parsed.crmClientId === 'string' ? parsed.crmClientId : '',
          crmImportedForUserIds: Array.isArray(parsed.crmImportedForUserIds)
            ? parsed.crmImportedForUserIds.map(Number).filter(Number.isInteger)
            : [],
          crmLegacySnapshot: parsed.crmLegacySnapshot &&
            Array.isArray(parsed.crmLegacySnapshot.leads) &&
            Array.isArray(parsed.crmLegacySnapshot.deals) &&
            Array.isArray(parsed.crmLegacySnapshot.activities)
            ? parsed.crmLegacySnapshot
            : null,
          crmLegacyImportComplete: parsed.crmLegacyImportComplete === true,
          leads: parsed.leads.filter(lead => !leadsToRemove.has(Number(lead.leadId))),
          deals: parsed.deals.filter(deal => !dealsToRemove.has(Number(deal.dealId))),
          activities: parsed.activities.filter(activity =>
            ![401, 402, 403].includes(Number(activity.activityId)) && !dealsToRemove.has(Number(activity.dealId))
          ),
          customerTouches: Array.isArray(parsed.customerTouches)
            ? parsed.customerTouches.filter(touch => !legacyDemoContactIds.has(Number(touch.contactId)))
            : [],
          nextIds: Object.assign({}, fallback.nextIds, parsed.nextIds || {})
        };
        persistDb();
      } catch {
        try { localStorage.removeItem(STORAGE_KEY); } catch {}
        db = fallback;
      }
    }
