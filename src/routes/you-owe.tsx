import { createFileRoute } from "@tanstack/react-router";
import * as Screen from "@/screens/you-owe";

export const Route = createFileRoute("/you-owe")({
  ...Screen.routeOptions,
});
