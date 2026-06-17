import { createFileRoute } from "@tanstack/react-router";
import * as Screen from "@/screens/profile";

export const Route = createFileRoute("/profile")({
  ...Screen.routeOptions,
});
