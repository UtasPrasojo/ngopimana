<script setup lang="ts">
import AnimatedContent from './AnimatedContent.vue'
withDefaults(
  defineProps<{ delay?: number; direction?: 'vertical' | 'horizontal'; reverse?: boolean }>(),
  { delay: 0, direction: 'vertical', reverse: false },
)
</script>
<template>
  <AnimatedContent
    :distance="28"
    :duration="0.7"
    :initial-opacity="0.65"
    :delay="delay"
    :threshold="0.06"
    :direction="direction"
    :reverse="reverse"
    class-name="scroll-entrance"
  >
    <slot />
  </AnimatedContent>
</template>
