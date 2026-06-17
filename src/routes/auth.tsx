import { createFileRoute } from "@tanstack/react-router";
import * as Screen from "@/screens/auth";

export const Route = createFileRoute("/auth")({
  ...Screen.routeOptions,
});
