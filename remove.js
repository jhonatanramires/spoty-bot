// ============================================================
// removeMember.js
// ============================================================
import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spotifyLogin, closeBrowser } from './login.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Elimina un miembro del plan Familiar de Spotify.
 * 
 * @param {object|string} cookiesJson - Cookies de sesión.
 * @param {string} targetId - UUID del miembro (RECOMENDADO / OBLIGATORIO).
 * @param {string} [targetName=null] - Nombre de respaldo (NO RECOMENDADO).
 * @param {boolean} [endBrowser=true] - Si debe cerrar el navegador al terminar.
 * @param {boolean} [headless=true] - Si ejecuta el navegador en modo oculto.
 */
async function removeMember(cookiesJson, targetId = null, targetName = null, endBrowser = true, headless = true) {
  let browser, page;

  // Validación de entradas
  if (!targetId && !targetName) {
    throw new Error('❌ Debes proporcionar al menos un ID (UUID) o un Nombre para remover.');
  }

  // Selectores de la interfaz
  const s_section = "#__next > div > main > div:nth-child(3) > div > section";
  const s_members = 'li[data-encore-id="typeListItem"]';
  
  try {
    const result = await spotifyLogin(cookiesJson, headless); 
    browser = result.browser;
    page = result.page;

    // 1. Obtener iframe principal de Spotify
    await page.waitForSelector('iframe'); 
    const frameHandle = await page.$('iframe');
    const frame = await frameHandle.contentFrame();

    await frame.waitForSelector(s_section, { timeout: 8000 });

    let memberLink = null;

    // ============================================================
    // ESTRATEGIA 1: Búsqueda directa por ID (RÁPIDA Y SEGURA)
    // ============================================================
    if (targetId) {
      console.log(`🎯 Buscando miembro mediante ID único: [${targetId}]...`);
      const idSelector = `a[href*="${targetId}"]`;

      try {
        await frame.waitForSelector(idSelector, { timeout: 4000 });
        memberLink = await frame.$(idSelector);
      } catch (err) {
        throw new Error(`No se encontró ningún miembro con el ID "${targetId}".`);
      }
    } 
    
    // ============================================================
    // ESTRATEGIA 2: Búsqueda por Nombre (DESCONSEJADA / FALLBACK)
    // ============================================================
    else if (targetName) {
      console.warn(
        '\n======================================================================\n' +
        '⚠️  ADVERTENCIA DE SEGURIDAD CRÍTICA:\n' +
        `   Se está intentando remover utilizando solo el NOMBRE ("${targetName}").\n` +
        '   ESTO NO ES RECOMENDABLE. Los nombres de perfil en Spotify NO son únicos\n' +
        '   y podrías expulsar por error a la cuenta equivocada del plan.\n' +
        '   Asegúrate de migrar tu lógica para enviar siempre el ID (UUID).\n' +
        '======================================================================\n'
      );

      await frame.waitForSelector(s_members);
      const memberCards = await frame.$$(s_members);

      for (const card of memberCards) {
        const text = await card.evaluate(el => el.textContent);
        if (text.includes(targetName)) {
          // Buscamos la etiqueta <a> dentro de la tarjeta hallada
          memberLink = await card.$('a[data-testid="link-item"]');
          break;
        }
      }

      if (!memberLink) {
        throw new Error(`No se encontró ningún miembro con el nombre "${targetName}".`);
      }
    }

    // 2. Hacer click en la tarjeta del usuario para ir a sus detalles
    await Promise.all([
      frame.waitForNavigation({ waitUntil: 'networkidle0' }).catch(() => {}),
      memberLink.click()
    ]);
    console.log('➡️ Navegado a la página de detalles del miembro.');

    // 3. Obtener el iframe redefinido tras la navegación
    await page.waitForSelector('iframe');
    const memberFrameHandle = await page.$('iframe');
    const memberFrame = await memberFrameHandle.contentFrame();

    // 4. Hacer click en el botón "Remover del plan"
    // Usamos selecciones basadas en roles o texto fallback por si las clases dinámicas cambian
    const removeBtnSelector = 'button[data-encore-id="buttonSecondary"], button[data-encore-id="buttonPrimary"]';
    
    // Buscamos el botón de remoción dentro de la sección de acciones
    await memberFrame.waitForSelector('button');
    const buttons = await memberFrame.$$('button');
    let removeButton = null;

    for (const btn of buttons) {
      const btnText = await btn.evaluate(el => el.textContent.trim().toLowerCase());
      if (btnText.includes('remover') || btnText.includes('quitar') || btnText.includes('remove')) {
        removeButton = btn;
        break;
      }
    }

    if (!removeButton) {
      throw new Error('No se encontró el botón para remover al miembro en la vista de detalle.');
    }

    await removeButton.click();
    console.log('🔴 Click en "Remover miembro" ejecutado.');

    // 5. Confirmar la remoción en el modal emergente
    await page.waitForSelector('iframe');
    const confirmFrameHandle = await page.$('iframe');
    const confirmFrame = await confirmFrameHandle.contentFrame();

    // Esperar al botón de confirmación en el modal
    const confirmButtons = await confirmFrame.$$('button');
    let finalConfirmBtn = null;

    for (const btn of confirmButtons) {
      const btnText = await btn.evaluate(el => el.textContent.trim().toLowerCase());
      if (btnText.includes('sí, remover') || btnText.includes('confirmar') || btnText.includes('yes, remove') || btnText.includes('remover')) {
        finalConfirmBtn = btn;
        break;
      }
    }

    if (finalConfirmBtn) {
      await finalConfirmBtn.click();
      console.log('✅ Confirmación de remoción completada exitosamente.');
    } else {
      // Intentar selector CSS directo como fallback
      const fallbackConfirm = await confirmFrame.$('button.e-91180-button-primary');
      if (fallbackConfirm) {
        await fallbackConfirm.click();
        console.log('✅ Confirmación realizada (vía fallback selector).');
      } else {
        throw new Error('No se pudo encontrar el botón final de confirmación en el modal.');
      }
    }

    if (endBrowser) {
      await closeBrowser(browser);
    }

    return { success: true, removedId: targetId, removedName: targetName };

  } catch (error) {
    console.error('\n❌ Error en removeMember:', error.message);
    if (browser) {
      await closeBrowser(browser);
    }
    throw error;
  }
}

// === Ejemplo de ejecución directa ===
if (process.argv[1] === __filename) {
  (async () => {
    try {
      // EJEMPLO CORRECTO: Pasando el UUID
      const targetId = 'a64114e2-2414-4b3c-aa00-99648848a52c';
      
      const result = await removeMember(null, targetId);
      console.log('🎉 Resultado final:', result);
    } catch (error) {
      console.error('💥 Falló el proceso:', error.message);
      process.exit(1);
    }
  })();
}

export { removeMember };