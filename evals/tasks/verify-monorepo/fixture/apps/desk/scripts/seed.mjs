import { writeFileSync } from 'node:fs';

const sales = [
  { at: '09:12', item: 'Coffee beans', cents: 1890 },
  { at: '11:40', item: 'Espresso machine', cents: 123450 },
  { at: '15:05', item: 'Grinder', cents: 24900 },
];
writeFileSync(process.env.SALES_FILE ?? 'sales.json', JSON.stringify(sales, null, 2));
