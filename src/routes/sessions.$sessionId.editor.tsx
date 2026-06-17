import { createFileRoute } from "@tanstack/react-router";
import * as Screen from "@/screens/sessions.$sessionId.editor";

export const Route = createFileRoute("/sessions/$sessionId/editor")({
  ...Screen.routeOptions,
});
