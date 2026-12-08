import { Link, router, usePage } from "@inertiajs/react";
import { useState } from "react";
import { Plus, ArrowUpRight, Check } from "lucide-react";
import {
    ResponsiveContainer,
    ComposedChart,
    Area,
    Line,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    PieChart,
    Pie,
    Cell,
} from "recharts";
import Layout from "../components/Layout";
import { Shared, Row, money, localDate } from "../types";
type Props = {
    today: string;
    series: { day: string; revision: number; coding: number }[];
    units: (Row & { topics: number; completed_topics: number })[];
    finance: { income_minor: number; expense_minor: number; net_minor: number };
    steps: number;
    stepGoal: number;
    agenda: {
        id: number;
        resource: string;
        title: string;
        starts_at: string;
        ends_at: string;
    }[];
    exams: Row[];
    tasks: Row[];
    codingTasks: Row[];
    routines: Row[];
    routineCompletions: number[];
    projects: number;
    notifications: { id: string; data: { message: string } }[];
};
const tooltip = {
    background: "var(--card)",
    border: "1px solid var(--border)",
    borderRadius: 4,
    color: "var(--text)",
};
export default function Dashboard(p: Props) {
    const { auth } = usePage<Shared>().props;
    const [focus, setFocus] = useState<"all" | "revision" | "coding">("all");
    const revision = p.series.reduce((n, d) => n + d.revision, 0);
    const coding = p.series.reduce((n, d) => n + d.coding, 0);
    const topics = p.units.reduce((n, u) => n + u.topics, 0);
    const complete = p.units.reduce((n, u) => n + u.completed_topics, 0);
    const month = new Date(p.today + "T12:00:00").toLocaleString("en-KE", {
        month: "long",
    });
    return (
        <Layout
            title="Overview"
            subtitle={`Good to see you, ${auth.user.name.split(" ")[0]}. Here's ${month} at a glance.`}
            actions={
                <Link href="/manage/tasks" className="btn primary">
                    <Plus size={16} />
                    New task
                </Link>
            }
        >
            <div className="metric-strip">
                <Metric
                    label="Study this week"
                    value={`${(revision / 60).toFixed(1)}h`}
                    detail="Recorded revision"
                />
                <Metric
                    label="Coding this week"
                    value={`${(coding / 60).toFixed(1)}h`}
                    detail={`${p.projects} active projects`}
                />
                <Metric
                    label="Topics completed"
                    value={`${complete} / ${topics}`}
                    detail={`${p.units.length} active units`}
                />
                <Metric
                    label="Steps today"
                    value={p.steps.toLocaleString()}
                    detail={`Daily goal ${p.stepGoal.toLocaleString()}`}
                />
            </div>
            <div className="dashboard-chart-grid">
                <section className="card chart-panel focus-chart">
                    <div className="chart-heading">
                        <div>
                            <span className="section-index">
                                TIME / LAST SEVEN DAYS
                            </span>
                            <h2>Where the hours went</h2>
                        </div>
                        <div className="segmented">
                            {(["all", "revision", "coding"] as const).map(
                                (v) => (
                                    <button
                                        key={v}
                                        aria-pressed={focus === v}
                                        onClick={() => setFocus(v)}
                                    >
                                        {v === "all"
                                            ? "Together"
                                            : v === "revision"
                                              ? "Revision"
                                              : "Coding"}
                                    </button>
                                ),
                            )}
                        </div>
                    </div>
                    <div className="chart-sum">
                        <strong>
                            {((revision + coding) / 60).toFixed(1)}
                            <small> hrs</small>
                        </strong>
                        <span>of recorded focus time</span>
                    </div>
                    <ResponsiveContainer width="100%" height={300}>
                        <ComposedChart
                            data={p.series}
                            margin={{ top: 15, right: 15, bottom: 10, left: 0 }}
                        >
                            <defs>
                                <linearGradient
                                    id="revision-fill"
                                    x1="0"
                                    y1="0"
                                    x2="0"
                                    y2="1"
                                >
                                    <stop
                                        offset="0%"
                                        stopColor="#229ebd"
                                        stopOpacity={0.24}
                                    />
                                    <stop
                                        offset="100%"
                                        stopColor="#229ebd"
                                        stopOpacity={0.01}
                                    />
                                </linearGradient>
                            </defs>
                            <CartesianGrid
                                vertical={false}
                                stroke="var(--border)"
                                strokeDasharray="3 5"
                            />
                            <XAxis
                                dataKey="day"
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: "var(--muted)", fontSize: 12 }}
                                dy={10}
                            />
                            <YAxis
                                unit="m"
                                axisLine={false}
                                tickLine={false}
                                tick={{ fill: "var(--muted)", fontSize: 11 }}
                                width={45}
                            />
                            <Tooltip
                                contentStyle={tooltip}
                                formatter={(v) => `${v} min`}
                            />
                            <Legend
                                iconType="plainline"
                                wrapperStyle={{ fontSize: 12, paddingTop: 20 }}
                            />
                            {focus !== "coding" && (
                                <Area
                                    type="monotone"
                                    dataKey="revision"
                                    name="Revision"
                                    stroke="#229ebd"
                                    strokeWidth={3}
                                    fill="url(#revision-fill)"
                                    activeDot={{ r: 6 }}
                                />
                            )}
                            {focus !== "revision" && (
                                <Line
                                    type="monotone"
                                    dataKey="coding"
                                    name="Coding"
                                    stroke="#fb8600"
                                    strokeWidth={2.5}
                                    dot={{ r: 3, fill: "#fb8600" }}
                                />
                            )}
                        </ComposedChart>
                    </ResponsiveContainer>
                    {revision + coding === 0 && (
                        <p className="chart-caption">
                            No completed sessions this week. Record revision or
                            coding time to build this chart.
                        </p>
                    )}
                </section>
                <section className="card daily-ring-card">
                    <div className="chart-heading">
                        <div>
                            <span className="section-index">
                                A LITTLE EVERY DAY
                            </span>
                            <h2>Your daily movement</h2>
                        </div>
                        <Link
                            href="/fitness"
                            className="icon-btn"
                            aria-label="Open activity"
                        >
                            <ArrowUpRight size={20} />
                        </Link>
                    </div>
                    <div className="daily-ring">
                        <ResponsiveContainer width="100%" height={240}>
                            <PieChart>
                                <Pie
                                    data={[
                                        {
                                            value: Math.min(
                                                p.steps,
                                                p.stepGoal,
                                            ),
                                        },
                                        {
                                            value: Math.max(
                                                0,
                                                p.stepGoal - p.steps,
                                            ),
                                        },
                                    ]}
                                    dataKey="value"
                                    innerRadius="73%"
                                    outerRadius="90%"
                                    startAngle={225}
                                    endAngle={-45}
                                    cornerRadius={10}
                                    paddingAngle={
                                        p.steps > 0 && p.steps < p.stepGoal
                                            ? 5
                                            : 0
                                    }
                                    stroke="none"
                                    isAnimationActive={false}
                                >
                                    <Cell fill="#229ebd" />
                                    <Cell fill="var(--border)" />
                                </Pie>
                            </PieChart>
                        </ResponsiveContainer>
                        <div>
                            <strong>{p.steps.toLocaleString()}</strong>
                            <span>of {p.stepGoal.toLocaleString()} steps</span>
                        </div>
                    </div>
                    <p className="chart-caption">
                        Your latest total for today, entered from your watch.
                    </p>
                    <Link className="btn" href="/fitness">
                        Update today's activity <ArrowUpRight size={15} />
                    </Link>
                </section>
            </div>
            <div className="insight-grid">
                <section className="card chart-panel">
                    <div className="chart-heading">
                        <div>
                            <span className="section-index">
                                ACADEMICS / TOPIC COMPLETION
                            </span>
                            <h2>Preparation by unit</h2>
                        </div>
                        <Link href="/manage/study-topics" className="text-link">
                            Topics <ArrowUpRight size={15} />
                        </Link>
                    </div>
                    <ResponsiveContainer width="100%" height={330}>
                        <BarChart
                            layout="vertical"
                            data={p.units.map((u) => ({
                                name: String(u.name),
                                completed: u.completed_topics,
                                remaining: u.topics - u.completed_topics,
                            }))}
                            margin={{ left: 0, right: 20 }}
                        >
                            <CartesianGrid
                                horizontal={false}
                                stroke="var(--border)"
                            />
                            <XAxis
                                type="number"
                                allowDecimals={false}
                                axisLine={false}
                                tickLine={false}
                            />
                            <YAxis
                                type="category"
                                dataKey="name"
                                width={150}
                                axisLine={false}
                                tickLine={false}
                                tick={{ fontSize: 11, fill: "var(--muted)" }}
                                tickFormatter={(v) =>
                                    String(v).length > 24
                                        ? String(v).slice(0, 22) + "…"
                                        : v
                                }
                            />
                            <Tooltip contentStyle={tooltip} />
                            <Legend
                                iconType="square"
                                wrapperStyle={{ fontSize: 11 }}
                            />
                            <Bar
                                name="Completed"
                                dataKey="completed"
                                stackId="topics"
                                fill="#229ebd"
                                maxBarSize={17}
                            />
                            <Bar
                                name="Remaining"
                                dataKey="remaining"
                                stackId="topics"
                                fill="#8fcae6"
                                radius={[0, 3, 3, 0]}
                                maxBarSize={17}
                            />
                        </BarChart>
                    </ResponsiveContainer>
                    {!topics && (
                        <p className="chart-caption">
                            Add topics to your units to track preparation.
                        </p>
                    )}
                </section>
                <section className="card chart-panel finance-overview">
                    <div className="chart-heading">
                        <div>
                            <span className="section-index">
                                FINANCE / THIS MONTH
                            </span>
                            <h2>Money in. Money out.</h2>
                        </div>
                        <Link href="/finance" className="text-link">
                            <ArrowUpRight size={17} />
                            <span className="sr-only">Open finances</span>
                        </Link>
                    </div>
                    <div className="balance-figure">
                        {money(p.finance.net_minor)}
                        <small>Net cash flow</small>
                    </div>
                    <ResponsiveContainer width="100%" height={230}>
                        <BarChart
                            data={[
                                {
                                    name: "Income",
                                    amount: p.finance.income_minor,
                                },
                                {
                                    name: "Expenses",
                                    amount: p.finance.expense_minor,
                                },
                            ]}
                            barSize={48}
                        >
                            <CartesianGrid
                                vertical={false}
                                stroke="var(--border)"
                            />
                            <XAxis
                                dataKey="name"
                                axisLine={false}
                                tickLine={false}
                            />
                            <YAxis hide />
                            <Tooltip
                                contentStyle={tooltip}
                                formatter={(v) => money(Number(v))}
                            />
                            <Bar
                                dataKey="amount"
                                name="KES"
                                fill="#229ebd"
                                radius={[4, 4, 0, 0]}
                            />
                        </BarChart>
                    </ResponsiveContainer>
                    <p className="chart-caption">
                        Transfers and debt principal are excluded.
                    </p>
                </section>
            </div>
            <div className="operational-grid">
                <section className="card">
                    <div className="chart-heading">
                        <h2>Today's agenda</h2>
                        <Link href="/planner" className="text-link">
                            Planner <ArrowUpRight size={15} />
                        </Link>
                    </div>
                    {p.agenda.length ? (
                        p.agenda.map((e, i) => (
                            <Link
                                className="ledger-line"
                                key={e.resource + e.id + i}
                                href={"/manage/" + e.resource}
                            >
                                <time>
                                    {new Date(e.starts_at).toLocaleTimeString(
                                        "en-KE",
                                        {
                                            hour: "2-digit",
                                            minute: "2-digit",
                                            timeZone: auth.user.timezone,
                                        },
                                    )}
                                </time>
                                <strong>{e.title}</strong>
                                <ArrowUpRight size={14} />
                            </Link>
                        ))
                    ) : (
                        <p className="empty-copy">
                            No scheduled commitments today.
                        </p>
                    )}
                    <div className="divider-heading">UPCOMING EXAMINATIONS</div>
                    {p.exams.length ? (
                        p.exams.map((e) => (
                            <Link
                                className="ledger-line"
                                key={e.id}
                                href="/manage/examinations"
                            >
                                <strong>{e.title}</strong>
                                <small>{localDate(String(e.starts_at))}</small>
                            </Link>
                        ))
                    ) : (
                        <p className="empty-copy">
                            Add exam dates to plan your revision.
                        </p>
                    )}
                </section>
                <section className="card">
                    <div className="chart-heading">
                        <h2>Tasks & routines</h2>
                        <Link href="/manage/tasks" className="text-link">
                            All tasks <ArrowUpRight size={15} />
                        </Link>
                    </div>
                    {p.tasks.map((t) => (
                        <Link
                            href="/manage/tasks"
                            key={t.id}
                            className="ledger-line"
                        >
                            <span className="task-check" />
                            <strong>{t.title}</strong>
                            <small>{t.due_on || t.priority}</small>
                        </Link>
                    ))}
                    {p.routines.map((r) => (
                        <button
                            key={r.id}
                            className="routine-checkin"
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
            </div>
            {p.notifications.length > 0 && (
                <section className="card">
                    <h2>Reminders</h2>
                    {p.notifications.map((n) => (
                        <p className="ledger-line" key={n.id}>
                            {n.data.message}
                        </p>
                    ))}
                </section>
            )}{" "}
        </Layout>
    );
}
function Metric({
    label,
    value,
    detail,
}: {
    label: string;
    value: string;
    detail: string;
}) {
    return (
        <div>
            <span>{label}</span>
            <strong>{value}</strong>
            <small>{detail}</small>
        </div>
    );
}
