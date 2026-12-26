ALTER TABLE "Street"
  ADD COLUMN "buildingPalette" VARCHAR(16) NOT NULL DEFAULT 'sand',
  ADD COLUMN "atmosphere" VARCHAR(16) NOT NULL DEFAULT 'night',
  ADD COLUMN "facadeStyle" VARCHAR(16) NOT NULL DEFAULT 'arches',
  ADD COLUMN "characterPreset" VARCHAR(24) NOT NULL DEFAULT 'none',
  ADD COLUMN "characterColor" VARCHAR(16) NOT NULL DEFAULT 'gold';
