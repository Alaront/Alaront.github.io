<script setup lang="ts">
import { sudoPassword, terminalUser } from '~/content/terminal'
</script>

<template>
  <pre class="boot-art" aria-hidden="true"><span class="art-ph">   █████╗ ██╗     █████╗ ██████╗  ██████╗ ███╗   ██╗████████╗
  ██╔══██╗██║    ██╔══██╗██╔══██╗██╔═══██╗████╗  ██║╚══██╔══╝
  ███████║██║    ███████║██████╔╝██║   ██║██╔██╗ ██║   ██║
  ██╔══██║██║    ██╔══██║██╔══██╗██║   ██║██║╚██╗██║   ██║
  ██║  ██║███████╗██║  ██║██║  ██║╚██████╔╝██║ ╚████║   ██║
  ╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝╚═╝  ╚═╝ ╚═════╝ ╚═╝  ╚═══╝   ╚═╝</span>
            <span class="art-accent">O S   1 . 0   ·   S E R V E R</span>

           <span class="art-dim">┌────────────────────────────┐
           │ </span><span class="art-ph">&gt; boot --server-room</span><span class="art-dim">       │
           │ </span><span class="art-ph">&gt; monitors: 12/12</span><span class="art-dim">          │
           │ </span><span class="art-ph">&gt; status: </span><span class="art-bright">ONLINE</span><span class="art-dim">           │
           │ </span><span class="art-ph">&gt; tty1 · phosphor</span><span class="art-dim">          │
           │ </span><span class="art-ph">&gt; user: {{ terminalUser }}</span><span class="art-dim">            │
           │ </span><span class="art-ph">&gt; password: {{ sudoPassword }}</span><span class="art-dim">    │
           └────────────────────────────┘

             </span><span class="art-dim">ALARONT SYSTEMS · EST. 2026</span></pre>
</template>
