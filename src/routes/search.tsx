import { createFileRoute } from "@tanstack/react-router";
import * as Screen from "@/screens/search";

export const Route = createFileRoute("/search")({
  ...Screen.routeOptions,
});
