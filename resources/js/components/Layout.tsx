import { useState, useEffect, useRef, ReactNode } from "react";
import { Link, usePage, router, Head } from "@inertiajs/react";
import {
    LayoutDashboard,
    GraduationCap,
    CalendarDays,
    Code2,
    Heart,
    Leaf,
    Footprints,
    Wallet,
    Settings,
    Sun,
    Moon,
    Menu,
    X,
    LogOut,
    ArrowUpRight,
    ChevronDown,
} from "lucide-react";
import { Shared, label } from "../types";
import InstallApp from "./InstallApp";
const nav = [
    ["Overview", "/", LayoutDashboard],
    ["Academics", "/manage/units", GraduationCap],
    ["My planner", "/planner", CalendarDays],
    ["Engineering", "/manage/projects", Code2],
    ["Spiritual growth", "/manage/bible-reading-entries", Heart],
    ["Wellness", "/manage/wellness-entries", Leaf],
    ["Activity", "/fitness", Footprints],
    ["Finances", "/finance", Wallet],
] as const;
export default function Layout({
    children,
    title,
    subtitle,
    actions,
}: {
    children: ReactNode;
    title: string;
    subtitle?: string;
    actions?: ReactNode;
}) {
    const { auth, modules, flash } = usePage<Shared>().props;
    const { url } = usePage();
    const [open, setOpen] = useState(false);
    const menuButton = useRef<HTMLButtonElement>(null);
    const sidebar = useRef<HTMLElement>(null);
    const [online, setOnline] = useState(navigator.onLine);
    useEffect(() => {
        const update = () => setOnline(navigator.onLine);
        window.addEventListener("online", update);
        window.addEventListener("offline", update);
        return () => {
            window.removeEventListener("online", update);
            window.removeEventListener("offline", update);
        };
    }, []);
    useEffect(() => {
        if (!open) return;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        sidebar.current?.querySelector<HTMLElement>("a")?.focus();
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") setOpen(false);
            if (event.key === "Tab") {
                const items = sidebar.current?.querySelectorAll<HTMLElement>(
                    "a[href], button:not([disabled])",
                );
                if (!items?.length) return;
                const first = items[0];
                const last = items[items.length - 1];
                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        };
        document.addEventListener("keydown", onKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener("keydown", onKeyDown);
            menuButton.current?.focus();
        };
    }, [open]);
    useEffect(() => {
        setOpen(false);
    }, [url]);
    useEffect(() => {
        const desktop = window.matchMedia("(min-width: 701px)");
        const closeOnDesktop = () => {
            if (desktop.matches) setOpen(false);
        };
        desktop.addEventListener("change", closeOnDesktop);
        return () => desktop.removeEventListener("change", closeOnDesktop);
    }, []);
    const [dark, setDark] = useState(
        () => localStorage.getItem("theme") === "dark",
    );
    useEffect(() => {
        document.documentElement.classList.toggle("dark", dark);
        localStorage.setItem("theme", dark ? "dark" : "light");
    }, [dark]);
    localStorage.setItem(
        "displayPreferences",
        JSON.stringify({
            timezone: auth.user.timezone,
            date_format: auth.user.date_format,
            time_format: auth.user.time_format,
        }),
    );
    const resource = url.split("/manage/")[1]?.split("?")[0];
    const group = resource ? modules[resource]?.group : undefined;
    return (
        <div className="app">
            <Head title={title} />
            <a href="#main-content" className="skip-link">
                Skip to content
            </a>
            <button
                ref={menuButton}
                className="mobile-menu icon-btn"
                onClick={() => setOpen(!open)}
                aria-label="Toggle navigation"
                aria-expanded={open}
                aria-controls="workspace-navigation"
            >
                {open ? <X /> : <Menu />}
            </button>
            {open && (
                <button
                    className="nav-backdrop"
                    tabIndex={-1}
                    aria-label="Close navigation"
                    onClick={() => setOpen(false)}
                />
            )}
            <aside
                id="workspace-navigation"
                ref={sidebar}
                className={open ? "sidebar open" : "sidebar"}
            >
                <Link href="/" className="brand">
                    <span className="brand-symbol">
                        L<span>°</span>
                    </span>
                    <span>
                        LifeOS<small>PERSONAL WORKSPACE</small>
                    </span>
                </Link>
                <div className="workspace">
                    <div className="avatar">{auth.user.name.slice(0, 1)}</div>
                    <div>
                        <strong>{auth.user.name}'s space</strong>
                        <small>Personal workspace</small>
                    </div>
                    <ChevronDown size={14} />
                </div>
                <small className="eyebrow nav-caption">WORKSPACE</small>
                <nav aria-label="Workspace">
                    <Link
                        className={
                            url.startsWith("/reports")
                                ? "nav-item active"
                                : "nav-item"
                        }
                        href="/reports"
                    >
                        <ArrowUpRight size={19} />
                        Reports
                    </Link>
                    {nav.map(([name, href, Icon]) => (
                        <Link
                            key={href}
                            href={href}
                            onClick={() => setOpen(false)}
                            className={
                                url === href ||
                                url.startsWith(href + "?") ||
                                (name === "Academics" &&
                                    group === "Academics") ||
                                (name === "Engineering" &&
                                    group === "Engineering") ||
                                (name === "Wellness" && group === "Wellness") ||
                                (name === "Spiritual growth" &&
                                    group === "Spiritual") ||
                                (name === "Finances" && group === "Finance")
                                    ? "nav-item active"
                                    : "nav-item"
                            }
                        >
                            <Icon size={19} />
                            <span>{name}</span>
                            {name === "Academics" && (
                                <span className="nav-dot" />
                            )}
                        </Link>
                    ))}
                </nav>
                <div className="sidebar-bottom">
                    <Link className="nav-item" href="/settings">
                        <Settings size={18} />
                        Preferences
                    </Link>
                    <button
                        className="nav-item"
                        onClick={() => router.post("/logout")}
                    >
                        <LogOut size={18} />
                        Sign out
                    </button>
                    <div className="sidebar-footer">
                        <span>LifeOS</span>
                        <span>Private workspace</span>
                    </div>
                </div>
            </aside>
            <div className="main">
                <header className="topbar" inert={open}>
                    <span className="breadcrumb">
                        LifeOS <span className="muted"> / </span>{" "}
                        <strong>{title}</strong>
                    </span>
                    <nav className="quick-nav" aria-label="Quick access">
                        {[
                            ["Overview", "/"],
                            ["Planner", "/planner"],
                            ["Activity", "/fitness"],
                            ["Finances", "/finance"],
                        ].map(([name, href]) => (
                            <Link
                                key={href}
                                href={href}
                                aria-current={
                                    url.split("?")[0] === href
                                        ? "page"
                                        : undefined
                                }
                            >
                                {name}
                            </Link>
                        ))}
                    </nav>
                    <div className="top-actions">
                        <InstallApp />
                        <button
                            className="icon-btn"
                            onClick={() => setDark(!dark)}
                            aria-label="Toggle theme"
                        >
                            {dark ? <Sun size={18} /> : <Moon size={18} />}
                        </button>
                        <Link
                            href="/settings"
                            className="avatar small"
                            aria-label="Account preferences"
                        >
                            {auth.user.name.slice(0, 1)}
                        </Link>
                    </div>
                </header>
                <main id="main-content" inert={open}>
                    {!online && (
                        <div className="notice offline-notice" role="status">
                            You're offline. Reconnect before loading or saving
                            records; unsaved entries are not queued.
                        </div>
                    )}
                    <div className="page-heading">
                        <div>
                            <div className="eyebrow">
                                {new Date().toLocaleDateString("en-KE", {
                                    weekday: "long",
                                    day: "numeric",
                                    month: "long",
                                    year: "numeric",
                                    timeZone:
                                        auth.user.timezone || "Africa/Nairobi",
                                })}
                            </div>
                            <h1>{title}</h1>
                            {subtitle && <p>{subtitle}</p>}
                        </div>
                        <div className="heading-actions">{actions}</div>
                    </div>
                    {group && (
                        <div className="tabs">
                            {Object.entries(modules)
                                .filter(([, v]) => v.group === group)
                                .map(([k]) => (
                                    <Link
                                        className={
                                            k === resource ? "selected" : ""
                                        }
                                        href={"/manage/" + k}
                                        key={k}
                                    >
                                        {label(k)}
                                    </Link>
                                ))}
                        </div>
                    )}
                    {flash.success && (
                        <div className="notice" role="status">
                            {flash.success}
                        </div>
                    )}
                    {children}
                    <footer className="page-footer">
                        <span>LifeOS / Personal workspace</span>
                        <span>
                            LifeOS · Your personal operating system{" "}
                            <ArrowUpRight size={12} />
                        </span>
                    </footer>
                </main>
            </div>
            <nav
                className="mobile-bottom-nav"
                aria-label="Mobile quick access"
                inert={open}
            >
                {(
                    [
                        ["Home", "/", LayoutDashboard],
                        ["Planner", "/planner", CalendarDays],
                        ["Activity", "/fitness", Footprints],
                        ["Money", "/finance", Wallet],
                    ] as const
                ).map(([name, href, Icon]) => (
                    <Link
                        key={href}
                        href={href}
                        aria-current={
                            url.split("?")[0] === href ? "page" : undefined
                        }
                    >
                        <Icon size={21} />
                        <span>{name}</span>
                    </Link>
                ))}
            </nav>
        </div>
    );
}
