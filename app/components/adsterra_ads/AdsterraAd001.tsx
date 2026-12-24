"use client";

import { useEffect, useId, useRef } from "react";

export default function AdsterraAd() {
  const containerRef = useRef<HTMLDivElement>(null);
  const uniqueId = useId().replace(/:/g, "");
  const adContainerId = `container-33be41b816262329cd71a4b5d25e9025-${uniqueId}`;

  useEffect(() => {
    const container = containerRef.current;

    if (!container || container.dataset.loaded === "true") return;

    container.dataset.loaded = "true";

    const script = document.createElement("script");

    script.async = true;
    script.setAttribute("fetchpriority", "high");
    script.setAttribute("data-cfasync", "false");
    script.src = "https://bicea.org/21/33be41b816262329cd71a4b5d25e9025";

    container.appendChild(script);

    return () => {
      container.dataset.loaded = "false";
      container.replaceChildren();
    };
  }, []);

  return (
    <div className="w-full flex justify-center overflow-hidden">
      <div ref={containerRef} className="w-full flex justify-center">
        <div id={adContainerId} />
      </div>
    </div>
  );
}
