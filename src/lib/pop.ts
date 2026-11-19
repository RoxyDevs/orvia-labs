/**
 * Sonido "pop" suave, sintetizado con Web Audio (no hay archivo de audio que cargar).
 * Los navegadores solo dejan sonar audio si la persona ya interactuó con la página (clic o tecla).
 * Si todavía no lo hizo, el contexto queda suspendido y simplemente no suena: no hay error ni cola.
 */
let ctx: AudioContext | null = null

export function playPop(volume = 0.08): void {
  try {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return
    ctx = ctx ?? new Ctor()
    if (ctx.state !== 'running') return
    const t0 = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(720, t0)
    osc.frequency.exponentialRampToValueAtTime(320, t0 + 0.09)
    gain.gain.setValueAtTime(0.0001, t0)
    gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.006)
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16)
    osc.connect(gain).connect(ctx.destination)
    osc.start(t0)
    osc.stop(t0 + 0.18)
  } catch {
    /* sin audio disponible: no pasa nada */
  }
}
