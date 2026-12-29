/**
 * Captures Chrome/Edge's beforeinstallprompt event as early as possible so the
 * install affordance is not missed if it fires before React hydrates.
 */
export function InstallPromptInitScript() {
  const script = `(function(){try{window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__lockinInstallPrompt=e;});}catch(e){}})();`;
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}