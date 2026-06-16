module.exports = {
  randomDelay: (min, max) => new Promise(res => 
    setTimeout(res, Math.floor(Math.random() * (max - min) + min))
  ),

  humanType: async (page, selector, text) => {
    const chars = text.split('');
    const el = await page.$(selector);
    
    for (let char of chars) {
      await el.type(char, { delay: Math.random() * 100 + 20 });
      if (Math.random() > 0.9) await module.exports.randomDelay(200, 800);
    }
  },

  humanMove: async (page, element) => {
    const rect = await element.boundingBox();
    if (!rect) return;

    const steps = 10;
    for (let i = 0; i <= steps; i++) {
      const t = i/steps;
      // Bezier curve progression
      const x = rect.x + rect.width/2 * t;
      const y = rect.y + rect.height/2 * Math.sin(t * Math.PI/2);
      
      await page.mouse.move(
        x + (Math.random() * 10 - 5), 
        y + (Math.random() * 10 - 5),
        { steps: 1 }
      );
      await module.exports.randomDelay(30, 100);
    }
  }
};