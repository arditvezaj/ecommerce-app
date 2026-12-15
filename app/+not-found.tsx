import { router } from "expo-router";

import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/States";

export default function NotFoundScreen() {
  return (
    <EmptyState
      icon="compass-outline"
      title="This page doesn't exist"
      message="The link may be broken or the page may have moved."
      action={<Button title="Go to home" onPress={() => router.replace("/")} />}
    />
  );
}
