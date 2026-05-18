const OpenAI  = require('openai')
const { validateOrder }  = require('./validator')
const { detectZone }     = require('./router')
const { db }             = require('../db')

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

/**
 * Extracts structured order data from raw text using LLM function calling.
 * Handles messy input from emails, forms, or freeform text.
 */
async function extractOrderData(rawInput) {
  const response = await openai.chat.completions.create({
    model: 'gpt-4o',
    messages: [
      {
        role: 'system',
        content: `You are an order processing assistant for a construction materials company based in Rasht, Iran.
Extract structured order information from the input. Be precise with quantities and units.
Common units: kg, bags, pcs, m2, rolls, sections, cartridges.
If a field is unclear or missing, set it to null.`
      },
      {
        role: 'user',
        content: `Extract order data from this input:\n\n${rawInput}`
      }
    ],
    tools: [
      {
        type: 'function',
        function: {
          name: 'extract_order',
          description: 'Extract structured order data from raw input text',
          parameters: {
            type: 'object',
            properties: {
              customerName: { type: 'string' },
              deliveryAddress: { type: 'string' },
              deliveryNotes: { type: ['string', 'null'] },
              items: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name:     { type: 'string', description: 'Material name' },
                    quantity: { type: 'number' },
                    unit:     { type: 'string', enum: ['kg', 'bags', 'pcs', 'm2', 'rolls', 'sections', 'cartridges', 'units'] },
                    sku:      { type: ['string', 'null'], description: 'SKU if mentioned' }
                  },
                  required: ['name', 'quantity', 'unit']
                }
              },
              confidence: {
                type: 'number',
                description: 'Your confidence in the extraction accuracy (0.0-1.0)'
              }
            },
            required: ['customerName', 'deliveryAddress', 'items', 'confidence']
          }
        }
      }
    ],
    tool_choice: { type: 'function', function: { name: 'extract_order' } }
  })

  const toolCall = response.choices[0].message.tool_calls[0]
  return JSON.parse(toolCall.function.arguments)
}

/**
 * Main agent pipeline
 */
async function runOrderAgent(rawInput, sourceId = null) {
  const startedAt = Date.now()

  // Step 1: Extract structured data
  const extracted = await extractOrderData(rawInput)
  console.log(`[order-agent] Extracted ${extracted.items.length} items | confidence: ${extracted.confidence}`)

  // Step 2: Validate against business rules
  const validation = validateOrder(extracted)

  // Step 3: Detect production zone from item SKUs / names
  const zone = detectZone(extracted.items)

  // Step 4: Determine action
  const isHighConfidence = extracted.confidence >= 0.80 && validation.valid
  const action = isHighConfidence ? 'auto_route' : 'flag_for_review'

  // Step 5: Persist
  const [order] = await db.execute(
    `INSERT INTO processed_orders
       (source_id, customer_name, delivery_address, delivery_notes,
        items, zone, action, confidence, validation_errors, latency_ms, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
    [
      sourceId,
      extracted.customerName,
      extracted.deliveryAddress,
      extracted.deliveryNotes,
      JSON.stringify(extracted.items),
      zone,
      action,
      extracted.confidence,
      JSON.stringify(validation.errors),
      Date.now() - startedAt,
    ]
  )

  return {
    orderId:    order.insertId,
    action,
    zone,
    confidence: extracted.confidence,
    validation,
    extracted,
    latencyMs:  Date.now() - startedAt,
  }
}

module.exports = { runOrderAgent, extractOrderData }
