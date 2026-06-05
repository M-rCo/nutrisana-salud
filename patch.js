const fs = require('fs');
let content = fs.readFileSync('src/actions/ocr.actions.ts', 'utf8');

const targetRegex = /const supabaseAdmin = createClient\([\s\S]*?detectSessionInUrl: false,\s*},\s*}\);/;
const replacement = `const supabaseAdmin = {
  get storage() {
    return createClient(supabaseUrl, supabaseServiceRoleKey || 'dummy', {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    }).storage;
  }
};`;

content = content.replace(targetRegex, replacement);
fs.writeFileSync('src/actions/ocr.actions.ts', content);
console.log("Done");
