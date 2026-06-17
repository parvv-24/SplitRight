import { createFileRoute } from "@tanstack/react-router";
import * as Screen from "@/screens/dashboard";

export const Route = createFileRoute("/dashboard")({
  ...Screen.routeOptions,
});
