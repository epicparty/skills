-- Each store sells in one currency; existing stores keep dollars.
ALTER TABLE stores ADD COLUMN currency TEXT NOT NULL DEFAULT 'USD';
