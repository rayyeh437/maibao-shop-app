const fs = require('fs');
const path = require('path');

// Map of files and their @/ import replacements
// Structure: server/_core/index.ts -> already fixed manually
// For files in server/_core/: @/drizzle/schema -> ../../drizzle/schema
//                              @/server/db -> ../db
//                              @/server/_core/trpc -> ./trpc
// For files in server/: @/drizzle/schema -> ../drizzle/schema
//                        @/server/db -> ./db
//                        @/server/_core/trpc -> ./_core/trpc
//                        @/server/_core/sendgrid -> ./_core/sendgrid
// For files in server/routers/: @/drizzle/schema -> ../../drizzle/schema
//                                @/server/db -> ../db
//                                @/server/_core/trpc -> ../_core/trpc
//                                @/server/_core/sendgrid -> ../_core/sendgrid

const replacements = {
  'server/_core/context.ts': {
    '@/drizzle/schema': '../../drizzle/schema',
  },
  'server/_core/oauth.ts': {
    '@/server/db': '../db',
  },
  'server/_core/sdk.ts': {
    '@/drizzle/schema': '../../drizzle/schema',
    '@/server/db': '../db',
  },
  'server/db.ts': {
    '@/drizzle/schema': '../drizzle/schema',
  },
  'server/routers.ts': {
    '@/drizzle/schema': '../drizzle/schema',
  },
  'server/routers/addresses.ts': {
    '@/server/_core/trpc': '../_core/trpc',
    '@/server/db': '../db',
    '@/drizzle/schema': '../../drizzle/schema',
  },
  'server/routers/admin.ts': {
    '@/server/_core/trpc': '../_core/trpc',
    '@/server/db': '../db',
    '@/drizzle/schema': '../../drizzle/schema',
  },
  'server/routers/auth.ts': {
    '@/server/_core/trpc': '../_core/trpc',
    '@/server/db': '../db',
    '@/drizzle/schema': '../../drizzle/schema',
  },
  'server/routers/email.ts': {
    '@/server/_core/trpc': '../_core/trpc',
    '@/server/db': '../db',
    '@/drizzle/schema': '../../drizzle/schema',
    '@/server/_core/sendgrid': '../_core/sendgrid',
  },
  'server/routers/orders.ts': {
    '@/server/_core/trpc': '../_core/trpc',
    '@/server/db': '../db',
    '@/drizzle/schema': '../../drizzle/schema',
  },
  'server/routers/products.ts': {
    '@/server/_core/trpc': '../_core/trpc',
    '@/server/db': '../db',
    '@/drizzle/schema': '../../drizzle/schema',
  },
};

const projectRoot = path.resolve(__dirname, '..');

for (const [filePath, imports] of Object.entries(replacements)) {
  const fullPath = path.join(projectRoot, filePath);
  if (!fs.existsSync(fullPath)) {
    console.log(`SKIP: ${filePath} does not exist`);
    continue;
  }
  let content = fs.readFileSync(fullPath, 'utf-8');
  for (const [from, to] of Object.entries(imports)) {
    const regex = new RegExp(`from ["']${from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["']`, 'g');
    content = content.replace(regex, `from "${to}"`);
  }
  fs.writeFileSync(fullPath, content, 'utf-8');
  console.log(`FIXED: ${filePath}`);
}

console.log('Done!');
