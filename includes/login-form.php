  <section id="loginPortalView" class="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 sm:px-6 py-10">
    <div class="w-full max-w-md mx-auto">
      <!-- Sign-in card -->
      <div class="w-full bg-[#0d111a] border border-slate-800/90 rounded-2xl p-6 sm:p-8 flex flex-col justify-center space-y-5">
        <div>
          <h2 class="text-xl font-bold text-white">Sign In</h2>
          <p class="text-xs sm:text-sm text-slate-400 mt-1">Enter your credentials to enter the CRM workspace.</p>
        </div>

        <form id="portalLoginForm" onsubmit="handlePortalLogin(event)" class="space-y-4">
          <div>
            <label for="portalEmail" class="block text-xs font-semibold text-slate-300 mb-1.5">Email Address</label>
            <input
              id="portalEmail"
              type="email"
              required
              autocomplete="username"
              placeholder="name@midnightenterprises.com"
              class="w-full px-3.5 py-2.5 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
            />
          </div>

          <div>
            <label for="portalPassword" class="block text-xs font-semibold text-slate-300 mb-1.5">Password</label>
            <div class="relative">
              <input
                id="portalPassword"
                type="password"
                required
                maxlength="1024"
                autocomplete="current-password"
                placeholder="Enter your password"
                class="w-full px-3.5 pr-11 py-2.5 rounded-xl bg-[#131926] border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition"
              />
              <button type="button" data-password-toggle aria-label="Show password" title="Show password" class="absolute inset-y-0 right-0 px-3 text-slate-400 hover:text-white">
                <svg aria-hidden="true" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7-9.5-7-9.5-7z" /><circle cx="12" cy="12" r="3" /></svg>
              </button>
            </div>
          </div>

          <button
            type="submit"
            class="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold shadow-sm transition cursor-pointer"
          >
            Sign In to Workspace
          </button>
        </form>
        <p class="text-center text-xs text-slate-400">First time using this backend? <a href="setup.html" class="text-indigo-300 hover:text-indigo-200">Create the first admin account</a></p>
      </div>
    </div>
  </section>

