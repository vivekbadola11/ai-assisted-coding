# Lab 7 prompts

## 7.1 · SHOP-109 with the log analyst

```
Use the log-analyst subagent on SHOP-109: find why checkout sometimes fails with a 500, and which carts are affected. Give me the findings, not the log.
```

## 7.2 · SHOP-108 with the SQL specialist

```
Use the sql-specialist subagent on @tickets/SHOP-108.md: find why GET /api/orders?customerId=12 is slow. Read-only: report the cause, the numbers, and the fix you'd make. Don't change anything.
```

## 7.3 · Fix SHOP-108 in the main session

```
Fix SHOP-108 the way the sql-specialist suggested: load the items for all the customer's orders in one query, not one per order. Keep the response exactly the same. Add a test to api/test/orders.test.ts, then run npm run test:api.
```
