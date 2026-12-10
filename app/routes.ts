import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("readalong/:book", "./routes/readalong.tsx"),
] satisfies RouteConfig;
