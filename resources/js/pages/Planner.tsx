import { useState } from "react";
import { Link, router } from "@inertiajs/react";
import { Plus, ChevronLeft, ChevronRight, Check, X } from "lucide-react";
import Layout from "../components/Layout";
import { localDate } from "../types";
type Event = {
    id: number;
    resource: string;
    title: string;
    starts_at: string;
    ends_at: string;
};
type Suggestion = {
    unit_id: number;
    title: string;
    starts_at: string;
    ends_at: string;
    score: number;
};
export default function Planner({
    events,
    suggestions,
    week,
    view,
    anchor,
    dayCount,
}: {
    view: "week" | "month";
    anchor: string;
    dayCount: number;
    events: Event[];
    suggestions: Suggestion[];
    week: string;
}) {
    const [rejected, setRejected] = useState<number[]>([]);
    const [error, setError] = useState("");
    const days = Array.from({ length: dayCount }, (_, i) => {
        const d = new Date(week + "T12:00:00");
        d.setDate(d.getDate() + i);
        return d;
    });
    function move(n: number) {
        const d = new Date(anchor + "T12:00:00");
        if (view === "month") d.setMonth(d.getMonth() + (n > 0 ? 1 : -1));
        else d.setDate(d.getDate() + n);
        router.get("/planner", { date: d.toISOString().slice(0, 10), view });
    }
    return (
        <Layout
            title="Make room for your day."
            subtitle="Your commitments, a little breathing room, and a plan that fits."
            actions={
                <Link className="btn primary" href="/manage/calendar-events">
                    <Plus size={16} /> Add a commitment
                </Link>
            }
        >
            <div className="tabs">
                <Link href="/manage/tasks">Tasks</Link>
                <Link href="/manage/routines">Routines</Link>
                <Link href="/manage/routine-completions">
                    Routine check-ins
                </Link>
                <Link href="/manage/reminders">Reminders</Link>
                <Link href="/manage/calendar-events">Calendar events</Link>
            </div>
            <section className="card">
                <div className="card-title">
                    <h2>
                        {view === "month"
                            ? "Month of " + anchor.slice(0, 7)
                            : "Week of " + week}
                    </h2>
                    <div className="row-actions">
                        <button
                            className="btn"
                            onClick={() =>
                                router.get("/planner", {
                                    date: anchor,
                                    view: view === "month" ? "week" : "month",
                                })
                            }
                        >
                            {view === "month" ? "Week view" : "Month view"}
                        </button>
                        <button
                            className="btn"
                            aria-label="Previous week"
                            onClick={() => move(-7)}
                        >
                            <ChevronLeft size={16} />
                        </button>
                        <button
                            className="btn"
                            onClick={() => router.get("/planner")}
                        >
                            Today
                        </button>
                        <button
                            className="btn"
                            aria-label="Next week"
                            onClick={() => move(7)}
                        >
                            <ChevronRight size={16} />
                        </button>
                    </div>
                </div>
                <div
                    className={
                        "calendar-grid " + (view === "month" ? "monthly" : "")
                    }
                >
                    {" "}
                    {days.map((d) => (
                        <div className="calendar-day" key={d.toISOString()}>
                            <div className="day-label">
                                <span>
                                    {d.toLocaleDateString("en-KE", {
                                        weekday: "short",
                                    })}
                                </span>
                                <strong>{d.getDate()}</strong>
                            </div>
                            {events
                                .filter(
                                    (e) =>
                                        new Date(
                                            e.starts_at,
                                        ).toLocaleDateString("sv-SE", {
                                            timeZone: "Africa/Nairobi",
                                        }) === d.toLocaleDateString("sv-SE"),
                                )
                                .sort((a, b) =>
                                    a.starts_at.localeCompare(b.starts_at),
                                )
                                .map((e, i) => (
                                    <Link
                                        href={"/manage/" + e.resource}
                                        className={
                                            "calendar-event color-" + (i % 4)
                                        }
                                        key={e.resource + e.id + i}
                                    >
                                        <small>
                                            {new Date(
                                                e.starts_at,
                                            ).toLocaleTimeString("en-KE", {
                                                hour: "2-digit",
                                                minute: "2-digit",
                                                timeZone: "Africa/Nairobi",
                                            })}
                                        </small>
                                        <strong>{e.title}</strong>
                                    </Link>
                                ))}
                            {d.getDay() === 0 && (
                                <small className="sunday-note">
                                    Space for worship,
                                    <br />
                                    relationships & rest.
                                </small>
                            )}
                        </div>
                    ))}
                </div>
            </section>
            <section className="card suggestions">
                <div className="card-title">
                    <div>
                        <span className="eyebrow">
                            A STARTING POINT, NOT AN OBLIGATION
                        </span>
                        <h2>Suggested revision sessions</h2>
                    </div>
                </div>
                <p className="muted">
                    Ranked by exam proximity, difficulty, unfinished topics and
                    recorded revision. Suggestions avoid commitments, morning
                    and evening rest, routines, and Sundays. Review before
                    accepting.
                </p>
                {error && <div className="error">{error}</div>}
                {suggestions.map((s, i) =>
                    rejected.includes(i) ? null : (
                        <div className="suggestion" key={s.starts_at}>
                            <div>
                                <h3>{s.title}</h3>
                                <span>
                                    {s.starts_at.replace("T", " · ")} –{" "}
                                    {s.ends_at.slice(11)} · Nairobi
                                </span>
                            </div>
                            <div className="row-actions">
                                <button
                                    className="btn"
                                    onClick={() =>
                                        router.post(
                                            "/manage/revision-sessions",
                                            {
                                                ...s,
                                                status: "planned",
                                                minutes: 60,
                                            },
                                            {
                                                onError: (e) =>
                                                    setError(
                                                        Object.values(e).join(
                                                            " ",
                                                        ),
                                                    ),
                                            },
                                        )
                                    }
                                >
                                    <Check size={15} />
                                    Accept
                                </button>
                                <Link
                                    className="btn"
                                    href={
                                        "/manage/revision-sessions?" +
                                        new URLSearchParams({
                                            create: "1",
                                            unit_id: String(s.unit_id),
                                            title: s.title,
                                            starts_at: s.starts_at,
                                            ends_at: s.ends_at,
                                            status: "planned",
                                            minutes: "60",
                                        }).toString()
                                    }
                                >
                                    Edit
                                </Link>
                                <button
                                    className="icon-btn"
                                    aria-label="Reject suggestion"
                                    onClick={() =>
                                        setRejected([...rejected, i])
                                    }
                                >
                                    <X size={16} />
                                </button>
                            </div>
                        </div>
                    ),
                )}
                {!suggestions.length && (
                    <div className="empty compact">
                        Add active units to start planning your revision.
                    </div>
                )}
            </section>
        </Layout>
    );
}
