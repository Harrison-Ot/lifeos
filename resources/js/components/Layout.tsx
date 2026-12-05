import { useState, useEffect, ReactNode } from "react";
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
            <button
                className="mobile-menu icon-btn"
                onClick={() => setOpen(!open)}
                aria-label="Toggle navigation"
            >
                {open ? <X /> : <Menu />}
            </button>
            <aside className={open ? "sidebar open" : "sidebar"}>
                <Link href="/" className="brand">
                    <span className="brand-symbol">
                        L<span>°</span>
                    </span>
                    <span>
                        LifeOS<small>A LITTLE MORE INTENTIONAL.</small>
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
                <small className="eyebrow nav-caption">YOUR EVERYDAY</small>
                <nav>
                    <Link className="nav-item" href="/reports">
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
                    <div className="intention">
                        <Leaf size={20} />
                        <p>
                            Small steps.
                            <br />
                            <strong>Meaningful growth.</strong>
                        </p>
                        <span>
                            Your space to build a life
                            <br />
                            that feels like you.
                        </span>
                    </div>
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
                        <span>Made for your everyday ?</span>
                    </div>
                </div>
            </aside>
            <div className="main">
                <header className="topbar">
                    <span>
                        My workspace <span className="muted"> / </span>{" "}
                        <strong>{title}</strong>
                    </span>
                    <div className="top-actions">
                        <span className="timezone">
                            {auth.user.timezone?.replaceAll("_", " ") ||
                                "Africa/Nairobi"}
                        </span>
                        <button
                            className="icon-btn"
                            onClick={() => setDark(!dark)}
                            aria-label="Toggle theme"
                        >
                            {dark ? <Sun size={18} /> : <Moon size={18} />}
                        </button>
                        <Link href="/settings" className="avatar small">
                            {auth.user.name.slice(0, 1)}
                        </Link>
                    </div>
                </header>
                <main>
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
                        <span>Make room for what matters.</span>
                        <span>
                            LifeOS · Your personal operating system{" "}
                            <ArrowUpRight size={12} />
                        </span>
                    </footer>
                </main>
            </div>
        </div>
    );
}
