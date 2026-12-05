import { FormEvent, useState } from "react";
import { Link, useForm, router } from "@inertiajs/react";
import {
    ResponsiveContainer,
    ComposedChart,
    Area,
    Line,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid,
    Legend,
} from "recharts";
import { Plus, Wallet } from "lucide-react";
import Layout from "../components/Layout";
import { money, Row, toMinor } from "../types";
type Props = {
    chart: { date: string; income: number; expenses: number }[];
    summary: {
        income_minor: number;
        expense_minor: number;
        net_minor: number;
        accounts: (Row & { balance_minor: number })[];
    };
    transactions: {
        data: Row[];
        links: { url: string | null; label: string }[];
    };
    categories: Row[];
    budgets: (Row & { spent_minor: number })[];
    debts: (Row & { outstanding_minor: number })[];
    goals: (Row & { contributed_minor: number })[];
    range: { from: string; to: string };
};
export default function Finance(p: Props) {
    const [open, setOpen] = useState(false);
    const [amount, setAmount] = useState("");
    const [error, setError] = useState("");
    const [reversing, setReversing] = useState<number | null>(null);
    const f = useForm({
        kind: "expense",
        financial_account_id: "",
        financial_category_id: "",
        target_account_id: "",
        debt_id: "",
        amount_minor: 0,
        date: new Date().toLocaleDateString("sv-SE", {
            timeZone: "Africa/Nairobi",
        }),
        description: "",
        payment_method: "",
        due_on: "",
        request_key: crypto.randomUUID(),
    });
    function submit(e: FormEvent) {
        e.preventDefault();
        try {
            const m = toMinor(amount);
            f.transform((d) => ({ ...d, amount_minor: m }));
            f.post("/finance/transactions", {
                onSuccess: () => {
                    setOpen(false);
                    setAmount("");
                    f.reset();
                    f.setData("request_key", crypto.randomUUID());
                },
            });
        } catch (e) {
            setError(String(e));
        }
    }
    return (
        <Layout
            title="Finances"
            subtitle="Accounts, spending and cash flow."
            actions={
                <button className="btn primary" onClick={() => setOpen(true)}>
                    <Plus size={16} />
                    Add transaction
                </button>
            }
        >
            <div className="tabs">
                {[
                    "financial-accounts",
                    "financial-categories",
                    "budgets",
                    "savings-goals",
                    "debt-repayment-schedules",
                ].map((k) => (
                    <Link key={k} href={"/manage/" + k}>
                        {k.replaceAll("-", " ")}
                    </Link>
                ))}
            </div>
            <div className="stats-grid">
                <section className="card">
                    <span className="eyebrow">INCOME</span>
                    <h2>{money(p.summary.income_minor)}</h2>
                </section>
                <section className="card">
                    <span className="eyebrow">EXPENSES</span>
                    <h2>{money(p.summary.expense_minor)}</h2>
                </section>
                <section className="card">
                    <span className="eyebrow">NET CASH FLOW</span>
                    <h2>{money(p.summary.net_minor)}</h2>
                </section>
                <section className="card">
                    <span className="eyebrow">ACCOUNT BALANCES</span>
                    <h2>
                        {money(
                            p.summary.accounts.reduce(
                                (s, a) => s + a.balance_minor,
                                0,
                            ),
                        )}
                    </h2>
                </section>
            </div>
            <section className="card chart-panel">
                <div className="chart-heading">
                    <div>
                        <span className="section-index">
                            CASH FLOW / SELECTED PERIOD
                        </span>
                        <h2>Income & expenditure</h2>
                    </div>
                    <span className="section-index">
                        {p.range.from} � {p.range.to}
                    </span>
                </div>
                <ResponsiveContainer width="100%" height={300}>
                    <ComposedChart data={p.chart}>
                        <CartesianGrid
                            vertical={false}
                            stroke="var(--border)"
                            strokeDasharray="3 5"
                        />
                        <XAxis
                            dataKey="date"
                            tick={{ fontSize: 11 }}
                            tickFormatter={(v) => String(v).slice(5)}
                        />
                        <YAxis
                            tick={{ fontSize: 11 }}
                            tickFormatter={(v) =>
                                Number(v) / 100 >= 1000
                                    ? `${Math.round(Number(v) / 100000)}k`
                                    : String(Number(v) / 100)
                            }
                            width={55}
                        />
                        <Tooltip
                            contentStyle={{
                                background: "var(--card)",
                                border: "1px solid var(--border)",
                            }}
                            formatter={(v) => money(Number(v))}
                        />
                        <Legend iconType="plainline" />
                        <Area
                            type="monotone"
                            dot={{ r: 3 }}
                            dataKey="income"
                            name="Income (KES)"
                            stroke="#229ebd"
                            fill="#229ebd"
                            fillOpacity={0.12}
                            strokeWidth={3}
                        />
                        <Line
                            type="monotone"
                            dataKey="expenses"
                            name="Expenses (KES)"
                            stroke="#fb8600"
                            strokeWidth={2.5}
                        />
                    </ComposedChart>
                </ResponsiveContainer>
                {!p.chart.length && (
                    <p className="chart-caption">
                        No transactions in this period.
                    </p>
                )}
            </section>
            <div className="account-grid">
                {p.summary.accounts.map((a) => (
                    <section className="account-card" key={a.id}>
                        <Wallet size={21} />
                        <span>{a.name}</span>
                        <strong>{money(a.balance_minor)}</strong>
                        <small>
                            Opening balance {money(Number(a.opening_minor))}
                        </small>
                    </section>
                ))}
            </div>
            <section className="card">
                <div className="card-title">
                    <h2>Transaction history</h2>
                    <form
                        className="row-actions"
                        onSubmit={(e) => {
                            e.preventDefault();
                            const d = new FormData(e.currentTarget);
                            router.get("/finance", {
                                from: d.get("from"),
                                to: d.get("to"),
                            });
                        }}
                    >
                        <input
                            aria-label="From date"
                            name="from"
                            type="date"
                            defaultValue={p.range.from}
                        />
                        <input
                            aria-label="To date"
                            name="to"
                            type="date"
                            defaultValue={p.range.to}
                        />
                        <button className="btn">Filter</button>
                    </form>
                </div>
                <div className="table-scroll">
                    <table>
                        <thead>
                            <tr>
                                <th>Date</th>
                                <th>Description</th>
                                <th>Type</th>
                                <th>Account</th>
                                <th>Amount</th>
                                <th>Correction</th>
                            </tr>
                        </thead>
                        <tbody>
                            {p.transactions.data.map((t) => (
                                <tr key={t.id}>
                                    <td>{t.date}</td>
                                    <td>{t.description || "—"}</td>
                                    <td>
                                        {t.kind}
                                        {t.reversal_of ? " · reversal" : ""}
                                    </td>
                                    <td>
                                        {
                                            p.summary.accounts.find(
                                                (a) =>
                                                    a.id ===
                                                    t.financial_account_id,
                                            )?.name
                                        }
                                    </td>
                                    <td
                                        className={
                                            Number(t.amount_minor) > 0
                                                ? "positive"
                                                : "negative"
                                        }
                                    >
                                        {money(Number(t.amount_minor))}
                                    </td>
                                    <td>
                                        {!t.reversal_of && (
                                            <button
                                                className="btn"
                                                onClick={() =>
                                                    setReversing(t.id)
                                                }
                                            >
                                                Reverse
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {!p.transactions.data.length && (
                        <div className="empty compact">
                            No transactions in this period. Add one when you're
                            ready.
                        </div>
                    )}
                </div>
                <div className="pagination">
                    {p.transactions.links.map((l, i) =>
                        l.url ? (
                            <Link key={i} href={l.url}>
                                {l.label
                                    .replaceAll("&laquo;", "«")
                                    .replaceAll("&raquo;", "»")}
                            </Link>
                        ) : null,
                    )}
                </div>
            </section>
            <div className="two-columns">
                <section className="card">
                    <div className="card-title">
                        <h2>Monthly budgets</h2>
                        <Link href="/manage/budgets" className="text-link">
                            Manage →
                        </Link>
                    </div>
                    {p.budgets.map((b) => (
                        <div className="budget-row" key={b.id}>
                            <strong>
                                {
                                    p.categories.find(
                                        (c) => c.id === b.financial_category_id,
                                    )?.name
                                }
                            </strong>
                            <span>
                                {money(b.spent_minor)} /{" "}
                                {money(Number(b.limit_minor))}
                            </span>
                            <div className="progress">
                                <i
                                    style={{
                                        width:
                                            Math.min(
                                                100,
                                                (b.spent_minor /
                                                    Number(b.limit_minor)) *
                                                    100,
                                            ) + "%",
                                    }}
                                />
                            </div>
                            {b.spent_minor > Number(b.limit_minor) && (
                                <small className="negative">
                                    Over budget by{" "}
                                    {money(
                                        b.spent_minor - Number(b.limit_minor),
                                    )}
                                </small>
                            )}
                        </div>
                    ))}
                    {!p.budgets.length && (
                        <p className="muted">
                            Set a spending limit for a category to see it here.
                        </p>
                    )}
                </section>
                <section className="card">
                    <div className="card-title">
                        <h2>Savings goals</h2>
                        <Link
                            href="/manage/savings-goals"
                            className="text-link"
                        >
                            Manage →
                        </Link>
                    </div>
                    {p.goals.map((g) => (
                        <div className="budget-row" key={g.id}>
                            <strong>{g.name}</strong>
                            <span>
                                {money(g.contributed_minor)} /{" "}
                                {money(Number(g.target_minor))}
                            </span>
                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    const data = new FormData(e.currentTarget);
                                    try {
                                        router.post("/finance/contributions", {
                                            savings_goal_id: g.id,
                                            amount_minor: toMinor(
                                                String(data.get("amount")),
                                            ),
                                            date: f.data.date,
                                            request_key: crypto.randomUUID(),
                                        });
                                    } catch (e) {
                                        setError(String(e));
                                    }
                                }}
                                className="row-actions"
                            >
                                <input
                                    name="amount"
                                    aria-label={"Contribution to " + g.name}
                                    placeholder="KES"
                                    inputMode="decimal"
                                    required
                                />
                                <button className="btn">Allocate</button>
                            </form>
                            <small>
                                Allocation only; use a transfer to move money.
                            </small>
                        </div>
                    ))}
                </section>
            </div>
            <section className="card">
                <h2>Borrowed & lent</h2>
                <p className="muted">
                    Record borrowing, lending and repayments using Add
                    transaction. These stay out of earned income and expenses.
                    Repayment schedules are plans; record actual payments with
                    Add transaction.
                </p>
                {p.debts.map((d) => (
                    <div className="suggestion" key={d.id}>
                        <strong>
                            {d.name} <small>({d.kind})</small>
                        </strong>
                        <span>
                            {money(d.outstanding_minor)} outstanding · due{" "}
                            {d.due_on || "not set"}
                        </span>
                    </div>
                ))}
                {!p.debts.length && (
                    <div className="empty compact">No debts recorded.</div>
                )}
            </section>
            {error && !open && <div className="error">{error}</div>}
            {reversing !== null && (
                <div className="modal-backdrop">
                    <div
                        className="modal"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Reverse transaction"
                    >
                        <h2>Reverse this transaction?</h2>
                        <p>
                            The original stays in your audit history. Transfers
                            reverse both sides together.
                        </p>
                        <div className="form-actions">
                            <button
                                className="btn"
                                onClick={() => setReversing(null)}
                            >
                                Cancel
                            </button>
                            <button
                                className="btn primary"
                                onClick={() =>
                                    router.post(
                                        `/finance/transactions/${reversing}/reverse`,
                                        { confirmation: "REVERSE" },
                                        {
                                            onSuccess: () => setReversing(null),
                                            onError: (e) => {
                                                setError(
                                                    Object.values(e).join(" "),
                                                );
                                                setReversing(null);
                                            },
                                        },
                                    )
                                }
                            >
                                Record reversal
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {open && (
                <div className="modal-backdrop">
                    <form
                        className="modal"
                        role="dialog"
                        aria-modal="true"
                        aria-label="Add transaction"
                        onSubmit={submit}
                    >
                        <h2>A quick money check-in.</h2>
                        <div className="form-grid">
                            <label>
                                Transaction type
                                <select
                                    value={f.data.kind}
                                    onChange={(e) =>
                                        f.setData({
                                            ...f.data,
                                            kind: e.target.value,
                                            financial_category_id: "",
                                        })
                                    }
                                >
                                    {[
                                        "income",
                                        "expense",
                                        "transfer",
                                        "borrowed",
                                        "lent",
                                        "borrowed-repayment",
                                        "lent-repayment",
                                    ].map((k) => (
                                        <option key={k}>{k}</option>
                                    ))}
                                </select>
                            </label>
                            <label>
                                Amount (KES)
                                <input
                                    inputMode="decimal"
                                    required
                                    value={amount}
                                    onChange={(e) => setAmount(e.target.value)}
                                />
                            </label>
                            <label>
                                Account
                                <select
                                    required
                                    value={f.data.financial_account_id}
                                    onChange={(e) =>
                                        f.setData(
                                            "financial_account_id",
                                            e.target.value,
                                        )
                                    }
                                >
                                    <option value="">Select account</option>
                                    {p.summary.accounts.map((a) => (
                                        <option key={a.id} value={a.id}>
                                            {a.name}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <label>
                                Date
                                <input
                                    type="date"
                                    value={f.data.date}
                                    onChange={(e) =>
                                        f.setData("date", e.target.value)
                                    }
                                />
                            </label>
                            {["income", "expense"].includes(f.data.kind) && (
                                <label>
                                    Category
                                    <select
                                        value={f.data.financial_category_id}
                                        onChange={(e) =>
                                            f.setData(
                                                "financial_category_id",
                                                e.target.value,
                                            )
                                        }
                                    >
                                        <option value="">Uncategorized</option>
                                        {p.categories
                                            .filter(
                                                (c) => c.kind === f.data.kind,
                                            )
                                            .map((c) => (
                                                <option key={c.id} value={c.id}>
                                                    {c.name}
                                                </option>
                                            ))}
                                    </select>
                                </label>
                            )}
                            {f.data.kind === "transfer" && (
                                <label>
                                    Destination account
                                    <select
                                        required
                                        value={f.data.target_account_id}
                                        onChange={(e) =>
                                            f.setData(
                                                "target_account_id",
                                                e.target.value,
                                            )
                                        }
                                    >
                                        <option value="">
                                            Select destination
                                        </option>
                                        {p.summary.accounts
                                            .filter(
                                                (a) =>
                                                    a.id !==
                                                    Number(
                                                        f.data
                                                            .financial_account_id,
                                                    ),
                                            )
                                            .map((a) => (
                                                <option key={a.id} value={a.id}>
                                                    {a.name}
                                                </option>
                                            ))}
                                    </select>
                                </label>
                            )}
                            {f.data.kind.endsWith("repayment") && (
                                <label>
                                    Debt
                                    <select
                                        required
                                        value={f.data.debt_id}
                                        onChange={(e) =>
                                            f.setData("debt_id", e.target.value)
                                        }
                                    >
                                        <option value="">Select debt</option>
                                        {p.debts
                                            .filter(
                                                (d) =>
                                                    f.data.kind ===
                                                    d.kind + "-repayment",
                                            )
                                            .map((d) => (
                                                <option key={d.id} value={d.id}>
                                                    {d.name} ·{" "}
                                                    {money(d.outstanding_minor)}
                                                </option>
                                            ))}
                                    </select>
                                </label>
                            )}
                            {["borrowed", "lent"].includes(f.data.kind) && (
                                <label>
                                    Repayment due
                                    <input
                                        type="date"
                                        value={f.data.due_on}
                                        onChange={(e) =>
                                            f.setData("due_on", e.target.value)
                                        }
                                    />
                                </label>
                            )}
                            <label>
                                Payment method
                                <input
                                    value={f.data.payment_method}
                                    onChange={(e) =>
                                        f.setData(
                                            "payment_method",
                                            e.target.value,
                                        )
                                    }
                                />
                            </label>
                            <label className="span-2">
                                Description / counterparty
                                <input
                                    value={f.data.description}
                                    onChange={(e) =>
                                        f.setData("description", e.target.value)
                                    }
                                />
                            </label>
                        </div>
                        {Object.values(f.errors).map((e) => (
                            <p className="error" key={e}>
                                {e}
                            </p>
                        ))}
                        {error && <p className="error">{error}</p>}
                        <div className="form-actions">
                            <button
                                className="btn"
                                type="button"
                                onClick={() => setOpen(false)}
                            >
                                Cancel
                            </button>
                            <button
                                disabled={f.processing}
                                className="btn primary"
                            >
                                Save transaction
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </Layout>
    );
}
