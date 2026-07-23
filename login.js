// ============================================================
// spotifyLogin.js
// ============================================================
import 'dotenv/config';
import puppeteer from 'puppeteer-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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
async function spotifyLogin(cookiesJson, headless = true) {
  // Aplicar el plugin stealth para evitar detección
  puppeteer.use(StealthPlugin());

  let browser;
  try {
    // --- Lanzar el navegador con opciones stealth ---
    browser = await puppeteer.launch({
      headless: headless,               // Visible para depurar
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
    page.setDefaultTimeout(10000);
    page.setDefaultNavigationTimeout(10000);

    // --- Cargar y procesar las cookies ---
    let cookies = cookiesJson;

    // Si no se pasaron cookies o se pasó una ruta string, leer el archivo JSON
    if (!cookies) {
      if (!fs.existsSync(COOKIES_PATH)) {
        throw new Error(`No se encontró el archivo de cookies en: ${COOKIES_PATH}`);
      }
      cookies = JSON.parse(fs.readFileSync(COOKIES_PATH, 'utf-8'));
    } else if (typeof cookies === 'string') {
      if (fs.existsSync(cookies)) {
        cookies = JSON.parse(fs.readFileSync(cookies, 'utf-8'));
      } else {
        cookies = JSON.parse(cookies);
      }
    }

    // Sanitizar cookies para eliminar campos incompatibles con Chrome CDP
    const cleanCookies = cookies.map(cookie => {
      const { hostOnly, session, storeId, id, ...rest } = cookie;
      if (rest.sameSite && !['Strict', 'Lax', 'None'].includes(rest.sameSite)) {
        delete rest.sameSite;
      }
      return rest;
    });

    await page.setCookie(...cleanCookies);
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
    console.log('⏳ Esperando contenido de la cuenta...');

    // 1. Esperar a que exista el elemento <main> (estructura base)
    await page.waitForSelector('main', { timeout: 15000 });
    console.log('✅ Estructura principal cargada');

    console.log('\n✅ Navegador listo para usar. Retornando browser y página...');
    
    return { browser, page };

  } catch (error) {
    if (browser) {
      await browser.close();
    }
    console.error('\n❌ Error en spotifyLogin:', error.message);
    console.log('\n💡 Posibles soluciones:');
    console.log('1. Renueva tus cookies exportándolas nuevamente desde el navegador.');
    console.log('2. Asegúrate de que las cookies incluyan el dominio ".spotify.com".');
    console.log('3. Verifica que las cookies no hayan expirado (fecha de expiración).');
    console.log('4. Si usas la extensión "EditThisCookie", exporta en formato JSON.');
    throw error;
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

export { spotifyLogin, closeBrowser };