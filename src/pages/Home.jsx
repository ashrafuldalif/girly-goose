/* Homepage — assembled entirely from CMS homepage sections. */

import { useEffect, useState } from "react";
import { useSite } from "../context/AppProvider.jsx";
import { preloadHome } from "../utils/preload.js";
import { HomeSection } from "../components/home/HomeSections.jsx";
import { Meta, Spinner } from "../components/ui/Ui.jsx";

export default function Home() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const site = useSite();

  useEffect(() => {
    // shares the boot-time request (see utils/preload.js) — no second fetch
    preloadHome().then((homeData) => {
      if (homeData) setData(homeData);
      else setError(true);
    });
  }, []);

  const title = site?.settings?.["seo.default_title"] || "GIRLY GOOSE — Singular jewelry. Enduring expression.";
  const desc = site?.settings?.["seo.default_description"] || "";

  return (
    <main className="rm-home" id="main">
      <Meta title={title} description={desc} />
      {error && (
        <div className="rm-container rm-section">
          <div className="rm-feedback" role="alert"><h3 className="rm-feedback__title">A brief interruption.</h3><p className="rm-body-sm rm-feedback__text">The homepage could not be loaded. <button type="button" className="rm-link rm-label" style={{ color: "inherit", background: "none", border: 0, cursor: "pointer" }} onClick={() => window.location.reload()}>Try again</button></p></div>
        </div>
      )}
      {!error && !data && <div className="rm-section rm-container"><Spinner /></div>}
      {!error && data && data.sections.map((s, i) => <HomeSection key={`${s.key}-${i}`} section={s} data={data} />)}
    </main>
  );
}
