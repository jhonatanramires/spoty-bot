// ============================================================
// spotifyLogin.js
// ============================================================
require('dotenv').config();
const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
const fs = require('fs');
const path = require('path');

// Ruta fija para el archivo de cookies
const COOKIES_PATH = path.join(__dirname, 'spotify-cookies.json');

/**
 * Inicia sesión en Spotify usando cookies previamente exportadas.
 * El navegador se abre en modo visible (headless: false) para facilitar la depuración.
 * 
 * @returns {Promise<{ browser: Browser, page: Page }>} 
 *          Retorna el objeto browser y la página principal.
 *          El caller debe cerrar el navegador cuando termine.
 */
async function spotifyLogin(cookiesPath = COOKIES_PATH) {
  // Aplicar el plugin stealth para evitar detección
  puppeteer.use(StealthPlugin());

  // --- Verificar existencia del archivo de cookies ---
  if (!fs.existsSync(cookiesPath)) {
    console.error('❌ Error: Archivo de cookies no encontrado en:', cookiesPath);
    console.log('👉 Exporta tus cookies de Spotify con una extensión como "EditThisCookie"');
    console.log('   y guárdalas en el mismo directorio con el nombre "spotify-cookies.json"');
    process.exit(1);
  }

  let browser;
  try {
    // --- Lanzar el navegador con opciones stealth ---
    browser = await puppeteer.launch({
      headless: false,               // Visible para depurar
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--window-size=1200,800',
        '--disable-blink-features=AutomationControlled',
        '--user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      ]
    });

    const page = await browser.newPage();

    // --- Configurar la página ---
    // Aumentar timeout por defecto para todas las operaciones
    page.setDefaultTimeout(10000);
    page.setDefaultNavigationTimeout(10000);

    // --- Cargar las cookies ---
    const cookies = JSON.parse(fs.readFileSync(cookiesPath, 'utf8'));
    await page.setCookie(...cookies);
    console.log('✅ Cookies cargadas correctamente');

    // --- Navegar a la página de familia (o cuenta) ---
    console.log('🌐 Navegando a Spotify Familia...');
    await page.goto('https://www.spotify.com/co-es/account/family/', {
      waitUntil: 'domcontentloaded', // Más rápido que 'networkidle2'
      timeout: 10000
    });

    // --- Verificar si fuimos redirigidos al login ---
    const currentUrl = page.url();
    if (currentUrl.includes('accounts.spotify.com/login')) {
      await page.screenshot({ path: 'spotify-login-fail.png' });
      throw new Error('❌ Redirigido a login - Cookies inválidas o expiradas. Renueva tus cookies.');
    }

    // --- Esperar a que la página cargue su contenido principal ---
    // Indicadores de que la sesión es válida y la página está lista
    console.log('⏳ Esperando contenido de la cuenta...');

    // 1. Esperar a que exista el elemento <main> (estructura base)
    await page.waitForSelector('main', { timeout: 15000 });
    console.log('✅ Estructura principal cargada');

    console.log('\n✅ Navegador listo para usar. Retornando browser y página...');
    
    // Devolver el navegador y la página para que el llamador pueda seguir usándolos
    return { browser, page };

  } catch (error) {
    // Si ocurre un error, cerrar el navegador si se abrió
    if (browser) {
      await browser.close();
    }
    console.error('\n❌ Error en spotifyLogin:', error.message);
    console.log('\n💡 Posibles soluciones:');
    console.log('1. Renueva tus cookies exportándolas nuevamente desde el navegador.');
    console.log('2. Asegúrate de que las cookies incluyan el dominio ".spotify.com".');
    console.log('3. Verifica que las cookies no hayan expirado (fecha de expiración).');
    console.log('4. Si usas la extensión "EditThisCookie", exporta en formato JSON.');
    throw error; // Re-lanzar para que el llamador maneje el fallo
  }
}

/**
 * Cierra el navegador de forma segura.
 * @param {Browser} browser 
 */
async function closeBrowser(browser) {
  if (browser) {
    await browser.close();
    console.log('🛑 Navegador cerrado.');
  }
}

module.exports = { spotifyLogin, closeBrowser };