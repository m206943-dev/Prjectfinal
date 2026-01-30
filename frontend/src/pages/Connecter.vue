<template>
  <div class="min-h-screen bg-gradient-to-br from-blue-50 to-white p-8">
    <div class="max-w-3xl mx-auto text-center">
      <h1 class="text-4xl font-bold text-blue-700 mb-6">
        Connexion à Enedis (via Conso API)
      </h1>

      <p class="text-lg text-gray-700 mb-6">
        1) Ouvrez Conso API et connectez-vous à Enedis<br/>
        2) Copiez le token généré<br/>
        3) Collez-le ici pour charger vos données
      </p>

      <a
        href="https://conso.boris.sh"
        target="_blank"
        class="inline-block bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-6 rounded-xl shadow-lg text-lg mb-6"
      >
        Ouvrir Conso API
      </a>

      <div class="max-w-xl mx-auto bg-white p-6 rounded-xl shadow">
        <label class="block text-left font-semibold mb-2">Token Conso API</label>
        <input
          v-model="token"
          type="text"
          placeholder="Collez votre token ici"
          class="w-full border rounded p-3 mb-4"
        />

        <button
          @click="saveAndTestToken"
          class="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-xl"
        >
          Valider et continuer
        </button>

        <p v-if="error" class="text-red-600 mt-4">{{ error }}</p>
        <p v-if="ok" class="text-green-700 mt-4">Token valide ✅</p>
      </div>

      <p class="text-sm text-gray-500 mt-6">
        Vos données sont traitées en toute confidentialité et selon la réglementation RGPD.
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'

const token = ref('')
const error = ref('')
const ok = ref(false)
const router = useRouter()

async function saveAndTestToken() {
  error.value = ''
  ok.value = false

  if (!token.value.trim()) {
    error.value = 'Token requis.'
    return
  }

  // salva local (para manter login)
  localStorage.setItem('conso_token', token.value.trim())

  // testa no backend (recomendado)
  try {
    const r = await fetch('http://localhost:3000/api/token/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: token.value.trim() })
    })

    if (!r.ok) {
      const msg = await r.text()
      throw new Error(msg || 'Token invalide')
    }

    ok.value = true
    router.push('/dashboard')
  } catch (e) {
    error.value = 'Token invalide ou serveur indisponible.'
    localStorage.removeItem('conso_token')
  }
}
</script>
