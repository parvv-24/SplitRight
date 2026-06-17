import { createFileRoute } from "@tanstack/react-router";
import * as Screen from "@/screens/notifications";

export const Route = createFileRoute("/notifications")({
  ...Screen.routeOptions,
});
