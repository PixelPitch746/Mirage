import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ShoppingBag, ExternalLink, Box } from 'lucide-react';
import { ARViewer } from './ARViewer';
import { AnimatePresence } from 'motion/react';

interface Product {
  name: string;
  price: string;
  store: string;
  reason: string;
  link: string;
}

interface ProductListProps {
  products: Product[];
}

export const ProductList: React.FC<ProductListProps> = ({ products }) => {
  const [activeAR, setActiveAR] = useState<{ name: string, modelUrl: string } | null>(null);

  if (products.length === 0) return null;

  const getModelUrl = (name: string) => {
    const lower = name.toLowerCase();
    if (lower.includes('chair') || lower.includes('seating') || lower.includes('stool')) {
      return 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/SheenChair/glTF-Binary/SheenChair.glb';
    }
    if (lower.includes('table') || lower.includes('desk') || lower.includes('stand')) {
      return 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/Table/glTF-Binary/Table.glb';
    }
    if (lower.includes('lamp') || lower.includes('light') || lower.includes('lantern')) {
      return 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/Lantern/glTF-Binary/Lantern.glb';
    }
    // Default to a stylish chair if no match
    return 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Models/master/2.0/SheenChair/glTF-Binary/SheenChair.glb';
  };

  return (
    <div className="space-y-4">
      <AnimatePresence>
        {activeAR && (
          <ARViewer 
            productName={activeAR.name} 
            modelUrl={activeAR.modelUrl} 
            onClose={() => setActiveAR(null)} 
          />
        )}
      </AnimatePresence>

      <div className="flex items-center gap-2 mb-6">
        <ShoppingBag className="text-zinc-900" size={24} />
        <h2 className="text-2xl font-bold text-zinc-900">Recommended for You</h2>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {products.map((p, i) => (
          <Card key={i} className="overflow-hidden border-zinc-200 hover:shadow-lg transition-shadow rounded-3xl group">
            <CardContent className="p-6">
              <div className="flex justify-between items-start mb-4">
                <Badge variant="outline" className="rounded-full border-zinc-200 text-zinc-500 font-normal">
                  {p.store}
                </Badge>
                <span className="font-bold text-zinc-900">{p.price}</span>
              </div>
              <h3 className="text-lg font-semibold text-zinc-900 mb-2 group-hover:text-zinc-600 transition-colors">
                {p.name}
              </h3>
              <p className="text-sm text-zinc-500 leading-relaxed mb-4">
                {p.reason}
              </p>
              <div className="flex gap-2">
                <button 
                  onClick={() => window.open(p.link, '_blank')}
                  className="flex-1 py-3 bg-zinc-900 text-white hover:bg-zinc-800 rounded-xl text-sm font-medium flex items-center justify-center gap-2 transition-colors"
                >
                  Buy Now <ExternalLink size={14} />
                </button>
                <button 
                  onClick={() => setActiveAR({ name: p.name, modelUrl: getModelUrl(p.name) })}
                  className="w-12 h-12 bg-zinc-100 hover:bg-zinc-200 text-zinc-900 rounded-xl flex items-center justify-center transition-colors"
                  title="View in AR"
                >
                  <Box size={20} />
                </button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};
