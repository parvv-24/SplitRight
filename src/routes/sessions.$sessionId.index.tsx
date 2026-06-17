import { createFileRoute } from "@tanstack/react-router";
import * as Screen from "@/screens/sessions.$sessionId.index";

export const Route = createFileRoute("/sessions/$sessionId/")({
  ...Screen.routeOptions,
});
