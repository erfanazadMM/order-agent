const express  = require('express')
const cors     = require('cors')
const { runOrderAgent } = require('./agent/orderAgent')
require('dotenv').config()

const app = express()
app.use(cors())
app.use(express.json())

// ── POST /orders — process a raw order ──────────────────────────────
app.post('/orders', async (req, res) => {
  const { rawInput, sourceId } = req.body

  if (!rawInput) {
    return res.status(400).json({ error: 'rawInput is required' })
  }

  try {
    const result = await runOrderAgent(rawInput, sourceId)

    const statusCode = result.action === 'auto_route' ? 201 : 202
    res.status(statusCode).json({
      message: result.action === 'auto_route'
        ? `Order routed to Zone ${result.zone} automatically`
        : 'Order flagged for human review',
      ...result,
    })
  } catch (err) {
    console.error('[server] Error processing order:', err)
    res.status(500).json({ error: 'Failed to process order' })
  }
})

// ── GET /orders/:id — fetch a processed order ────────────────────────
app.get('/orders/:id', async (req, res) => {
  const { db } = require('./db')
  const [rows] = await db.execute('SELECT * FROM processed_orders WHERE id = ?', [req.params.id])
  if (!rows.length) return res.status(404).json({ error: 'Order not found' })
  res.json(rows[0])
})

// ── GET /orders — list recent orders ────────────────────────────────
app.get('/orders', async (req, res) => {
  const { db } = require('./db')
  const limit  = parseInt(req.query.limit) || 20
  const [rows] = await db.execute(
    'SELECT id, customer_name, zone, action, confidence, created_at FROM processed_orders ORDER BY created_at DESC LIMIT ?',
    [limit]
  )
  res.json({ orders: rows, count: rows.length })
})

app.get('/health', (_, res) => res.json({ status: 'ok' }))

const PORT = process.env.PORT || 4001
app.listen(PORT, () => console.log(`[order-agent] Running on port ${PORT}`))
