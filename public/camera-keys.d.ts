export const SPEED: number;
export const TURN: number;
export function moveStep(held: Iterable<string>, dt: number): { dx: number; dy: number; dyaw: number };
export function isCameraKey(k: string): boolean;
export function mountCameraKeys(R: { panPx(dx: number, dy: number): void; orbit(yaw?: number, tilt?: number): void; cam: { yawT: number; tiltT: number } }): void;
