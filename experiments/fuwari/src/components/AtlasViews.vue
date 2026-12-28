<script setup lang="ts">
import { Button } from './ui/button'
</script>

<template>
  <nav class="atlas-tools" aria-label="笔记视图">
    <div class="atlas-switch">
      <Button as="a" variant="ghost" size="sm" href="/?home"
              data-view="map" aria-current="page" aria-label="星图">
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <circle cx="5" cy="16" r="2.7"/><circle cx="10.5" cy="5" r="2.7"/>
          <circle cx="19" cy="14" r="2.7"/><path d="M6.3 13.4 9.2 7.6m3.3-.5 4.6 4.8"/>
        </svg>
        <span>星图</span>
      </Button>
      <Button as="a" variant="ghost" size="sm" href="/notes/" data-view="list" aria-label="列表">
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M8 6h13M8 12h13M8 18h13M3 6h.1M3 12h.1M3 18h.1"/>
        </svg>
        <span>列表</span>
      </Button>
    </div>
    <Button as="a" variant="ghost" size="icon" href="/stars/" class="expand-sky" title="展开星图" aria-label="展开星图">
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d="M9 4H4v5M15 4h5v5M4 15v5h5m6 0h5v-5"/>
      </svg>
    </Button>
  </nav>
</template>
