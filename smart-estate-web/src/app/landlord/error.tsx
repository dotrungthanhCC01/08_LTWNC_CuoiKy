"use client";

import { RouteError } from "@/components/common/RouteStatus";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  return <RouteError error={error} retry={retry} homeHref="/landlord" />;
}
