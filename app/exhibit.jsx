"use client";
import { useRef, useState, useEffect } from "react";
import {
  Box,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Pause,
  Play,
  Rotate3D,
  Plus,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import { Link } from "./shared";
const specimens = [
  [
    "Acheulean handaxe",
    "Lower Palaeolithic",
    "/stone/handaxe.webp",
    [
      "Flake scar",
      "A scar is the negative impression left when a flake is removed. Overlapping scars can reveal the order of working.",
      "stone-tools/1",
      "Stone tools",
    ],
    [
      "Cutting edge",
      "Flakes struck from both faces meet at a thin, sharp margin. The worked faces give the handaxe its bifacial form.",
      "stone-tools/1",
      "Stone tools",
    ],
  ],
  [
    "Earthenware vessel",
    "Ceramic technology",
    "/vessel.svg",
    [
      "Rim",
      "A curved rim sherd can help estimate the opening diameter of a circular vessel.",
      "stone-tools/2",
      "Pottery",
    ],
    [
      "Fabric",
      "Inclusions in clay may be natural or deliberately added as temper.",
      "stone-tools/2",
      "Pottery",
    ],
  ],
  [
    "Kinship network",
    "Social anthropology",
    "/kin.svg",
    [
      "Union",
      "The link between these adults represents a partnership in this diagram.",
      "kinship/1",
      "Kinship",
    ],
    [
      "Descent",
      "The lower generation is connected to its parents. The diagram alone cannot establish a rule of descent.",
      "kinship/1",
      "Kinship",
    ],
  ],
];
export default function Exhibit() {
  const [k, select] = useState(0),
    [hot, show] = useState(0),
    [paused, pause] = useState(false),
    [enabled, enable] = useState(false),
    [loaded, ready] = useState(false),
    [failed, fail] = useState(false),
    [scale, zoom] = useState(1);
  const root = useRef(),
    canvas = useRef(),
    engine = useRef(),
    state = useRef({ y: 0, active: false }),
    drag = useRef();
  const spec = specimens[k],
    s = state.current;
  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    const observer = new IntersectionObserver(([e]) => {
      s.active = e.isIntersecting;
      if (
        s.active &&
        !mq.matches &&
        !navigator.connection?.saveData &&
        !(navigator.deviceMemory < 3)
      )
        enable(true);
    });
    observer.observe(root.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    s.paused = paused || !!hot;
    s.scale = scale;
  }, [paused, hot, scale]);
  useEffect(() => {
    ready(false);
    if (!enabled || failed) return;
    let stop = false,
      app;
    if (
      !canvas.current?.getContext("webgl2", { alpha: true, antialias: true })
    ) {
      fail(true);
      return;
    }
    import("./model")
      .then((m) => m.mount(canvas.current, k, s))
      .then((x) => {
        if (stop) {
          x();
          return;
        }
        app = x;
        ready(true);
      })
      .catch(() => {
        if (!stop) fail(true);
      });
    return () => {
      stop = true;
      app?.();
    };
  }, [enabled, k]);
  function reset() {
    s.y = 0;
    s.x = 0;
    zoom(1);
    show(0);
  }
  function change(d) {
    reset();
    select((k + d + 3) % 3);
  }
  return (
    <div
      ref={root}
      className={"exhibit model" + k}
      aria-label="Interactive specimen exhibit"
    >
      <div className="stage">
        <div className="orbit" />
        <div className="shadow" />
        <div
          className="subject"
          role="group"
          aria-label={spec[0] + ", illustrative reconstruction"}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              s.y += e.key === "ArrowLeft" ? -0.22 : 0.22;
              pause(true);
              enable(true);
            }
          }}
          onPointerDown={(e) => {
            drag.current = [e.clientX, s.y];
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
          onPointerMove={(e) => {
            if (!drag.current) return;
            const d = e.clientX - drag.current[0];
            if (Math.abs(d) > 4) {
              enable(true);
              pause(true);
              s.y = drag.current[1] + d * 0.012;
            }
          }}
        >
          {!loaded && (
            <img
              style={{ transform: "scale(" + scale + ")" }}
              alt={spec[0]}
              src={spec[2]}
            />
          )}
          {enabled && !failed && (
            <canvas key={k} style={{ opacity: loaded ? 1 : 0 }} ref={canvas} />
          )}
          {[3, 4].map((i, j) => (
            <button
              key={i}
              onPointerDown={(e) => e.stopPropagation()}
              className={"hot spot" + j}
              onClick={() => show(i === hot ? 0 : i)}
              aria-label={"Learn about " + spec[i][0]}
              aria-expanded={hot === i}
            >
              <span>
                <Plus size={15} />
              </span>
              <em>{spec[i][0]}</em>
            </button>
          ))}
        </div>
        <div className="tools">
          {!enabled && !failed && (
            <button
              aria-label="Load 3D"
              title="Load 3D"
              onClick={() => enable(true)}
            >
              <Box />
            </button>
          )}
          {enabled && !failed && (
            <>
              <button
                aria-label="Rotate specimen"
                title="Rotate"
                onClick={() => {
                  s.y += 0.52;
                  pause(true);
                }}
              >
                <Rotate3D />
              </button>
              <button
                aria-label={paused ? "Play" : "Pause"}
                title={paused ? "Play" : "Pause"}
                onClick={() => {
                  show(0);
                  pause(!paused);
                }}
              >
                {paused ? <Play /> : <Pause />}
              </button>
            </>
          )}
          <button
            aria-label="Zoom in"
            title="Zoom in"
            onClick={() => zoom(Math.min(1.6, scale + 0.15))}
          >
            <ZoomIn />
          </button>
          <button
            aria-label="Zoom out"
            title="Zoom out"
            onClick={() => zoom(Math.max(0.65, scale - 0.15))}
          >
            <ZoomOut />
          </button>
          <button aria-label="Reset specimen" title="Reset" onClick={reset}>
            <RotateCcw />
          </button>
        </div>
        {hot > 0 && (
          <div className="learn card stack">
            <div className="between">
              <h3>{spec[hot][0]}</h3>
              <button
                className="icon"
                onClick={() => show(0)}
                aria-label="Close"
              >
                <X />
              </button>
            </div>
            <p>{spec[hot][1]}</p>
            <div className="row">
              <Link className="primary btn" to={"/read/" + spec[hot][2]}>
                Read note
              </Link>
              <Link
                className="btn"
                to={"/test/sample?topic=" + encodeURIComponent(spec[hot][3])}
              >
                Practise
              </Link>
            </div>
          </div>
        )}
      </div>
      <div className="caption">
        <button onClick={() => change(-1)} aria-label="Previous specimen">
          <ChevronLeft />
        </button>
        <div aria-live="polite">
          <strong>{spec[0]}</strong>
          <small>
            {spec[1]} · {loaded ? "3D reconstruction" : "Illustration"}
          </small>
        </div>
        <button onClick={() => change(1)} aria-label="Next specimen">
          <ChevronRight />
        </button>
      </div>
    </div>
  );
}
