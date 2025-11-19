-- AlterTable
ALTER TABLE "products" ADD COLUMN     "color" VARCHAR(50),
ADD COLUMN     "description" TEXT,
ADD COLUMN     "image" VARCHAR(255),
ADD COLUMN     "location" VARCHAR(100),
ADD COLUMN     "size" VARCHAR(50),
ADD COLUMN     "supplierId" INTEGER;

-- AlterTable
ALTER TABLE "stock_movements" ADD COLUMN     "supplierId" INTEGER;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "suppliers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "suppliers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stock_movements" ADD CONSTRAINT "stock_movements_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
