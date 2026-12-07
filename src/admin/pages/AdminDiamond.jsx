/* Admin Hero Diamond — CMS controls for the 3D hero diamond */
import { useCallback, useEffect, useState } from "react";
import { api } from "../../utils/api.js";
import { AdminLayout } from "../AdminLayout.jsx";
import { AdminModal, ConfirmButton } from "../components.jsx";
import { useToast } from "../../context/AppProvider.jsx";

const DIAMOND_GROUPS = [
  {
    title: "Visibility & Animation",
    fields: [
      { key: "enabled", label: "Enable diamond", type: "checkbox" },
      { key: "auto_rotate", label: "Auto-rotate", type: "checkbox" },
      { key: "rotation_speed", label: "Rotation speed", type: "number", min: 0, max: 3, step: 0.1, hint: "Multiplier (0–3). 0 = static." },
      { key: "rotation_direction", label: "Rotation direction", type: "select", options: [["normal", "Normal (counter-clockwise)"], ["reverse", "Reverse (clockwise)"]] },
    ],
  },
  {
    title: "Size & Position",
    fields: [
      { key: "size_scale", label: "Size scale", type: "number", min: 0.5, max: 2, step: 0.05 },
      { key: "position_x", label: "Position X", type: "number", min: -2, max: 2, step: 0.05 },
      { key: "position_y", label: "Position Y", type: "number", min: -2, max: 2, step: 0.05 },
      { key: "position_z", label: "Position Z", type: "number", min: -2, max: 2, step: 0.05 },
    ],
  },
  {
    title: "Lighting & Environment",
    fields: [
      { key: "lighting_intensity", label: "Lighting intensity", type: "number", min: 0.5, max: 2, step: 0.05 },
      { key: "environment_preset", label: "Environment preset", type: "select", options: [
        ["jewelry_box", "Jewelry Softbox (high-contrast, crisp)"],
        ["candlelight", "Warm Candlelight (golden, romantic)"],
        ["daylight", "Cool Daylight (6500K, crisp)"],
        ["prism", "Rainbow Prism (dramatic spectral dispersion)"],
      ]},
    ],
  },
  {
    title: "Material & Optical",
    fields: [
      { key: "transmission", label: "Transmission (clarity)", type: "number", min: 0.55, max: 1, step: 0.01, hint: "1.0 = full optical transmission through crystal" },
      { key: "dispersion", label: "Dispersion (fire)", type: "number", min: 0, max: 2.5, step: 0.05, hint: "Chromatic dispersion — rainbow fire effect" },
      { key: "bloom_strength", label: "Bloom strength (sparkle)", type: "number", min: 0, max: 1.2, step: 0.02, hint: "Selective bloom on bright facet glints" },
    ],
  },
  {
    title: "Interaction",
    fields: [
      { key: "hover_sensitivity", label: "Hover sensitivity", type: "number", min: 0, max: 2, step: 0.05 },
      { key: "levitation_amplitude", label: "Levitation amplitude", type: "number", min: 0, max: 0.1, step: 0.005, hint: "Subtle floating motion amplitude" },
    ],
  },
];

export function AdminDiamond() {
  const toast = useToast();
  const [settings, setSettings] = useState(null);

  const load = useCallback(() => {
    api.get("/admin/diamond").then((d) => setSettings(d.settings)).catch((e) => toast.error(e.message));
  }, [toast]);
  useEffect(() => { load(); }, [load]);

  const handleChange = (key, value) => {
    setSettings((s) => s ? { ...s, [key]: value } : null);
  };

  const handleSave = async () => {
    if (!settings) return;
    try {
      await api.put("/admin/diamond", settings);
      toast.success("Diamond settings saved.");
    } catch (e) {
      toast.error(e.message);
    }
  };

  const handleReset = async () => {
    try {
      await api.post("/admin/diamond/reset", {});
      toast.success("Settings reset to defaults.");
      load();
    } catch (e) {
      toast.error(e.message);
    }
  };

  if (!settings) {
    return (
      <AdminLayout title="Hero diamond" permission="content:manage">
        <p className="adm-note">Loading…</p>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout title="Hero diamond" permission="content:manage">
      <p className="adm-note"><strong>Controls the cinematic hero diamond.</strong> Changes apply instantly to the storefront — no deploy needed.</p>

      <div className="adm-toolbar">
        <button type="button" className="adm-btn adm-btn--primary" onClick={handleSave}>Save changes</button>
        <button type="button" className="adm-btn" onClick={handleReset}>Reset to defaults</button>
      </div>

      <div className="adm-section-gap">
        {DIAMOND_GROUPS.map((group) => (
          <div className="adm-card" key={group.title}>
            <div className="adm-card__head">
              <h2>{group.title}</h2>
            </div>
            <div className="adm-form-row" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
              {group.fields.map((f) => {
                const id = `diamond-${f.key}`;
                const val = settings[f.key];
                let control;
                if (f.type === "checkbox") {
                  control = (
                    <label className="adm-check">
                      <input id={id} type="checkbox" checked={!!val} onChange={(e) => handleChange(f.key, e.target.checked ? 1 : 0)} />
                      {f.label}
                    </label>
                  );
                } else if (f.type === "select") {
                  control = (
                    <select id={id} value={val ?? ""} onChange={(e) => handleChange(f.key, e.target.value)}>
                      {(f.options || []).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  );
                } else {
                  control = (
                    <input id={id} type="number"
                      value={val ?? ""}
                      onChange={(e) => handleChange(f.key, e.target.value === "" ? null : Number(e.target.value))}
                      min={f.min} max={f.max} step={f.step} />
                  );
                }
                return (
                  <div className="adm-field" key={f.key}>
                    {f.type !== "checkbox" && <label htmlFor={id}>{f.label}{f.required ? " *" : ""}</label>}
                    {control}
                    {f.hint && <p className="adm-field__hint">{f.hint}</p>}
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        <div className="adm-card" style={{ borderColor: "rgba(194, 91, 80, 0.45)" }}>
          <div className="adm-card__head">
            <h2 style={{ color: "#E08A80" }}>Danger zone</h2>
          </div>
          <p className="adm-note">Reset restores all settings to the factory defaults listed in the migration.</p>
          <ConfirmButton label="Reset to defaults" confirmLabel="Confirm reset?" onConfirm={handleReset} danger />
        </div>
      </div>
    </AdminLayout>
  );
}