-- Each store sells in one currency: existing stores keep dollars, and Germany sells in euros.
ALTER TABLE stores ADD COLUMN currency TEXT NOT NULL DEFAULT 'USD';
UPDATE stores SET currency = 'EUR' WHERE id = 'de';
