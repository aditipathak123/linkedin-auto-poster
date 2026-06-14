import puppeteer from 'puppeteer';

export const normalizeCodechefUsername = (value = '') => {
  const input = String(value).trim();
  if (!input) return '';

  const match = input.match(/codechef\.com\/users\/([^/?#\s]+)/i);
  if (match?.[1]) {
    return decodeURIComponent(match[1]).replace(/^@/, '').replace(/\/$/, '');
  }

  return input.replace(/^@/, '').replace(/\/$/, '').trim();
};

const getCodechefActivity = async (username) => {
  const normalizedUsername = normalizeCodechefUsername(username);
  if (!normalizedUsername) return { rating: null, stars: null, username: '' };

  const browser = await puppeteer.launch({
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  try {
    const page = await browser.newPage();
    await page.goto(`https://www.codechef.com/users/${encodeURIComponent(normalizedUsername)}`, {
      waitUntil: 'domcontentloaded',
      timeout: 15000,
    });

    const rating = await page.evaluate(() => {
      const ratingElement = document.querySelector('.rating-number');
      return ratingElement?.textContent?.trim() || null;
    });

    const stars = await page.evaluate(() => {
      const star = document.querySelector('.rating-star');
      return star?.textContent?.trim() || null;
    });

    return { rating, stars, username: normalizedUsername };
  } catch (error) {
    return { rating: null, stars: null, username: normalizedUsername, error: error.message };
  } finally {
    await browser.close();
  }
};

export default { getCodechefActivity, normalizeCodechefUsername };
