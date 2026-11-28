<!DOCTYPE html>
<html lang="en" class="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Midnight Enterprises — <?= htmlspecialchars($pageTitle ?? 'CRM', ENT_QUOTES, 'UTF-8') ?></title>
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
  <script>
    // Configure Tailwind with Midnight Enterprises obsidian palette and Inter/JetBrains Mono fonts
    tailwind.config = {
      darkMode: 'class',
      theme: {
        extend: {
          fontFamily: {
            sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
            mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
          },
          colors: {
            midnight: {
              950: '#07090e',
              900: '#0d111a',
              850: '#131926',
              800: '#192234',
              700: '#243049',
            },
            accent: {
              400: '#818cf8',
              500: '#6366f1',
              600: '#4f46e5',
            }
          }
        }
      }
    };
  </script>
  <link rel="stylesheet" href="assets/app.css" />
</head>
<body data-page="<?= htmlspecialchars($currentPage ?? 'login', ENT_QUOTES, 'UTF-8') ?>" class="bg-[#07090e] text-slate-100 font-sans antialiased selection:bg-indigo-500/30 selection:text-indigo-200 min-h-screen">

  <!-- Top Navigation Bar -->
  <header class="sticky top-0 z-40 bg-[#0d111a]/95 backdrop-blur-md border-b border-slate-800/90">
    <div class="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
      <!-- Burger Icon + Brand Trigger (Navigates to Dashboard when clicked) -->
      <div class="flex items-center gap-3 min-w-0">
        <button
          type="button"
          id="burgerBtn"
          class="burger-btn relative z-50 inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#131926] border border-slate-700/80 text-slate-100 hover:bg-[#192234] hover:border-indigo-500/60 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition cursor-pointer select-none shrink-0"
          aria-label="Toggle Navigation"
          aria-controls="sidebar"
          aria-expanded="false"
        >
          <svg class="w-5 h-5 pointer-events-none" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <button
          type="button"
          id="brandDashboardBtn"
          class="flex items-center gap-2.5 text-left group focus:outline-none cursor-pointer min-w-0"
          title="Go to Dashboard"
        >
          <div class="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold shadow-md shadow-indigo-950/60 group-hover:bg-indigo-500 transition shrink-0">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
            </svg>
          </div>
          <div class="truncate">
            <div class="flex items-center gap-2">
              <span class="font-bold text-white tracking-tight text-sm sm:text-base truncate">Midnight Enterprises</span>
              <span class="hidden sm:inline-flex text-[11px] px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 font-medium">CRM</span>
            </div>
            <p class="text-[11px] text-slate-400 hidden md:block">Enterprise Relationship &amp; Access Security</p>
          </div>
        </button>
      </div>

      

      <!-- Right Session Controls -->
      <div class="flex items-center gap-2 sm:gap-3 shrink-0">
        <div id="sessionPill" class="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#131926] border border-slate-800 text-xs">
          <span id="sessionDot" class="w-2 h-2 rounded-full bg-slate-500"></span>
          <span id="sessionUserLabel" class="font-medium text-slate-300">Signed Out</span>
        </div>

        <button
          type="button"
          id="topSignOutBtn"
          onclick="signOutToPortal()"
          class="hidden inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#131926] text-slate-200 border border-slate-700/80 hover:bg-[#192234] hover:text-white transition cursor-pointer"
        >
          Sign Out
        </button>
      </div>
    </div>
  </header>

  <!-- Floating Window Toast Container -->
  <div id="toastContainer" class="fixed bottom-5 right-5 z-[60] flex flex-col gap-2.5 max-w-sm w-full px-4 sm:px-0 pointer-events-none"></div>
