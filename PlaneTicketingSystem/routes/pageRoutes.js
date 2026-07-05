const express = require('express');
const router = express.Router();
const pageControllers = require('../controllers/pageControllers');
const fs = require('fs');
const path = require('path');

// Automatically copy uploaded reference images to public/images
try {
  const sourceDir = process.env.ASSET_SOURCE_DIR;
  if (!sourceDir) {
    console.warn('WARNING: ASSET_SOURCE_DIR enviroment variable is not defined. Proceeding to skip asset synchronization.')
  }
  else {
    //Execute sync logic usig sourceDir .....
  }
  const destDir = path.join(__dirname, '..', 'public', 'images');
  if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir, { recursive: true });
  }
  const files = [
    'media__1781778384199.png', // Miami
    'media__1781778396645.png', // Arches Pool
    'media__1781778419013.png'  // Sunset Villa
  ];
  files.forEach((file, idx) => {
    const src = path.join(sourceDir, file);
    const dest = path.join(destDir, `ticket-bg-${idx + 1}.png`);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, dest);
      console.log(`Copied ${file} to public/images/ticket-bg-${idx + 1}.png`);
    }
  });

  // Dynamic copying of generated destination illustrations
  if (fs.existsSync(sourceDir)) {
    const brainFiles = fs.readdirSync(sourceDir);
    const codes = ['cpt', 'jnb', 'lhr', 'jfk'];
    codes.forEach(code => {
      const match = brainFiles.find(f => f.startsWith(`dest_${code}_`));
      if (match) {
        fs.copyFileSync(path.join(sourceDir, match), path.join(destDir, `dest-${code}.png`));
        console.log(`Copied destination illustration: ${match} to public/images/dest-${code}.png`);
      }
    });
  }
} catch (err) {
  console.error('Failed to copy ticket background images:', err);
}

//Page Routes
router.get('/', pageControllers.dashboard);
router.get('/book', pageControllers.book);
router.get('/my-tickets', pageControllers.myTickets);
router.get('/plane-details', pageControllers.planeDetails);

module.exports = router;