# MontSky visual refresh

Palette sampled from the supplied reference: ivory #F1F0E0, cyan #80D3E1, blue #4A8ABB, indigo #304D8D. Navy #172747 provides readable text. User-supplied MontSky PNGs are retained as local assets without redrawing the character.

`src/components/motion/Magnet.vue` is copied from the official Vue Bits registry https://vue-bits.dev/r/Magnet.json (2026-12-12). Vue Bits is the official Vue port of React Bits. See VUE_BITS_LICENSE.txt. It is used only on the mascot, with limited displacement. Touch input does not activate it and reduced motion disables it. Existing reveals/transitions retain reduced-motion support. No React runtime is added to the Vue app.

Scroll motion (2026-12-14): AnimatedContent.vue is adapted from https://vue-bits.dev/r/AnimatedContent.json under the same Vue Bits license. ScrollEntrance uses 28px movement, 0.7s duration, and visible 0.65 starting opacity. Keyboard focus restores the section immediately. Preference changes rebuild or disable effects and route unmount cleans up ScrollTriggers. MontSky moves only 24px on desktop with native scrolling; mobile and reduced motion keep static artwork. No scroll hijacking, pinning, snap navigation, or animated interaction targets in the voting flow.

Authentication background: `public/images/auth-coffee-courtyard.png`, generated for Ngopi Mana on 2026-12-14, 1672 × 941 px. Fictional coffee courtyard illustration, not a verified café photo. The same local asset is used on the full authentication screen and the right visual panel, with a white form pane.
