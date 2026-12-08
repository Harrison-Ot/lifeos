type InstallPrompt = Event & {
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};
let prompt: InstallPrompt | null = null;
let installed =
    window.matchMedia("(display-mode: standalone)").matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());
window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    prompt = event as InstallPrompt;
    notify();
});
window.addEventListener("appinstalled", () => {
    installed = true;
    prompt = null;
    notify();
});
window
    .matchMedia("(display-mode: standalone)")
    .addEventListener("change", (event) => {
        installed = event.matches;
        notify();
    });
export const subscribeInstallation = (listener: () => void) => {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
};
export const installationState = () =>
    installed ? "installed" : prompt ? "available" : "manual";
export async function installApp() {
    const current = prompt;
    if (!current) return;
    prompt = null;
    notify();
    await current.prompt();
    return (await current.userChoice).outcome;
}
if (
    "serviceWorker" in navigator &&
    window.isSecureContext &&
    import.meta.env.PROD
) {
    window.addEventListener("load", () => {
        navigator.serviceWorker
            .register("/sw.js", { updateViaCache: "none" })
            .catch(() => {
                // Browser installation remains usable if offline support is unavailable.
            });
    });
}
