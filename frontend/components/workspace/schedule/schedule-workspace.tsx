"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useWorkspace } from "@/lib/workspace/store";
import type {
  Clinic,
  DayOfWeek,
  ScheduleViewMode,
} from "@/lib/workspace/types";
import { ScheduleGrid } from "./schedule-grid";
import {
  ScheduleSidePanel,
  type ScheduleSelection,
} from "./schedule-side-panel";

const VALID_VIEWS: ScheduleViewMode[] = [
  "clinica",
  "profissional",
  "paciente",
  "especialidade",
];

export function ScheduleWorkspace({ clinic }: { clinic: Clinic }) {
  const searchParams = useSearchParams();
  const {
    preferredScheduleView,
    setScheduleView,
    moveAppointment,
  } = useWorkspace();

  const [viewMode, setViewMode] = useState<ScheduleViewMode>(
    preferredScheduleView
  );
  const [selectedEntityId, setSelectedEntityId] = useState<string>("");
  const [selection, setSelection] = useState<ScheduleSelection>({
    type: "none",
  });
  const [dropError, setDropError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState<string>("");

  // Sync URL query params (?view=, ?entity=, ?focus=, ?new=1)
  useEffect(() => {
    const viewParam = searchParams.get("view") as ScheduleViewMode | null;
    const entityParam = searchParams.get("entity");
    const focusParam = searchParams.get("focus");
    const newParam = searchParams.get("new");

    if (viewParam && VALID_VIEWS.includes(viewParam)) {
      setViewMode(viewParam);
      setScheduleView(viewParam);
      if (entityParam) setSelectedEntityId(entityParam);
    }

    if (focusParam && clinic.appointments.some((a) => a.id === focusParam)) {
      setSelection({ type: "appointment", appointmentId: focusParam });
    } else if (newParam === "1") {
      const firstDay = clinic.operatingDays[0] ?? 0;
      const firstHour = clinic.operatingShifts[0]?.startHour ?? 8;
      setSelection({ type: "slot", day: firstDay, hour: firstHour });
    }
  }, [searchParams, clinic.appointments, clinic.operatingDays, clinic.operatingShifts, setScheduleView]);

  // Ensure a valid entity is selected when switching away from "clinica"
  useEffect(() => {
    if (viewMode === "profissional") {
      if (!clinic.professionals.some((p) => p.id === selectedEntityId)) {
        setSelectedEntityId(clinic.professionals[0]?.id ?? "");
      }
    } else if (viewMode === "paciente") {
      if (!clinic.patients.some((p) => p.id === selectedEntityId)) {
        setSelectedEntityId(clinic.patients[0]?.id ?? "");
      }
    } else if (viewMode === "especialidade") {
      if (!clinic.specialties.some((s) => s.id === selectedEntityId)) {
        setSelectedEntityId(clinic.specialties[0]?.id ?? "");
      }
    }
  }, [viewMode, clinic.professionals, clinic.patients, clinic.specialties, selectedEntityId]);

  const handleChangeView = (nextView: ScheduleViewMode) => {
    setViewMode(nextView);
    setScheduleView(nextView);
    setDropError(null);
    setAnnouncement(`Visualização alterada para ${nextView}.`);
  };

  const handleDropMove = (
    appointmentId: string,
    day: DayOfWeek,
    hour: number
  ) => {
    const res = moveAppointment(clinic.id, appointmentId, { day, hour });
    if (!res.ok) {
      setDropError(res.message);
      setAnnouncement(res.message);
    } else {
      setDropError(null);
      setSelection({ type: "appointment", appointmentId });
      setAnnouncement(res.message);
    }
  };

  const handleStartManualAtDefault = () => {
    const day = clinic.operatingDays[0] ?? 0;
    const hour = clinic.operatingShifts[0]?.startHour ?? 8;
    setSelection({ type: "slot", day, hour });
  };

  return (
    <>
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <ScheduleGrid
        clinic={clinic}
        viewMode={viewMode}
        selectedEntityId={selectedEntityId}
        selection={selection}
        onChangeView={handleChangeView}
        onChangeEntity={setSelectedEntityId}
        onSelectAppointment={(id) => {
          setDropError(null);
          setSelection({ type: "appointment", appointmentId: id });
        }}
        onSelectSlot={(day, hour) => {
          setDropError(null);
          setSelection({ type: "slot", day, hour });
        }}
        onDropMove={handleDropMove}
        dropError={dropError}
        onDismissDropError={() => setDropError(null)}
        sidePanel={
          <ScheduleSidePanel
            clinic={clinic}
            selection={selection}
            onSelectAppointment={(id) => {
              setDropError(null);
              setSelection({ type: "appointment", appointmentId: id });
            }}
            onClearSelection={() => setSelection({ type: "none" })}
            onAnnounce={setAnnouncement}
            onStartManualAtDefault={handleStartManualAtDefault}
          />
        }
      />
    </>
  );
}
