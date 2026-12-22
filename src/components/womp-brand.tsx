import "./womp-brand.css";

/** Shared app-corner identity; the desktop icon remains unchanged. */
export function WompBrand({compact=false}:{compact?:boolean}) {
  return <span className={`womp-identity${compact?' womp-identity-compact':''}`}>
    {/* A static SVG keeps the white frame and disc sharp at every display scale. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src="/womp-mark.svg" width={34} height={34} alt="" aria-hidden="true" draggable={false}/>
    <strong><span>.</span>womp</strong>
  </span>;
}
