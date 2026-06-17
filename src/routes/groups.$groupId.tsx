import { createFileRoute } from "@tanstack/react-router";
import * as Screen from "@/screens/groups.$groupId";

export const Route = createFileRoute("/groups/$groupId")({
  ...Screen.routeOptions,
});
