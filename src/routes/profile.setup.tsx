import { createFileRoute } from "@tanstack/react-router";
import * as Screen from "@/screens/profile.setup";

export const Route = createFileRoute("/profile/setup")({
  ...Screen.routeOptions,
});
