import { useEffect, useRef } from "react";

import "./pixel-blast.css";
import { startPixelBlast } from "./pixel-blast-renderer";

export default function PixelBlast() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(
    () => (canvasRef.current ? startPixelBlast(canvasRef.current) : undefined),
    []
  );

  return (
    <canvas ref={canvasRef} aria-hidden="true" className="pixel-blast-canvas" />
  );
}
