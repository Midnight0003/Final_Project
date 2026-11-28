    </main>
  </div>

  <!-- Modal Backdrop -->
  <div id="modalBackdrop" class="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs hidden items-center justify-center p-4">
    <div id="modalCard" class="bg-[#0d111a] rounded-2xl border border-slate-700/90 shadow-2xl w-full max-w-md p-6 space-y-4 max-h-[90vh] overflow-y-auto">
      <div class="flex items-center justify-between border-b border-slate-800 pb-3">
        <h3 id="modalTitle" class="text-base font-bold text-white">Modal</h3>
        <button type="button" onclick="closeModal()" class="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#131926] transition cursor-pointer" aria-label="Close modal">
          <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
        </button>
      </div>
      <div id="modalBody"></div>
    </div>
  </div>

  <?php require __DIR__ . '/app-scripts.php'; ?>
</body>
</html>