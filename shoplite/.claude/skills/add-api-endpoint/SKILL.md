---
name: add-api-endpoint
description: Use when adding or changing an API endpoint in api/. Covers the route file, registering it in app.ts, a test with startTestServer(), and the docs/api.md entry.
---

# Add an API endpoint

Follow the pattern of an existing resource. The wishlist is the reference:
`api/src/routes/wishlist.ts`, `api/test/wishlist.test.ts`.

## Steps

1. **Route file.** Create or edit `api/src/routes/<resource>.ts`. Export
   `register<Resource>Routes(router: Router<Deps>)`. Validate path and query values with
   `api/src/http/validate.ts`; throw `HttpError(status, message)` for expected errors.
   SQL is always parameterised (`?`).
2. **Register it** in `buildRouter()` in `api/src/app.ts`, next to the other routes.
3. **Test.** Create `api/test/<resource>.test.ts`. Use `startTestServer()` from
   `api/test/helpers.ts` (in-memory DB with the fixture data). Cover the happy path and at
   least one edge case from the ticket.
4. **Docs.** Add a row to the right section of `docs/api.md`: method, path, response shape.
5. **Run** `npm run test:api`. Fix failures before you say you're done.

## Done when

- [ ] The route file exists and is registered in `app.ts`
- [ ] A test uses `startTestServer()` and passes
- [ ] `docs/api.md` lists the endpoint
- [ ] `npm run test:api` is green
- [ ] Any decision the ticket leaves open is named in your summary
