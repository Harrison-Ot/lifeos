import { router } from "@inertiajs/react";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
    LineChart,
    Line,
    CartesianGrid,
} from "recharts";
import Layout from "../components/Layout";
import { Row } from "../types";
type Props = {
    learning: (Row & { topics: number; completed_topics: number })[];
    month: string;
    units: (Row & {
        topics: number;
        completed: number;
        revision_minutes: number;
    })[];
    projects: (Row & {
        tasks: number;
        completed: number;
        milestones: number;
        coding_minutes: number;
    })[];
    wellness: {
        date: string;
        sleep_minutes: number;
        exercise_minutes: number;
        mood: string;
    }[];
    activity: { date: string; steps: number }[];
};
export default function Reports(p: Props) {
    return (
        <Layout
            title="Reports"
            subtitle="Study, development, wellbeing and movement."
            actions={
                <input
                    type="month"
                    aria-label="Report month"
                    value={p.month}
                    onChange={(e) =>
                        router.get("/reports", { month: e.target.value })
                    }
                />
            }
        >
            <div className="two-columns reports-grid">
                <section className="card">
                    <h2>Academic revision · minutes</h2>
                    <ResponsiveContainer width="100%" height={340}>
                        <BarChart
                            data={p.units}
                            layout="vertical"
                            margin={{ left: 15, right: 20 }}
                        >
                            <XAxis type="number" />
                            <YAxis
                                type="category"
                                dataKey="name"
                                width={140}
                                tick={{ fontSize: 9 }}
                            />
                            <Tooltip />
                            <Bar
                                dataKey="revision_minutes"
                                fill="#229ebd"
                                radius={3}
                            />
                        </BarChart>
                    </ResponsiveContainer>
                    {p.units.map((u) => (
                        <div className="suggestion" key={u.id}>
                            <span>{u.name}</span>
                            <strong>
                                {u.completed}/{u.topics} topics
                            </strong>
                        </div>
                    ))}
                </section>
                <section className="card">
                    <h2>Engineering projects</h2>
                    {p.projects.map((x) => (
                        <div className="budget-row" key={x.id}>
                            <strong>{x.name}</strong>
                            <span>
                                {(x.coding_minutes / 60).toFixed(1)} coding
                                hours · {x.completed}/{x.tasks} tasks ·{" "}
                                {x.milestones} milestones completed
                            </span>
                            <div className="progress">
                                <i
                                    style={{
                                        width:
                                            (x.tasks
                                                ? (x.completed / x.tasks) * 100
                                                : 0) + "%",
                                    }}
                                />
                            </div>
                        </div>
                    ))}
                    {!p.projects.length && (
                        <div className="empty">
                            Add a project and coding sessions to see your
                            progress.
                        </div>
                    )}
                </section>
                <section className="card">
                    <h2>Sleep & exercise · minutes</h2>
                    <p className="muted fine">
                        Private wellness trends. Journal contents stay in your
                        journal.
                    </p>
                    <ResponsiveContainer width="100%" height={320}>
                        <LineChart data={p.wellness}>
                            <CartesianGrid
                                stroke="var(--border)"
                                vertical={false}
                            />
                            <XAxis dataKey="date" tick={{ fontSize: 9 }} />
                            <Tooltip />
                            <Line
                                dataKey="sleep_minutes"
                                stroke="#229ebd"
                                strokeWidth={3}
                                connectNulls={false}
                            />
                            <Line
                                dataKey="exercise_minutes"
                                stroke="#fb8600"
                                connectNulls={false}
                            />
                        </LineChart>
                    </ResponsiveContainer>
                    {!p.wellness.length && (
                        <div className="empty compact">
                            No wellness check-ins for this month.
                        </div>
                    )}
                </section>
                <section className="card">
                    <h2>Daily walking · steps</h2>
                    <ResponsiveContainer width="100%" height={320}>
                        <BarChart data={p.activity}>
                            <XAxis dataKey="date" tick={{ fontSize: 9 }} />
                            <Tooltip />
                            <Bar dataKey="steps" fill="#229ebd" radius={3} />
                        </BarChart>
                    </ResponsiveContainer>
                    {!p.activity.length && (
                        <div className="empty compact">
                            No synchronized activity in this month.
                        </div>
                    )}
                </section>
                <section className="card">
                    <h2>Learning goals</h2>
                    {p.learning.map((goal) => (
                        <div className="budget-row" key={goal.id}>
                            <strong>{goal.title}</strong>
                            <span>
                                {goal.completed_topics}/{goal.topics} topics
                                completed · {goal.weekly_target_minutes} minutes
                                weekly target
                            </span>
                            <div className="progress">
                                <i
                                    style={{
                                        width:
                                            (goal.topics
                                                ? (goal.completed_topics /
                                                      goal.topics) *
                                                  100
                                                : 0) + "%",
                                    }}
                                />
                            </div>
                        </div>
                    ))}
                    {!p.learning.length && (
                        <p className="muted fine">
                            Add a learning goal and topics to track your
                            progress here.
                        </p>
                    )}
                </section>
            </div>
        </Layout>
    );
}
