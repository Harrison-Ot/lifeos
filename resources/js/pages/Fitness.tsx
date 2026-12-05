import { router, Link } from "@inertiajs/react";
import { Footprints, Smartphone } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, Tooltip } from "recharts";
import Layout from "../components/Layout";
import { Row } from "../types";
export default function Fitness({
    history,
    devices,
    goal,
}: {
    history: { date: string; steps: number }[];
    devices: Row[];
    goal: number;
}) {
    return (
        <Layout
            title="A little movement, every day."
            subtitle="Walking history from your connected Android device."
            actions={
                <Link className="btn primary" href="/settings">
                    Connect a device
                </Link>
            }
        >
            <div className="stats-grid">
                <section className="card">
                    <Footprints />
                    <h2>
                        {Number(history[0]?.steps || 0).toLocaleString()} steps
                    </h2>
                    <span className="muted">
                        Latest recorded day ·{" "}
                        {history[0]?.date || "No activity yet"}
                    </span>
                </section>
                <section className="card">
                    <span className="eyebrow">DAILY GOAL</span>
                    <h2>{goal.toLocaleString()}</h2>
                    <Link href="/settings" className="text-link">
                        Edit goal →
                    </Link>
                </section>
                <section className="card">
                    <span className="eyebrow">LAST 7 RECORDED DAYS</span>
                    <h2>
                        {history
                            .slice(0, 7)
                            .reduce((a, b) => a + Number(b.steps), 0)
                            .toLocaleString()}
                    </h2>
                    <span className="muted">steps</span>
                </section>
                <section className="card">
                    <span className="eyebrow">DISTANCE ESTIMATE</span>
                    <h2>
                        {(
                            (Number(history[0]?.steps || 0) * 0.75) /
                            1000
                        ).toFixed(2)}{" "}
                        km
                    </h2>
                    <span className="muted">Estimated at 0.75 m per step</span>
                </section>
            </div>
            <section className="card">
                <h2>Your walking rhythm</h2>
                <ResponsiveContainer width="100%" height={260}>
                    <BarChart data={[...history].reverse()}>
                        <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Bar
                            dataKey="steps"
                            fill="#229ebd"
                            radius={[4, 4, 0, 0]}
                        />
                    </BarChart>
                </ResponsiveContainer>
                {!history.length && (
                    <div className="empty compact">
                        Connect the Android companion and grant activity
                        permissions to sync your steps.
                    </div>
                )}
            </section>
            <section className="card">
                <h2>Connected devices</h2>
                {devices.map((d) => (
                    <div className="suggestion" key={d.id}>
                        <Smartphone size={22} />
                        <div>
                            <h3>{d.name}</h3>
                            <small>
                                {d.revoked_at
                                    ? "Revoked"
                                    : `Last sync: ${d.last_sync_at || "Not synced yet"}`}
                            </small>
                        </div>
                        {!d.revoked_at && (
                            <button
                                className="btn danger"
                                onClick={() =>
                                    router.delete("/settings/devices/" + d.id)
                                }
                            >
                                Revoke access
                            </button>
                        )}
                    </div>
                ))}
            </section>
            <section className="card">
                <h2>About your activity data</h2>
                <p className="muted">
                    Health Connect requires a source that records steps. Sensor
                    availability and Android background limits vary by phone.
                    Daily totals use the highest source total rather than adding
                    overlapping sources. Distance is an estimate. Missing days
                    are not assumed to be zero.
                </p>
            </section>
        </Layout>
    );
}
