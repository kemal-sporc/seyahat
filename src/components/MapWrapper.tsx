"use client";

import dynamic from "next/dynamic";
import { Card, Spinner } from "@/components/ui";
import type { MapViewProps } from "@/components/MapView";

const DynamicMapView = dynamic(
  () => import("@/components/MapView").then((mod) => mod.MapView),
  {
    ssr: false,
    loading: () => (
      <Card className="flex h-[440px] flex-col items-center justify-center gap-3 p-6">
        <Spinner size="md" label="Harita yükleniyor..." />
        <p className="text-sm text-muted-foreground">Harita yükleniyor...</p>
      </Card>
    ),
  }
);

/** Harita bileşenini yalnızca istemci tarafında (SSR olmadan) yükleyen sarmalayıcı. */
export function MapWrapper(props: MapViewProps) {
  return <DynamicMapView {...props} />;
}
