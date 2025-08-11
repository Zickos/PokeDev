-- CreateTable
CREATE TABLE `User` (
    `id` VARCHAR(20) NOT NULL,
    `guildId` VARCHAR(20) NOT NULL,
    `money` INTEGER NOT NULL DEFAULT 0,
    `regionIndex` INTEGER NOT NULL DEFAULT 1,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `User_guildId_idx`(`guildId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PokemonOwned` (
    `id` VARCHAR(25) NOT NULL,
    `userId` VARCHAR(20) NOT NULL,
    `speciesId` INTEGER NOT NULL,
    `nickname` VARCHAR(32) NULL,
    `level` INTEGER NOT NULL DEFAULT 5,
    `nature` VARCHAR(16) NULL,
    `moves` JSON NULL,
    `ivs` JSON NULL,
    `evs` JSON NULL,
    `isShiny` BOOLEAN NOT NULL DEFAULT false,
    `inParty` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `PokemonOwned_userId_idx`(`userId`),
    INDEX `PokemonOwned_speciesId_idx`(`speciesId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Item` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `key` VARCHAR(64) NOT NULL,
    `name` VARCHAR(100) NOT NULL,
    `category` ENUM('BALL', 'HEAL', 'EVOLVE', 'KEY') NOT NULL,
    `data` JSON NULL,

    UNIQUE INDEX `Item_key_key`(`key`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `InventoryItem` (
    `userId` VARCHAR(20) NOT NULL,
    `itemId` INTEGER NOT NULL,
    `qty` INTEGER NOT NULL DEFAULT 0,
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `InventoryItem_itemId_idx`(`itemId`),
    PRIMARY KEY (`userId`, `itemId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Badge` (
    `id` INTEGER NOT NULL AUTO_INCREMENT,
    `userId` VARCHAR(20) NOT NULL,
    `name` VARCHAR(32) NOT NULL,
    `obtainedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `Badge_userId_name_idx`(`userId`, `name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `PokedexEntry` (
    `userId` VARCHAR(20) NOT NULL,
    `speciesId` INTEGER NOT NULL,
    `seen` BOOLEAN NOT NULL DEFAULT false,
    `caught` BOOLEAN NOT NULL DEFAULT false,
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `PokedexEntry_caught_idx`(`caught`),
    PRIMARY KEY (`userId`, `speciesId`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `PokemonOwned` ADD CONSTRAINT `PokemonOwned_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `InventoryItem` ADD CONSTRAINT `InventoryItem_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `InventoryItem` ADD CONSTRAINT `InventoryItem_itemId_fkey` FOREIGN KEY (`itemId`) REFERENCES `Item`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `Badge` ADD CONSTRAINT `Badge_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PokedexEntry` ADD CONSTRAINT `PokedexEntry_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
