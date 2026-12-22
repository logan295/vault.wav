"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";

export function VirtualTrackList({ count, renderRow, rowHeight=56, activeIndex, getItemKey, header }: { header?:ReactNode; count: number; getItemKey?:(index:number)=>string; activeIndex?:number; rowHeight?:number; renderRow: (index: number) => ReactNode }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  // Optional headings reserve 36px in the virtual scroll coordinates, so sorting and scroll-to-index stay aligned.
  // This stateful virtualizer is intentionally excluded from compiler memoization.
  // eslint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer({ count, getItemKey, getScrollElement: () => scrollRef.current, estimateSize: () => rowHeight, paddingStart:header?36:0, scrollPaddingStart:header?36:0, overscan: 5 });
  useEffect(()=>{if(activeIndex!==undefined&&activeIndex>=0&&activeIndex<count)virtualizer.scrollToIndex(activeIndex,{align:"auto"});},[activeIndex,count,virtualizer]);
  return <div ref={scrollRef} className="track-scroll" role="list" aria-label="Tracks" style={{ height: Math.min(count * rowHeight+(header?36:0), 840) }}>
    <div style={{ height: virtualizer.getTotalSize(), position: "relative", width: "100%" }}>
      {header&&<div className="track-scroll-heading">{header}</div>}
      {virtualizer.getVirtualItems().map(row => <div role="listitem" key={row.key} style={{ position: "absolute", top: 0, left: 0, width: "100%", height: row.size, transform: `translateY(${row.start}px)` }}>{renderRow(row.index)}</div>)}
    </div>
  </div>;
}
