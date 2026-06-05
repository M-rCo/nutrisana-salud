const https = require('https');
const fs = require('fs');
const path = require('path');

const url = 'https://i.imgur.com/uAjsi6E.png';
const targetDir = path.join(__dirname, 'src', 'utils');
const targetFile = path.join(targetDir, 'logoBase64.ts');

if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
}

https.get(url, (res) => {
    const data = [];
    res.on('data', (chunk) => {
        data.push(chunk);
    }).on('end', () => {
        const buffer = Buffer.concat(data);
        const base64 = buffer.toString('base64');
        const content = `export const LOGO_BASE64 = 'data:image/png;base64,${base64}';\n`;
        fs.writeFileSync(targetFile, content);
        console.log('Logo generated at:', targetFile);
    });
}).on('error', (err) => {
    console.error('Error downloading logo:', err);
    process.exit(1);
});
