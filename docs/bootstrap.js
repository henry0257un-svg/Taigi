// Isolation is prepared before the application starts, so reloading cannot lose a recording.
async function start() {
  if ('serviceWorker' in navigator && !self.crossOriginIsolated) {
    try {
      await navigator.serviceWorker.register('./isolation-worker.js');
      if (!navigator.serviceWorker.controller) {
        await new Promise(resolve => {
          const finish = () => {
            navigator.serviceWorker.removeEventListener('controllerchange', finish);
            clearTimeout(timer);
            resolve();
          };
          const timer = setTimeout(finish, 3000);
          navigator.serviceWorker.addEventListener('controllerchange', finish);
          if (navigator.serviceWorker.controller) finish();
        });
      }
      if (navigator.serviceWorker.controller && !sessionStorage.getItem('taigi-isolation-reload')) {
        sessionStorage.setItem('taigi-isolation-reload', '1');
        location.reload();
        return;
      }
    } catch {
      // Storage restrictions or unsupported isolation retain single-thread operation.
    }
  }
  await import('./app.js?v=8');
}
start();
