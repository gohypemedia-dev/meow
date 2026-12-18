-- New products default to the Meowganics vendor name.
ALTER TABLE "products" ALTER COLUMN "vendor" SET DEFAULT 'Meowganics';
