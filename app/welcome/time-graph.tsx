import { useEffect, useId, useRef, useState } from "react";
import * as d3 from "d3";
import type { TimeView, VoiceSample } from "../audioengine/voice-types";
import {
  offsetAt,
  timeOf,
  wordIndexAt,
  type ScriptWord,
} from "../audioengine/script";
import { useScriptTrack } from "../audioengine/script-context";

export type Series = {
  key: "hz" | "f1" | "f2" | "f3";
  label: string;
  color: string;
};

type Props = {
  samplesRef: { current: VoiceSample[] };
  viewRef: { current: TimeView };
  recording: boolean;
  series: Series[];
  yDomain: [number, number];
  yTicks: number[];
  yScale?: "log" | "linear";
  band?: { low: number; high: number };
  windowMs?: number;
  showLiveButton?: boolean;
};

const MARGIN = { top: 12, right: 16, bottom: 28, left: 52 };
const bisectT = d3.bisector((s: VoiceSample) => s.t).left;

const fmtClock = (ms: number) => {
  const total = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};

export function TimeGraph({
  samplesRef,
  viewRef,
  recording,
  series,
  yDomain,
  yTicks,
  yScale = "linear",
  band,
  windowMs = 10_000,
  showLiveButton = true,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [isLive, setIsLive] = useState(true);
  const clipId = "clip" + useId().replace(/:/g, "");

  // Latest values the animation loop needs, without rebuilding the chart when they change
  const bandRef = useRef(band);
  const recordingRef = useRef(recording);
  const script = useScriptTrack(); // null when the page has no book, so no word lane is drawn
  const scriptRef = useRef(script);

  useEffect(() => {
    bandRef.current = band;
    recordingRef.current = recording;
    scriptRef.current = script;
  });

  // Config is compared by value, so inline arrays from a parent can't cause rebuilds
  const configKey = JSON.stringify([series, yDomain, yTicks, yScale, windowMs]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) =>
      setSize({
        width: Math.floor(entry.contentRect.width),
        height: Math.floor(entry.contentRect.height),
      }),
    );
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const svgEl = svgRef.current;
    const { width, height } = size;
    if (!svgEl || width === 0 || height === 0) return;

    const innerW = width - MARGIN.left - MARGIN.right;
    const innerH = height - MARGIN.top - MARGIN.bottom;

    const x = d3.scaleLinear().range([0, innerW]); // domain set every frame
    const y: d3.ScaleContinuousNumeric<number, number> =
      yScale === "log" ? d3.scaleLog() : d3.scaleLinear();
    y.domain(yDomain).range([innerH, 0]).clamp(true);

    const svg = d3.select(svgEl).attr("width", width).attr("height", height);
    svg.selectAll("*").remove();
    const g = svg
      .append("g")
      .attr("transform", `translate(${MARGIN.left},${MARGIN.top})`);

    g.append("defs")
      .append("clipPath")
      .attr("id", clipId)
      .append("rect")
      .attr("width", innerW)
      .attr("height", innerH);

    // Static layers
    g.append("g")
      .call(
        d3
          .axisLeft(y)
          .tickValues(yTicks)
          .tickSize(-innerW)
          .tickFormat(() => ""),
      )
      .call((sel) => sel.select(".domain").remove())
      .call((sel) => sel.selectAll(".tick line").attr("stroke-opacity", 0.2));

    const bandRect = g
      .append("rect")
      .attr("width", innerW)
      .attr("fill", "#3b82f6")
      .attr("fill-opacity", 0.18);

    g.append("g").call(
      d3
        .axisLeft(y)
        .tickValues(yTicks)
        .tickFormat((d) => `${d} Hz`),
    );

    const xAxisG = g.append("g").attr("transform", `translate(0,${innerH})`);

    // One path per series
    const clipped = g.append("g").attr("clip-path", `url(#${clipId})`);
    const lines = series.map((s) => ({
      line: d3
        .line<VoiceSample>()
        .defined((d) => d[s.key] !== null)
        .x((d) => x(d.t))
        .y((d) => y(d[s.key] as number)),
      path: clipped
        .append("path")
        .attr("fill", "none")
        .attr("stroke", s.color)
        .attr("stroke-width", 2)
        .attr("stroke-linejoin", "round"),
    }));

    if (series.length > 1) {
      series.forEach((s, i) =>
        g
          .append("text")
          .attr("x", 8)
          .attr("y", 14 + i * 14)
          .attr("fill", s.color)
          .attr("font-size", 11)
          .text(s.label),
      );
    }

    // Optional word lane, drawn under the interaction overlay
    const wordsG = g.append("g").attr("clip-path", `url(#${clipId})`);

    const liveEdge = () => {
      const s = samplesRef.current;
      return recordingRef.current || s.length === 0
        ? performance.now()
        : s[s.length - 1].t;
    };

    const panBy = (dtMs: number) => {
      const s = samplesRef.current;
      if (s.length === 0) return;
      const live = liveEdge();
      const minEnd = Math.min(s[0].t + windowMs, live);
      const next = Math.min(
        live,
        Math.max(minEnd, (viewRef.current.end ?? live) + dtMs),
      );
      viewRef.current.end = next >= live ? null : next;
    };

    // Interaction layer
    const overlay = g
      .append("rect")
      .attr("width", innerW)
      .attr("height", innerH)
      .attr("fill", "transparent")
      .style("cursor", "grab")
      .style("touch-action", "none");

    let dragX: number | null = null;
    overlay
      .on("pointerdown", (e: PointerEvent) => {
        dragX = e.clientX;
        (e.target as Element).setPointerCapture(e.pointerId);
        overlay.style("cursor", "grabbing");
      })
      .on("pointermove", (e: PointerEvent) => {
        if (dragX === null) return;
        const dx = e.clientX - dragX;
        dragX = e.clientX;
        panBy(-(dx / innerW) * windowMs);
      })
      .on("pointerup pointercancel", () => {
        dragX = null;
        overlay.style("cursor", "grab");
      })
      .on(
        "wheel",
        (e: WheelEvent) => {
          e.preventDefault();
          const delta =
            Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
          panBy((delta / innerW) * windowMs);
        },
        { passive: false },
      );

    let liveShown = true;
    let rafId = 0;
    const frame = () => {
      const samples = samplesRef.current;
      const live = liveEdge();

      let end = viewRef.current.end ?? live;
      if (end >= live) {
        viewRef.current.end = null;
        end = live;
      }
      const start = end - windowMs;
      x.domain([start, end]);

      const following = viewRef.current.end === null;
      if (following !== liveShown) {
        liveShown = following;
        setIsLive(following);
      }

      const b = bandRef.current;
      if (b) {
        bandRect
          .attr("display", null)
          .attr("y", y(b.high))
          .attr("height", Math.max(0, y(b.low) - y(b.high)));
      } else {
        bandRect.attr("display", "none");
      }

      const t0 = samples.length ? samples[0].t : null;
      const tickValues =
        t0 === null
          ? []
          : d3
              .range(
                Math.max(0, Math.ceil((start - t0) / 2000) * 2000),
                end - t0 + 1,
                2000,
              )
              .map((v) => v + t0);
      xAxisG.call(
        d3
          .axisBottom(x)
          .tickValues(tickValues)
          .tickFormat((d) => fmtClock((d as number) - (t0 ?? 0))),
      );

      const i0 = Math.max(0, bisectT(samples, start) - 1);
      const i1 = Math.min(samples.length, bisectT(samples, end) + 1);
      const slice = samples.slice(i0, i1);
      lines.forEach(({ line, path }) => path.attr("d", line(slice)));

      // Optional word lane: the book's words at their expected times
      const sc = scriptRef.current;
      if (sc) {
        const a = sc.anchorsRef.current;
        const w0 = wordIndexAt(sc.words, offsetAt(start, a));
        const w1 = wordIndexAt(sc.words, offsetAt(end, a));
        // When zoomed out, draw every Nth word so labels don't pile up
        const pxPerWord =
          Math.abs(
            x(timeOf(sc.words[w1].offsetMs, a)) -
              x(timeOf(sc.words[w0].offsetMs, a)),
          ) / Math.max(1, w1 - w0);
        const step = Math.max(1, Math.ceil(48 / Math.max(pxPerWord, 1)));
        const visible = sc.words
          .slice(w0, w1 + 1)
          .filter((w) => w.i % step === 0);

        wordsG
          .selectAll<SVGTextElement, ScriptWord>("text")
          .data(visible, (d) => String(d.i))
          .join("text")
          .attr("x", (d) => x(timeOf(d.offsetMs, a)))
          .attr("y", innerH - 8)
          .attr("font-size", 12)
          .attr("fill", "currentColor")
          .attr("fill-opacity", 0.75)
          .text((d) => d.text);
      } else {
        wordsG.selectAll("text").remove();
      }

      rafId = requestAnimationFrame(frame);
    };
    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      svg.selectAll("*").remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size, configKey, samplesRef, viewRef, clipId]);

  return (
    <div ref={containerRef} className="relative w-full min-h-0 flex-1">
      <svg ref={svgRef} className="absolute inset-0" />
      {showLiveButton && !isLive && (
        <button
          type="button"
          onClick={() => {
            viewRef.current.end = null;
            setIsLive(true);
          }}
          className="absolute right-4 top-2 rounded bg-blue-500 px-3 py-1 text-sm font-semibold text-white hover:bg-blue-700"
        >
          Jump to latest
        </button>
      )}
    </div>
  );
}
