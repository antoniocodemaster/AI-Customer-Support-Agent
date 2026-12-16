-- CreateTable
CREATE TABLE "StorePolicy" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "returnWindowDays" INTEGER NOT NULL DEFAULT 30,
    "returnShippingFee" DECIMAL(10,2) NOT NULL DEFAULT 6.99,
    "refundDays" TEXT NOT NULL DEFAULT '5–7',
    "freeShippingMinimum" DECIMAL(10,2) NOT NULL DEFAULT 50,
    "standardShippingFee" DECIMAL(10,2) NOT NULL DEFAULT 5.99,
    "standardShippingDays" TEXT NOT NULL DEFAULT '3–5',
    "expressShippingFee" DECIMAL(10,2) NOT NULL DEFAULT 14.99,
    "expressShippingDays" TEXT NOT NULL DEFAULT '1–2',
    "warrantyYears" INTEGER NOT NULL DEFAULT 1,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StorePolicy_pkey" PRIMARY KEY ("id")
);

-- The app always expects this one row.
INSERT INTO "StorePolicy" ("updatedAt") VALUES (CURRENT_TIMESTAMP);

-- Keep a return window that was already edited in the admin panel.
UPDATE "StorePolicy"
SET "returnWindowDays" = edited.days::INTEGER
FROM (
    SELECT substring("content" from 'within (\d+) days of delivery') AS days
    FROM "Document" WHERE "id" = 'returns'
) AS edited
WHERE edited.days IS NOT NULL;

-- Swap the numbers in existing documents for placeholders. Only the known sentences are touched,
-- and each placeholder stands for the same value as before, so the search index stays correct.
UPDATE "Document"
SET "content" = replace(replace(
    regexp_replace("content", 'within \d+ days of delivery', 'within {{returnWindowDays}} days of delivery'),
    '$6.99 otherwise', '{{returnShippingFee}} otherwise'),
    'within 5–7 business days', 'within {{refundDays}} business days')
WHERE "id" = 'returns';

UPDATE "Document"
SET "content" = replace(replace(replace(replace(replace(replace("content",
    'takes 3–5 business days', 'takes {{standardShippingDays}} business days'),
    'orders over $50.', 'orders over {{freeShippingMinimum}}.'),
    'Orders under $50 pay', 'Orders under {{freeShippingMinimum}} pay'),
    'a flat $5.99', 'a flat {{standardShippingFee}}'),
    'takes 1–2 business days', 'takes {{expressShippingDays}} business days'),
    'costs $14.99', 'costs {{expressShippingFee}}')
WHERE "id" = 'shipping';

UPDATE "Document"
SET "content" = replace("content", 'a 1-year limited warranty', 'a {{warrantyYears}}-year limited warranty')
WHERE "id" = 'warranty-and-payments';
