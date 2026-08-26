"use client";

import { ChevronDown, GripVertical, Plus, Route, X } from "lucide-react";
import { type PointerEvent, useId, useRef, useState } from "react";
import { orientationProgrammes, type OrientationProgramme, type ProgrammeId } from "@/lib/onboarding";

export function ProgrammeDetails({ programme }: { programme: OrientationProgramme }) {
  return <dl className="programme-details">
    <div><dt>Purpose</dt><dd>{programme.purpose}</dd></div>
    <div><dt>Example activity</dt><dd>{programme.example}</dd></div>
    <div><dt>What to observe</dt><dd>{programme.observe}</dd></div>
    <div className="programme-details-boundary"><dd>Illustrative orientation content—not a programme protocol or a recommendation for Derrick.</dd></div>
  </dl>;
}

type Props = {
  selected: ProgrammeId[];
  rationales: Partial<Record<ProgrammeId, string>>;
  onAdd: (id: ProgrammeId) => void;
  onRemove: (id: ProgrammeId) => void;
  onRationaleChange: (id: ProgrammeId, value: string) => void;
};

export function ProgrammePlanner({ selected, rationales, onAdd, onRemove, onRationaleChange }: Props) {
  const [expanded, setExpanded] = useState<ProgrammeId[]>([]);
  const [dragged, setDragged] = useState<ProgrammeId | null>(null);
  const [pointerPosition, setPointerPosition] = useState<{ x: number; y: number } | null>(null);
  const pointerDrag = useRef<{ id: ProgrammeId; x: number; y: number; pointerId: number; started: boolean } | null>(null);
  const suppressClick = useRef(false);
  const prefix = useId();

  function toggle(id: ProgrammeId) {
    if (suppressClick.current) { suppressClick.current = false; return; }
    setExpanded((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  function startDrag(event: PointerEvent, id: ProgrammeId) {
    const target = event.target as Element;
    if (event.button !== 0 || target.closest(".programme-selection-action")) return;
    if (event.pointerType === "touch" && !target.closest(".programme-drag-grip")) return;
    pointerDrag.current = { id, x: event.clientX, y: event.clientY, pointerId: event.pointerId, started: false };
    // A stationary pointer remains an ordinary details-button click.
  }

  function endDrag() {
    setDragged(null);
    setPointerPosition(null);
    pointerDrag.current = null;
    window.setTimeout(() => { suppressClick.current = false; }, 0);
  }

  function moveDrag(event: PointerEvent) {
    const current = pointerDrag.current;
    if (!current || current.pointerId !== event.pointerId) return;
    if (!current.started && Math.hypot(event.clientX - current.x, event.clientY - current.y) < 8) return;
    if (!current.started) event.currentTarget.setPointerCapture(event.pointerId);
    current.started = true;
    suppressClick.current = true;
    setDragged(current.id);
    setPointerPosition({ x: event.clientX, y: event.clientY });
  }

  function drop(event: PointerEvent) {
    const current = pointerDrag.current;
    if (current?.started) {
      const destination = document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-programme-destination]")?.getAttribute("data-programme-destination");
      if (destination === "plan") onAdd(current.id);
      if (destination === "shelf") onRemove(current.id);
    }
    endDrag();
  }

  function card(programme: OrientationProgramme, inPlan: boolean) {
    const isExpanded = expanded.includes(programme.id);
    const detailsId = `${prefix}-${programme.id}-details`;
    return <article className={`programme-disclosure ${programme.tone}${inPlan ? " in-plan" : ""}`} key={programme.id} data-programme-id={programme.id}>
      <div className="programme-disclosure-heading" onPointerDown={(event) => startDrag(event, programme.id)} onPointerMove={moveDrag} onPointerUp={drop} onPointerCancel={endDrag} onKeyDown={(event) => { if (event.key === "Escape") endDrag(); }}>
        <span className="programme-drag-grip" title="Drag this programme" aria-hidden="true"><GripVertical size={20} /></span>
        <button className="programme-disclosure-toggle" type="button" aria-label={`${programme.title} programme details`} aria-expanded={isExpanded} aria-controls={detailsId} onClick={() => toggle(programme.id)} onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            if (!event.repeat) { suppressClick.current = false; toggle(programme.id); }
          }
        }}>
          <span><strong>{programme.title}</strong><span>{programme.short}</span><small>{isExpanded ? "Hide details" : "Click to explore"}</small></span>
          <ChevronDown size={18} aria-hidden="true" />
        </button>
        <button className="programme-selection-action" type="button" onClick={() => inPlan ? onRemove(programme.id) : onAdd(programme.id)} aria-label={`${inPlan ? "Remove" : "Add"} ${programme.title} ${inPlan ? "from" : "to"} Derrick’s plan`}>
          {inPlan ? <X size={16} /> : <Plus size={16} />}<span>{inPlan ? "Remove" : "Add"}</span>
        </button>
      </div>
      <div id={detailsId} hidden={!isExpanded}><ProgrammeDetails programme={programme} /></div>
      {inPlan ? <label className="programme-rationale"><span>{programme.title}: why would you include this now?</span>
        <textarea rows={3} maxLength={1200} value={rationales[programme.id] ?? ""} onChange={(event) => onRationaleChange(programme.id, event.target.value)} placeholder="Connect the assessment finding to the purpose of this programme…" />
        <small>{(rationales[programme.id] ?? "").trim().length < 12 ? "Add a little more clinical reasoning to continue." : "Rationale recorded."}</small>
      </label> : null}
    </article>;
  }

  const available = orientationProgrammes.filter((programme) => !selected.includes(programme.id));
  return <div className="programme-planner" onPointerUp={drop} onPointerCancel={endDrag}>
    <section className="programme-pool" aria-label="Available programmes" data-programme-destination="shelf">
      <header><span>Programme shelf</span><small>Explore, then drag or add</small></header>
      <div>{available.map((programme) => card(programme, false))}</div>
      {!available.length ? <p className="programme-pool-empty">All programmes are currently in the plan.</p> : null}
    </section>
    <section className={`potential-plan${dragged ? " drag-ready" : ""}`} aria-label="Derrick potential plan" data-programme-destination="plan">
      <header><span>Potential plan for Derrick</span><small>{selected.length ? `${selected.length} selected` : "Drop programmes here"}</small></header>
      {selected.length ? <div>{selected.map((id) => card(orientationProgrammes.find((programme) => programme.id === id)!, true))}</div> : <div className="plan-drop-empty"><Route size={30} /><strong>Shape a provisional pathway</strong><p>Explore a programme, then drag its heading here. You can also use Add.</p></div>}
    </section>
    {dragged && pointerPosition ? <span className="programme-drag-preview" style={{ left: pointerPosition.x + 12, top: pointerPosition.y + 12 }} aria-hidden="true">{orientationProgrammes.find((programme) => programme.id === dragged)?.title}</span> : null}
  </div>;
}
