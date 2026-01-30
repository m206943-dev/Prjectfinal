<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'

const router = useRouter()

// état
const consumption = ref(null)
const summary = ref(null)
const loading = ref(false)
const error = ref(null)

// ✅ ETAPA 2 — proteção da rota
onMounted(() => {
  const token = localStorage.getItem('conso_token')
  if (!token) {
    router.replace('/connecter')
  }
})

// 🔹 ORQUESTRAÇÃO COMPLÈTE (4.1 → 4.2 → 4.3)
async function getConsumption() {
  const token = localStorage.getItem('conso_token')
  if (!token) {
    router.replace('/connecter')
    return
  }

  loading.value = true
  error.value = null

  try {
    // 🔹 4.1 — BUSCAR DADOS
    const res = await fetch('http://localhost:3000/api/consumption/daily', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token,
        startDate: '2025-01-01',
        endDate: '2025-01-31'
      })
    })

    if (!res.ok) throw new Error('Erreur lors du chargement')

    const payload = await res.json()
    consumption.value = payload

    // 🔹 4.2 — SALVAR NO BACKEND
    await fetch('http://localhost:3000/api/storage/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        filename: 'consumption_jan_2025.json',
        payload
      })
    })

    // 🔹 4.3 — PÓS-PROCESSAMENTO
    const summaryRes = await fetch(
      'http://localhost:3000/api/processing/summary',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ payload })
      }
    )

    summary.value = await summaryRes.json()
  } catch (e) {
    error.value = 'Impossible de charger les données'
  } finally {
    loading.value = false
  }
}const r = await fetch('http://localhost:3000/api/analysis/python', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    payload: annualConsumptionArray, // ex: [0.32, 0.41, ... 8760 valores]
    heures_creuses: [2,3,4,5,6,22,23],
    puissance: 'all'
  })
})

const ranking = await r.json()
console.log(ranking)

</script>
