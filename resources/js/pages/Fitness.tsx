import { useState } from "react";
import { useForm, Link, router } from "@inertiajs/react";
import {
    ResponsiveContainer,
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ReferenceLine,
    Brush,
} from "recharts";
import Layout from "../components/Layout";
import LifestylePanel, {
    LifestyleDay,
    HealthProfile,
} from "../components/LifestylePanel";
type Day = { date: string; steps: number };
export default function Fitness({
    today,
    goal,
    history,
    lifestyle,
    healthProfile,
}: {
    today: string;
    goal: number;
    history: Day[];
    lifestyle: LifestyleDay[];
    healthProfile: HealthProfile | null;
}) {
    const [range, setRange] = useState(30);
    const f = useForm({
        date: today,
        steps: String(history.find((d) => d.date === today)?.steps ?? ""),
    });
    const cutoff = new Date(today + "T12:00:00");
    cutoff.setDate(cutoff.getDate() - range + 1);
    const days = Array.from({ length: range }, (_, i) => {
        const d = new Date(cutoff);
        d.setDate(d.getDate() + i);
        const date = d.toLocaleDateString("sv-SE");
        return {
            date,
            steps: history.find((x) => x.date === date)?.steps ?? null,
        };
    });
    const logged = days.filter((d) => d.steps !== null);
    const total = logged.reduce((n, d) => n + Number(d.steps), 0);
    const met = logged.filter((d) => Number(d.steps) >= goal).length;
    return (
        <Layout
            title="Activity"
            subtitle="Strength, food, water and daily movement."
            actions={
                <Link href="/settings" className="btn">
                    Edit daily goal
                </Link>
            }
        >
            <div className="editorial-heading">
                <span className="section-index">
                    ACTIVITY / YOUR DAILY RECORD
                </span>
                <h2>
                    Strength, food & movement<span>.</span>
                </h2>
            </div>
            <LifestylePanel
                today={today}
                history={lifestyle}
                profile={healthProfile}
            />
            <div className="chart-heading" id="walking">
                <div>
                    <span className="section-index">
                        WALKING / YOUR ITEL WATCH
                    </span>
                    <h2>Daily walking totals</h2>
                </div>
            </div>
            <div className="metric-strip">
                <div>
                    <span>Recorded steps</span>
                    <strong>{total.toLocaleString()}</strong>
                    <small>Selected {range}-day period</small>
                </div>
                <div>
                    <span>Daily average</span>
                    <strong>
                        {logged.length
                            ? Math.round(total / logged.length).toLocaleString()
                            : "—"}
                    </strong>
                    <small>Across recorded days only</small>
                </div>
                <div>
                    <span>Goal reached</span>
                    <strong>
                        {met}
                        <small> days</small>
                    </strong>
                    <small>Of {logged.length} recorded days</small>
                </div>
                <div>
                    <span>Daily goal</span>
                    <strong>{goal.toLocaleString()}</strong>
                    <small>Steps per day</small>
                </div>
            </div>
            <section className="card chart-panel">
                <div className="chart-heading">
                    <div>
                        <span className="section-index">
                            ACTIVITY / DAILY STEPS
                        </span>
                        <h2>Walking history</h2>
                    </div>
                    <div className="segmented">
                        {[14, 30, 90].map((n) => (
                            <button
                                aria-pressed={range === n}
                                key={n}
                                onClick={() => setRange(n)}
                            >
                                {n} days
                            </button>
                        ))}
                    </div>
                </div>
                <ResponsiveContainer width="100%" height={340}>
                    <AreaChart
                        data={days}
                        margin={{ top: 25, right: 25, left: 0, bottom: 10 }}
                    >
                        <defs>
                            <linearGradient
                                id="steps-fill"
                                x1="0"
                                y1="0"
                                x2="0"
                                y2="1"
                            >
                                <stop
                                    offset="0%"
                                    stopColor="#229ebd"
                                    stopOpacity={0.3}
                                />
                                <stop
                                    offset="100%"
                                    stopColor="#229ebd"
                                    stopOpacity={0}
                                />
                            </linearGradient>
                        </defs>
                        <CartesianGrid
                            vertical={false}
                            stroke="var(--border)"
                            strokeDasharray="3 5"
                        />
                        <XAxis
                            dataKey="date"
                            tickFormatter={(v) => String(v).slice(5)}
                            tick={{ fontSize: 11 }}
                            minTickGap={25}
                        />
                        <YAxis tick={{ fontSize: 11 }} width={48} />
                        <Tooltip
                            contentStyle={{
                                background: "var(--card)",
                                border: "1px solid var(--border)",
                            }}
                            formatter={(v) =>
                                Number(v).toLocaleString() + " steps"
                            }
                        />
                        <ReferenceLine
                            y={goal}
                            stroke="#fb8600"
                            strokeDasharray="5 5"
                            label={{
                                value: "Daily goal",
                                position: "insideTopRight",
                                fill: "#b76200",
                                fontSize: 11,
                            }}
                        />
                        <Area
                            type="monotone"
                            dataKey="steps"
                            name="Steps"
                            stroke="#229ebd"
                            strokeWidth={3}
                            fill="url(#steps-fill)"
                            connectNulls={false}
                            dot={{ r: 3, fill: "#229ebd", strokeWidth: 0 }}
                        />
                        <Brush
                            dataKey="date"
                            height={20}
                            stroke="#229ebd"
                            tickFormatter={(v) => String(v).slice(5)}
                        />
                    </AreaChart>
                </ResponsiveContainer>
                <p className="chart-caption">
                    Missing days are left blank. Entering a new total for the
                    same date replaces the earlier number.
                </p>
            </section>
            <div className="step-entry-grid">
                <form
                    className="card"
                    onSubmit={(e) => {
                        e.preventDefault();
                        f.post("/fitness", { preserveScroll: true });
                    }}
                >
                    <span className="section-index">DAILY CHECK-IN</span>
                    <h2>Enter your watch total</h2>
                    <label>
                        Date
                        <input
                            type="date"
                            required
                            max={today}
                            value={f.data.date}
                            onChange={(e) =>
                                f.setData({
                                    date: e.target.value,
                                    steps: String(
                                        history.find(
                                            (d) => d.date === e.target.value,
                                        )?.steps ?? "",
                                    ),
                                })
                            }
                        />
                    </label>
                    <label>
                        Steps
                        <input
                            type="number"
                            min="0"
                            max="200000"
                            required
                            inputMode="numeric"
                            value={f.data.steps}
                            onChange={(e) => f.setData("steps", e.target.value)}
                        />
                    </label>
                    {Object.values(f.errors).map((e) => (
                        <p className="error" key={e}>
                            {e}
                        </p>
                    ))}
                    <button className="btn primary" disabled={f.processing}>
                        Save daily steps
                    </button>
                </form>
                <section className="card">
                    <div className="chart-heading">
                        <h2>Recorded days</h2>
                        <span className="section-index">LATEST FIRST</span>
                    </div>
                    <div className="step-history">
                        {history.slice(0, 90).map((d) => (
                            <div className="ledger-line" key={d.date}>
                                <time>{d.date}</time>
                                <strong>
                                    {Number(d.steps).toLocaleString()}
                                </strong>
                                <button
                                    className="text-link"
                                    onClick={() =>
                                        f.setData({
                                            date: d.date,
                                            steps: String(d.steps),
                                        })
                                    }
                                >
                                    Edit
                                </button>
                                <button
                                    className="icon-btn danger"
                                    aria-label={"Delete steps for " + d.date}
                                    onClick={() => {
                                        if (
                                            confirm(
                                                "Delete this daily step record?",
                                            )
                                        )
                                            router.delete(
                                                "/fitness/" + d.date,
                                                {
                                                    data: {
                                                        confirmation: "DELETE",
                                                    },
                                                    preserveScroll: true,
                                                },
                                            );
                                    }}
                                >
                                    ×
                                </button>
                            </div>
                        ))}
                        {!history.length && (
                            <p className="empty-copy">
                                No totals recorded yet. Add the number shown on
                                your watch.
                            </p>
                        )}
                    </div>
                </section>
            </div>
        </Layout>
    );
}
