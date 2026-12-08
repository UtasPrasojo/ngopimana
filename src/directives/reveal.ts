import type { ObjectDirective } from 'vue'

const cleanups = new WeakMap<HTMLElement, () => void>()
/** Progressive enhancement: content stays visible if animation is unavailable. */
export const reveal: ObjectDirective<HTMLElement, number | undefined> = {
  mounted(el, binding) {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    if (preference.matches || !('IntersectionObserver' in window)) return
    let animation: Animation | undefined
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return
        observer.disconnect()
        animation = el.animate(
          [
            { opacity: 0.45, transform: 'translateY(18px)' },
            { opacity: 1, transform: 'translateY(0)' },
          ],
          {
            duration: 480,
            delay: Math.min(binding.value ?? 0, 240),
            easing: 'cubic-bezier(.2,.75,.25,1)',
          },
        )
      },
      { threshold: 0.08 },
    )
    const stop = () => {
      observer.disconnect()
      animation?.cancel()
    }
    preference.addEventListener('change', stop)
    observer.observe(el)
    cleanups.set(el, () => {
      stop()
      preference.removeEventListener('change', stop)
    })
  },
  beforeUnmount(el) {
    cleanups.get(el)?.()
    cleanups.delete(el)
  },
}
