import { useState, FormEvent } from "react";
import { usePage, useForm, router, Link } from "@inertiajs/react";
import {
    Plus,
    Search,
    Pencil,
    Trash2,
    X,
    Archive,
    RotateCcw,
} from "lucide-react";
import Layout from "../components/Layout";
import {
    Shared,
    Row,
    Field,
    label,
    money,
    localDate,
    asInstant,
    toMinor,
} from "../types";
type Props = {
    resource: string;
    records: {
        data: Row[];
        links: { url: string | null; label: string; active: boolean }[];
        total: number;
    };
    options: Record<string, { id: number; label: string }[]>;
    filters: { search?: string; status?: string };
};
export default function Resources({
    resource,
    records,
    options,
    filters,
}: Props) {
    const { modules } = usePage<Shared>().props;
    const spec = modules[resource];
    const [editing, setEditing] = useState<Row | null | undefined>(() => {
        const params = new URLSearchParams(window.location.search);
        return params.has("create")
            ? (Object.fromEntries(
                  [...params.entries()].filter(([k]) => k !== "create"),
              ) as unknown as Row)
            : undefined;
    });
    const [search, setSearch] = useState(filters.search || "");
    const [deleting, setDeleting] = useState<Row | null>(null);
    const [confirm, setConfirm] = useState("");
    const [deleteError, setDeleteError] = useState("");
    const columns = Object.entries(spec.fields)
        .filter(([, f]) => !["private", "text"].includes(f.type))
        .slice(0, 6);
    return (
        <Layout
            title={label(resource)}
            subtitle={`${spec.group} · ${records.total} records in your workspace`}
            actions={
                <button
                    className="btn primary"
                    onClick={() => setEditing(null)}
                >
                    <Plus size={16} />
                    Add {label(resource).replace(/s$/, "").toLowerCase()}
                </button>
            }
        >
            {resource === "semesters" && (
                <SemesterCopy semesters={records.data} />
            )}
            <section className="card resource-card">
                <div className="resource-toolbar">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            router.get(
                                "/manage/" + resource,
                                { search, status: filters.status },
                                { preserveState: true },
                            );
                        }}
                        className="search"
                    >
                        <Search size={17} />
                        <input
                            aria-label="Search records"
                            placeholder="Search your records…"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                        <button className="btn">Search</button>
                    </form>
                    {spec.fields.status && (
                        <select
                            aria-label="Filter by status"
                            value={filters.status || ""}
                            onChange={(e) =>
                                router.get("/manage/" + resource, {
                                    search,
                                    status: e.target.value,
                                })
                            }
                        >
                            <option value="">All statuses</option>
                            {spec.fields.status.options?.map((v) => (
                                <option key={v}>{v}</option>
                            ))}
                        </select>
                    )}
                </div>
                {records.data.length ? (
                    <div className="table-scroll">
                        <table>
                            <thead>
                                <tr>
                                    {columns.map(([key]) => (
                                        <th key={key}>{label(key)}</th>
                                    ))}
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {records.data.map((row) => (
                                    <tr key={row.id}>
                                        {columns.map(([key, field]) => (
                                            <td key={key}>
                                                {["ref", "debt"].includes(
                                                    field.type,
                                                ) ? (
                                                    options[key]?.find(
                                                        (v) =>
                                                            v.id === row[key],
                                                    )?.label || "—"
                                                ) : field.type === "bool" ? (
                                                    row[key] ? (
                                                        "Yes"
                                                    ) : (
                                                        "No"
                                                    )
                                                ) : field.type === "money" ? (
                                                    money(Number(row[key]))
                                                ) : field.type ===
                                                  "datetime" ? (
                                                    localDate(String(row[key]))
                                                ) : key === "status" ? (
                                                    <span
                                                        className={
                                                            "status " + row[key]
                                                        }
                                                    >
                                                        {row[key]}
                                                    </span>
                                                ) : (
                                                    String(row[key] ?? "—")
                                                )}
                                            </td>
                                        ))}
                                        <td>
                                            <div className="row-actions">
                                                <button
                                                    className="icon-btn"
                                                    aria-label={
                                                        "Edit " +
                                                        (row.name ||
                                                            row.title ||
                                                            "record")
                                                    }
                                                    onClick={() =>
                                                        setEditing(row)
                                                    }
                                                >
                                                    <Pencil size={15} />
                                                </button>
                                                {resource === "units" && (
                                                    <button
                                                        aria-label={
                                                            row.status ===
                                                            "archived"
                                                                ? "Restore unit"
                                                                : "Archive unit"
                                                        }
                                                        className="icon-btn"
                                                        onClick={() =>
                                                            router.put(
                                                                "/manage/units/" +
                                                                    row.id,
                                                                {
                                                                    ...row,
                                                                    status:
                                                                        row.status ===
                                                                        "archived"
                                                                            ? "active"
                                                                            : "archived",
                                                                },
                                                            )
                                                        }
                                                    >
                                                        {row.status ===
                                                        "archived" ? (
                                                            <RotateCcw
                                                                size={15}
                                                            />
                                                        ) : (
                                                            <Archive
                                                                size={15}
                                                            />
                                                        )}
                                                    </button>
                                                )}
                                                <button
                                                    className="icon-btn danger"
                                                    aria-label="Delete record"
                                                    onClick={() => {
                                                        setDeleting(row);
                                                        setConfirm("");
                                                        setDeleteError("");
                                                    }}
                                                >
                                                    <Trash2 size={15} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="empty">
                        <div className="empty-icon">
                            <Plus />
                        </div>
                        <h2>A fresh start.</h2>
                        <p>
                            Add your first record. You can edit the details at
                            any time.
                        </p>
                        <button
                            className="btn primary"
                            onClick={() => setEditing(null)}
                        >
                            Add a record
                        </button>
                    </div>
                )}
                <div className="pagination">
                    {records.links.map((l, i) =>
                        l.url ? (
                            <Link
                                key={i}
                                href={l.url}
                                className={l.active ? "selected" : ""}
                            >
                                {l.label
                                    .replaceAll("&laquo;", "«")
                                    .replaceAll("&raquo;", "»")}
                            </Link>
                        ) : null,
                    )}
                </div>
            </section>
            {editing !== undefined && (
                <Editor
                    key={editing?.id ?? "new"}
                    resource={resource}
                    fields={spec.fields}
                    row={editing}
                    options={options}
                    onClose={() => setEditing(undefined)}
                />
            )}{" "}
            {deleting && (
                <div className="modal-backdrop">
                    <form
                        role="dialog"
                        aria-modal="true"
                        aria-label="Confirm deletion"
                        className="modal"
                        onSubmit={(e) => {
                            e.preventDefault();
                            router.delete(
                                `/manage/${resource}/${deleting.id}`,
                                {
                                    data: { confirmation: confirm },
                                    onSuccess: () => setDeleting(null),
                                    onError: (errors) =>
                                        setDeleteError(
                                            Object.values(errors).join(" "),
                                        ),
                                },
                            );
                        }}
                    >
                        <h2>Delete this record?</h2>
                        <p>
                            Consider archiving records with history. This action
                            permanently removes this record.
                        </p>
                        <label>
                            Type DELETE to confirm
                            <input
                                value={confirm}
                                onChange={(e) => setConfirm(e.target.value)}
                                required
                            />
                        </label>
                        {deleteError && <p className="error">{deleteError}</p>}
                        <div className="form-actions">
                            <button
                                type="button"
                                className="btn"
                                onClick={() => setDeleting(null)}
                            >
                                Cancel
                            </button>
                            <button
                                className="btn danger"
                                disabled={confirm !== "DELETE"}
                            >
                                Delete record
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </Layout>
    );
}
function Editor({
    resource,
    fields,
    row,
    options,
    onClose,
}: {
    resource: string;
    fields: Record<string, Field>;
    row: Row | null;
    options: Props["options"];
    onClose: () => void;
}) {
    const initial: Record<string, string | boolean> = {};
    for (const [k, f] of Object.entries(fields)) {
        const v = row?.[k];
        initial[k] =
            f.type === "bool"
                ? Boolean(v)
                : v != null
                  ? f.type === "datetime"
                      ? String(v).includes("Z") || String(v).includes("+")
                          ? new Date(asInstant(String(v)))
                                .toLocaleString("sv-SE", {
                                    timeZone: "Africa/Nairobi",
                                })
                                .replace(" ", "T")
                                .slice(0, 16)
                          : String(v)
                      : f.type === "time"
                        ? String(v).slice(0, 5)
                        : f.type === "money"
                          ? (Number(v) / 100).toFixed(2)
                          : String(v)
                  : f.type === "select"
                    ? f.options?.[0] || ""
                    : "";
    }
    const form = useForm(initial);
    const [localError, setLocalError] = useState("");
    function submit(e: FormEvent) {
        e.preventDefault();
        try {
            form.transform((data) =>
                Object.fromEntries(
                    Object.entries(data).map(([k, v]) => [
                        k,
                        fields[k].type === "money" ? toMinor(String(v)) : v,
                    ]),
                ),
            );
            const opts = { onSuccess: onClose, preserveScroll: true };
            if (row?.id) form.put(`/manage/${resource}/${row.id}`, opts);
            else form.post("/manage/" + resource, opts);
        } catch (e) {
            setLocalError(String(e));
        }
    }
    return (
        <div className="modal-backdrop">
            <form
                role="dialog"
                aria-modal="true"
                aria-label={row ? "Edit record" : "Add record"}
                className="modal wide"
                onSubmit={submit}
            >
                <div className="card-title">
                    <h2>
                        {row ? "Edit" : "Add"} {label(resource).toLowerCase()}
                    </h2>
                    <button
                        type="button"
                        className="icon-btn"
                        onClick={onClose}
                        aria-label="Close"
                    >
                        <X size={20} />
                    </button>
                </div>
                <div className="form-grid">
                    {Object.entries(fields).map(([key, f]) => (
                        <label
                            key={key}
                            className={
                                ["text", "private"].includes(f.type)
                                    ? "span-2"
                                    : ""
                            }
                        >
                            {label(key)}{" "}
                            {f.required && <span className="required">*</span>}
                            {f.type === "select" ||
                            ["ref", "debt"].includes(f.type) ? (
                                <select
                                    value={String(form.data[key])}
                                    required={f.required}
                                    onChange={(e) =>
                                        form.setData(key, e.target.value)
                                    }
                                >
                                    {["ref", "debt"].includes(f.type) && (
                                        <option value="">Choose…</option>
                                    )}
                                    {f.type === "select"
                                        ? f.options?.map((o) => (
                                              <option key={o} value={o}>
                                                  {label(o)}
                                              </option>
                                          ))
                                        : options[key]?.map((o) => (
                                              <option key={o.id} value={o.id}>
                                                  {o.label}
                                              </option>
                                          ))}
                                </select>
                            ) : ["text", "private"].includes(f.type) ? (
                                <textarea
                                    rows={4}
                                    value={String(form.data[key])}
                                    required={f.required}
                                    onChange={(e) =>
                                        form.setData(key, e.target.value)
                                    }
                                />
                            ) : f.type === "bool" ? (
                                <input
                                    type="checkbox"
                                    checked={Boolean(form.data[key])}
                                    onChange={(e) =>
                                        form.setData(key, e.target.checked)
                                    }
                                />
                            ) : (
                                <input
                                    type={
                                        f.type === "datetime"
                                            ? "datetime-local"
                                            : f.type === "money"
                                              ? "text"
                                              : f.type === "int"
                                                ? "number"
                                                : [
                                                        "date",
                                                        "time",
                                                        "url",
                                                    ].includes(f.type)
                                                  ? f.type
                                                  : "text"
                                    }
                                    inputMode={
                                        f.type === "money"
                                            ? "decimal"
                                            : undefined
                                    }
                                    value={String(form.data[key])}
                                    required={f.required}
                                    onChange={(e) =>
                                        form.setData(key, e.target.value)
                                    }
                                />
                            )}{" "}
                            {f.type === "private" && (
                                <small>
                                    Encrypted and private. Excluded from
                                    dashboard previews.
                                </small>
                            )}
                            {key === "remind_before_minutes" && (
                                <small>
                                    Leave blank for 24 hours before exams or 30
                                    minutes before other events. Enter 0 to
                                    disable.
                                </small>
                            )}
                            {key === "days" && (
                                <small>
                                    Comma-separated days:
                                    Mon,Tue,Wed,Thu,Fri,Sat,Sun
                                </small>
                            )}
                            {form.errors[key] && (
                                <span className="error">
                                    {form.errors[key]}
                                </span>
                            )}
                        </label>
                    ))}
                </div>
                {localError && <p className="error">{localError}</p>}
                <div className="form-actions">
                    <button type="button" className="btn" onClick={onClose}>
                        Cancel
                    </button>
                    <button className="btn primary" disabled={form.processing}>
                        Save record
                    </button>
                </div>
            </form>
        </div>
    );
}

function SemesterCopy({ semesters }: { semesters: Row[] }) {
    const f = useForm({
        source_id: "",
        target_id: "",
        copy_lectures: false,
        request_key: crypto.randomUUID(),
    });
    return (
        <details className="card">
            <summary>Copy units and topics into a new semester</summary>
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    f.post("/semesters/copy", {
                        onSuccess: () =>
                            f.setData("request_key", crypto.randomUUID()),
                    });
                }}
            >
                <div className="form-grid">
                    <label>
                        Source semester
                        <select
                            required
                            value={f.data.source_id}
                            onChange={(e) =>
                                f.setData("source_id", e.target.value)
                            }
                        >
                            <option value="">Choose...</option>
                            {semesters.map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.name}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label>
                        Target semester
                        <select
                            required
                            value={f.data.target_id}
                            onChange={(e) =>
                                f.setData("target_id", e.target.value)
                            }
                        >
                            <option value="">Choose...</option>
                            {semesters.map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.name}
                                </option>
                            ))}
                        </select>
                    </label>
                </div>
                <label className="check">
                    <input
                        type="checkbox"
                        checked={f.data.copy_lectures}
                        onChange={(e) =>
                            f.setData("copy_lectures", e.target.checked)
                        }
                    />
                    Copy lecture schedules shifted by semester start dates
                </label>
                <p className="muted">
                    Conflicting lecture schedules prevent the entire copy.
                    Existing commitments are preserved.
                </p>
                {Object.values(f.errors).map((e) => (
                    <p className="error" key={e}>
                        {e}
                    </p>
                ))}
                <button disabled={f.processing} className="btn primary">
                    Copy selected semester
                </button>
            </form>
        </details>
    );
}
