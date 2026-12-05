import { Head, useForm } from "@inertiajs/react";
export default function Setup() {
    const f = useForm({
        name: "Harrison",
        email: "",
        password: "",
        password_confirmation: "",
    });
    return (
        <div className="login">
            <Head title="Create your private workspace" />
            <div className="login-story">
                <div className="brand">
                    LifeOS<span>°</span>
                </div>
                <div>
                    <span className="eyebrow">YOUR LIFE, WITH INTENTION</span>
                    <h1>
                        A fresh start.
                        <br />
                        Your own rhythm.
                    </h1>
                    <p>
                        Set up your private account, then add your exam dates.
                        <br />
                        Your seven initial units are ready to personalize.
                    </p>
                </div>
                <span>Small steps. Meaningful growth.</span>
            </div>
            <form
                className="login-form"
                onSubmit={(e) => {
                    e.preventDefault();
                    f.post("/setup", {
                        onFinish: () =>
                            f.reset("password", "password_confirmation"),
                    });
                }}
            >
                <span className="eyebrow">LOCAL FIRST-TIME SETUP</span>
                <h1>Make yourself at home.</h1>
                <p className="muted">
                    Create the only account for this workspace.
                </p>
                <label>
                    Your name
                    <input
                        required
                        autoComplete="name"
                        value={f.data.name}
                        onChange={(e) => f.setData("name", e.target.value)}
                    />
                </label>
                <label>
                    Email address
                    <input
                        type="email"
                        required
                        autoComplete="username"
                        value={f.data.email}
                        onChange={(e) => f.setData("email", e.target.value)}
                    />
                </label>
                <label>
                    Password
                    <input
                        type="password"
                        required
                        minLength={12}
                        autoComplete="new-password"
                        value={f.data.password}
                        onChange={(e) => f.setData("password", e.target.value)}
                    />
                    <small>
                        At least 12 characters, including letters and numbers.
                    </small>
                </label>
                <label>
                    Confirm password
                    <input
                        type="password"
                        required
                        autoComplete="new-password"
                        value={f.data.password_confirmation}
                        onChange={(e) =>
                            f.setData("password_confirmation", e.target.value)
                        }
                    />
                </label>
                {Object.values(f.errors).map((e) => (
                    <p className="error" key={e}>
                        {e}
                    </p>
                ))}
                <button className="btn primary" disabled={f.processing}>
                    Create my workspace →
                </button>
            </form>
        </div>
    );
}
