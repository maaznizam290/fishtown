import React, { useRef, useState } from 'react';

interface FloatingJoystickProps {
  onChange: (x: number, y: number) => void;
  disabled?: boolean;
}

export const FloatingJoystick: React.FC<FloatingJoystickProps> = ({ onChange, disabled }) => {
  const baseRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const pointerIdRef = useRef<number | null>(null);
  const maxRadius = 38;

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnob({ x: dx, y: dy });
    // Note: in Three.js world, +X is screen right when looking toward +Z? Wait:
    // Camera is at z - 21 looking toward +Z!
    // Looking from -Z toward +Z: +X is LEFT on screen, -X is RIGHT on screen!
    // Wait let's verify right-handed coordinate system:
    // Camera at (0, 17, -21) looking at (0, 1, +4): forward is +Z, up is +Y.
    // forward x up = (0,0,1) x (0,1,0) = (-1, 0, 0). So screen RIGHT is -X, screen LEFT is +X!
    // Screen UP (forward) is +Z, screen DOWN (backward) is -Z!
    // Let's pass screen-normalized (right = +1, up = -1) and map cleanly, OR wait:
    // In FishTownEngine:
    // KeyA / ArrowLeft does ix -= 1; KeyD / ArrowRight does ix += 1;
    // KeyW / ArrowUp does iz -= 1; KeyS / ArrowDown does iz += 1;
    // WAIT A SECOND! Look at camera position in FishTownEngine:
    // Camera is at z - 21 looking at z + 4! If camera is at -Z looking toward +Z, then:
    // Moving toward +Z goes INTO the screen (away from camera, i.e. UP on screen)!
    // Moving toward -X goes RIGHT on screen!
    // Let's make sure W / Up moves INTO the screen (+Z) and D / Right moves RIGHT on screen (-X)!
    onChange(dx / maxRadius, dy / maxRadius);
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (disabled) return;
    e.preventDefault();
    pointerIdRef.current = e.pointerId;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setActive(true);
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!active || pointerIdRef.current !== e.pointerId) return;
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (pointerIdRef.current !== e.pointerId) return;
    pointerIdRef.current = null;
    setActive(false);
    setKnob({ x: 0, y: 0 });
    onChange(0, 0);
  };

  return (
    <div
      ref={baseRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      aria-label="Movement Joystick"
      className="relative w-28 h-28 rounded-full border-2 border-white/40 flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.55)' }}
    >
      <div className="w-20 h-20 rounded-full border border-white/15 pointer-events-none" />
      <div
        className="absolute w-11 h-11 rounded-full bg-amber-400 border-2 border-white shadow-lg pointer-events-none transition-transform duration-75"
        style={{
          transform: `translate(${knob.x}px, ${knob.y}px) scale(${active ? 1.08 : 1})`,
        }}
      />
    </div>
  );
};
