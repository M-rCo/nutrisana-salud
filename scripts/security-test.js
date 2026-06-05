const URL = 'http://localhost:3000';

async function runSecurityAudit() {
  console.log("=== 🛡️ INICIANDO AUDITORÍA DE SEGURIDAD DEVSECOPS ===\n");
  console.log("Asegúrate de que el servidor local está corriendo en " + URL + "\n");

  let successCount = 0;

  // PRUEBA 2: Seguridad de Cookies
  // Ejecutamos esta prueba primero para no ser bloqueados por el Rate Limiter de la Prueba 1.
  console.log("▶️ Prueba 2: Seguridad de Cookies (HttpOnly & SameSite)");
  try {
    const pageRes = await fetch(`${URL}/login`);
    const html = await pageRes.text();
    const match = html.match(/name="(\$ACTION_ID_[^"]+)"/);
    
    if (!match) {
      console.log("🔴 Fallo: No se encontró el ACTION_ID del formulario de Next.js.");
    } else {
      const actionId = match[1];
      const formData = new FormData();
      formData.append('email', 'clinica@nutrisana.com');
      formData.append('rol', 'NUTRICIONISTA');
      formData.append(actionId, ''); // El campo de la acción

      const loginRes = await fetch(`${URL}/login`, {
        method: 'POST',
        body: formData,
        redirect: 'manual' // Evitar que fetch siga la redirección automáticamente
      });

      const setCookie = loginRes.headers.get('set-cookie');
      if (!setCookie) {
         console.log(`🔴 Fallo: No se recibió la cabecera Set-Cookie. Status HTTP: ${loginRes.status}`);
      } else {
         console.log(`  Header Set-Cookie devuelto:\n  ${setCookie}`);
         
         if (setCookie.includes('HttpOnly') && setCookie.toLowerCase().includes('samesite=strict')) {
            console.log("🟢 Éxito: La cookie es segura (HttpOnly y SameSite=Strict detectados).");
            successCount++;
         } else {
            console.log("🔴 Fallo: La cookie no tiene los flags HttpOnly o SameSite=Strict requeridos.");
         }
      }
    }
  } catch (error) {
    console.log("🔴 Fallo en la prueba de cookies:", error.message);
  }

  // PRUEBA 1: Fuerza Bruta
  console.log("\n▶️ Prueba 1: Escudo Anti-Fuerza Bruta (Rate Limiting)");
  try {
    let finalStatus = 0;
    // Realizamos 6 peticiones POST consecutivas a /login
    for (let i = 1; i <= 6; i++) {
      const reqRes = await fetch(`${URL}/login`, { method: 'POST' });
      console.log(`  Intento ${i}: HTTP ${reqRes.status}`);
      finalStatus = reqRes.status;
    }

    if (finalStatus === 429) {
       console.log("🟢 Éxito: El servidor devolvió estrictamente el código HTTP 429 (Too Many Requests).");
       successCount++;
    } else {
       console.log(`🔴 Fallo: El servidor no bloqueó el ataque de fuerza bruta. Último status: ${finalStatus}`);
    }
  } catch (error) {
    console.log("🔴 Fallo en la prueba de fuerza bruta:", error.message);
  }

  console.log("\n=== 📝 REPORTE FINAL ===");
  if (successCount === 2) {
    console.log("🟢 Resultado: TODAS LAS PRUEBAS PASARON EXITOSAMENTE.");
  } else {
    console.log(`🔴 Resultado: FALLARON ${2 - successCount} PRUEBAS.`);
  }
}

runSecurityAudit();
