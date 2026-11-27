import { readFileSync, writeFileSync } from "fs";
import { execSync } from "child_process";
const EXCLUDE_FILES = new Set([
  "shared/subscription-tiers.ts","client/src/pages/pricing.tsx",
  "server/stripe-catalog-sync.ts","scripts/sweep-pricing-2026-pass2.ts",
  "scripts/sweep-pricing-2026.ts",
  // Sitescore product (separate from WashBizHub Pro pricing)
  "client/src/pages/sitescore.tsx",
  "server/search-service.ts",
  // marketplace listing items + state demographics
  "client/src/pages/marketplace.tsx",
  "client/src/data/state-laundromat-data.ts",
]);
const EXCLUDE_PREFIXES = ["scripts/","server/seed-","node_modules/",".local/","attached_assets/"];
const SUBS: Array<[RegExp,string]> = [
  // Lingering $708 references
  [/\$708\/yr/g,"$1,490/yr"],
  [/\$708\/year/g,"$1,490/year"],
  [/\$708\b/g,"$1,490"],
  [/annualPrice: 708/g,"annualPrice: 1490"],
  // $59/mo (annual-equivalent of OLD $708) → $124/mo (new $1,490/12)
  [/\$59\/mo/g,"$124/mo"],
  [/\$59\/month/g,"$124/month"],
  [/\$59 \/mo/g,"$124 /mo"],
  [/\$59 a month/g,"$124 a month"],
  // Annual savings copy
  [/saves \$240\/yr/g,"saves $298/yr"],
  [/Save \$240\/yr/g,"Save $298/yr"],
  [/Annual saves \$240\/year/g,"Annual saves $298/year"],
  [/saves \$240\/year/g,"saves $298/year"],
  [/save \$240\/year/g,"save $298/year"],
  [/\$240\/yr/g,"$298/yr"],
  // Memo $249 — additional contexts not caught in pass 1
  [/Acquisition Memo, "\$249"/g,'Acquisition Memo, "$99"'],
  [/Memo, "\$249"/g,'Memo, "$99"'],
  [/price: "\$249"/g,'price: "$99"'],
  [/price: '\$249'/g,"price: '$99'"],
  [/\$249, 2 min/g,"$99, 2 min"],
  [/\$249 · 2 min/g,"$99 · 2 min"],
  [/\$249 each/g,"$99 each"],
  [/\$249 SKU/g,"$99 SKU"],
  [/\$249 (?=Acquisition )/g,"$99 "],
  [/\$249 (?=14-section)/g,"$99 "],
  [/\$249 (?=Buys )/g,"$99 "],
  [/\$249 (?=Replaces )/g,"$99 "],
  [/\$249 (?=first)/g,"$99 "],
  [/\$249 (?=full)/g,"$99 "],
  [/(?<=\$5,000 consultant in under 2 minutes for )\$249/g,"$99"],
  [/(?<=in under 2 minutes for )\$249/g,"$99"],
  [/(?<=14-section, )\$249\)/g,"$99)"],
  [/{address \? "This Address" : "\$249"}/g,'{address ? "This Address" : "$99"}'],
  [/<div className="text-3xl font-bold text-\[#C8A661\]">\$249<\/div>/g,'<div className="text-3xl font-bold text-[#C8A661]">$99</div>'],
  [/STAT_BOX\("Acquisition Memo", "\$249"\)/g,'STAT_BOX("Acquisition Memo", "$99")'],
  [/we use for \$249 Acquisition Memos/g,"we use for $99 Acquisition Memos"],
  [/\$249 14-section/g,"$99 14-section"],
  [/14-section, \$249/g,"14-section, $99"],
  // Academy "from $249" → "$499 one-time"
  [/from \$249/g,"$499 once"],
  // Code comments mentioning Memo $249
  [/ACQUISITION MEMO \(\$249 premium deliverable\)/g,"ACQUISITION MEMO ($99 premium deliverable)"],
  [/\$249 acquisition memos/g,"$99 acquisition memos"],
  [/Acquisition Memo \(\$249 full \/ \$49 lite\)/g,"Acquisition Memo ($99 full / $49 lite)"],
  [/\(\$0 free CLEANBI letter\) → \$49 \(lite memo\) → \$249 \(full\)/g,"($0 free CLEANBI letter) → $49 (lite memo) → $99 (full)"],
  [/the \$249 hero CTA/g,"the $99 hero CTA"],
  [/\$249 jammed/g,"$99 jammed"],
  [/\$249 SKU jammed/g,"$99 SKU jammed"],
];
const LINE_SKIP_RE = /grandfather|legacy.*(price|pro|memo)|GRANDFATHER_/i;
const apply = process.argv.includes("--apply");
const files = execSync(`git ls-files | grep -E '\\.(ts|tsx|js|jsx)$'`,{encoding:"utf8"}).trim().split("\n").filter(f=>{
  if(EXCLUDE_FILES.has(f))return false;
  if(EXCLUDE_PREFIXES.some(p=>f.startsWith(p)))return false;
  return true;
});
let total=0; const changes: Array<{file:string,count:number}> = [];
for(const file of files){
  let src:string; try{src=readFileSync(file,"utf8");}catch{continue;}
  const lines=src.split("\n"); let c=0;
  const next=lines.map(l=>{
    if(LINE_SKIP_RE.test(l))return l;
    let n=l;
    for(const [re,rep] of SUBS){const m=n.match(re); if(m){c+=m.length; n=n.replace(re,rep);}}
    return n;
  });
  if(c>0){total+=c; changes.push({file,count:c}); if(apply)writeFileSync(file,next.join("\n"));}
}
changes.sort((a,b)=>b.count-a.count);
for(const {file,count} of changes) console.log(`${count.toString().padStart(4)}  ${file}`);
console.log(`\n${apply?"APPLIED":"DRY-RUN"}: ${total} subs across ${changes.length} files`);
