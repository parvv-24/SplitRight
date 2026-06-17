import { createFileRoute } from "@tanstack/react-router";
import * as Screen from "@/screens/outstanding";

export const Route = createFileRoute("/outstanding")({
  ...Screen.routeOptions,
});
