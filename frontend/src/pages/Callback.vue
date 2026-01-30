<template>
  <div class="pt-24 text-center">
    <h1 class="text-2xl font-bold">Connexion en cours...</h1>
    <p>Merci de patienter.</p>
  </div>
</template>

<script setup>
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()

onMounted(() => {
  const url = new URL(window.location.href)

  const code = url.searchParams.get('code')
  const state = url.searchParams.get('state')

  // Segurança mínima: se não vier do OAuth, volta para home
  if (!code || !state) {
    router.replace('/')
    return
  }

  // Envia code + state para o backend trocar por token
  fetch('http://localhost:8080/oauth/enedis/callback', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ code, state }),
  })
    .then(async res => {
      if (!res.ok) {
        throw new Error('OAuth callback failed')
      }
      return res.json()
    })
    .then(data => {
      // Salva o token retornado pelo backend
      localStorage.setItem('enedisAccessToken', data.access_token)

      // Avança para o dashboard
      router.replace('/dashboard')
    })
    .catch(err => {
      console.error(err)
      router.replace('/')
    })
})
</script>
