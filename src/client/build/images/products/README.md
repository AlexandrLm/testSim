# Product images folder

This folder holds the product images for the store.

## File naming

1. Product images must be named `product-{ID}.jpg`, where {ID} is the product ID
2. For example: `product-1.jpg`, `product-2.jpg`, and so on
3. Recommended image size: 600x600 pixels
4. Format: JPG or JPEG

## Placeholder file

`placeholder.jpg` is used as a placeholder when a product image is missing or cannot be loaded.

## Importing images

You can replace the existing images with your own as long as you keep the same file naming. The system automatically matches each product to its image by product ID.

## Adding images

1. Save images as `.jpg` or `.png`
2. A size of 300x300 pixels is recommended for the best display
3. Name the files `product-1.jpg`, `product-2.jpg`, and so on
4. Number the images sequentially from 1 to the number of products (50 by default)

## Applying changes

After adding images to this folder, the application can use them in two ways:

1. **Automatically on startup**: if the images are named correctly (for example, `product-1.jpg`), the application picks them up automatically, because the image paths are already set in the database.

2. **Reseeding the database**: to recreate the database with new products, run:
   ```
   cd src
   node ./server/utils/reseedDatabase.js
   ```

## Note

If an image is not found, the product is shown with a placeholder image. Make sure all image files exist and are named correctly.
