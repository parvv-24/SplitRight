import { createFileRoute } from "@tanstack/react-router";
import * as Screen from "@/screens/welcome";

export const Route = createFileRoute("/welcome")({
  ...Screen.routeOptions,
});
