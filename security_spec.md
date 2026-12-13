# Especificación de Seguridad Firestore (`security_spec.md`)

## 1. Invariantes de Datos (Master Source of Truth)
1. **Propiedad estricta (`ownerId`)**: Todo visitante, seguimiento, culto y actividad pertenece a un `ownerId` verificado (`request.auth.uid` con `email_verified == true`), salvo acceso administrativo explícito.
2. **Integridad Relacional de Seguimientos (`followups`)**: Un registro en `/followups/{followupId}` no puede existir sin un documento padre válido en `/visitors/{visitorId}` cuyo `ownerId` coincida con el autor autenticado, y toda creación de seguimiento debe actualizar atómicamente `updatedAt` en el documento padre `/visitors/{visitorId}` (`getAfter(...)`).
3. **Aislamiento de PII**: Los teléfonos y correos de visitantes viven únicamente en `/visitors/{visitorId}` y su lectura (`get` y `list`) está bloqueada a terceros.
4. **Integridad Temporal e Inmutabilidad**: `createdAt` debe igualar `request.time` al crear, `createdAt` y `ownerId` son inmutables en actualizaciones, y `updatedAt` debe igualar `request.time` al actualizar.
5. **Bloqueo de Estados Terminales**: Una vez que una actividad alcanza `status` en `['Realizada', 'Cancelada']`, las actualizaciones quedan bloqueadas para usuarios estándar (solo `isAdmin()` puede corregirlas).

## 2. "Dirty Dozen" Payloads (12 vectores de ataque bloqueados)
1. **P1 - Spoofing de `ownerId` al crear visitante**: Enviar `ownerId: "otro_uid"` distinto de `request.auth.uid` -> `PERMISSION_DENIED`.
2. **P2 - Shadow Update (Campo fantasma)**: Enviar `isAdmin: true` o `extraField: "hack"` al crear/actualizar `/visitors/{id}` -> `PERMISSION_DENIED`.
3. **P3 - ID Poisoning**: Intentar leer/escribir documento con ID `../../../../etc/passwd` o cadena > 128 caracteres -> `PERMISSION_DENIED`.
4. **P4 - Fuga de PII por lectura ajena (`get`)**: Usuario B intenta leer `/visitors/{visitorDeUsuarioA}` -> `PERMISSION_DENIED`.
5. **P5 - Scraping por consulta sin filtro (`list`)**: Usuario B ejecuta `list` sobre `/visitors` sin filtrar por su `ownerId` -> `PERMISSION_DENIED`.
6. **P6 - Seguimiento huérfano**: Crear `/followups/{id}` con un `visitorId` inexistente -> `PERMISSION_DENIED`.
7. **P7 - Seguimiento sin actualización atómica del visitante**: Crear `/followups/{id}` sin incluir `update` de `/visitors/{visitorId}` en el mismo `WriteBatch` -> `PERMISSION_DENIED`.
8. **P8 - Manipulación de marca temporal**: Enviar `createdAt: Timestamp(2020-01-01)` distinto de `request.time` -> `PERMISSION_DENIED`.
9. **P9 - Mutación de campo inmutable (`ownerId` o `createdAt`)**: Intentar cambiar `ownerId` durante un `update` -> `PERMISSION_DENIED`.
10. **P10 - Violación de estado terminal**: Intentar editar una actividad ya marcada como `Realizada` siendo usuario no-admin -> `PERMISSION_DENIED`.
11. **P11 - Desbordamiento de tamaño (Denial of Wallet)**: Enviar `notes` o `prayerRequest` con más de 500 caracteres o `fullName` > 120 -> `PERMISSION_DENIED`.
12. **P12 - Escalación de privilegios en `/admins/{uid}` o `/users/{uid}`**: Usuario estándar intenta escribir en `/admins/{uid}` o suplantar otro perfil -> `PERMISSION_DENIED`.
