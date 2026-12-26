"use client";

import { useEffect, useRef } from "react";

type EditableInput = HTMLInputElement | HTMLTextAreaElement;

type EditableSnapshot = {
  element: EditableInput;
  value: string;
};

type UseKeyboardScanOptions = {
  enabled: boolean;
  onScan: (code: string) => void;
};

const FAST_KEY_GAP_MS = 45;
const FAST_SEQUENCE_MAX_MS = 500;
const BUFFER_TIMEOUT_MS = 2_500;
const MIN_EDITABLE_SCAN_LENGTH = 3;

function getEditableInput(target: EventTarget | null): EditableInput | null {
  if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement) {
    return target;
  }

  return null;
}

function isOtherFormControl(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.matches("select") || target.isContentEditable)
  );
}

function restoreEditableValue(snapshot: EditableSnapshot): void {
  const { element, value } = snapshot;
  const prototype =
    element instanceof HTMLInputElement
      ? HTMLInputElement.prototype
      : HTMLTextAreaElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(prototype, "value")?.set;

  setter?.call(element, value);
  element.dispatchEvent(new Event("input", { bubbles: true }));
}

/**
 * Captures keyboard-wedge RFID scanner input globally so staff can simply tap
 * an employee ID without clicking an input.
 *
 * - When focus is on the page, any typed characters followed by Enter register
 *   the ID.
 * - When focus is inside a text field (for example the search box), only a
 *   scanner-speed sequence ending in Enter is treated as a scan; the field is
 *   restored to its previous value. Normal typing and Enter are untouched.
 * - Selects, contenteditable elements, modifier shortcuts, and IME composition
 *   are ignored.
 */
export function useKeyboardScan({ enabled, onScan }: UseKeyboardScanOptions) {
  const onScanRef = useRef(onScan);

  useEffect(() => {
    onScanRef.current = onScan;
  });

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let buffer = "";
    let lastKeyTime = 0;
    let sequenceStartTime = 0;
    let fastSequence = true;
    let startedInEditable = false;
    let editableSnapshot: EditableSnapshot | null = null;

    function reset() {
      buffer = "";
      lastKeyTime = 0;
      sequenceStartTime = 0;
      fastSequence = true;
      startedInEditable = false;
      editableSnapshot = null;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target;

      if (isOtherFormControl(target)) {
        reset();
        return;
      }

      const editable = getEditableInput(target);
      const now = performance.now();

      if (event.key === "Escape") {
        reset();
        return;
      }

      if (event.key === "Enter") {
        const code = buffer.trim();
        const fromEditable = startedInEditable;
        const snapshot = editableSnapshot;
        const wasFast =
          fastSequence && now - sequenceStartTime <= FAST_SEQUENCE_MAX_MS;
        const isBuffered = buffer.length > 0;
        const isStale = lastKeyTime > 0 && now - lastKeyTime > BUFFER_TIMEOUT_MS;

        reset();

        if (!code || isStale) {
          return;
        }

        if (fromEditable) {
          const looksLikeScan =
            wasFast && isBuffered && code.length >= MIN_EDITABLE_SCAN_LENGTH;

          if (!looksLikeScan) {
            return;
          }
        }

        event.preventDefault();
        event.stopPropagation();

        if (fromEditable && snapshot) {
          restoreEditableValue(snapshot);
        }

        onScanRef.current(code);
        return;
      }

      if (event.key.length !== 1 || event.key === " ") {
        return;
      }

      if (buffer.length === 0 || now - lastKeyTime > BUFFER_TIMEOUT_MS) {
        buffer = "";
        sequenceStartTime = now;
        fastSequence = true;
        startedInEditable = Boolean(editable);
        editableSnapshot = editable
          ? { element: editable, value: editable.value }
          : null;
      } else if (now - lastKeyTime > FAST_KEY_GAP_MS) {
        fastSequence = false;
      }

      if (now - sequenceStartTime > FAST_SEQUENCE_MAX_MS) {
        fastSequence = false;
      }

      lastKeyTime = now;
      buffer += event.key;
    }

    window.addEventListener("keydown", handleKeyDown, true);
    window.addEventListener("blur", reset);

    return () => {
      window.removeEventListener("keydown", handleKeyDown, true);
      window.removeEventListener("blur", reset);
    };
  }, [enabled]);
}
