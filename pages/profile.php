      <!-- TAB 5: MY PROFILE -->
      <section id="tab-profile" class="space-y-6">
        <div>
          <h1 class="text-xl sm:text-2xl font-bold text-white tracking-tight">My Profile</h1>
          <p class="text-sm text-slate-400">Manage your personal details, phone number, address, bio, and password.</p>
        </div>

        <div class="bg-[#0d111a] rounded-2xl border border-slate-800/90 p-6 max-w-2xl">
          <form id="myProfileForm" onsubmit="submitMyProfileUpdate(event)" class="space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label for="profFirstName" class="block text-xs font-semibold text-slate-300 mb-1.5">First Name</label>
                <input id="profFirstName" type="text" required class="w-full px-3.5 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div>
                <label for="profLastName" class="block text-xs font-semibold text-slate-300 mb-1.5">Last Name</label>
                <input id="profLastName" type="text" required class="w-full px-3.5 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label for="profEmail" class="block text-xs font-semibold text-slate-300 mb-1.5">Email Address</label>
                <input id="profEmail" type="email" required class="w-full px-3.5 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div>
                <label for="profPhone" class="block text-xs font-semibold text-slate-300 mb-1.5">Phone Number</label>
                <input id="profPhone" type="text" required placeholder="+63 917 555 0100" class="w-full px-3.5 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
            </div>

            <div>
              <label for="profAge" class="block text-xs font-semibold text-slate-300 mb-1.5">Age</label>
              <input id="profAge" type="number" min="16" max="120" class="w-full px-3.5 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>

            <div>
              <label for="profAddress" class="block text-xs font-semibold text-slate-300 mb-1.5">Address</label>
              <input id="profAddress" type="text" required placeholder="Street, Building, City" class="w-full px-3.5 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            </div>

            <div>
              <label for="profWorkHistory" class="block text-xs font-semibold text-slate-300 mb-1.5">Work History</label>
              <textarea id="profWorkHistory" rows="4" placeholder="Previous roles, employers, and relevant experience" class="w-full px-3.5 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"></textarea>
            </div>

            <div>
              <label for="profBio" class="block text-xs font-semibold text-slate-300 mb-1.5">Bio</label>
              <textarea id="profBio" rows="3" placeholder="Short role summary or notes..." class="w-full px-3.5 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"></textarea>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-800">
              <div>
                <label class="block text-xs font-semibold text-slate-400 mb-1.5">Assigned Position &amp; Role</label>
                <input id="profPositionRole" type="text" disabled class="w-full px-3.5 py-2 rounded-xl bg-[#07090e] border border-slate-800 text-sm text-slate-400" />
              </div>
              <div>
                <label for="profNewPassword" class="block text-xs font-semibold text-slate-300 mb-1.5">New Password (Optional)</label>
                <div class="relative">
                  <input id="profNewPassword" type="password" maxlength="1024" placeholder="8+ chars, A-Z, a-z, 0-9, symbol" class="w-full px-3.5 pr-11 py-2 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                  <button type="button" data-password-toggle aria-label="Show password" title="Show password" class="absolute inset-y-0 right-0 px-3 text-slate-400 hover:text-white">
                    <svg aria-hidden="true" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z" /><circle cx="12" cy="12" r="3" /></svg>
                  </button>
                </div>
              </div>
            </div>

            <div class="flex justify-end pt-2">
              <button type="submit" class="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition cursor-pointer">
                Save Profile
              </button>
            </div>
          </form>
        </div>
      </section>

