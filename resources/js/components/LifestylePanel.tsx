import { useState } from "react";
import { router, useForm } from "@inertiajs/react";
import {
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell,
    ComposedChart,
    Bar,
    Line,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid,
    Legend,
} from "recharts";

export type LifestyleDay = {
    date: string;
    pushups: number | null;
    best_set: number | null;
    squats: number | null;
    plank_seconds: number | null;
    movement_minutes: number | null;
    water_ml: number | null;
    weight_kg: string | null;
    breakfast: string | null;
    lunch: string | null;
    dinner: string | null;
    snacks: string | null;
};
export type HealthProfile = {
    pushup_target: number;
    pushup_baseline: number | null;
    water_target_ml: number;
    weekly_movement_target: number;
    starting_weight_kg: string | null;
    goal: string;
    water_times: string | string[] | null;
};
const sources = {
    protein: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5477153/",
    gain: "https://www.nhs.uk/live-well/healthy-weight/managing-your-weight/healthy-ways-to-gain-weight/",
    water: "https://www.nhs.uk/live-well/eat-well/food-guidelines-and-food-labels/water-drinks-nutrition/",
    plate: "https://www.canada.ca/en/health-canada/services/food-guide/eating-support/cooking/make-healthy-meals-plate.html",
    movement: "https://www.who.int/initiatives/behealthy/physical-activity/",
    strength: "https://www.nhs.uk/live-well/exercise/strength-exercises/",
    diet: "https://www.who.int/news-room/fact-sheets/detail/healthy-diet",
    sleep: "https://www.nhs.uk/conditions/insomnia/",
};
export default function LifestylePanel({
    today,
    history,
    profile,
}: {
    today: string;
    history: LifestyleDay[];
    profile: HealthProfile | null;
}) {
    const [date, setDate] = useState(today);
    const day = history.find((d) => d.date === date);
    const targets = profile ?? {
        pushup_target: 30,
        pushup_baseline: null,
        water_target_ml: 2000,
        weekly_movement_target: 150,
        starting_weight_kg: null,
        goal: "strength",
        water_times: null,
    };
    const start = new Date(date + "T12:00:00");
    start.setDate(start.getDate() - 6);
    const from = start.toLocaleDateString("sv-SE");
    const week = history.filter((d) => d.date >= from && d.date <= date);
    const minutes = week.reduce((n, d) => n + (d.movement_minutes ?? 0), 0);
    const weight =
        day?.weight_kg ??
        [...history].reverse().find((d) => d.weight_kg !== null)?.weight_kg ??
        targets.starting_weight_kg;
    return (
        <div className="lifestyle">
            <nav className="tabs health-nav">
                <a href="#strength">Strength</a>
                <a href="#hydration">Water</a>
                <a href="#nutrition">Food & weight</a>
                <a href="#walking">Walking</a>
                <a href="#healthy-habits">Healthy habits</a>
            </nav>
            <div className="chart-heading">
                <div>
                    <span className="section-index">
                        PERSONAL GOALS / NOT A MEDICAL FITNESS SCORE
                    </span>
                    <h2>Strength, fuel & recovery</h2>
                </div>
                <label className="health-date">
                    Check-in date
                    <input
                        type="date"
                        max={today}
                        value={date}
                        onChange={(e) =>
                            e.target.value && setDate(e.target.value)
                        }
                    />
                </label>
            </div>
            <div className="health-gauges">
                <Gauge
                    title="Best push-up set"
                    value={day?.best_set ?? null}
                    target={targets.pushup_target}
                    unit="reps"
                    note={
                        targets.pushup_baseline !== null
                            ? `Starting reference: ${targets.pushup_baseline} reps. Your next target is editable.`
                            : "Choose a target based on comfortable, controlled form."
                    }
                />
                <Gauge
                    title="Water recorded"
                    value={day?.water_ml ?? null}
                    target={targets.water_target_ml}
                    unit="ml"
                    note="A tracking goal, not a fixed prescription. Other fluids and food also contribute."
                />
                <Gauge
                    title="Movement this week"
                    value={
                        week.some((d) => d.movement_minutes !== null)
                            ? minutes
                            : null
                    }
                    target={targets.weekly_movement_target}
                    unit="min"
                    note="Moderate aerobic minutes over seven days ending on the selected date; repetitions are tracked separately."
                />
            </div>
            <DayForms
                key={date}
                date={date}
                day={day}
                times={
                    Array.isArray(targets.water_times)
                        ? targets.water_times
                        : targets.water_times
                          ? JSON.parse(targets.water_times)
                          : [
                                "08:00",
                                "10:00",
                                "12:00",
                                "14:00",
                                "16:00",
                                "18:00",
                            ]
                }
            />
            <section className="card chart-panel">
                <div className="chart-heading">
                    <div>
                        <span className="section-index">
                            STRENGTH / LAST 30 RECORDED DAYS
                        </span>
                        <h2>Total work and your best set</h2>
                    </div>
                </div>
                <ResponsiveContainer width="100%" height={290}>
                    <ComposedChart
                        data={history
                            .filter(
                                (d) =>
                                    d.pushups !== null || d.best_set !== null,
                            )
                            .slice(-30)}
                    >
                        <CartesianGrid
                            vertical={false}
                            stroke="var(--border)"
                        />
                        <XAxis
                            dataKey="date"
                            tickFormatter={(v) => String(v).slice(5)}
                            tick={{ fontSize: 11 }}
                        />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                        <Tooltip
                            contentStyle={{
                                background: "var(--card)",
                                border: "1px solid var(--border)",
                            }}
                        />
                        <Legend iconType="plainline" />
                        <Bar
                            dataKey="pushups"
                            name="Total push-ups"
                            fill="#8fcae6"
                            maxBarSize={25}
                        />
                        <Line
                            dataKey="best_set"
                            name="Best single set"
                            stroke="#229ebd"
                            strokeWidth={3}
                            connectNulls={false}
                        />
                    </ComposedChart>
                </ResponsiveContainer>
                <p className="chart-caption">
                    A total of 80 with rests is different from 80 in one set.
                    Track both without combining them into a health score.
                </p>
            </section>
            <section className="card chart-panel" id="nutrition">
                <div className="chart-heading">
                    <div>
                        <span className="section-index">
                            NUTRITION / STRENGTH & GRADUAL WEIGHT GAIN
                        </span>
                        <h2>Enough food. A balanced plate.</h2>
                    </div>
                    <span className="health-weight">
                        {weight
                            ? `${Number(weight).toFixed(1)} kg`
                            : "Add your weight"}
                        <small>Latest recorded or starting weight</small>
                    </span>
                </div>
                <div className="nutrition-grid">
                    <div>
                        <div className="plate-visual">
                            <ResponsiveContainer width="100%" height={220}>
                                <PieChart>
                                    <Pie
                                        data={[
                                            {
                                                name: "Vegetables & fruit",
                                                value: 50,
                                            },
                                            {
                                                name: "Protein foods",
                                                value: 25,
                                            },
                                            {
                                                name: "Whole grains / starch",
                                                value: 25,
                                            },
                                        ]}
                                        dataKey="value"
                                        innerRadius={45}
                                        outerRadius={90}
                                        startAngle={90}
                                        endAngle={450}
                                    >
                                        {["#229ebd", "#fb8600", "#8fcae6"].map(
                                            (c) => (
                                                <Cell key={c} fill={c} />
                                            ),
                                        )}
                                    </Pie>
                                    <Tooltip
                                        formatter={(v) => `${v}% of the plate`}
                                    />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                        <p className="chart-caption">
                            A plate-proportion illustration, not a nutrient
                            analysis of your meal.{" "}
                            <Source href={sources.plate}>
                                Canada food guide
                            </Source>
                        </p>
                    </div>
                    <div className="food-guide">
                        <h3>Build your main meal</h3>
                        <p>
                            About half vegetables and fruit, a quarter protein
                            foods, and a quarter grains or starch. Try sukuma
                            wiki or other vegetables, beans/ndengu, eggs, fish
                            or chicken, with ugali, rice or potatoes; choose
                            whole grains when practical. Adapt portions to
                            appetite, training and available food.
                        </p>
                        <h3>For gradual weight gain</h3>
                        <p>
                            Adults can try roughly 300–500 extra calories a day
                            above their usual intake, then review their trend.
                            Add a snack or enrich meals with nuts, seeds,
                            avocado, milk or yoghurt rather than relying on
                            sugary drinks. This is a general starting idea, not
                            a calculated daily calorie prescription.{" "}
                            <Source href={sources.gain}>NHS guidance</Source>
                        </p>
                        <h3>Protein reference for resistance training</h3>
                        <p>
                            For healthy exercising adults, a sports-nutrition
                            reference is 1.4–2.0 g/kg/day.
                            {weight && (
                                <>
                                    {" "}
                                    At {Number(weight).toFixed(1)} kg, that is
                                    approximately{" "}
                                    <strong>
                                        {Math.round(Number(weight) * 1.4)}–
                                        {Math.round(Number(weight) * 2)} g/day
                                    </strong>
                                    .
                                </>
                            )}{" "}
                            Spread protein foods across meals; supplements are
                            not required to use this tracker.{" "}
                            <Source href={sources.protein}>
                                ISSN position stand
                            </Source>
                        </p>
                        <p className="chart-caption">
                            Needs vary with age, training and health. If you
                            have kidney disease, a prescribed diet or fluid
                            restriction, get individual advice before changing
                            protein or fluid intake. Weight alone does not
                            establish whether someone is underweight.
                        </p>
                    </div>
                </div>
                <ResponsiveContainer width="100%" height={200}>
                    <ComposedChart
                        data={history
                            .filter((d) => d.weight_kg !== null)
                            .map((d) => ({
                                date: d.date,
                                weight: Number(d.weight_kg),
                            }))}
                    >
                        <CartesianGrid
                            vertical={false}
                            stroke="var(--border)"
                        />
                        <XAxis
                            dataKey="date"
                            tick={{ fontSize: 11 }}
                            tickFormatter={(v) => String(v).slice(5)}
                        />
                        <YAxis
                            domain={["auto", "auto"]}
                            unit="kg"
                            width={55}
                            tick={{ fontSize: 11 }}
                        />
                        <Tooltip
                            contentStyle={{ background: "var(--card)" }}
                            formatter={(v) => `${v} kg`}
                        />
                        <Line
                            type="monotone"
                            dataKey="weight"
                            name="Recorded weight"
                            stroke="#fb8600"
                            strokeWidth={3}
                        />
                    </ComposedChart>
                </ResponsiveContainer>
                <p className="chart-caption">
                    Compare weight under similar conditions, and look at the
                    longer trend rather than reacting to a single reading.
                </p>
            </section>
            <ProfileForm profile={targets} />
            <section className="card" id="healthy-habits">
                <span className="section-index">
                    HEALTHY LIFESTYLE / GENERAL ADULT GUIDANCE
                </span>
                <h2>What supports progress</h2>
                <div className="habit-guide">
                    <article>
                        <h3>Train more than one movement</h3>
                        <p>
                            Use a manageable mix of pushing, pulling, squats or
                            sit-to-stands, and core work. Build gradually,
                            prioritise controlled form, and allow recovery
                            between demanding sessions. Stop an exercise that
                            causes pain rather than chasing a repetition count.
                        </p>
                        <Source href={sources.strength}>
                            NHS strength exercises
                        </Source>
                    </article>
                    <article>
                        <h3>Keep moving between sessions</h3>
                        <p>
                            For adults, the general reference is 150–300 minutes
                            of moderate aerobic activity each week, plus
                            strengthening major muscle groups on at least two
                            days. Break up long stretches of sitting. Start from
                            what you can manage.
                        </p>
                        <Source href={sources.movement}>
                            WHO activity guidance
                        </Source>
                    </article>
                    <article>
                        <h3>Drink regularly, without forcing it</h3>
                        <p>
                            A general guide is 6–8 cups or glasses of fluid
                            daily, with needs varying in heat and during
                            activity. Sip regularly; do not force excessive
                            water just to fill a gauge. Today's reminders are
                            optional and respect quiet hours.
                        </p>
                        <Source href={sources.water}>
                            NHS hydration guidance
                        </Source>
                    </article>
                    <article>
                        <h3>Make recovery part of the plan</h3>
                        <p>
                            Most adults need roughly 7–9 hours of sleep. Keep a
                            steady routine and use the existing sleep tracker to
                            record your rest. Avoid replacing meals with
                            supplements or relying on frequent sugary drinks and
                            high-salt snacks.
                        </p>
                        <Source href={sources.sleep}>Sleep guidance</Source>
                        <span> · </span>
                        <Source href={sources.diet}>Healthy diet</Source>
                    </article>
                </div>
            </section>
        </div>
    );
}
function Source({
    href,
    children,
}: {
    href: string;
    children: React.ReactNode;
}) {
    return (
        <a href={href} target="_blank" rel="noreferrer" className="text-link">
            {children} ↗
        </a>
    );
}
function Gauge({
    title,
    value,
    target,
    unit,
    note,
}: {
    title: string;
    value: number | null;
    target: number;
    unit: string;
    note: string;
}) {
    const [width, setWidth] = useState(250);
    const percent = value === null ? 0 : Math.min(100, (value / target) * 100);
    return (
        <section className="card personal-gauge">
            <h3>{title}</h3>
            <div className="gauge-plot">
                <ResponsiveContainer
                    width="100%"
                    height={150}
                    onResize={(w) => setWidth(w)}
                >
                    <PieChart>
                        <Pie
                            data={[
                                { value: percent },
                                { value: 100 - percent },
                            ]}
                            dataKey="value"
                            isAnimationActive={false}
                            startAngle={180}
                            endAngle={0}
                            cy="85%"
                            innerRadius={Math.min(70, width * 0.32)}
                            outerRadius={Math.min(86, width * 0.4)}
                            stroke="none"
                        >
                            <Cell fill="#229ebd" />
                            <Cell fill="var(--border)" />
                        </Pie>
                    </PieChart>
                </ResponsiveContainer>
                <div className="gauge-value">
                    <strong>
                        {value === null ? "—" : value.toLocaleString()}
                    </strong>
                    <small>
                        of {target.toLocaleString()} {unit}
                    </small>
                </div>
            </div>
            <span className="gauge-status">
                {value === null
                    ? "Not recorded"
                    : value >= target
                      ? "Personal target met"
                      : `${Math.round((value / target) * 100)}% of your target`}
            </span>
            <p>{note}</p>
        </section>
    );
}
function Errors({ errors }: { errors: Record<string, string> }) {
    return (
        <>
            {Object.values(errors).map((e) => (
                <p key={e} className="error">
                    {e}
                </p>
            ))}
        </>
    );
}
function DayForms({
    date,
    day,
    times,
}: {
    date: string;
    day: LifestyleDay | undefined;
    times: string[];
}) {
    const strength = useForm({
        date,
        pushups: String(day?.pushups ?? ""),
        best_set: String(day?.best_set ?? ""),
        squats: String(day?.squats ?? ""),
        plank_seconds: String(day?.plank_seconds ?? ""),
        movement_minutes: String(day?.movement_minutes ?? ""),
    });
    const water = useForm({ date, water_ml: String(day?.water_ml ?? "") });
    const food = useForm({
        date,
        breakfast: day?.breakfast ?? "",
        lunch: day?.lunch ?? "",
        dinner: day?.dinner ?? "",
        snacks: day?.snacks ?? "",
        weight_kg: day?.weight_kg ?? "",
    });
    return (
        <>
            <div className="two-columns">
                <form
                    className="card"
                    id="strength"
                    onSubmit={(e) => {
                        e.preventDefault();
                        strength.post("/fitness/lifestyle/strength", {
                            preserveScroll: true,
                        });
                    }}
                >
                    <span className="section-index">STRENGTH / {date}</span>
                    <h2>Log your session</h2>
                    <div className="form-grid">
                        {(
                            [
                                ["pushups", "Total push-ups (all sets)"],
                                ["best_set", "Best single set"],
                                ["squats", "Squats / sit-to-stands"],
                                ["plank_seconds", "Plank hold (seconds)"],
                                [
                                    "movement_minutes",
                                    "Moderate aerobic movement (minutes)",
                                ],
                            ] as const
                        ).map(([key, label]) => (
                            <label key={key}>
                                {label}
                                <input
                                    type="number"
                                    min="0"
                                    value={strength.data[key]}
                                    onChange={(e) =>
                                        strength.setData(key, e.target.value)
                                    }
                                />
                            </label>
                        ))}
                    </div>
                    <p className="chart-caption">
                        Only enter work you completed. Leave untracked fields
                        blank. Recovery days are part of training.
                    </p>
                    <Errors errors={strength.errors} />
                    <button
                        className="btn primary"
                        disabled={strength.processing}
                    >
                        Save strength check-in
                    </button>
                </form>
                <form
                    className="card"
                    id="hydration"
                    onSubmit={(e) => {
                        e.preventDefault();
                        water.post("/fitness/lifestyle/water", {
                            preserveScroll: true,
                        });
                    }}
                >
                    <span className="section-index">HYDRATION / {date}</span>
                    <h2>Water & regular breaks</h2>
                    <label>
                        Water so far (ml)
                        <input
                            type="number"
                            min="0"
                            max="10000"
                            required
                            value={water.data.water_ml}
                            onChange={(e) =>
                                water.setData("water_ml", e.target.value)
                            }
                        />
                    </label>
                    <div className="row-actions">
                        <button
                            type="button"
                            className="btn"
                            onClick={() =>
                                water.setData(
                                    "water_ml",
                                    String(
                                        Number(water.data.water_ml || 0) + 250,
                                    ),
                                )
                            }
                        >
                            + 250 ml to entry
                        </button>
                        <button
                            className="btn primary"
                            disabled={water.processing}
                        >
                            Save water total
                        </button>
                    </div>
                    <p className="chart-caption">
                        This saves a daily total, not an extra amount each time.
                        The editable goal is for tracking; individual fluid
                        needs differ.
                    </p>
                    <Errors errors={water.errors} />
                    <div className="divider-heading">REMINDER TIMES</div>
                    <div className="water-times">
                        {times.map((t) => (
                            <span key={t}>{t}</span>
                        ))}
                        {times.length === 0 && (
                            <small>No times selected.</small>
                        )}
                    </div>
                    <p className="chart-caption">
                        Choose times in Personal targets below, then schedule
                        today's remaining breaks. Notifications are in-app and
                        need the queue worker and scheduler.
                    </p>
                    <button
                        type="button"
                        className="btn"
                        onClick={() =>
                            router.post(
                                "/fitness/water-reminders",
                                {},
                                { preserveScroll: true },
                            )
                        }
                    >
                        Schedule today's water breaks
                    </button>
                    <button
                        type="button"
                        className="btn"
                        onClick={() =>
                            router.delete("/fitness/water-reminders", {
                                preserveScroll: true,
                            })
                        }
                    >
                        Cancel pending water breaks
                    </button>
                </form>
            </div>
            <form
                className="card meal-checkin"
                onSubmit={(e) => {
                    e.preventDefault();
                    food.post("/fitness/lifestyle/food", {
                        preserveScroll: true,
                    });
                }}
            >
                <div className="chart-heading">
                    <div>
                        <span className="section-index">
                            FOOD / WHAT YOU ACTUALLY ATE
                        </span>
                        <h2>Meals & portions</h2>
                    </div>
                    <small>Private, encrypted notes · {date}</small>
                </div>
                <div className="form-grid">
                    {(["breakfast", "lunch", "dinner", "snacks"] as const).map(
                        (key) => (
                            <label key={key}>
                                {key.charAt(0).toUpperCase() + key.slice(1)}
                                <textarea
                                    rows={2}
                                    placeholder="Food + amount, e.g. 2 eggs, 1 cup rice, 1 bowl vegetables"
                                    value={food.data[key]}
                                    onChange={(e) =>
                                        food.setData(key, e.target.value)
                                    }
                                />
                            </label>
                        ),
                    )}
                    <label>
                        Body weight (kg, optional)
                        <input
                            type="number"
                            min="20"
                            max="400"
                            step="0.1"
                            value={food.data.weight_kg}
                            onChange={(e) =>
                                food.setData("weight_kg", e.target.value)
                            }
                        />
                    </label>
                </div>
                <Errors errors={food.errors} />
                <button className="btn primary" disabled={food.processing}>
                    Save meals & weight
                </button>
                <p className="chart-caption">
                    These are your portion notes, not automatic calorie or
                    protein measurements. They stay off the general dashboard
                    and require sensitive-export opt-in.
                </p>
            </form>
            {day && (
                <button
                    className="text-link danger delete-health"
                    onClick={() => {
                        if (
                            confirm(
                                "Delete the strength, water, meals and weight check-in for this date? Walking totals are separate.",
                            )
                        )
                            router.delete("/fitness/lifestyle/" + date, {
                                data: { confirmation: "DELETE" },
                                preserveScroll: true,
                            });
                    }}
                >
                    Delete this lifestyle check-in
                </button>
            )}
        </>
    );
}
function ProfileForm({ profile }: { profile: HealthProfile }) {
    const times: string[] = Array.isArray(profile.water_times)
        ? profile.water_times
        : profile.water_times
          ? JSON.parse(profile.water_times)
          : ["08:00", "10:00", "12:00", "14:00", "16:00", "18:00"];
    const [timeText, setTimeText] = useState(times.join(", "));
    const f = useForm({
        pushup_target: profile.pushup_target,
        pushup_baseline: profile.pushup_baseline ?? "",
        water_target_ml: profile.water_target_ml,
        weekly_movement_target: profile.weekly_movement_target,
        starting_weight_kg: profile.starting_weight_kg ?? "",
        goal: profile.goal,
        water_times: times as string[],
    });
    return (
        <details className="card">
            <summary>Personal targets & water-break times</summary>
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    f.transform((data) => ({
                        ...data,
                        water_times: timeText
                            .split(",")
                            .map((t) => t.trim())
                            .filter(Boolean),
                    }));
                    f.put("/fitness/preferences", { preserveScroll: true });
                }}
            >
                <div className="form-grid">
                    <label>
                        Goal
                        <select
                            value={f.data.goal}
                            onChange={(e) => f.setData("goal", e.target.value)}
                        >
                            <option value="strength">Strength & muscle</option>
                            <option value="weight-gain">
                                Strength & gradual weight gain
                            </option>
                            <option value="general">General fitness</option>
                        </select>
                    </label>
                    <label>
                        Starting weight (kg)
                        <input
                            type="number"
                            step="0.1"
                            value={f.data.starting_weight_kg}
                            onChange={(e) =>
                                f.setData("starting_weight_kg", e.target.value)
                            }
                        />
                    </label>
                    <label>
                        Starting best set (push-ups)
                        <input
                            type="number"
                            min="0"
                            value={f.data.pushup_baseline}
                            onChange={(e) =>
                                f.setData("pushup_baseline", e.target.value)
                            }
                        />
                    </label>
                    <label>
                        Personal best-set target
                        <input
                            type="number"
                            min="1"
                            max="500"
                            value={f.data.pushup_target}
                            onChange={(e) =>
                                f.setData(
                                    "pushup_target",
                                    Number(e.target.value),
                                )
                            }
                        />
                    </label>
                    <label>
                        Water tracking goal (ml/day)
                        <input
                            type="number"
                            min="500"
                            max="5000"
                            value={f.data.water_target_ml}
                            onChange={(e) =>
                                f.setData(
                                    "water_target_ml",
                                    Number(e.target.value),
                                )
                            }
                        />
                    </label>
                    <label>
                        Weekly moderate-activity minutes target
                        <input
                            type="number"
                            min="1"
                            max="1500"
                            value={f.data.weekly_movement_target}
                            onChange={(e) =>
                                f.setData(
                                    "weekly_movement_target",
                                    Number(e.target.value),
                                )
                            }
                        />
                    </label>
                    <label className="span-2">
                        Water-break times (24-hour, comma-separated)
                        <input
                            value={timeText}
                            onChange={(e) => setTimeText(e.target.value)}
                        />
                        <small>
                            Uses your account timezone; quiet hours still apply.
                            Saving times does not schedule reminders until you
                            select the schedule button.
                        </small>
                    </label>
                </div>
                <Errors errors={f.errors} />
                <button className="btn primary" disabled={f.processing}>
                    Save personal targets
                </button>
            </form>
        </details>
    );
}
