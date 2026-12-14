# MontSky visual refresh

Palette sampled from the supplied reference: ivory #F1F0E0, cyan #80D3E1, blue #4A8ABB, indigo #304D8D. Navy #172747 provides readable text. User-supplied MontSky PNGs are retained as local assets without redrawing the character.

`src/components/motion/Magnet.vue` is copied from the official Vue Bits registry https://vue-bits.dev/r/Magnet.json (2026-12-12). Vue Bits is the official Vue port of React Bits. See VUE_BITS_LICENSE.txt. It is used only on the mascot, with limited displacement. Touch input does not activate it and reduced motion disables it. Existing reveals/transitions retain reduced-motion support. No React runtime is added to the Vue app.
