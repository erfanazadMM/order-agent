# Order Processing Agent

An AI agent that reads incoming construction orders from email or web forms, extracts structured data using LLM function calling, validates it against business rules, and routes it to the correct production team — with a human-in-the-loop approval step for edge cases.

Built on top of real order management experience at Shablon-Saaz, where 1,000+ orders/month are processed across multiple production zones.

## How It Works

1. Order arrives via API (web form, email parser, or webhook)
2. Agent extracts structured data: items, SKUs, quantities, units, delivery address
3. Validates against business rules (min quantities, known SKUs, delivery zones)
4. Auto-routes high-confidence orders to the correct production zone
5. Flags low-confidence or unusual orders for human review
6. Sends confirmation (or review request) back via webhook

## Stack
- **Runtime**: Node.js + Express
- **LLM**: OpenAI GPT-4o (function calling)
- **DB**: MySQL
- **Queue**: BullMQ + Redis
- **Notifications**: Webhook / email via Nodemailer

## Getting Started

```bash
git clone https://github.com/erfanazad/order-processing-agent
cd order-processing-agent
npm install
cp .env.example .env
npm run migrate
npm run dev
```

## Environment Variables
```
OPENAI_API_KEY=
DB_HOST=localhost
DB_NAME=orderagent
DB_USER=root
DB_PASS=
REDIS_URL=redis://localhost:6379
REVIEW_WEBHOOK_URL=https://your-endpoint.com/review
```
