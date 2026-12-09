import { useEffect, useId, useRef, useState } from "react";
import * as d3 from "d3";

export type PitchSample = { t: number; hz: number | null };

type Props = {
  samplesRef: { current: PitchSample[] };
  lowPitch: number; // target band, Hz
  highPitch: number;
  recording: boolean;
  windowMs?: number; // how much time is visible at once
  minHz?: number;
  maxHz?: number;
};

const MARGIN = { top: 12, right: 16, bottom: 28, left: 52 };
const Y_TICKS = [80, 100, 150, 200, 300, 400];

const bisectT = d3.bisector((s: PitchSample) => s.t).left;

const fmtClock = (ms: number) => {
  const total = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
};

export function PitchGraph({
  samplesRef,
  lowPitch,
  highPitch,
  recording,
  windowMs = 10_000,
  minHz = 70,
  maxHz = 400,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [isLive, setIsLive] = useState(true);
  const clipId = "clip" + useId().replace(/:/g, "");

  // View state lives in refs so panning never re-renders React or rebuilds the chart
  const viewEndRef = useRef<number | null>(null); // right edge of the view; null = follow live
  const targetRef = useRef({ lowPitch, highPitch });
  const recordingRef = useRef(recording);

  useEffect(() => {
    targetRef.current = { lowPitch, highPitch };
  }, [lowPitch, highPitch]);

  useEffect(() => {
    recordingRef.current = recording;
  }, [recording]);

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

    // x domain is absolute time and is set every frame
    const x = d3.scaleLinear().range([0, innerW]);
    const y = d3
      .scaleLog()
      .domain([minHz, maxHz])
      .range([innerH, 0])
      .clamp(true);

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

    // Static layers: gridlines, target band, y axis
    const yTicks = Y_TICKS.filter((t) => t >= minHz && t <= maxHz);
    g.append("g")
      .attr("class", "grid")
      .call(
        d3
          .axisLeft(y)
          .tickValues(yTicks)
          .tickSize(-innerW)
          .tickFormat(() => ""),
      )
      .call((sel) => sel.select(".domain").remove())
      .call((sel) => sel.selectAll(".tick line").attr("stroke-opacity", 0.2));

    const band = g
      .append("rect")
      .attr("class", "target-band")
      .attr("width", innerW)
      .attr("fill", "#3b82f6")
      .attr("fill-opacity", 0.18);

    g.append("g")
      .attr("class", "y-axis")
      .call(
        d3
          .axisLeft(y)
          .tickValues(yTicks)
          .tickFormat((d) => `${d} Hz`),
      );

    // Redrawn every frame because the time domain moves
    const xAxisG = g
      .append("g")
      .attr("class", "x-axis")
      .attr("transform", `translate(0,${innerH})`);

    const line = d3
      .line<PitchSample>()
      .defined((d) => d.hz !== null)
      .x((d) => x(d.t))
      .y((d) => y(d.hz as number));

    const path = g
      .append("g")
      .attr("clip-path", `url(#${clipId})`)
      .append("path")
      .attr("fill", "none")
      .attr("stroke", "#3b82f6")
      .attr("stroke-width", 2)
      .attr("stroke-linejoin", "round");

    // The right edge when following live: "now" while recording, the last sample after Stop
    const liveEdge = () => {
      const s = samplesRef.current;
      return recordingRef.current || s.length === 0
        ? performance.now()
        : s[s.length - 1].t;
    };

    // Move the view by dtMs (positive = toward live), clamped to the recorded history
    const panBy = (dtMs: number) => {
      const s = samplesRef.current;
      if (s.length === 0) return;
      const live = liveEdge();
      const minEnd = Math.min(s[0].t + windowMs, live); // can't scroll before the first sample
      const next = Math.min(
        live,
        Math.max(minEnd, (viewEndRef.current ?? live) + dtMs),
      );
      viewEndRef.current = next >= live ? null : next;
    };

    // Interaction layer on top: drag or wheel to scroll through time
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
        panBy(-(dx / innerW) * windowMs); // dragging right reveals earlier time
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

      let end = viewEndRef.current ?? live;
      if (end >= live) {
        viewEndRef.current = null; // caught up (or history was cleared): follow live again
        end = live;
      }
      const start = end - windowMs;
      x.domain([start, end]);

      const following = viewEndRef.current === null;
      if (following !== liveShown) {
        liveShown = following;
        setIsLive(following);
      }

      // Target band follows the selected target without rebuilding the chart
      const { lowPitch, highPitch } = targetRef.current;
      band
        .attr("y", y(highPitch))
        .attr("height", Math.max(0, y(lowPitch) - y(highPitch)));

      // x axis: ticks every 2s of session time (mm:ss since the first sample)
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

      // Draw only the samples inside the visible window (+1 each side so the line reaches the edges)
      const i0 = Math.max(0, bisectT(samples, start) - 1);
      const i1 = Math.min(samples.length, bisectT(samples, end) + 1);
      path.attr("d", line(samples.slice(i0, i1)));

      rafId = requestAnimationFrame(frame);
    };
    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      svg.selectAll("*").remove();
    };
  }, [size, windowMs, minHz, maxHz, samplesRef, clipId]);

  return (
    <div ref={containerRef} className="relative w-full min-h-40 flex-1">
      <svg ref={svgRef} className="absolute inset-0" />
      {!isLive && (
        <button
          type="button"
          onClick={() => {
            viewEndRef.current = null;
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
