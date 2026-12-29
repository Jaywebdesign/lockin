import { THEME_STORAGE_KEY } from "@/components/theme-provider";

/**
 * Runs before paint to apply the saved theme class, preventing a light/dark
 * flash on first load. Default is light.
 */
export function ThemeInitScript() {
  const script = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
    THEME_STORAGE_KEY,
  )})||"light";var d=t==="dark"||(t==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light";}catch(e){}})();`;
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
