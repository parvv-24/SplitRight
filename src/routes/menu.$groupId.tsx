import { createFileRoute } from "@tanstack/react-router";
import * as Screen from "@/screens/menu.$groupId";

export const Route = createFileRoute("/menu/$groupId")({
  ...Screen.routeOptions,
});
