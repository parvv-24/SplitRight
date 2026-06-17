import { createFileRoute } from "@tanstack/react-router";
import * as Screen from "@/screens/owed-to-you";

export const Route = createFileRoute("/owed-to-you")({
  ...Screen.routeOptions,
});
