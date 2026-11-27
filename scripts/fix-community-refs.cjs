const fs = require('fs');
const path = require('path');

function walkDir(dir, exts, results = []) {
  if (!fs.existsSync(dir)) return results;
  for (const f of fs.readdirSync(dir)) {
    if (f === 'node_modules' || f === 'dist' || f === '.git') continue;
    const full = path.join(dir, f);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) walkDir(full, exts, results);
    else if (exts.some(e => full.endsWith(e))) results.push(full);
  }
  return results;
}

const files = [
  ...walkDir('client', ['.tsx', '.ts', '.html']),
  ...walkDir('server', ['.ts']),
];

const REPLACEMENTS = [
  // Fix all Facebook URLs to the correct group
  [/https?:\/\/(www\.)?facebook\.com\/washbizhub1/g, 'https://www.facebook.com/groups/thelaundromat'],
  [/https?:\/\/(www\.)?facebook\.com\/washbizhub(?!-|\.)/g, 'https://www.facebook.com/groups/thelaundromat'],
  [/https?:\/\/(www\.)?facebook\.com\/groups\/laundromatowners/g, 'https://www.facebook.com/groups/thelaundromat'],
  [/https?:\/\/(www\.)?facebook\.com\/groups\/washbizhub/g, 'https://www.facebook.com/groups/thelaundromat'],
  [/https?:\/\/facebook\.com\/washbizhub1/g, 'https://www.facebook.com/groups/thelaundromat'],

  // Fix member counts — 74K → 78K+ everywhere
  [/74,000-member/g, '78,000-member'],
  [/74K-member/g, '78K-member'],
  [/74K\+ Members/g, '78K+ Members'],
  [/74K\+/g, '78K+'],
  [/74,000\b/g, '78,000'],
  [/\b74K\b/g, '78K'],

  // Fix group name in credentials / bio text
  [/78K-Member Laundromat Owners Community/g, 'WashBizHub Facebook Group — Laundromat Owners, Techs, Investors & Pros'],
  [/78K-member Laundromat Owners Community/g, 'WashBizHub Facebook Group — Laundromat Owners, Techs, Investors & Pros'],
  [/Leader of the WashBizHub Facebook Group/g, 'Admin of the WashBizHub Facebook Group'],
  [/leader of the 78K-member/gi, 'admin of the 78K-member WashBizHub Facebook group'],
  [/founder of the 78K-member/gi, 'founder of the 78K-member WashBizHub Facebook group'],

  // Fix generic community descriptions
  [/laundromat owners Facebook community/g, 'WashBizHub Facebook group — Laundromat Owners, Techs, Investors & Pros'],
  [/Laundromat Owners Facebook community/g, 'WashBizHub Facebook group — Laundromat Owners, Techs, Investors & Pros'],
  [/78K-member Facebook community/g, '78K-member WashBizHub Facebook group'],
  [/78K-member laundromat community/g, '78K-member WashBizHub community — Laundromat Owners, Techs, Investors & Pros'],
  [/laundry industry's 78K-member Facebook community/g, 'WashBizHub Facebook group (78K+ Laundromat Owners, Techs, Investors & Pros)'],
  [/laundry industry\'s largest Facebook community \(78K members\)/g, 'WashBizHub Facebook group (78K+ Laundromat Owners, Techs, Investors & Pros)'],
  [/laundry industry's largest Facebook community \(78K\+ members\)/g, 'WashBizHub Facebook group — 78K+ Laundromat Owners, Techs, Investors & Pros'],
];

let totalFiles = 0;
let totalChanges = 0;

for (const file of files) {
  try {
    let content = fs.readFileSync(file, 'utf8');
    const original = content;
    let count = 0;
    for (const [pattern, replacement] of REPLACEMENTS) {
      const matches = content.match(pattern);
      if (matches) {
        count += matches.length;
        content = content.replace(pattern, replacement);
      }
    }
    if (content !== original) {
      fs.writeFileSync(file, content, 'utf8');
      totalFiles++;
      totalChanges += count;
      console.log(`[${count}] ${file}`);
    }
  } catch (e) {
    // skip binary or unreadable files
  }
}

console.log(`\nDone: ${totalFiles} files updated, ${totalChanges} total replacements`);
