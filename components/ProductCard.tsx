import React from 'react';
import { Product } from '../types';

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onAddToCart }) => {
  const fallbackImage = 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?q=80&w=1000&auto=format&fit=crop';

  return (
    <div className="group relative">
      <div className="aspect-[1/1] w-full overflow-hidden rounded-sm bg-stone-200 lg:aspect-none group-hover:opacity-75 transition-opacity lg:h-80">
        <img
          src={product.image}
          alt={product.name}
          onError={(e) => {
            const target = e.currentTarget;
            if (target.dataset.fallback !== 'true') {
              target.dataset.fallback = 'true';
              target.src = fallbackImage;
            }
          }}
          className="h-full w-full object-cover object-center lg:h-full lg:w-full"
        />
        {product.isNew && (
          <span className="absolute top-2 left-2 bg-white px-2 py-1 text-xs font-semibold uppercase tracking-wider text-stone-900">
            New Arrival
          </span>
        )}
      </div>
      <div className="mt-4 flex justify-between">
        <div>
          <h3 className="text-sm text-stone-700 font-medium">
              <span aria-hidden="true" className="absolute inset-0" />
              {product.name}
          </h3>
          <p className="mt-1 text-sm text-stone-500">{product.category}</p>
        </div>
        <p className="text-sm font-medium text-stone-900">${product.price}</p>
      </div>
      <button 
        onClick={(e) => {
          e.preventDefault();
          onAddToCart(product);
        }}
        className="mt-4 w-full bg-stone-900 text-white py-2 px-4 text-sm font-medium hover:bg-stone-800 transition-colors opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all duration-300"
      >
        Add to Bag
      </button>
    </div>
  );
};
