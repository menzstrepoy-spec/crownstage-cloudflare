CROWNSTAGE - PAQUETE CON SINCRONIZACIÓN EN LA NUBE

Este paquete conserva la interfaz original e incorpora una API Worker con D1 y sincronización periódica (cada 5 segundos).

IMPORTANTE: el ZIP por sí solo no actualiza la web publicada. Hay que desplegar este proyecto como Cloudflare Worker con Static Assets. No borres el proyecto actual ni la base D1.

ARCHIVOS
- public/index.html: interfaz CrownStage adaptada a la API.
- src/index.js: Worker API con inicio de sesión y lectura/escritura D1.
- wrangler.jsonc: configuración de Worker, assets y binding D1.
- schema.sql: esquema mínimo requerido.

ANTES DE DESPLEGAR
1. En Cloudflare D1 > crownstage-db, copia el Database ID.
2. Sustituye 613b5890-25f1-48cd-b77a-dc5635cb0441 en wrangler.jsonc por ese ID.
3. Configura los secrets ADMIN_PIN y SESSION_SECRET en el Worker. ADMIN_PIN debe ser una clave nueva y privada (no uses 0925). SESSION_SECRET debe ser una cadena larga y aleatoria de al menos 32 caracteres.
4. Despliega con Wrangler desde un entorno con Node.js: npx wrangler deploy.
5. Verifica GET /api/health y luego inicia sesión.

SINCRONIZACIÓN
La información inicial del navegador que inicia sesión primero se sube si D1 está vacío. Si D1 ya contiene datos, estos prevalecen. Los cambios se guardan en D1 y los demás dispositivos consultan cambios cada 5 segundos. Usa siempre el mismo dominio del Worker.

SEGURIDAD
El endpoint de datos requiere un token firmado por el Worker. No publiques ADMIN_PIN ni SESSION_SECRET. La autenticación inicial usa ADMIN_PIN configurado como secret, no incluido en el HTML.

LIMITACIÓN
Esta versión es una base técnica para desplegar y probar; antes de uso real, verifica en un entorno de prueba y conserva una copia de seguridad de los datos locales y de D1.
