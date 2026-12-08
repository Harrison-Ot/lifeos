import React from "react";
import "./pwa";
import { createRoot } from "react-dom/client";
import { createInertiaApp } from "@inertiajs/react";
const pages = import.meta.glob("./pages/*.tsx");
createInertiaApp({
    title: (title) => `${title} · LifeOS`,
    resolve: async (name) =>
        (
            (await pages[`./pages/${name}.tsx`]()) as {
                default: React.ComponentType<any>;
            }
        ).default,
    setup({ el, App, props }) {
        createRoot(el).render(<App {...props} />);
    },
    progress: { color: "#36664a" },
});
