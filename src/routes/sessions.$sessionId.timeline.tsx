import { createFileRoute } from "@tanstack/react-router";
import * as Screen from "@/screens/sessions.$sessionId.timeline";

export const Route = createFileRoute("/sessions/$sessionId/timeline")({
  ...Screen.routeOptions,
});
