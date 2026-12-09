# src/api

Cliente HTTP de BarberYA. Las reglas están en el `CLAUDE.md` de la raíz.

- `client.ts`: `apiFetch` y `api.get/post/put/patch/delete`. Todo pedido pasa por acá.
- `refresh.ts`: el refresh único (un solo pedido a la vez, en la pestaña y entre pestañas).
- `tokenStore.ts`: el access token en memoria.
- `errors.ts`: `ApiError` y la conversión desde ProblemDetail.
- `types.ts`: tipos escritos a mano (auth y `/me`).

## Generar los tipos desde OpenAPI (pendiente)

Todavía no se hace. Cuando se haga, con el backend levantado:

```sh
npm install -D openapi-typescript
npx openapi-typescript http://localhost:8080/v3/api-docs -o src/api/schema.d.ts
```

Después reemplazar los tipos de `types.ts` por los generados, por ejemplo
`type MeResponse = components['schemas']['MeResponse']`, y sumar un script `npm run api:tipos`.
