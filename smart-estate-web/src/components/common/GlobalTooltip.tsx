"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Tooltip chung cho toàn web (người dùng, chủ trọ, admin).
 *
 * Không cần sửa từng nút: mọi phần tử có `title="..."` sẽ hiện tooltip theo khung `.ui-tooltip`
 * (globals.css) thay cho ô tooltip mặc định của trình duyệt. Khi rê chuột / focus bàn phím,
 * `title` được chuyển sang `data-tooltip` để trình duyệt không hiện ô của nó nữa.
 *
 * Tùy chọn trên phần tử:
 * - `data-tooltip="..."`      : nội dung (dùng thay title nếu muốn)
 * - `data-tooltip-side="right"`: hướng hiện (top mặc định | bottom | right | left)
 */

type Side = "top" | "bottom" | "left" | "right";
type Tip = { text: string; x: number; y: number; side: Side };

const SELECTOR = "[title], [data-tooltip]";
const SKIP_TAGS = new Set(["IFRAME", "HTML", "BODY", "svg", "LINK", "STYLE"]);
const GAP = 8;
const MARGIN = 8;
const SHOW_DELAY = 250;

/** Phần tử gần nhất có tooltip; chuyển title → data-tooltip để chặn tooltip của trình duyệt */
const findTarget = (node: EventTarget | null): HTMLElement | null => {
  if (!(node instanceof Element)) return null;
  const el = node.closest<HTMLElement>(SELECTOR);
  if (!el || SKIP_TAGS.has(el.tagName)) return null;
  claimTitle(el);
  return el.dataset.tooltip ? el : null;
};

const claimTitle = (el: HTMLElement) => {
  const title = el.getAttribute("title");
  if (title == null) return;
  el.removeAttribute("title");
  if (!title.trim()) return;
  el.dataset.tooltip = title;
  // Nút chỉ có icon: title đang là tên đọc của trình đọc màn hình → giữ lại qua aria-label
  if (!el.hasAttribute("aria-label") && !el.textContent?.trim()) el.setAttribute("aria-label", title);
};

/** Tọa độ neo theo hướng; tự lật sang phía đối diện nếu không đủ chỗ */
const place = (rect: DOMRect, wanted: Side): Omit<Tip, "text"> => {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let side = wanted;
  if (side === "top" && rect.top < 44) side = "bottom";
  else if (side === "bottom" && vh - rect.bottom < 44) side = "top";
  else if (side === "right" && vw - rect.right < 160) side = "left";
  else if (side === "left" && rect.left < 160) side = "right";

  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const pos: Record<Side, [number, number]> = {
    top: [cx, rect.top - GAP],
    bottom: [cx, rect.bottom + GAP],
    right: [rect.right + GAP, cy],
    left: [rect.left - GAP, cy],
  };
  return { x: pos[side][0], y: pos[side][1], side };
};

const TRANSLATE: Record<Side, string> = {
  top: "translate(-50%, -100%)",
  bottom: "translate(-50%, 0)",
  right: "translate(0, -50%)",
  left: "translate(-100%, -50%)",
};
const ENTER_OFFSET: Record<Side, [string, string]> = {
  top: ["0", "3px"],
  bottom: ["0", "-3px"],
  right: ["-3px", "0"],
  left: ["3px", "0"],
};

export const GlobalTooltip = () => {
  const [tip, setTip] = useState<Tip | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [shift, setShift] = useState(0);

  useEffect(() => {
    let current: HTMLElement | null = null;
    let timer: number | undefined;
    let observer: MutationObserver | null = null;

    const hide = () => {
      window.clearTimeout(timer);
      observer?.disconnect();
      observer = null;
      current = null;
      setTip(null);
    };

    const show = (el: HTMLElement, immediate: boolean) => {
      if (current === el) return;
      hide();
      current = el;
      // Nội dung title đổi trong lúc đang hiện (vd. nút sáng/tối) → cập nhật, không để trình duyệt hiện ô cũ
      observer = new MutationObserver(() => {
        claimTitle(el);
        if (current === el) setTip((t) => (t ? { ...t, text: el.dataset.tooltip ?? "" } : t));
      });
      observer.observe(el, { attributes: true, attributeFilter: ["title", "data-tooltip"] });
      const open = () => {
        if (current !== el || !el.isConnected) return;
        const text = el.dataset.tooltip ?? "";
        if (!text) return;
        const side = (el.dataset.tooltipSide as Side) || "top";
        setTip({ ...place(el.getBoundingClientRect(), side), text });
      };
      if (immediate) open();
      else timer = window.setTimeout(open, SHOW_DELAY);
    };

    const onOver = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const el = findTarget(e.target);
      if (el) show(el, false);
      else if (current) hide();
    };
    const onOut = (e: PointerEvent) => {
      if (!current) return;
      const to = e.relatedTarget;
      if (to instanceof Node && current.contains(to)) return;
      hide();
    };
    const onFocus = (e: FocusEvent) => {
      const t = e.target;
      if (!(t instanceof HTMLElement) || !t.matches(":focus-visible")) return;
      const el = findTarget(t);
      if (el === t) show(el, true);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && hide();

    document.addEventListener("pointerover", onOver, true);
    document.addEventListener("pointerout", onOut, true);
    document.addEventListener("focusin", onFocus, true);
    document.addEventListener("focusout", hide, true);
    document.addEventListener("pointerdown", hide, true);
    document.addEventListener("keydown", onKey, true);
    window.addEventListener("scroll", hide, true);
    window.addEventListener("resize", hide);
    return () => {
      hide();
      document.removeEventListener("pointerover", onOver, true);
      document.removeEventListener("pointerout", onOut, true);
      document.removeEventListener("focusin", onFocus, true);
      document.removeEventListener("focusout", hide, true);
      document.removeEventListener("pointerdown", hide, true);
      document.removeEventListener("keydown", onKey, true);
      window.removeEventListener("scroll", hide, true);
      window.removeEventListener("resize", hide);
    };
  }, []);

  // Giữ tooltip trong màn hình (đẩy ngang khi sát mép)
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!tip || !box) return setShift(0);
    const r = box.getBoundingClientRect();
    const base = r.left - shift;
    const right = base + r.width;
    const vw = window.innerWidth;
    setShift(base < MARGIN ? MARGIN - base : right > vw - MARGIN ? vw - MARGIN - right : 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tip?.x, tip?.y, tip?.text]);

  if (!tip) return null;
  const [dx, dy] = ENTER_OFFSET[tip.side];
  return createPortal(
    <div
      role="tooltip"
      className="pointer-events-none fixed z-1000"
      style={{ left: tip.x + shift, top: tip.y, transform: TRANSLATE[tip.side] }}
    >
      <div
        ref={boxRef}
        key={`${tip.x}:${tip.y}`}
        className="ui-tooltip ui-tooltip-pop max-w-70 whitespace-pre-line wrap-break-word"
        style={{ ["--tt-dx" as string]: dx, ["--tt-dy" as string]: dy }}
      >
        {tip.text}
      </div>
    </div>,
    document.body,
  );
};
