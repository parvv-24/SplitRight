import { createFileRoute } from "@tanstack/react-router";
import * as Screen from "@/screens/friends";

export const Route = createFileRoute("/friends")({
  ...Screen.routeOptions,
});
