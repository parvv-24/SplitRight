import { createFileRoute } from "@tanstack/react-router";
import * as Screen from "@/screens/sessions.$sessionId.settle";

export const Route = createFileRoute("/sessions/$sessionId/settle")({
  ...Screen.routeOptions,
});
