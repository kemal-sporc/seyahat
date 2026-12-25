"use client";

import { useRef, useState } from "react";
import { Badge, Button, Card, Input } from "@/components/ui";
import { formatCurrencyTRY } from "@/lib/format";
import type { SavedTrip } from "@/lib/schema";

export interface SavedTripsProps {
  trips: SavedTrip[];
  activeTripId: string | null;
  canSaveCurrent: boolean;
  onSaveCurrent: () => void;
  onLoadTrip: (trip: SavedTrip) => void;
  onDeleteTrip: (id: string) => void;
  onRenameTrip: (id: string, newName: string) => void;
  onDuplicateTrip: (id: string) => void;
  onExportAllJson: () => void;
  onExportSingleJson: (trip: SavedTrip) => void;
  onImportJson: (file: File) => void;
}

function formatSavedDate(isoString: string): string {
  try {
    return new Intl.DateTimeFormat("tr-TR", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}

/** Tarayıcıda (localStorage) saklanan planları listeler ve yönetir. */
export function SavedTrips({
  trips,
  activeTripId,
  canSaveCurrent,
  onSaveCurrent,
  onLoadTrip,
  onDeleteTrip,
  onRenameTrip,
  onDuplicateTrip,
  onExportAllJson,
  onExportSingleJson,
  onImportJson,
}: SavedTripsProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredTrips = trips.filter((trip) => {
    if (!normalizedQuery) return true;
    const displayName = (
      trip.name ?? `${trip.plan.city} (${trip.plan.days.length} Gün)`
    ).toLowerCase();
    const city = trip.plan.city.toLowerCase();
    const notes = (trip.request.notes ?? "").toLowerCase();
    return (
      displayName.includes(normalizedQuery) ||
      city.includes(normalizedQuery) ||
      notes.includes(normalizedQuery)
    );
  });

  const startRename = (trip: SavedTrip) => {
    setConfirmDeleteId(null);
    setEditingId(trip.id);
    setEditingName(
      trip.name ?? `${trip.plan.city} (${trip.plan.days.length} Gün)`
    );
  };

  const commitRename = (id: string) => {
    if (!editingName.trim()) return;
    onRenameTrip(id, editingName);
    setEditingId(null);
    setEditingName("");
  };

  return (
    <Card className="flex flex-col gap-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-semibold tracking-tight text-foreground">
              Kayıtlı Planlarım
            </h2>
            <Badge variant="default">{trips.length}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Planlarınız tarayıcınızda saklanır; JSON olarak dışa veya içe
            aktarabilirsiniz.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={!canSaveCurrent}
            onClick={onSaveCurrent}
          >
            Mevcut Planı Kaydet
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={trips.length === 0}
            onClick={onExportAllJson}
          >
            JSON Dışa Aktar
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          >
            JSON İçe Aktar
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) {
                onImportJson(file);
              }
              e.target.value = "";
            }}
          />
        </div>
      </div>

      {trips.length > 0 && (
        <div className="max-w-md">
          <Input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Plan adı veya şehir ara..."
            aria-label="Kayıtlı planlarda ara"
          />
        </div>
      )}

      {trips.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface-muted/30 p-6 text-center text-sm text-muted-foreground">
          Henüz kayıtlı bir seyahat planınız yok. Bir rota oluşturduktan sonra
          &ldquo;Mevcut Planı Kaydet&rdquo; düğmesiyle buraya ekleyebilirsiniz.
        </div>
      ) : filteredTrips.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface-muted/30 p-6 text-center text-sm text-muted-foreground">
          Aramanızla eşleşen kayıtlı plan bulunamadı.
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {filteredTrips.map((trip) => {
            const displayName =
              trip.name ?? `${trip.plan.city} (${trip.plan.days.length} Gün)`;
            const isActive = activeTripId === trip.id;
            const isEditing = editingId === trip.id;
            const isConfirmingDelete = confirmDeleteId === trip.id;

            return (
              <div
                key={trip.id}
                className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 transition-colors ${
                  isActive
                    ? "border-primary bg-primary/5"
                    : "border-border bg-surface"
                }`}
              >
                <div className="flex flex-col gap-2">
                  {isEditing ? (
                    <form
                      className="flex flex-wrap items-center gap-2 sm:flex-nowrap"
                      onSubmit={(e) => {
                        e.preventDefault();
                        commitRename(trip.id);
                      }}
                    >
                      <Input
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        aria-label="Yeni plan adı"
                        autoFocus
                      />
                      <Button type="submit" size="sm">
                        Kaydet
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingId(null)}
                      >
                        İptal
                      </Button>
                    </form>
                  ) : (
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-semibold text-foreground">
                          {displayName}
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          {formatSavedDate(trip.createdAt)}
                        </p>
                      </div>
                      <Badge variant={isActive ? "primary" : "accent"}>
                        {trip.plan.days.length} gün · {trip.request.people} kişi
                      </Badge>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span>Şehir: {trip.plan.city}</span>
                    <span className="font-semibold tabular-nums text-foreground">
                      {formatCurrencyTRY(trip.plan.totalCost)}
                    </span>
                  </div>
                </div>

                {isConfirmingDelete ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-xs">
                    <span className="font-medium text-danger">
                      Bu plan kalıcı olarak silinsin mi?
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        onClick={() => {
                          onDeleteTrip(trip.id);
                          setConfirmDeleteId(null);
                        }}
                      >
                        Evet, Sil
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setConfirmDeleteId(null)}
                      >
                        Vazgeç
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-1.5 border-t border-border/70 pt-3">
                    <Button
                      type="button"
                      variant={isActive ? "primary" : "outline"}
                      size="sm"
                      onClick={() => onLoadTrip(trip)}
                    >
                      Aç
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => startRename(trip)}
                    >
                      Adlandır
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => onDuplicateTrip(trip.id)}
                    >
                      Kopyala
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => onExportSingleJson(trip)}
                    >
                      JSON
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="ml-auto text-danger hover:bg-danger/10"
                      onClick={() => {
                        setEditingId(null);
                        setConfirmDeleteId(trip.id);
                      }}
                    >
                      Sil
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
