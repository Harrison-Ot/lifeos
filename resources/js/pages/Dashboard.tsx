import { Link, usePage, router } from "@inertiajs/react";
import {
    ArrowUpRight,
    Plus,
    Sun,
    CalendarDays,
    BookOpen,
    Clock,
    Footprints,
    Wallet,
    Check,
    ChevronRight,
    Code2,
} from "lucide-react";
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    Tooltip,
    CartesianGrid,
} from "recharts";
import Layout from "../components/Layout";
import { Row, Shared, money, localDate, asInstant } from "../types";
type Props = {
    routines: Row[];
    routineCompletions: number[];
    codingTasks: Row[];
    today: string;
    agenda: {
        id: number;
        resource: string;
        title: string;
        starts_at: string;
        ends_at: string;
    }[];
    units: (Row & { topics: number; completed_topics: number })[];
    exams: Row[];
    tasks: Row[];
    projects: number;
    steps: number;
    stepGoal: number;
    finance: { income_minor: number; expense_minor: number; net_minor: number };
    series: { day: string; revision: number; coding: number }[];
    notifications: { id: string; data: { message: string } }[];
};
export default function Dashboard(p: Props) {
    const { auth } = usePage<Shared>().props;
    const first = auth.user.name.split(" ")[0];
    const minutes = p.series.reduce((a, b) => a + b.revision, 0);
    return (
        <Layout
            title={`A good day to grow, ${first}.`}
            subtitle="A little structure, a clear mind. Here's your day at a glance."
            actions={
                <Link className="btn primary" href="/manage/tasks">
                    <Plus size={16} /> Add a task
                </Link>
            }
        >
            <div className="daily-note">
                <span className="sun-circle">
                    <Sun size={23} />
                </span>
                <div>
                    <strong>Progress starts with showing up.</strong>
                    <span>
                        Take one thing at a time. There is room for both
                        ambition and rest.
                    </span>
                </div>
                <span className="note-tag">YOUR DAILY REMINDER</span>
            </div>
            <div className="stats-grid">
                <Stat
                    icon={<BookOpen size={19} />}
                    title="REVISION THIS WEEK"
                    value={`${(minutes / 60).toFixed(1)} hrs`}
                    note={`${p.units.length} active units`}
                    color="sage"
                />
                <Stat
                    icon={<Check size={19} />}
                    title="TASKS TO FOCUS ON"
                    value={String(p.tasks.length)}
                    note="Make the next step a small one"
                    color="sand"
                />
                <Stat
                    icon={<Footprints size={19} />}
                    title="STEPS TODAY"
                    value={p.steps.toLocaleString()}
                    note={`of ${p.stepGoal.toLocaleString()} daily goal`}
                    color="blue"
                />
                <Stat
                    icon={<Wallet size={19} />}
                    title="MONTHLY CASH FLOW"
                    value={money(p.finance.net_minor)}
                    note="Income less expenses · this month"
                    color="rose"
                />
            </div>
            <div className="dashboard-grid">
                <div className="dashboard-left">
                    <section className="card">
                        <div className="card-title">
                            <div>
                                <span className="eyebrow">
                                    MAKE TIME FOR WHAT MATTERS
                                </span>
                                <h2>
                                    Today's agenda{" "}
                                    <span className="count">
                                        {p.agenda.length}
                                    </span>
                                </h2>
                            </div>
                            <Link href="/planner" className="text-link">
                                Open planner <ArrowUpRight size={15} />
                            </Link>
                        </div>
                        {p.agenda.length ? (
                            <div className="agenda">
                                {[...p.agenda]
                                    .sort((a, b) =>
                                        a.starts_at.localeCompare(b.starts_at),
                                    )
                                    .map((a, i) => (
                                        <Link
                                            href={"/manage/" + a.resource}
                                            className="agenda-item"
                                            key={a.resource + a.id + i}
                                        >
                                            <div className="agenda-time">
                                                {new Date(
                                                    a.starts_at,
                                                ).toLocaleTimeString("en-KE", {
                                                    hour: "2-digit",
                                                    minute: "2-digit",
                                                    timeZone: "Africa/Nairobi",
                                                })}
                                            </div>
                                            <span
                                                className={
                                                    "timeline-dot dot-" +
                                                    (i % 3)
                                                }
                                            />
                                            <div>
                                                <span className="eyebrow">
                                                    {a.resource.replaceAll(
                                                        "-",
                                                        " ",
                                                    )}
                                                </span>
                                                <h3>{a.title}</h3>
                                                <small>
                                                    {localDate(a.ends_at)
                                                        .split(",")
                                                        .at(-1)}
                                                </small>
                                            </div>
                                            <ChevronRight size={16} />
                                        </Link>
                                    ))}
                            </div>
                        ) : (
                            <div className="empty agenda-empty">
                                <CalendarDays size={28} />
                                <h3>A little room in your day.</h3>
                                <p>
                                    Add your lectures and commitments to see
                                    them here.
                                </p>
                                <Link href="/manage/lectures" className="btn">
                                    Add your first lecture <Plus size={15} />
                                </Link>
                            </div>
                        )}
                    </section>
                    <section className="card">
                        <div className="card-title">
                            <div>
                                <span className="eyebrow">
                                    YOUR DECEMBER FOCUS
                                </span>
                                <h2>Academic overview</h2>
                            </div>
                            <Link href="/manage/units" className="text-link">
                                All units <ArrowUpRight size={15} />
                            </Link>
                        </div>
                        <div className="unit-list">
                            {p.units.length ? (
                                p.units.map((u, i) => (
                                    <Link
                                        href="/manage/study-topics"
                                        key={u.id}
                                        className="unit-row"
                                    >
                                        <div
                                            className={
                                                "unit-icon color-" + (i % 4)
                                            }
                                        >
                                            <BookOpen size={17} />
                                        </div>
                                        <div className="unit-info">
                                            <h3>{u.name}</h3>
                                            <span>
                                                {u.completed_topics} of{" "}
                                                {u.topics} topics completed
                                            </span>
                                        </div>
                                        <div className="progress">
                                            <i
                                                style={{
                                                    width: `${u.topics ? (u.completed_topics / u.topics) * 100 : 0}%`,
                                                }}
                                            />
                                        </div>
                                        <span className="unit-percent">
                                            {u.topics
                                                ? Math.round(
                                                      (u.completed_topics /
                                                          u.topics) *
                                                          100,
                                                  )
                                                : 0}
                                            %
                                        </span>
                                    </Link>
                                ))
                            ) : (
                                <div className="empty">
                                    Add your academic units to get started.
                                </div>
                            )}
                        </div>
                    </section>
                    <section className="card">
                        <div className="card-title">
                            <h2>Your daily rhythm</h2>
                            <Link href="/manage/routines" className="text-link">
                                Edit routines ?
                            </Link>
                        </div>
                        {p.routines.map((r) => (
                            <button
                                className="routine-checkin"
                                key={r.id}
                                disabled={p.routineCompletions.includes(r.id)}
                                onClick={() =>
                                    router.post(
                                        "/manage/routine-completions",
                                        { routine_id: r.id, date: p.today },
                                        { preserveScroll: true },
                                    )
                                }
                            >
                                <span
                                    className={
                                        p.routineCompletions.includes(r.id)
                                            ? "task-check checked"
                                            : "task-check"
                                    }
                                >
                                    {p.routineCompletions.includes(r.id) && (
                                        <Check size={11} />
                                    )}
                                </span>
                                <strong>{r.title}</strong>
                                <small>{String(r.time).slice(0, 5)}</small>
                            </button>
                        ))}
                    </section>
                    <section className="card">
                        <div className="card-title">
                            <div>
                                <span className="eyebrow">
                                    CONSISTENCY OVER INTENSITY
                                </span>
                                <h2>Your week in focus</h2>
                            </div>
                            <div className="legend">
                                <span>
                                    <i />
                                    Revision
                                </span>
                                <span>
                                    <i />
                                    Coding
                                </span>
                            </div>
                        </div>
                        <div className="chart">
                            <ResponsiveContainer width="100%" height={210}>
                                <BarChart data={p.series} barGap={5}>
                                    <CartesianGrid
                                        vertical={false}
                                        stroke="var(--border)"
                                    />
                                    <XAxis
                                        dataKey="day"
                                        axisLine={false}
                                        tickLine={false}
                                        tick={{ fill: "#8a9188", fontSize: 11 }}
                                    />
                                    <Tooltip
                                        formatter={(v) => `${v} min`}
                                        contentStyle={{
                                            background: "var(--card)",
                                            border: "1px solid var(--border)",
                                            borderRadius: 10,
                                        }}
                                    />
                                    <Bar
                                        dataKey="revision"
                                        fill="#229ebd"
                                        radius={[4, 4, 0, 0]}
                                        maxBarSize={18}
                                    />
                                    <Bar
                                        dataKey="coding"
                                        fill="#8fcae6"
                                        radius={[4, 4, 0, 0]}
                                        maxBarSize={18}
                                    />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </section>
                </div>
                <div className="dashboard-right">
                    <section className="exam-card">
                        <span className="eyebrow">
                            A LITTLE PREPARATION, EVERY DAY
                        </span>
                        <div className="card-title">
                            <h2>Exams on the horizon</h2>
                            <CalendarDays size={19} />
                        </div>
                        {p.exams.length ? (
                            p.exams.map((e) => (
                                <div className="exam" key={e.id}>
                                    <span className="badge">
                                        {Math.max(
                                            0,
                                            Math.ceil(
                                                (new Date(
                                                    asInstant(
                                                        String(e.starts_at),
                                                    ),
                                                ).getTime() -
                                                    Date.now()) /
                                                    86400000,
                                            ),
                                        )}{" "}
                                        days to go
                                    </span>
                                    <h3>{e.title}</h3>
                                    <p>{localDate(String(e.starts_at))}</p>
                                    <small>
                                        {e.venue || "Venue to be added"}
                                    </small>
                                </div>
                            ))
                        ) : (
                            <div className="exam">
                                <h3>Start with your exam dates.</h3>
                                <p>
                                    Your countdowns and revision priorities will
                                    appear here.
                                </p>
                            </div>
                        )}
                        <Link href="/manage/examinations" className="btn">
                            Manage examinations <ArrowUpRight size={15} />
                        </Link>
                    </section>
                    <section className="card focus-card">
                        <div className="card-title">
                            <h2>Small wins for today</h2>
                            <span className="count">{p.tasks.length}</span>
                        </div>
                        {p.tasks.length ? (
                            p.tasks.map((t) => (
                                <Link
                                    href="/manage/tasks"
                                    className="focus-task"
                                    key={t.id}
                                >
                                    <span className="task-check" />
                                    <span>
                                        {t.title}
                                        <small>
                                            {t.due_on || "No deadline"}
                                        </small>
                                    </span>
                                    <span className={"priority " + t.priority}>
                                        {t.priority}
                                    </span>
                                </Link>
                            ))
                        ) : (
                            <div className="empty compact">
                                A clear slate. Choose one thing to focus on.
                            </div>
                        )}
                        <Link href="/manage/tasks" className="text-link">
                            View all tasks <ChevronRight size={15} />
                        </Link>
                    </section>
                    <section className="card activity-card">
                        <div className="card-title">
                            <h2>Keep moving</h2>
                            <Footprints size={20} />
                        </div>
                        <div
                            className="step-ring"
                            style={{
                                background: `conic-gradient(#229ebd ${Math.min(100, (p.steps / p.stepGoal) * 100)}%,var(--border) 0)`,
                            }}
                        >
                            <div>
                                <Footprints size={23} />
                                <strong>{p.steps.toLocaleString()}</strong>
                                <small>steps today</small>
                            </div>
                        </div>
                        <p>Every step is a little time for you.</p>
                        <Link href="/fitness" className="text-link">
                            Your activity <ArrowUpRight size={15} />
                        </Link>
                    </section>
                    {p.codingTasks.length > 0 && (
                        <section className="card">
                            <h2>Next in your projects</h2>
                            {p.codingTasks.map((t) => (
                                <Link
                                    className="focus-task"
                                    key={t.id}
                                    href="/manage/project-tasks"
                                >
                                    <Code2 size={16} />
                                    <span>
                                        {t.title}
                                        <small>
                                            {t.due_on || "No deadline"}
                                        </small>
                                    </span>
                                </Link>
                            ))}
                        </section>
                    )}
                    <div className="build-note">
                        <Code2 size={21} />
                        <div>
                            <strong>Build something meaningful.</strong>
                            <p>
                                {p.projects} active projects. A little practice
                                goes a long way.
                            </p>
                            <Link href="/manage/projects">
                                Open engineering <ArrowUpRight size={13} />
                            </Link>
                        </div>
                    </div>
                    {p.notifications.length > 0 && (
                        <section className="card">
                            <h2>Reminders</h2>
                            {p.notifications.map((n) => (
                                <p key={n.id}>{n.data.message}</p>
                            ))}
                        </section>
                    )}
                </div>
            </div>
        </Layout>
    );
}
function Stat({
    icon,
    title,
    value,
    note,
    color,
}: {
    icon: React.ReactNode;
    title: string;
    value: string;
    note: string;
    color: string;
}) {
    return (
        <section className="stat card">
            <div className="stat-top">
                <span className="eyebrow">{title}</span>
                <span className={"stat-icon " + color}>{icon}</span>
            </div>
            <strong className="stat-value">{value}</strong>
            <span className="stat-note">{note}</span>
        </section>
    );
}
