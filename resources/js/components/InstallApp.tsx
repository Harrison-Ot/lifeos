import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Download, Smartphone, X } from "lucide-react";
import { installationState, subscribeInstallation, installApp } from "../pwa";

export default function InstallApp() {
    const state = useSyncExternalStore(
        subscribeInstallation,
        installationState,
    );
    const [open, setOpen] = useState(false);
    const [message, setMessage] = useState("");
    const dialog = useRef<HTMLDialogElement>(null);
    useEffect(() => {
        if (open) dialog.current?.showModal();
        else dialog.current?.close();
    }, [open]);
    const ios =
        /iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    return (
        <>
            <button
                className="install-trigger"
                onClick={() => setOpen(true)}
                aria-label="Install LifeOS"
            >
                <Download size={17} />
                <span>
                    {state === "installed" ? "App installed" : "Install app"}
                </span>
            </button>
            <dialog
                ref={dialog}
                className="install-dialog"
                onClose={() => setOpen(false)}
                onClick={(event) => {
                    if (event.target === dialog.current) setOpen(false);
                }}
                aria-labelledby="install-title"
            >
                <button
                    className="icon-btn install-close"
                    aria-label="Close installation"
                    onClick={() => setOpen(false)}
                >
                    <X size={20} />
                </button>
                <img
                    src="/icons/lifeos-192.png"
                    width="64"
                    height="64"
                    alt=""
                />
                <span className="section-index">
                    YOUR WORKSPACE, ONE TAP AWAY
                </span>
                <h2 id="install-title">LifeOS on your home screen</h2>
                {state === "installed" ? (
                    <p>
                        LifeOS is already running as an installed app. Open it
                        from your home screen or app launcher anytime.
                    </p>
                ) : (
                    <>
                        <p>
                            Open your study, activity and finances in their own
                            app window. Sign in with the same account.
                        </p>
                        {state === "available" ? (
                            <button
                                className="btn primary"
                                onClick={async () => {
                                    try {
                                        const outcome = await installApp();
                                        setMessage(
                                            outcome === "accepted"
                                                ? "Installation requested. Follow your browser's instructions to finish."
                                                : "You can install later from your browser menu.",
                                        );
                                    } catch {
                                        setMessage(
                                            "Open your browser menu and choose Install app or Add to Home screen.",
                                        );
                                    }
                                }}
                            >
                                <Download size={17} />
                                Install LifeOS
                            </button>
                        ) : ios ? (
                            <ol>
                                <li>Open LifeOS in Safari.</li>
                                <li>
                                    Tap <strong>Share</strong>, then{" "}
                                    <strong>Add to Home Screen</strong>.
                                </li>
                                <li>
                                    Keep <strong>Open as Web App</strong> on if
                                    shown, then tap <strong>Add</strong>.
                                </li>
                            </ol>
                        ) : (
                            <p className="install-instructions">
                                <Smartphone size={22} />
                                In Chrome or Edge, open the browser menu and
                                choose <strong>Install app</strong> or{" "}
                                <strong>Add to Home screen</strong>. On Mac
                                Safari, choose{" "}
                                <strong>File → Add to Dock</strong>. Options
                                depend on your browser.
                            </p>
                        )}
                    </>
                )}
                {message && <p role="status">{message}</p>}
                <p className="install-note">
                    An internet connection is needed to load and save your
                    records. Installation does not enable background phone
                    alarms.
                </p>
                {!window.isSecureContext && (
                    <p className="error">
                        Install from your hosted HTTPS address. An ordinary HTTP
                        network address cannot enable the full app experience.
                    </p>
                )}
            </dialog>
        </>
    );
}
