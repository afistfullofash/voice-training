import { PassThrough } from "node:stream";
import { createReadableStreamFromReadable } from "@react-router/node";
import { Links, Meta, Outlet, Scripts, ScrollRestoration, ServerRouter, UNSAFE_withComponentProps, UNSAFE_withErrorBoundaryProps, isRouteErrorResponse } from "react-router";
import { isbot } from "isbot";
import { renderToPipeableStream } from "react-dom/server";
import { jsx, jsxs } from "react/jsx-runtime";
import { useEffect, useId, useRef, useState } from "react";
import { PitchDetector } from "pitchy";
import * as d3 from "d3";
// \0rolldown/runtime.js
var __defProp = Object.defineProperty;
var __exportAll = (all, flags) => {
	let target = Object.setPrototypeOf({}, null);
	for (var name in all) __defProp(target, name, {
		get: all[name],
		enumerable: true
	});
	if (!(flags & 1)) __defProp(target, Symbol.toStringTag, { value: "Module" });
	return flags & 2 ? target : Object.preventExtensions(target);
};
// node_modules/@react-router/dev/dist/config/defaults/entry.server.node.tsx
var entry_server_node_exports = /* @__PURE__ */ __exportAll({
	default: () => handleRequest,
	streamTimeout: () => streamTimeout
});
var streamTimeout = 5e3;
function handleRequest(request, responseStatusCode, responseHeaders, routerContext, loadContext) {
	if (request.method.toUpperCase() === "HEAD") return new Response(null, {
		status: responseStatusCode,
		headers: responseHeaders
	});
	return new Promise((resolve, reject) => {
		let shellRendered = false;
		let userAgent = request.headers.get("user-agent");
		let readyOption = userAgent && isbot(userAgent) || routerContext.isSpaMode ? "onAllReady" : "onShellReady";
		let timeoutId = setTimeout(() => abort(), 6e3);
		const { pipe, abort } = renderToPipeableStream(/* @__PURE__ */ jsx(ServerRouter, {
			context: routerContext,
			url: request.url
		}), {
			[readyOption]() {
				shellRendered = true;
				const body = new PassThrough({ final(callback) {
					clearTimeout(timeoutId);
					timeoutId = void 0;
					callback();
				} });
				const stream = createReadableStreamFromReadable(body);
				responseHeaders.set("Content-Type", "text/html");
				pipe(body);
				resolve(new Response(stream, {
					headers: responseHeaders,
					status: responseStatusCode
				}));
			},
			onShellError(error) {
				reject(error);
			},
			onError(error) {
				responseStatusCode = 500;
				if (shellRendered) console.error(error);
			}
		});
	});
}
// app/root.tsx
var root_exports = /* @__PURE__ */ __exportAll({
	ErrorBoundary: () => ErrorBoundary,
	Layout: () => Layout,
	default: () => root_default,
	links: () => links
});
var links = () => [
	{
		rel: "preconnect",
		href: "https://fonts.googleapis.com"
	},
	{
		rel: "preconnect",
		href: "https://fonts.gstatic.com",
		crossOrigin: "anonymous"
	},
	{
		rel: "stylesheet",
		href: "https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&display=swap"
	}
];
function Layout({ children }) {
	return /* @__PURE__ */ jsxs("html", {
		lang: "en",
		children: [/* @__PURE__ */ jsxs("head", { children: [
			/* @__PURE__ */ jsx("meta", { charSet: "utf-8" }),
			/* @__PURE__ */ jsx("meta", {
				name: "viewport",
				content: "width=device-width, initial-scale=1"
			}),
			/* @__PURE__ */ jsx(Meta, {}),
			/* @__PURE__ */ jsx(Links, {})
		] }), /* @__PURE__ */ jsxs("body", { children: [
			/* @__PURE__ */ jsxs("div", {
				className: "flex",
				children: [/* @__PURE__ */ jsx("h1", {
					className: "font-bold text-x1",
					children: "Voice Trainer"
				}), /* @__PURE__ */ jsx("a", {
					className: "bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded",
					href: "https://en.wikipedia.org/wiki/Main_Page",
					alt: "Exit Page",
					children: "Exit Page"
				})]
			}),
			children,
			/* @__PURE__ */ jsx(ScrollRestoration, {}),
			/* @__PURE__ */ jsx(Scripts, {})
		] })]
	});
}
var root_default = UNSAFE_withComponentProps(function App() {
	return /* @__PURE__ */ jsx(Outlet, {});
});
var ErrorBoundary = UNSAFE_withErrorBoundaryProps(function ErrorBoundary({ error }) {
	let message = "Oops!";
	let details = "An unexpected error occurred.";
	let stack;
	if (isRouteErrorResponse(error)) {
		message = error.status === 404 ? "404" : "Error";
		details = error.status === 404 ? "The requested page could not be found." : error.statusText || details;
	}
	return /* @__PURE__ */ jsxs("main", {
		className: "pt-16 p-4 container mx-auto",
		children: [
			/* @__PURE__ */ jsx("h1", { children: message }),
			/* @__PURE__ */ jsx("p", { children: details }),
			stack
		]
	});
});
// app/welcome/voice-target.tsx
var GenderTargets = [
	{
		id: "male",
		label: "Male",
		low: 100,
		high: 145
	},
	{
		id: "nonbinary",
		label: "Nonbinary",
		low: 145,
		high: 185
	},
	{
		id: "female",
		label: "Female",
		low: 170,
		high: 220
	}
];
function VoiceTargetSelector({ value, onChange }) {
	const current = GenderTargets.find((t) => t.id === value);
	return /* @__PURE__ */ jsxs("div", {
		className: "flex flex-col items-center gap-2",
		children: [/* @__PURE__ */ jsx("div", {
			role: "radiogroup",
			"aria-label": "Target voice",
			className: "inline-flex rounded-lg border border-blue-500 overflow-hidden",
			children: GenderTargets.map((t, i) => {
				const selected = t.id === value;
				return /* @__PURE__ */ jsx("button", {
					type: "button",
					role: "radio",
					"aria-checked": selected,
					onClick: () => onChange(t.id),
					className: [
						"px-4 py-2 font-semibold transition-colors",
						i > 0 ? "border-l border-blue-500" : "",
						selected ? "bg-blue-500 text-white" : "bg-transparent text-blue-500 hover:bg-blue-500/10"
					].join(" "),
					children: t.label
				}, t.id);
			})
		}), /* @__PURE__ */ jsxs("p", {
			className: "text-sm",
			children: [
				"Target: ",
				current.low,
				"-",
				current.high,
				" Hz"
			]
		})]
	});
}
// app/utils.tsx
function rangeStatus(hz, low, high) {
	if (hz <= 0) return "none";
	return hz < low ? "below" : hz > high ? "above" : "in-range";
}
// app/welcome/pitch-graph.tsx
var MARGIN = {
	top: 12,
	right: 16,
	bottom: 28,
	left: 52
};
var Y_TICKS = [
	80,
	100,
	150,
	200,
	300,
	400
];
function PitchGraph({ samplesRef, low, high, windowMs = 1e4, minHz = 70, maxHz = 400, height = 260 }) {
	const containerRef = useRef(null);
	const svgRef = useRef(null);
	const [width, setWidth] = useState(0);
	const clipId = "clip" + useId().replace(/:/g, "");
	useEffect(() => {
		const el = containerRef.current;
		if (!el) return;
		const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
		ro.observe(el);
		return () => ro.disconnect();
	}, []);
	useEffect(() => {
		const svgEl = svgRef.current;
		if (!svgEl || width === 0) return;
		const innerW = width - MARGIN.left - MARGIN.right;
		const innerH = height - MARGIN.top - MARGIN.bottom;
		const x = d3.scaleLinear().domain([windowMs, 0]).range([0, innerW]);
		const y = d3.scaleLog().domain([minHz, maxHz]).range([innerH, 0]).clamp(true);
		const svg = d3.select(svgEl).attr("width", width).attr("height", height);
		svg.selectAll("*").remove();
		const g = svg.append("g").attr("transform", `translate(${MARGIN.left},${MARGIN.top})`);
		g.append("defs").append("clipPath").attr("id", clipId).append("rect").attr("width", innerW).attr("height", innerH);
		const yTicks = Y_TICKS.filter((t) => t >= minHz && t <= maxHz);
		g.append("g").attr("class", "grid").call(d3.axisLeft(y).tickValues(yTicks).tickSize(-innerW).tickFormat(() => "")).call((sel) => sel.select(".domain").remove()).call((sel) => sel.selectAll(".tick line").attr("stroke-opacity", .2));
		g.append("rect").attr("class", "target-band").attr("x", 0).attr("width", innerW).attr("y", y(high)).attr("height", Math.max(0, y(low) - y(high))).attr("fill", "#3b82f6").attr("fill-opacity", .18);
		g.append("g").attr("class", "y-axis").call(d3.axisLeft(y).tickValues(yTicks).tickFormat((d) => `${d} Hz`));
		g.append("g").attr("class", "x-axis").attr("transform", `translate(0,${innerH})`).call(d3.axisBottom(x).tickValues(d3.range(0, windowMs + 1, 2e3)).tickFormat((d) => d === 0 ? "now" : `-${d / 1e3}s`));
		let now = performance.now();
		const line = d3.line().defined((d) => d.hz !== null).x((d) => x(now - d.t)).y((d) => y(d.hz));
		const path = g.append("g").attr("clip-path", `url(#${clipId})`).append("path").attr("fill", "none").attr("stroke", "#3b82f6").attr("stroke-width", 2).attr("stroke-linejoin", "round");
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
	}, [
		width,
		height,
		low,
		high,
		windowMs,
		minHz,
		maxHz,
		samplesRef,
		clipId
	]);
	return /* @__PURE__ */ jsx("div", {
		ref: containerRef,
		className: "w-full",
		children: /* @__PURE__ */ jsx("svg", { ref: svgRef })
	});
}
// app/welcome/pitch.tsx
var WINDOW_MS = 1e4;
function PitchTracker({ microphoneState, targetGender }) {
	const { stream, state: micOn } = microphoneState;
	const [pitch, setPitch] = useState({
		pitch: 0,
		clarity: 0
	});
	const samplesRef = useRef([]);
	useEffect(() => {
		if (!micOn || !stream) return;
		samplesRef.current = [];
		const audioContext = new AudioContext();
		audioContext.resume();
		const analyser = audioContext.createAnalyser();
		analyser.fftSize = 2048;
		const source = audioContext.createMediaStreamSource(stream);
		source.connect(analyser);
		const detector = PitchDetector.forFloat32Array(analyser.fftSize);
		detector.minVolumeDecibels = -40;
		const input = new Float32Array(detector.inputLength);
		const tick = () => {
			analyser.getFloatTimeDomainData(input);
			let sum = 0, sumSq = 0, peak = 0;
			for (let i = 0; i < input.length; i++) {
				sum += input[i];
				sumSq += input[i] * input[i];
				peak = Math.max(peak, Math.abs(input[i]));
			}
			const mean = sum / input.length;
			const rms = Math.sqrt(sumSq / input.length);
			const rmsDb = 20 * Math.log10(rms || 1e-12);
			const clean = input.map((v) => v - mean);
			const [rawPitch, rawClarity] = detector.findPitch(clean, audioContext.sampleRate);
			const [rawPitchNoDc, rawClarityNoDc] = [rawPitch, rawClarity];
			const [pitchOrig, clarityOrig] = detector.findPitch(input, audioContext.sampleRate);
			console.log({
				peak: peak.toFixed(4),
				mean: mean.toFixed(4),
				rms: rms.toFixed(4),
				rmsDb: rmsDb.toFixed(1),
				withDcRemoved: [rawPitchNoDc, rawClarityNoDc],
				original: [pitchOrig, clarityOrig]
			});
			const [hz, clarity] = detector.findPitch(clean, audioContext.sampleRate);
			const now = performance.now();
			const voiced = hz > 0 && clarity > .8;
			const samples = samplesRef.current;
			samples.push({
				t: now,
				hz: voiced ? hz : null
			});
			while (samples.length && samples[0].t < now - WINDOW_MS) samples.shift();
			if (rawPitch > 0 && rawClarity > .8) setPitch({
				pitch: Math.round(rawPitch * 10) / 10,
				clarity: Math.round(rawClarity * 100)
			});
		};
		const intervalId = setInterval(tick, 50);
		return () => {
			clearInterval(intervalId);
			source.disconnect();
			audioContext.close();
		};
	}, [stream, micOn]);
	if (!micOn) return /* @__PURE__ */ jsx("h1", { children: "Please allow Microphone Access" });
	const { low, high } = GenderTargets.find((t) => t.id === targetGender);
	const status = rangeStatus(pitch.pitch, low, high);
	const pitchColor = status === "in-range" ? "text-green-100" : status === "below" ? "text-red-100" : "text-red-900";
	return /* @__PURE__ */ jsxs("div", {
		className: "flex flex-col",
		children: [
			/* @__PURE__ */ jsx(PitchGraph, {
				samplesRef,
				low,
				high
			}),
			/* @__PURE__ */ jsxs("h1", {
				className: pitchColor,
				children: ["Pitch: ", pitch.pitch]
			}),
			/* @__PURE__ */ jsxs("p", {
				className: pitchColor,
				children: [
					status === "in-range" && "In range",
					status === "below" && "Below target, go up",
					status === "above" && "Above target, come down"
				]
			}),
			/* @__PURE__ */ jsxs("h1", { children: [
				pitch.pitch,
				" Hz ",
				pitch.clarity,
				" %"
			] })
		]
	});
}
// app/welcome/welcome.tsx
function RecordingButton({ recording, onStart, onStop }) {
	return /* @__PURE__ */ jsx("button", {
		className: "bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded",
		onClick: recording ? onStop : onStart,
		children: recording ? "Stop Recording" : "Start Recording"
	});
}
function Welcome() {
	const [mic, setMic] = useState({
		stream: null,
		state: false
	});
	const [micError, setMicError] = useState(null);
	const [recording, setRecording] = useState(false);
	const [targetGender, setTargetGender] = useState("female");
	const start = async () => {
		try {
			const stream = await navigator.mediaDevices.getUserMedia({
				video: false,
				audio: {
					echoCancellation: false,
					noiseSuppression: false,
					autoGainControl: false
				}
			});
			setMicError(null);
			setMic({
				stream,
				state: true
			});
			setRecording(true);
		} catch (err) {
			setMicError(err instanceof Error ? err : new Error(String(err)));
			setMic({
				stream: null,
				state: false
			});
		}
	};
	const stop = () => {
		mic.stream?.getTracks().forEach((t) => t.stop());
		setMic({
			stream: null,
			state: false
		});
		setRecording(false);
	};
	return /* @__PURE__ */ jsxs("main", {
		className: "flex flex-col items-center justify-center pt-16 pb-4 gap-4",
		children: [
			micError && /* @__PURE__ */ jsxs("p", { children: ["Couldn't access the microphone: ", micError.message] }),
			/* @__PURE__ */ jsx(PitchTracker, {
				microphoneState: {
					...mic,
					error: micError
				},
				targetGender
			}),
			/* @__PURE__ */ jsx(VoiceTargetSelector, {
				value: targetGender,
				onChange: setTargetGender
			}),
			/* @__PURE__ */ jsx(RecordingButton, {
				recording,
				onStart: start,
				onStop: stop
			})
		]
	});
}
// app/routes/home.tsx
var home_exports = /* @__PURE__ */ __exportAll({
	default: () => home_default,
	meta: () => meta
});
function meta({}) {
	return [{ title: "Voice Trainer" }, {
		name: "description",
		content: "Transgender Voice Trainer"
	}];
}
var home_default = UNSAFE_withComponentProps(function Home() {
	return /* @__PURE__ */ jsx(Welcome, {});
});
// \0virtual:react-router/server-manifest
var server_manifest_default = {
	"entry": {
		"module": "/assets/entry.client-VG0dkUaa.js",
		"imports": ["/assets/jsx-runtime-8t6Bcf3b.js"],
		"css": []
	},
	"routes": {
		"root": {
			"id": "root",
			"parentId": void 0,
			"path": "",
			"index": void 0,
			"caseSensitive": void 0,
			"hasAction": false,
			"hasLoader": false,
			"hasClientAction": false,
			"hasClientLoader": false,
			"hasClientMiddleware": false,
			"hasDefaultExport": true,
			"hasErrorBoundary": true,
			"module": "/assets/root-DFfSb3NV.js",
			"imports": ["/assets/jsx-runtime-8t6Bcf3b.js"],
			"css": ["/assets/app-BL32gKEJ.css"],
			"clientActionModule": void 0,
			"clientLoaderModule": void 0,
			"clientMiddlewareModule": void 0,
			"hydrateFallbackModule": void 0
		},
		"routes/home": {
			"id": "routes/home",
			"parentId": "root",
			"path": void 0,
			"index": true,
			"caseSensitive": void 0,
			"hasAction": false,
			"hasLoader": false,
			"hasClientAction": false,
			"hasClientLoader": false,
			"hasClientMiddleware": false,
			"hasDefaultExport": true,
			"hasErrorBoundary": false,
			"module": "/assets/home-C3BHBqAS.js",
			"imports": ["/assets/jsx-runtime-8t6Bcf3b.js"],
			"css": ["/assets/app-BL32gKEJ.css"],
			"clientActionModule": void 0,
			"clientLoaderModule": void 0,
			"clientMiddlewareModule": void 0,
			"hydrateFallbackModule": void 0
		}
	},
	"url": "/assets/manifest-0ae2e2f3.js",
	"version": "0ae2e2f3",
	"sri": void 0
};
// \0virtual:react-router/server-build
var assetsBuildDirectory = "build/client";
var basename = "/";
var future = {
	"unstable_customRouteDiscovery": false,
	"unstable_enableNodeReadableStream": false,
	"unstable_optimizeDeps": false
};
var ssr = true;
var unstable_apiOnly = false;
var unstable_apiServerOrigin = void 0;
var isSpaMode = false;
var prerender = [];
var routeDiscovery = {
	"mode": "lazy",
	"manifestPath": "/__manifest"
};
var publicPath = "/";
var entry = { module: entry_server_node_exports };
var routes = {
	"root": {
		id: "root",
		parentId: void 0,
		path: "",
		index: void 0,
		caseSensitive: void 0,
		module: root_exports
	},
	"routes/home": {
		id: "routes/home",
		parentId: "root",
		path: void 0,
		index: true,
		caseSensitive: void 0,
		module: home_exports
	}
};
var allowedActionOrigins = false;
export { allowedActionOrigins, server_manifest_default as assets, assetsBuildDirectory, basename, entry, future, isSpaMode, prerender, publicPath, routeDiscovery, routes, ssr, unstable_apiOnly, unstable_apiServerOrigin };
