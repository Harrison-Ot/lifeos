import { useState } from "react";
import { useForm, router, usePage } from "@inertiajs/react";
import Layout from "../components/Layout";
type Preferences = {
    name: string;
    timezone: string;
    step_goal: number;
    quiet_start: string;
    quiet_end: string;
    date_format: string;
    time_format: string;
    study_start: string;
    study_end: string;
};
export default function Settings({
    preferences,
    token,
}: {
    preferences: Preferences;
    token?: string;
}) {
    const { csrfToken } = usePage<{ csrfToken: string }>().props;
    const f = useForm(preferences);
    const [password, setPassword] = useState("");
    const [sensitive, setSensitive] = useState(false);
    const [confirmation, setConfirmation] = useState("");
    const [errors, setErrors] = useState("");
    return (
        <Layout
            title="Your space, your preferences."
            subtitle="Set your rhythm and keep your data in your hands."
        >
            <div className="two-columns">
                <form
                    className="card"
                    onSubmit={(e) => {
                        e.preventDefault();
                        f.put("/settings");
                    }}
                >
                    <h2>Everyday preferences</h2>
                    {Object.entries(f.data).map(([key, value]) => (
                        <label key={key}>
                            {key.replaceAll("_", " ")}
                            <input
                                type={
                                    key === "step_goal"
                                        ? "number"
                                        : key.includes("quiet") ||
                                            key.includes("study")
                                          ? "time"
                                          : "text"
                                }
                                value={value}
                                onChange={(e) =>
                                    f.setData(
                                        key as keyof Preferences,
                                        e.target.value as never,
                                    )
                                }
                                required
                            />
                            {f.errors[key as keyof Preferences] && (
                                <span className="error">
                                    {f.errors[key as keyof Preferences]}
                                </span>
                            )}
                        </label>
                    ))}
                    <button className="btn primary" disabled={f.processing}>
                        Save preferences
                    </button>
                </form>
                <section className="card">
                    <h2>Android connection</h2>
                    <p className="muted">
                        Confirm your password to create a revocable companion
                        token. Paste it into the Android app. Tokens expire in
                        90 days. Use HTTPS outside local development.
                    </p>
                    <label>
                        Current password
                        <input
                            type="password"
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                    </label>
                    <button
                        className="btn primary"
                        onClick={() =>
                            router.post(
                                "/settings/tokens",
                                { password },
                                {
                                    onError: (e) =>
                                        setErrors(Object.values(e).join(" ")),
                                    onSuccess: () => setPassword(""),
                                },
                            )
                        }
                    >
                        Create companion token
                    </button>
                    {token && (
                        <div className="token">
                            <strong>Copy now; shown only once.</strong>
                            <code>{token}</code>
                        </div>
                    )}
                    <p className="fine muted">
                        Manage and revoke registered devices from Activity.
                    </p>
                    <h2>Export your records</h2>
                    <p className="muted">
                        Exports contain personal information. Keep downloaded
                        files somewhere private.
                    </p>
                    <form method="post" action="/settings/export">
                        <input type="hidden" name="_token" value={csrfToken} />
                        <input type="hidden" name="password" value={password} />
                        <input
                            type="hidden"
                            name="include_sensitive"
                            value={sensitive ? "1" : "0"}
                        />
                        <label className="check">
                            <input
                                type="checkbox"
                                checked={sensitive}
                                onChange={(e) => setSensitive(e.target.checked)}
                            />
                            Explicitly include private spiritual and wellness
                            records
                        </label>
                        <button className="btn">Download export</button>
                    </form>
                </section>
            </div>
            {errors && <div className="error">{errors}</div>}
            <section className="card danger-zone">
                <h2>Data deletion</h2>
                <p>
                    Enter your current password above before deleting activity
                    history or your account. Account deletion is permanent.
                </p>
                <button
                    className="btn"
                    onClick={() =>
                        router.delete("/settings/activity", {
                            data: { password },
                            onError: (e) =>
                                setErrors(Object.values(e).join(" ")),
                        })
                    }
                >
                    Delete activity history
                </button>
                <label>
                    Type DELETE MY ACCOUNT
                    <input
                        value={confirmation}
                        onChange={(e) => setConfirmation(e.target.value)}
                    />
                </label>
                <button
                    disabled={confirmation !== "DELETE MY ACCOUNT"}
                    className="btn danger"
                    onClick={() =>
                        router.delete("/settings/account", {
                            data: { password, confirmation },
                            onError: (e) =>
                                setErrors(Object.values(e).join(" ")),
                        })
                    }
                >
                    Permanently delete my account
                </button>
            </section>
        </Layout>
    );
}
