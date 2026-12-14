<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'
import {
  map as createMap,
  tileLayer,
  marker as createMarker,
  divIcon,
  type Map,
  type Marker,
} from 'leaflet'
import 'leaflet/dist/leaflet.css'
const latitude = defineModel<number | null>('latitude', { required: true })
const longitude = defineModel<number | null>('longitude', { required: true })
const element = ref<HTMLDivElement>()
let map: Map | undefined, marker: Marker | undefined
const icon = divIcon({
  className: 'location-pin',
  html: '<span aria-hidden="true">●</span>',
  iconSize: [28, 28],
  iconAnchor: [14, 14],
})
function update() {
  if (
    !map ||
    latitude.value === null ||
    longitude.value === null ||
    !Number.isFinite(latitude.value) ||
    !Number.isFinite(longitude.value)
  )
    return
  const point: [number, number] = [latitude.value, longitude.value]
  if (!marker) marker = createMarker(point, { icon }).addTo(map)
  else marker.setLatLng(point)
}
onMounted(() => {
  if (!element.value) return
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  map = createMap(element.value, {
    scrollWheelZoom: true,
    touchZoom: true,
    zoomAnimation: !reduced,
    fadeAnimation: !reduced,
  }).setView([-7.7956, 110.3695], 12)
  tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map)
  map.on('click', (e) => {
    latitude.value = Number(e.latlng.lat.toFixed(6))
    longitude.value = Number(e.latlng.lng.toFixed(6))
    update()
  })
  update()
})
watch([latitude, longitude], update)
onUnmounted(() => map?.remove())
</script>
<template>
  <div ref="element" class="location-picker" role="region" aria-label="Peta pin lokasi kedai"></div>
  <p class="muted small">
    Scroll mouse atau cubit dengan dua jari untuk zoom peta. Klik peta untuk memasang pin.
    Alternatif keyboard: isi koordinat di bawah. Peta menghubungi OpenStreetMap; lokasi perangkat
    Anda tidak dilacak.
  </p>
  <div class="submission-fields">
    <label
      >Latitude<input
        v-model.number="latitude"
        type="number"
        step="any"
        min="-8.25"
        max="-7.45"
        required
    /></label>
    <label
      >Longitude<input
        v-model.number="longitude"
        type="number"
        step="any"
        min="109.95"
        max="110.85"
        required
    /></label>
  </div>
</template>
