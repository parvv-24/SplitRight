import { createFileRoute } from "@tanstack/react-router";
import * as Screen from "@/screens/index";

export const Route = createFileRoute("/")({
  ...Screen.routeOptions,
});
