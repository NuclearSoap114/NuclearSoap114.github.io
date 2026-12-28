<script setup lang="ts">
import { Button } from './ui/button'
import type { sectionsFor } from '../utils/atlas-sections'

defineProps<{ sections: ReturnType<typeof sectionsFor> }>()
</script>

<template>
  <nav class="atlas-index" aria-label="学科目录" data-no-swup>
    <div class="atlas-index-title">学科目录</div>
    <Button v-for="{key, name, href, count} in sections" :key="key"
            variant="ghost" as="a" :href="href" :data-shelf-link="key"
            :aria-label="name + '，' + count + ' 篇'">
      <span>{{ name }}</span>
      <small>{{ count }}</small>
    </Button>
  </nav>
  <div class="atlas-route">
    <Button variant="ghost" as="a" href="/algorithm/">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round">
        <circle cx="6" cy="6" r="3" /><circle cx="18" cy="18" r="3" />
        <path d="M9 6h8.5a3 3 0 0 1 0 6h-11a3 3 0 0 0 0 6H15" />
      </svg>
      算法学习路线
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M4 12h16m-7-7 7 7-7 7" />
      </svg>
    </Button>
  </div>
</template>
