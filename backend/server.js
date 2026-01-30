import express from 'express'
import cors from 'cors'
import fs from 'fs'
import path from 'path'
import { execFile } from 'child_process'


const app = express()
app.use(cors())
app.use(express.json())

const DATA_DIR = path.join(process.cwd(), 'data')
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR)

// (1) TESTE token (não depende de data)
app.post('/api/token/test', async (req, res) => {
  const { token } = req.body
  if (!token) return res.status(400).send('missing token')

  try {
    // endpoint “leve” só pra validar que token responde
    const r = await fetch('https://conso.boris.sh/api/health', {
      headers: { Authorization: `Bearer ${token}` },
    })

    if (!r.ok) return res.status(401).send('invalid token')
    res.json({ ok: true })
  } catch (e) {
    res.status(500).send('conso api unreachable')
  }
})

// (2) BUSCAR dados diários (exemplo)
app.post('/api/consumption/daily', async (req, res) => {
  const { token, startDate, endDate } = req.body
  if (!token) return res.status(400).json({ error: 'missing token' })

  // ajuste esses defaults como quiser
  const s = startDate || '2025-01-01'
  const e = endDate || '2025-01-31'

  try {
    const url = `https://conso.boris.sh/api/consumption/daily?start=${s}&end=${e}`
    const r = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    })

    if (!r.ok) {
      const t = await r.text()
      return res.status(400).send(t)
    }

    const data = await r.json()
    res.json(data)
  } catch (e) {
    res.status(500).json({ error: 'fetch failed' })
  }
})

// (3) SALVAR dados no disco
app.post('/api/storage/save', (req, res) => {
  const { payload, filename } = req.body
  const name = filename || `consumption_${Date.now()}.json`
  const filePath = path.join(DATA_DIR, name)
  fs.writeFileSync(filePath, JSON.stringify(payload, null, 2), 'utf-8')
  res.json({ saved: true, file: name })
})

// (4) PÓS-PROCESSAMENTO (ex: total, média, pico)
app.post('/api/processing/summary', (req, res) => {
  const { payload } = req.body
  if (!payload) return res.status(400).json({ error: 'missing payload' })

  // Aqui você adapta ao formato real retornado
  // Vamos supor um array: [{ date:'YYYY-MM-DD', kwh: number }, ...]
  const rows = Array.isArray(payload) ? payload : payload?.data || []

  let total = 0
  let max = -Infinity
  let maxDay = null

  for (const r of rows) {
    const v = Number(r.kwh ?? r.value ?? 0)
    total += v
    if (v > max) {
      max = v
      maxDay = r.date || r.day || null
    }
  }

  const avg = rows.length ? total / rows.length : 0

  res.json({
    days: rows.length,
    total_kwh: total,
    avg_kwh_per_day: avg,
    peak_kwh: max === -Infinity ? 0 : max,
    peak_day: maxDay,
  })
})

const PORT = 3000
app.listen(PORT, () => console.log(`Backend on http://localhost:${PORT}`))
// (5) ANÁLISE AVANÇADA (PYTHON)
app.post('/api/analysis/python', (req, res) => {
  const { payload, heures_creuses, puissance } = req.body

  if (!payload) {
    return res.status(400).json({ error: 'missing payload' })
  }

  // 1️⃣ preparar input para o Python
  const input = {
    annual_load_demand: payload,
    heures_creuses: heures_creuses || [2,3,4,5,6,22,23],
    puissance: puissance || 'all'
  }

  const inputPath = path.join(DATA_DIR, 'analysis_input.json')
  fs.writeFileSync(inputPath, JSON.stringify(input), 'utf-8')

  // 2️⃣ executar Python
  const scriptPath = path.join(process.cwd(), 'python', 'analyse.py')

  execFile('python', [scriptPath, inputPath], (err, stdout, stderr) => {
    if (err) {
      console.error(stderr)
      return res.status(500).json({ error: 'python execution failed' })
    }

    // 3️⃣ devolver resultado ao frontend
    try {
      const result = JSON.parse(stdout)
      res.json(result)
    } catch (e) {
      res.status(500).json({ error: 'invalid python output' })
    }
  })
})
