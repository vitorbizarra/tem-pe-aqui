"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import {
  clampPan,
  MAX_SCALE,
  MIN_SCALE,
  RESET,
  zoomAt,
  type Point,
  type Size,
  type View,
} from "@/lib/photos/zoom";

export type Photo = { src: string; alt: string };

type Props = {
  photos: Photo[];
  /** Classes of the thumbnail list and of each thumbnail (layout differs per page). */
  listClassName: string;
  itemClassName: string;
  /** `sizes` of the thumbnails. */
  sizes: string;
};

const ZOOM_STEP = 1.6;
const DOUBLE_TAP_MS = 300;
const SWIPE_PX = 60;

/** Thumbnails that open a full-screen viewer with zoom (pinch, wheel, double tap, buttons) and pan. */
export function PhotoGallery({ photos, listClassName, itemClassName, sizes }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState<number | null>(null);

  function open(photoIndex: number) {
    setIndex(photoIndex);
    dialog.current?.showModal();
  }

  return (
    <>
      <ul aria-label="Fotos" className={listClassName}>
        {photos.map((photo, photoIndex) => (
          <li key={photo.src} className={itemClassName}>
            <button
              type="button"
              onClick={() => open(photoIndex)}
              className="absolute inset-0 cursor-zoom-in focus-visible:outline-offset-[-6px]"
            >
              <Image src={photo.src} alt="" fill unoptimized sizes={sizes} className="object-cover" />
              <span className="sr-only">Ampliar {photo.alt}</span>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        aria-label="Foto ampliada"
        onClose={() => setIndex(null)}
        className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none bg-ink/95 p-0 text-white backdrop:bg-transparent"
      >
        {index !== null ? (
          <Viewer
            photos={photos}
            index={index}
            onIndexChange={setIndex}
            onClose={() => dialog.current?.close()}
          />
        ) : null}
      </dialog>
    </>
  );
}

type ViewerProps = {
  photos: Photo[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
};

function Viewer({ photos, index, onIndexChange, onClose }: ViewerProps) {
  const statusId = useId();
  const stage = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const [view, setView] = useState<View>(RESET);
  // Gesture bookkeeping lives in refs: it changes on every pointer move.
  const viewRef = useRef(view);
  const pointers = useRef(new Map<number, Point>());
  const pinch = useRef<{ distance: number; mid: Point; view: View } | null>(null);
  const drag = useRef<{ start: Point; last: Point } | null>(null);
  const lastTap = useRef<{ time: number; point: Point } | null>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  // The dialog opens before this content exists, so focus would stay on the dialog
  // itself, outside the keyboard shortcuts. Start on "Fechar" instead.
  useEffect(() => {
    closeButton.current?.focus();
  }, []);

  const photo = photos[index];
  const many = photos.length > 1;

  function apply(next: View) {
    viewRef.current = next;
    setView(next);
  }

  function sizes(): { image: Size; viewer: Size } {
    return {
      image: { width: image.current?.offsetWidth ?? 0, height: image.current?.offsetHeight ?? 0 },
      viewer: { width: stage.current?.clientWidth ?? 0, height: stage.current?.clientHeight ?? 0 },
    };
  }

  /** Client coordinates to coordinates relative to the viewer's center. */
  function toStage(clientX: number, clientY: number): Point {
    const rect = stage.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return { x: clientX - rect.left - rect.width / 2, y: clientY - rect.top - rect.height / 2 };
  }

  function zoomTo(scale: number, point: Point = { x: 0, y: 0 }) {
    const { image: imageSize, viewer } = sizes();
    apply(zoomAt(viewRef.current, scale, point, imageSize, viewer));
  }

  function go(step: number) {
    if (!many) return;
    apply(RESET);
    onIndexChange((index + step + photos.length) % photos.length);
  }

  // Mouse wheel / trackpad zoom. Native listener: React's wheel handler is passive
  // and could not stop the page from scrolling behind the viewer.
  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    function onWheel(event: WheelEvent) {
      event.preventDefault();
      const { image: imageSize, viewer } = sizes();
      const rect = element!.getBoundingClientRect();
      const point = {
        x: event.clientX - rect.left - rect.width / 2,
        y: event.clientY - rect.top - rect.height / 2,
      };
      const next = viewRef.current.scale * Math.exp(-event.deltaY * 0.0025);
      apply(zoomAt(viewRef.current, next, point, imageSize, viewer));
    }
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, []);

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = toStage(event.clientX, event.clientY);
    pointers.current.set(event.pointerId, point);
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()] as [Point, Point];
      pinch.current = {
        distance: Math.hypot(a.x - b.x, a.y - b.y),
        mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
        view: viewRef.current,
      };
      drag.current = null;
    } else if (pointers.current.size === 1) {
      drag.current = { start: point, last: point };
    }
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!pointers.current.has(event.pointerId)) return;
    const point = toStage(event.clientX, event.clientY);
    pointers.current.set(event.pointerId, point);
    const { image: imageSize, viewer } = sizes();

    if (pinch.current && pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()] as [Point, Point];
      const distance = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const start = pinch.current;
      const zoomed = zoomAt(
        start.view,
        (start.view.scale * distance) / start.distance,
        start.mid,
        imageSize,
        viewer,
      );
      // Moving both fingers together also pans.
      apply(
        clampPan(
          { ...zoomed, x: zoomed.x + mid.x - start.mid.x, y: zoomed.y + mid.y - start.mid.y },
          imageSize,
          viewer,
        ),
      );
      return;
    }

    if (drag.current && viewRef.current.scale > MIN_SCALE) {
      const current = viewRef.current;
      const next = {
        ...current,
        x: current.x + point.x - drag.current.last.x,
        y: current.y + point.y - drag.current.last.y,
      };
      apply(clampPan(next, imageSize, viewer));
    }
    if (drag.current) drag.current.last = point;
  }

  function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    const point = toStage(event.clientX, event.clientY);
    pointers.current.delete(event.pointerId);
    if (pointers.current.size < 2) pinch.current = null;

    const gesture = drag.current;
    drag.current = null;
    if (!gesture || pointers.current.size > 0) return;
    const moved = Math.hypot(point.x - gesture.start.x, point.y - gesture.start.y);

    // Swipe sideways to change photo when not zoomed.
    if (viewRef.current.scale === MIN_SCALE && Math.abs(point.x - gesture.start.x) > SWIPE_PX) {
      go(point.x < gesture.start.x ? 1 : -1);
      return;
    }

    // Double tap (touch and pen; mice use onDoubleClick) toggles zoom at that spot.
    if (event.pointerType !== "mouse" && moved < 10) {
      const now = Date.now();
      const previous = lastTap.current;
      if (previous && now - previous.time < DOUBLE_TAP_MS) {
        toggleZoom(point);
        lastTap.current = null;
      } else {
        lastTap.current = { time: now, point };
      }
    }
  }

  function toggleZoom(point: Point) {
    zoomTo(viewRef.current.scale > MIN_SCALE ? MIN_SCALE : 2.5, point);
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "ArrowRight") go(1);
    else if (event.key === "ArrowLeft") go(-1);
    else if (event.key === "+" || event.key === "=") zoomTo(viewRef.current.scale * ZOOM_STEP);
    else if (event.key === "-") zoomTo(viewRef.current.scale / ZOOM_STEP);
    else if (event.key === "0") apply(RESET);
    else return;
    event.preventDefault();
  }

  if (!photo) return null;
  const percent = Math.round(view.scale * 100);

  return (
    <div className="flex h-full flex-col" onKeyDown={onKeyDown}>
      <div className="flex items-center gap-2 p-3">
        <p id={statusId} aria-live="polite" className="flex-1 text-sm font-bold">
          {many ? `Foto ${index + 1} de ${photos.length}` : "Foto"}
          <span className="sr-only">, zoom {percent}%</span>
        </p>
        <ToolButton
          label="Diminuir zoom"
          onClick={() => zoomTo(view.scale / ZOOM_STEP)}
          disabled={view.scale <= MIN_SCALE}
        >
          −
        </ToolButton>
        <ToolButton
          label="Aumentar zoom"
          onClick={() => zoomTo(view.scale * ZOOM_STEP)}
          disabled={view.scale >= MAX_SCALE}
        >
          +
        </ToolButton>
        <ToolButton label="Fechar" onClick={onClose} buttonRef={closeButton}>
          ×
        </ToolButton>
      </div>

      <div
        ref={stage}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={(event) => toggleZoom(toStage(event.clientX, event.clientY))}
        className={`relative flex min-h-0 flex-1 touch-none items-center justify-center overflow-hidden select-none ${
          view.scale > MIN_SCALE ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in"
        }`}
      >
        {/* Plain img: shown at full size from Storage, scaled with a transform. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={image}
          key={photo.src}
          src={photo.src}
          alt={photo.alt}
          draggable={false}
          aria-describedby={statusId}
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})` }}
          className="max-h-full max-w-full object-contain will-change-transform"
        />
      </div>

      {many ? (
        <div className="flex items-center justify-between gap-3 p-3">
          <ToolButton label="Foto anterior" onClick={() => go(-1)}>
            ‹
          </ToolButton>
          <p className="text-center text-sm text-white/80">Pince ou toque duas vezes para ampliar</p>
          <ToolButton label="Próxima foto" onClick={() => go(1)}>
            ›
          </ToolButton>
        </div>
      ) : (
        <p className="p-3 text-center text-sm text-white/80">Pince ou toque duas vezes para ampliar</p>
      )}
    </div>
  );
}

function ToolButton({
  label,
  onClick,
  disabled = false,
  buttonRef,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  buttonRef?: React.Ref<HTMLButtonElement>;
  children: React.ReactNode;
}) {
  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="btn btn-secondary size-12 min-h-12 p-0 text-2xl"
    >
      <span aria-hidden="true">{children}</span>
      <span className="sr-only">{label}</span>
    </button>
  );
}
