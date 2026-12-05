import { Head, useForm } from "@inertiajs/react";
export default function Login() {
    const f = useForm({ email: "", password: "", remember: false });
    return (
        <div className="login">
            <Head title="Welcome back" />
            <div className="login-story">
                <div className="brand">
                    LifeOS<span>°</span>
                </div>
                <div>
                    <span className="eyebrow">YOUR LIFE, WITH INTENTION</span>
                    <h1>
                        Make space
                        <br />
                        for what matters.
                    </h1>
                    <p>
                        Study with focus. Build with purpose.
                        <br />
                        Grow at your own pace.
                    </p>
                </div>
                <span>One day. One small step. Your own rhythm.</span>
            </div>
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    f.post("/login", { onFinish: () => f.reset("password") });
                }}
                className="login-form"
            >
                <span className="eyebrow">YOUR PERSONAL WORKSPACE</span>
                <h1>Welcome back.</h1>
                <p className="muted">A little clarity for the day ahead.</p>
                <label>
                    Email address
                    <input
                        type="email"
                        autoComplete="username"
                        required
                        value={f.data.email}
                        onChange={(e) => f.setData("email", e.target.value)}
                    />
                </label>
                <label>
                    Password
                    <input
                        type="password"
                        autoComplete="current-password"
                        required
                        value={f.data.password}
                        onChange={(e) => f.setData("password", e.target.value)}
                    />
                </label>
                <label className="check">
                    <input
                        type="checkbox"
                        checked={f.data.remember}
                        onChange={(e) =>
                            f.setData("remember", e.target.checked)
                        }
                    />
                    Keep me signed in on this device
                </label>
                {Object.values(f.errors).map((x) => (
                    <p className="error" key={x}>
                        {x}
                    </p>
                ))}
                <button className="btn primary" disabled={f.processing}>
                    Sign in to LifeOS ?
                </button>
                <p className="muted fine">
                    Private by design. Your workspace is yours.
                </p>
            </form>
        </div>
    );
}
