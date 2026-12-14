import { onMounted, onUnmounted, type Ref } from 'vue'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
gsap.registerPlugin(ScrollTrigger)
/** Decorative depth only; touch layouts keep their natural scrolling and stable artwork. */
export function useScrollDepth(element: Ref<HTMLElement | undefined>) {
  let media: ReturnType<typeof gsap.matchMedia> | undefined
  onMounted(() => {
    if (!element.value) return
    media = gsap.matchMedia()
    media.add('(min-width: 901px) and (prefers-reduced-motion: no-preference)', () => {
      gsap.to(element.value!, {
        y: -24,
        ease: 'none',
        scrollTrigger: { trigger: element.value!, start: 'top top', end: 'bottom top', scrub: 0.5 },
      })
    })
  })
  onUnmounted(() => media?.revert())
}
