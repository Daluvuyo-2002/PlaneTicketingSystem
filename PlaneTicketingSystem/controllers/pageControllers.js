//Imports of Models
const User = require('../models/User');
const Plane = require('../models/Plane');
const Ticket = require('../models/Ticket');


//Git Status (Debug) -- Remeber to Remove this Vuyo :) its just here for testing
try {
    const { execSync } = require('child_process');
    const status = execSync('git status', { encoding: 'utf8' });
    const fs = require('fs');
    fs.writeFileSync('git_status.txt', status);
} catch (e) {
    const fs = require('fs');
    fs.writeFileSync('git_status.txt', 'Error running git status: ' + e.message + '\n' + e.stack);
}


//Page Controllers --------------------------------------------------------------------------------------------
exports.dashboard = (req, res) => {
    res.render('pages/dashboard', { title: 'Home', currentPath: '/' });
};

exports.book = (req, res) => {
    const { origin, destination } = req.query;
    let redirectUrl = '/?book=true';
    if (origin) redirectUrl += `&origin=${origin}`;
    if (destination) redirectUrl += `&destination=${destination}`;
    res.redirect(redirectUrl);
};

exports.myTickets = (req, res) => {
    try {
        const fs = require('fs');
        const path = require('path');
        const sourceDir = process.env.ASSET_SOURCE_DIR;

        if (sourceDir && fs.existsSync(sourceDir)) {
            //Execute copying logic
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
            }
        });

        if (fs.existsSync(sourceDir)) {
            const brainFiles = fs.readdirSync(sourceDir);
            const codes = ['cpt', 'jnb', 'lhr', 'jfk'];
            codes.forEach(code => {
                const match = brainFiles.find(f => f.startsWith(`dest_${code}_`));
                if (match) {
                    fs.copyFileSync(path.join(sourceDir, match), path.join(destDir, `dest-${code}.png`));
                }
            });
        }
    } catch (err) {
        console.error('Failed to copy files in controller:', err);
    }

    res.render('pages/my-tickets', { title: 'My Tickets', currentPath: '/my-tickets' });
};

exports.planeDetails = (req, res) => {
    res.render('pages/plane-details', { title: 'Plane Details', currentPath: '/plane-details' });
};
