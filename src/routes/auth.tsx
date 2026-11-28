import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/clearair/auth";
import { pageHead } from "@/lib/clearair/data";
export const Route = createFileRoute("/auth")({
  head: () =>
    pageHead(
      "Your ClearAir Account",
      "Sign in or create an account to save routines and track your impact.",
    ),
  component: AuthPage,
});
