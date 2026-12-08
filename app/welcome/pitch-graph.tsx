import { useEffect, useId, useRef, useState } from "react";
import * as d3 from "d3";

export type PitchSample = { t: number; hz: number | null };

type Props = {
  samplesRef: { current: PitchSample[] };
  lowPitch: number; // target band, Hz
  highPitch: number;
  windowMs?: number;
  minHz?: number;
  maxHz?: number;
  height?: number;
};

const MARGIN = { top: 12, right: 16, bottom: 28, left: 52 };
const Y_TICKS = [80, 100, 150, 200, 300, 400];

export function PitchGraph({
  samplesRef,
  lowPitch,
  highPitch,
  windowMs = 10_000,
  minHz = 70,
  maxHz = 400,
  recording = false
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  
  const [size, setSize] = useState({ width: 0, height: 0 });

  const clipId = "clip" + useId().replace(/:/g, "");

  // React tracks only the width; d3 handles everything else
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

     const ro = new ResizeObserver(([entry]) =>
      setSize({
        width: Math.floor(entry.contentRect.width),
        height: Math.floor(entry.contentRect.height),
      })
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

    // Scales. x is "milliseconds ago", so the axes never need redrawing
    const x = d3.scaleLinear().domain([windowMs, 0]).range([0, innerW]);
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

    // Layer 1: gridlines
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

    // Layer 2: target band
    g.append("rect")
      .attr("class", "target-band")
      .attr("x", 0)
      .attr("width", innerW)
      .attr("y", y(highPitch))
      .attr("height", Math.max(0, y(lowPitch) - y(highPitch)))
      .attr("fill", "#3b82f6")
      .attr("fill-opacity", 0.18);

    // Layer 3: axes
    g.append("g")
      .attr("class", "y-axis")
      .call(
        d3
          .axisLeft(y)
          .tickValues(yTicks)
          .tickFormat((d) => `${d} Hz`),
      );

    g.append("g")
      .attr("class", "x-axis")
      .attr("transform", `translate(0,${innerH})`)
      .call(
        d3
          .axisBottom(x)
          .tickValues(d3.range(0, windowMs + 1, 2000))
          .tickFormat((d) => (d === 0 ? "now" : `-${(d as number) / 1000}s`)),
      );

    // Layer 4: the live pitch line (breaks wherever hz is null)
    let now = performance.now();
    const line = d3
      .line<PitchSample>()
      .defined((d) => d.hz !== null)
      .x((d) => x(now - d.t))
      .y((d) => y(d.hz as number));

    const path = g
      .append("g")
      .attr("clip-path", `url(#${clipId})`)
      .append("path")
      .attr("fill", "none")
      .attr("stroke", "#3b82f6")
      .attr("stroke-width", 2)
      .attr("stroke-linejoin", "round");

    let rafId = 0;
    const frame = () => {
      now = performance.now();
      path.attr("d", line(samplesRef.current));
      rafId = requestAnimationFrame(frame);
    };
    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      svg.selectAll("*").remove();
    };
  },  [size, lowPitch, highPitch, windowMs, minHz, maxHz, samplesRef, clipId]);

  return (
    <div ref={containerRef} className="relative w-full flex-1 min-h-60">
      <svg ref={svgRef} className="absolute inset-0" />
    </div>
  );
}
